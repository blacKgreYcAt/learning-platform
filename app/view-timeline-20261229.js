/* 學霸星球 — 臺灣時光排排看（原生，2026-12-29）
 *
 *   #/timeline   選關卡、排順序、排完換他當老師
 *
 * 這個畫面是從 Benjamin 自己的草稿搬過來的
 * （~/Desktop/PERS/taiwan-history-timeline，React + Vite + dnd-kit）。
 * 搬成原生而不是包成 iframe，理由有三個：
 *   這站正在把十個 iframe 舊 app 拆掉，再加第十一個是走回頭路；
 *   原生才吃得到 Splatoon 配色、離線快取和年級設定；
 *   iframe 裡的東西所有檢查工具都看不到。
 *
 * 玩法上保留了草稿三個最好的設計，不要改掉：
 *
 * 一、整排一起排，不是一次一格
 *    這跟引導式教學裡那個 TimeOrder 不一樣，是故意的。那邊一次只開一格，
 *    適合邊學邊練；這邊整排攤開讓他排、排完才檢查，練的是「把一整段
 *    時代放在一起看」。同樣的內容，兩種不同的思考。
 *
 * 二、排錯只問那一對兜不攏的鄰居
 *    不標出整排哪些對哪些錯。標了的話，暴力重排就會變成最快的解法，
 *    那就白做了。每次只挑出第一對前後顛倒的，問那一對之間的因果。
 *    同一對再錯一次，才給第二條線索。
 *
 * 三、排完才是重點：換你當老師
 *    排對順序不等於懂。所以排完之後逐個接點要他「先用自己的話大聲說」，
 *    說完再翻開船長的說法比對。全部說完才蓋章。
 *    判斷一份教材好不好，標準是孩子能不能自己講出為什麼 —— 就是這一段。
 *
 * 地圖是第二條線索：點一張卡片，圖釘跳到那件事發生的地方；
 * 排對之後圖釘依序走過全部地點，用虛線連起來。
 *
 * 樣式用 .tl- 前綴，全域載入，不走 Shell.useStyles()。
 */

'use strict';

(function () {

  var KEY = 'timeline-20261229';
  var STEP_MS = 900;        /* 排對後圖釘每一站停多久 */

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  function calm() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function setOf() {
    return (window.TIMELINE_SETS || [])[0] || null;
  }

  /* ══════════════ 存檔 ══════════════
     壞掉的存檔比沒有存檔更麻煩 —— 畫面會以為自己有一局在進行中，
     結果索引指到不存在的事件。所以讀進來一定先驗。 */

  function readSave() {
    try { return JSON.parse(localStorage.getItem(KEY)) || null; }
    catch (e) { return null; }
  }

  function writeSave(g) {
    try { localStorage.setItem(KEY, JSON.stringify(g)); } catch (e) { /* 無痕視窗也要能玩 */ }
  }

  function isSorted(order) {
    for (var i = 1; i < order.length; i++) if (order[i - 1] >= order[i]) return false;
    return true;
  }

  function validSave(g, set) {
    if (!g || !set) return false;
    var lv = set.levels[g.level];
    if (!lv) return false;
    if (!Array.isArray(g.order) || !Array.isArray(g.told) || !Array.isArray(g.stamps)) return false;
    if (g.order.length !== lv.n) return false;
    var s = g.order.slice().sort(function (a, b) { return a - b; });
    for (var i = 0; i < s.length; i++) {
      if (!set.events[s[i]]) return false;
      if (s[i] !== s[0] + i) return false;        /* 必須是連續的一段 */
    }
    if (lv.from >= 0 && s[0] !== lv.from) return false;
    if (g.solved && !isSorted(g.order)) return false;
    return true;
  }

  /* 發牌。洗到「最多只有一張剛好在原位」為止 ——
     一開始就排好大半會很掃興，而且他會以為自己什麼都沒做就對了。 */
  function deal(set, level) {
    var lv = set.levels[level];
    var start = lv.from < 0
      ? Math.floor(Math.random() * (set.events.length - lv.n + 1))
      : lv.from;
    var o = [], i;
    for (i = 0; i < lv.n; i++) o.push(start + i);

    function fixed() {
      var c = 0;
      for (var k = 0; k < o.length; k++) if (o[k] === start + k) c++;
      return c;
    }
    var guard = 0;
    do {
      for (i = o.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var t = o[i]; o[i] = o[j]; o[j] = t;
      }
    } while (fixed() > 1 && guard++ < 40);
    return o;
  }

  function fresh(set, level, stamps) {
    return { level: level, order: deal(set, level), solved: false, told: [], stamps: stamps || [] };
  }

  /* ══════════════ 畫面 ══════════════ */

  function gameView(set) {
    var wrap = el('div', 'tl-wrap');

    var saved = readSave();
    var g = validSave(saved, set) ? saved : fresh(set, 0, saved && saved.stamps || []);

    var active = g.order[0];          /* 地圖上標出來的那一件 */
    var ask = null;                   /* { k, again, pick } */
    var opened = {};                  /* 「換你當老師」哪幾個已經翻開 */
    var missed = {};                  /* 每一對接點錯過幾次 */
    var trip = -1;                    /* 排對後圖釘走到第幾站 */
    var tripTimer = null;
    var drag = null;

    function save() { writeSave(g); }

    /* ── 版面骨架 ── */
    var nav = el('nav', 'tl-levels');
    nav.setAttribute('aria-label', '選擇關卡');

    var mapBox = el('div', 'tl-sea');
    var mapTip = el('p', 'tl-tip', '點一張卡片，看看它發生在哪裡');

    var head = el('h2', 'tl-ask-big');
    var how = el('p', 'tl-how');

    var list = el('ol', 'tl-list');
    var rail = el('div', 'tl-rail');
    rail.append(el('span', 'tl-end tl-end-a', '早'), list, el('span', 'tl-end', '晚'));

    var acts = el('div', 'tl-acts');
    var panel = el('div', 'tl-panel');
    panel.setAttribute('aria-live', 'polite');

    var play = el('section', 'tl-play');
    play.append(head, how, rail, acts, panel);
    mapBox.append(mapTip);
    wrap.append(nav, mapBox, play);

    /* ── 地圖 ── */
    function drawMap() {
      var ev = active == null ? null : set.events[active];
      var trail = [];
      if (g.solved) {
        var upto = trip < 0 ? g.order.length : Math.min(trip + 1, g.order.length);
        trail = g.order.slice(0, upto).map(function (i) { return set.events[i]; });
      }
      var svg = window.TimelineArt.island(ev, trail);
      var holder = mapBox.querySelector('.tl-map');
      if (!holder) {
        holder = el('div', 'tl-map');
        mapBox.prepend(holder);
      }
      holder.innerHTML = svg;
    }

    /* ── 關卡列 ── */
    function drawLevels() {
      nav.replaceChildren();
      set.levels.forEach(function (lv, i) {
        var b = el('button', 'tl-level', lv.name);
        b.type = 'button';
        if (i === g.level) b.setAttribute('aria-current', 'true');
        if (g.stamps.indexOf(i) >= 0) {
          var stamp = el('i', 'tl-stamp', '印');
          stamp.title = '已蓋章';
          b.append(stamp);
        }
        b.addEventListener('click', function () {
          if (i === g.level) return;
          start(i);
        });
        nav.append(b);
      });
    }

    /* ── 卡片列 ── */
    function cardNode(idx, pos) {
      var e = set.events[idx];
      var li = el('li', 'tl-card');
      li.dataset.idx = String(idx);
      if (active === idx) li.classList.add('is-active');
      if (g.solved) li.classList.add('is-done');
      if (ask && (ask.k === idx || ask.k + 1 === idx)) li.classList.add('is-doubt');

      var grab = el('div', 'tl-grab');
      grab.setAttribute('role', 'button');
      grab.tabIndex = 0;
      grab.setAttribute('aria-roledescription', '可以拖拉的卡片');
      grab.innerHTML = window.TimelineArt.pic(e.id) +
        '<div class="tl-txt">' +
        (g.solved ? '<b class="tl-year">' + esc(e.year) + '</b>' : '') +
        '<strong>' + esc(e.title) + '</strong><span>' + esc(e.note) + '</span></div>';
      grab.addEventListener('click', function () { setActive(idx); });
      grab.addEventListener('focus', function () { setActive(idx); });
      if (!g.solved) wireDrag(grab, li, idx);
      li.append(grab);

      /* 上下箭頭。拖拉在小螢幕上不好瞄，而且鍵盤使用者需要一條路。 */
      if (!g.solved) {
        var arrows = el('div', 'tl-arrows');
        [-1, 1].forEach(function (d) {
          var b = el('button', 'tl-arrow', d < 0 ? '▲' : '▼');
          b.type = 'button';
          b.setAttribute('aria-label',
            '把「' + e.title + '」往' + (d < 0 ? '前' : '後') + '移');
          b.disabled = d < 0 ? pos === 0 : pos === g.order.length - 1;
          b.addEventListener('click', function () {
            move(pos, pos + d);
            setActive(idx);
            drawList();
            /* 移動之後焦點會跟著消失，手動找回同一顆按鈕 ——
               不然用鍵盤的人每按一次就要重新 tab 回來。 */
            var again = list.querySelector('[data-idx="' + idx + '"] .tl-arrow:nth-child(' +
              (d < 0 ? 1 : 2) + ')');
            if (again && !again.disabled) again.focus();
          });
          arrows.append(b);
        });
        li.append(arrows);
      }
      return li;
    }

    function drawList() {
      list.replaceChildren();
      g.order.forEach(function (idx, pos) { list.append(cardNode(idx, pos)); });
    }

    function move(a, b) {
      if (b < 0 || b >= g.order.length) return;
      var v = g.order.splice(a, 1)[0];
      g.order.splice(b, 0, v);
      save();
    }

    function setActive(idx) {
      active = idx;
      drawList();
      drawMap();
    }

    /* ── 拖拉重排 ──────────────────────────────
       用 Pointer Events 自己做，不用 HTML5 draggable：
       那個在 iOS / iPadOS Safari 上根本不會觸發，而這個站主要是在
       手機和平板上玩的。 */
    function wireDrag(grab, li, idx) {
      grab.addEventListener('pointerdown', function (e) {
        if (e.button > 0 || g.solved) return;
        drag = { idx: idx, li: li, id: e.pointerId, y0: e.clientY, x0: e.clientX, moving: false };
        try { grab.setPointerCapture(e.pointerId); } catch (err) { /* 捕捉不到就退回點擊 */ }
      });

      grab.addEventListener('pointermove', function (e) {
        if (!drag || drag.id !== e.pointerId) return;

        if (!drag.moving) {
          if (Math.abs(e.clientY - drag.y0) < 6 && Math.abs(e.clientX - drag.x0) < 6) return;
          drag.moving = true;
          li.classList.add('is-drag');
          wrap.classList.add('is-dragging');
          var r = li.getBoundingClientRect();
          drag.dy = drag.y0 - r.top;
        }

        li.style.transform = 'translateY(' + (e.clientY - drag.y0) + 'px)';

        /* 找出現在應該插在哪一格：跨過哪張卡的中線就換位置。 */
        var items = [].slice.call(list.children);
        var here = items.indexOf(li);
        var to = here;
        for (var i = 0; i < items.length; i++) {
          if (items[i] === li) continue;
          var rect = items[i].getBoundingClientRect();
          var midY = rect.top + rect.height / 2;
          if (i < here && e.clientY < midY) { to = i; break; }
          if (i > here && e.clientY > midY) { to = i; }
        }
        if (to !== here) {
          move(here, to);
          var y = li.getBoundingClientRect().top;
          list.insertBefore(li, list.children[to + (to > here ? 1 : 0)] || null);
          /* 搬完 DOM 之後卡片會跳到新位置，把位移補回去，手指才不會
             感覺卡片「彈了一下」。 */
          drag.y0 += li.getBoundingClientRect().top - y;
          li.style.transform = 'translateY(' + (e.clientY - drag.y0) + 'px)';
        }
      });

      function end(e) {
        if (!drag || drag.id !== e.pointerId) return;
        var wasMoving = drag.moving;
        li.style.transform = '';
        li.classList.remove('is-drag');
        wrap.classList.remove('is-dragging');
        try { grab.releasePointerCapture(drag.id); } catch (err) { /* 已經放掉了 */ }
        drag = null;
        if (wasMoving) { save(); setActive(idx); }
      }
      grab.addEventListener('pointerup', end);
      grab.addEventListener('pointercancel', end);
    }

    /* ── 檢查 ────────────────────────────────── */
    function check() {
      if (isSorted(g.order)) {
        ask = null;
        g.solved = true;
        save();
        drawAll();
        if (!calm()) { trip = 0; stepTrip(); }
        return;
      }

      /* 一定至少有一對「緊接著發生」的事件前後顛倒。一次只問這一對。
         不標出整排對錯 —— 標了，暴力重排就是最快的解法。 */
      var bad = [];
      for (var k = 0; k < set.events.length - 1; k++) {
        if (g.order.indexOf(k) < 0 || g.order.indexOf(k + 1) < 0) continue;
        if (g.order.indexOf(k) > g.order.indexOf(k + 1)) bad.push(k);
      }
      if (!bad.length) return;

      /* 剛才問過的那一對還沒解決，就繼續問它，不要跳到別對去 */
      var pick = (ask && bad.indexOf(ask.k) >= 0) ? ask.k : bad[0];
      missed[pick] = (missed[pick] || 0) + 1;
      ask = { k: pick, again: missed[pick] > 1, pick: null };
      active = pick;
      drawAll();
      panel.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'nearest' });
    }

    function stepTrip() {
      clearTimeout(tripTimer);
      if (trip < 0 || trip >= g.order.length) { trip = -1; drawMap(); return; }
      active = g.order[trip];
      drawList();
      drawMap();
      tripTimer = setTimeout(function () { trip++; stepTrip(); }, STEP_MS);
    }

    function start(level) {
      clearTimeout(tripTimer);
      g = fresh(set, level, g.stamps);
      active = g.order[0];
      ask = null; opened = {}; missed = {}; trip = -1;
      save();
      drawAll();
    }

    /* ── 排錯時的那一塊 ── */
    function drawAsk() {
      var link = set.links[ask.k];
      if (!link) return null;
      var box = el('div', 'tl-ask');

      /* 兩張卡依「他現在排的位置」列出來，不要洩漏正確順序 */
      var pair = [ask.k, ask.k + 1].sort(function (a, b) {
        return g.order.indexOf(a) - g.order.indexOf(b);
      });
      var p = el('p', 'tl-pair');
      p.innerHTML = '先想想這兩張：<b>' + esc(set.events[pair[0]].title) +
        '</b> 和 <b>' + esc(set.events[pair[1]].title) + '</b>';
      box.append(p, el('h3', 'tl-q', link.q));

      var opts = el('div', 'tl-opts');
      link.opts.forEach(function (o, i) {
        var b = el('button', 'tl-opt', o.t);
        b.type = 'button';
        b.setAttribute('aria-pressed', ask.pick === i ? 'true' : 'false');
        b.addEventListener('click', function () { ask.pick = i; drawAll(); });
        opts.append(b);
      });
      box.append(opts);

      if (ask.pick !== null) {
        var chosen = link.opts[ask.pick];
        var reply = el('p', 'tl-reply' + (chosen.ok ? ' is-right' : ''), chosen.r);
        if (chosen.ok) {
          reply.append(el('strong', '',
            '那麼這兩張卡片，誰先發生才說得通？拖拖看，再檢查一次。'));
        }
        box.append(reply);
      }
      if (ask.again) {
        var clue = el('p', 'tl-clue');
        clue.innerHTML = '<b>多一條線索</b>' + esc(link.clue);
        box.append(clue);
      }
      return box;
    }

    /* ── 排完之後：換你當老師 ── */
    function drawTell() {
      var joints = g.order.slice(0, -1);
      var allTold = g.told.length >= joints.length;
      var box = el('div', 'tl-tell');

      box.append(
        el('h3', 'tl-tell-h', allTold
          ? '蓋章！你把這段歷史說成故事了'
          : '換你當老師，說說看為什麼'),
        el('p', 'tl-tell-p', allTold
          ? '找一位家人，不看畫面，從第一件事說到最後一件事。'
          : '每一題先用自己的話大聲說，說完再打開，和船長的說法比一比。')
      );

      var ul = el('ul', 'tl-joints');
      joints.forEach(function (k) {
        var li = el('li', 'tl-joint');
        li.append(el('p', 'tl-joint-q',
          '先有「' + set.events[k].title + '」，後來才有「' +
          set.events[k + 1].title + '」，為什麼？'));

        if (opened[k] || g.told.indexOf(k) >= 0) {
          var why = el('p', 'tl-why');
          why.innerHTML = '<b>船長的說法</b>' + esc(set.links[k].why);
          li.append(why);
        } else {
          var b = el('button', 'tl-tell-btn', '我說完了，比一比');
          b.type = 'button';
          b.addEventListener('click', function () {
            opened[k] = true;
            if (g.told.indexOf(k) < 0) {
              g.told.push(k);
              if (g.told.length >= joints.length && g.stamps.indexOf(g.level) < 0) {
                g.stamps.push(g.level);
              }
              save();
            }
            drawAll();
          });
          li.append(b);
        }
        ul.append(li);
      });
      box.append(ul);

      var row = el('div', 'tl-acts');
      var next = (g.level + 1) % set.levels.length;
      var go = el('button', 'tl-go', g.level < set.levels.length - 1
        ? '前往「' + set.levels[next].name + '」'
        : '回到「' + set.levels[0].name + '」');
      go.type = 'button';
      go.addEventListener('click', function () { start(next); });

      var again = el('button', 'tl-soft',
        set.levels[g.level].from < 0 ? '🔀 再抽七張' : '🔀 再玩一次');
      again.type = 'button';
      again.addEventListener('click', function () { start(g.level); });

      row.append(go, again);
      box.append(row);
      return box;
    }

    /* ── 全部重畫 ── */
    function drawAll() {
      var lv = set.levels[g.level];
      head.textContent = lv.ask;
      how.textContent = g.solved
        ? '順序接起來了！'
        : '拖拉卡片，把先發生的放上面，後發生的放下面。也可以用卡片右邊的箭頭。';

      drawLevels();
      drawList();
      drawMap();

      acts.replaceChildren();
      if (!g.solved) {
        var btn = el('button', 'tl-go', '排好了，看看說不說得通');
        btn.type = 'button';
        btn.addEventListener('click', check);
        var shuffle = el('button', 'tl-soft', '🔀 重新洗牌');
        shuffle.type = 'button';
        shuffle.addEventListener('click', function () { start(g.level); });
        acts.append(btn, shuffle);
      }

      panel.replaceChildren();
      if (ask && !g.solved) {
        var a = drawAsk();
        if (a) panel.append(a);
      }
      if (g.solved) panel.append(drawTell());
    }

    drawAll();
    wrap._cleanup = function () { clearTimeout(tripTimer); };
    return wrap;
  }

  /* ══════════════ 進入點 ══════════════ */

  function enter() {
    var set = setOf();
    if (!set) {
      var miss = el('div', 'tl-wrap');
      miss.append(el('h1', 'tl-h1', '這一區還沒做好'));
      miss.append(el('p', 'tl-empty', '事件資料還沒載進來，等一下再試一次。'));
      window.Shell.show({ title: '臺灣時光排排看', styles: '', node: miss });
      return;
    }
    var node = gameView(set);
    window.Shell.show({
      title: set.title,
      styles: '',
      node: node,
      cleanup: node._cleanup,
    });
  }

  window.Views = window.Views || {};
  window.Views.timeline = enter;

})();
