/* 學霸星球 — 篇章排序（原生，2026-12-25）
 *
 *   #/order        挑一篇
 *   #/order/<id>   排那一篇
 *
 * 為什麼要有這個畫面：
 * 國語的題庫考字詞、成語、修辭 —— 那些背得起來。但「一段文章為什麼
 * 這樣排」背不起來。它靠的是看得見的把手：關聯詞、時間詞、指示詞。
 *
 * 所以這裡的設計重點是「不要讓他用試的」：
 *   · 排錯不直接標出哪一格錯，只說「第幾格之前就接不上了」加一句提示。
 *     如果每次都標出全部錯誤，暴力重試就會變成最快的解法，那就白做了。
 *   · 提示要花分數，而且一次只開一格。
 *   · 排對之後逐句攤開「它為什麼只能在這裡」，這才是真正要留下的東西。
 *
 * 點擊而不是拖曳：iPad 上拖曳容易誤觸，而且拖放對一個十歲的孩子來說
 * 手要很穩。點一下送上去、再點一下收回來，手機和 Pencil 都好按。
 *
 * 樣式用 .po- 前綴，全域載入，不走 Shell.useStyles()。
 * 那套機制是給舊元件的通用 class 名稱擋衝突用的，新寫的有前綴就不需要。
 */
'use strict';

(function () {

  var KEY = 'order-20261225';
  var PER = 100;        /* 每一句的基本分 */
  var WRONG_COST = 50;  /* 檢查錯一次扣的分 */
  var HINT_COST = 40;   /* 開一格提示扣的分 */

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

  /* Fisher-Yates。不要用 sort(()=>Math.random()-.5)，那個分布是歪的。 */
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  /* 洗到跟原順序不一樣為止 —— 一開始就排好了會很掃興。
     只有一句的時候不可能洗開，所以設上限避免無窮迴圈。 */
  function shuffleHard(n) {
    var idx = [];
    for (var i = 0; i < n; i++) idx.push(i);
    if (n < 2) return idx;
    for (var tries = 0; tries < 20; tries++) {
      var out = shuffle(idx);
      var same = out.every(function (v, i) { return v === i; });
      if (!same) return out;
    }
    return idx.slice().reverse();
  }

  function readAll() {
    try { return JSON.parse(localStorage.getItem(KEY)) || {}; }
    catch (e) { return {}; }
  }

  function saveResult(id, score, max) {
    var all = readAll();
    var rec = all[id] || { best: 0, plays: 0, done: false, clean: false };
    rec.plays += 1;
    if (score > rec.best) rec.best = score;
    rec.done = true;
    if (score >= max) rec.clean = true;   /* 一次就排對、沒用提示 */
    all[id] = rec;
    try { localStorage.setItem(KEY, JSON.stringify(all)); } catch (e) {}
    return rec;
  }

  /* 只拿目前年級／學期的。設定讀不到就全部顯示 ——
     寧可多給，也不要讓畫面變成空的。 */
  function pool() {
    var all = window.ORDER_SETS || [];
    var s = window.StudySetup && window.StudySetup.read ? window.StudySetup.read() : null;
    if (!s) return all;
    var term = (s.term === 2 || s.term === '下') ? '下' : '上';
    var hit = all.filter(function (x) {
      return Number(x.grade) === Number(s.grade) && x.term === term;
    });
    return hit.length ? hit : all;
  }

  function maxScore(set) { return set.sentences.length * PER; }

  /* 把線索詞在句子裡標出來。cue 可能是「雖然⋯⋯但是」這種拆開的組合。 */
  function markCue(text, cue) {
    var html = esc(text);
    if (!cue) return html;
    cue.split('⋯⋯').forEach(function (part) {
      if (!part) return;
      var p = esc(part);
      html = html.replace(p, '<b class="po-cue">' + p + '</b>');
    });
    return html;
  }

  /* ══════════════ 第一層：挑一篇 ══════════════ */

  function listView() {
    var wrap = el('div', 'po-wrap');

    wrap.append(el('h1', 'po-h1', '🧩 篇章排序'));
    var lede = el('p', 'po-lede');
    lede.textContent =
      '句子被打散了，把它們排回原來的順序。重點不是排對 —— 是說得出「你怎麼知道它排這裡」。';
    wrap.append(lede);

    var list = pool();
    if (!list.length) {
      wrap.append(el('p', 'po-empty', '這個年級學期還沒有篇章排序。'));
      return wrap;
    }

    var saved = readAll();

    /* 先照科目分組，科目裡面再照線索類型分；順序都照資料檔出現的順序。
       只有一個科目的時候不印科目標題 —— 那是多餘的一層。 */
    var subjects = [], bySubject = {};
    list.forEach(function (s) {
      var sj = s.subject || '其他';
      if (!bySubject[sj]) { bySubject[sj] = { order: [], groups: {} }; subjects.push(sj); }
      var g = bySubject[sj];
      if (!g.groups[s.unit]) { g.groups[s.unit] = []; g.order.push(s.unit); }
      g.groups[s.unit].push(s);
    });
    var manySubjects = subjects.length > 1;

    subjects.forEach(function (subject) {
      var g = bySubject[subject];
      if (manySubjects) {
        var cnt = g.order.reduce(function (a, u) { return a + g.groups[u].length; }, 0);
        var head2 = el('h2', 'po-subject');
        head2.innerHTML = esc(subject) + '<span class="po-subject-n">' + cnt + ' 篇</span>';
        wrap.append(head2);
      }
      renderUnits(g, manySubjects);
    });

    function renderUnits(g, nested) {
      g.order.forEach(function (unit) {
      wrap.append(el('h3', 'po-unit' + (nested ? ' is-sub' : ''), unit));
      var grid = el('div', 'po-grid');
      g.groups[unit].forEach(function (s) {
        var rec = saved[s.id];
        var card = el('button', 'po-card' + (rec && rec.done ? ' is-done' : ''));
        card.type = 'button';
        card.dataset.id = s.id;
        card.innerHTML =
          '<span class="po-card-icon">' + esc(s.icon || '🧩') + '</span>' +
          '<span class="po-card-body">' +
            '<span class="po-card-title">' + esc(s.title) + '</span>' +
            '<span class="po-card-meta">' +
              esc(s.genre) + '　' + s.sentences.length + ' 句　' +
              (rec && rec.plays
                ? '最佳 ' + rec.best + ' / ' + maxScore(s) + ' 分'
                : '還沒排過') +
            '</span>' +
          '</span>' +
          (rec && rec.clean ? '<span class="po-card-tick">★</span>'
            : rec && rec.done ? '<span class="po-card-tick">✔</span>' : '');
        grid.append(card);
      });
      wrap.append(grid);
      });
    }

    var foot = el('p', 'po-foot');
    foot.textContent = '★ 是一次就排對、而且沒有用提示。';
    wrap.append(foot);

    wrap.addEventListener('click', function (ev) {
      var card = ev.target.closest('.po-card[data-id]');
      if (card) window.Router.go('/order/' + card.dataset.id);
    });

    return wrap;
  }

  /* ══════════════ 第二層：排一篇 ══════════════ */

  function playView(set) {
    var n = set.sentences.length;
    var wrap = el('div', 'po-wrap');

    /* slots[i] = 原始索引，或 null。pool 裡是還沒排的原始索引。 */
    var slots = [], bag = shuffleHard(n);
    for (var i = 0; i < n; i++) slots.push(null);

    var score = maxScore(set);
    var hinted = {};     /* 已經開過提示的格子，不重複扣分 */
    var wrongs = 0;
    var solved = false;
    var lastNote = null;

    /* ── 標題 ── */
    var head = el('div', 'po-head');
    head.innerHTML =
      '<span class="po-head-icon">' + esc(set.icon || '🧩') + '</span>' +
      '<span><span class="po-head-title">' + esc(set.title) + '</span>' +
      '<span class="po-head-sub">' + esc(set.genre) + '・' + esc(set.unit) + '</span></span>';
    wrap.append(head);

    /* ── 計分列 ── */
    var hud = el('div', 'po-hud');
    var hudScore = el('span', 'po-hud-score');
    var hudLeft = el('span', 'po-hud-left');
    hud.append(hudLeft, hudScore);
    wrap.append(hud);

    /* ── 排好的格子 ── */
    var slotBox = el('div', 'po-slots');
    wrap.append(slotBox);

    /* ── 還沒排的句子 ── */
    var bagLabel = el('h3', 'po-sub', '還沒排的句子');
    var bagBox = el('div', 'po-bag');
    wrap.append(bagLabel, bagBox);

    /* ── 回饋與按鈕 ── */
    var note = el('p', 'po-note');
    note.hidden = true;
    wrap.append(note);

    var bar = el('div', 'po-bar');
    var btnCheck = el('button', 'po-btn', '看看通不通');
    btnCheck.type = 'button';
    var btnHint = el('button', 'po-btn po-btn--ghost', '給我一點提示（−' + HINT_COST + '）');
    btnHint.type = 'button';
    bar.append(btnCheck, btnHint);
    wrap.append(bar);

    var done = el('div', 'po-done');
    done.hidden = true;
    wrap.append(done);

    function filled() { return slots.every(function (v) { return v !== null; }); }

    function render() {
      /* 格子 */
      slotBox.innerHTML = '';
      slots.forEach(function (si, pos) {
        var row = el('div', 'po-slot' + (si === null ? ' is-empty' : ''));
        row.append(el('span', 'po-slot-no', String(pos + 1)));
        if (si === null) {
          var ph = el('span', 'po-slot-ph', hinted[pos] ? set.sentences[pos].hint : '點下面的句子放進來');
          if (hinted[pos]) ph.classList.add('is-hint');
          row.append(ph);
        } else {
          var b = el('button', 'po-slot-text');
          b.type = 'button';
          b.dataset.take = String(pos);
          b.textContent = set.sentences[si].text;
          row.append(b);
        }
        slotBox.append(row);
      });

      /* 待排區 */
      bagBox.innerHTML = '';
      if (!bag.length) {
        bagBox.append(el('p', 'po-bag-empty', '都排進去了，按「看看通不通」。'));
      }
      bag.forEach(function (si) {
        var b = el('button', 'po-chip');
        b.type = 'button';
        b.dataset.put = String(si);
        b.textContent = set.sentences[si].text;
        bagBox.append(b);
      });

      hudScore.textContent = score + ' 分';
      hudLeft.textContent = bag.length ? '還有 ' + bag.length + ' 句沒排' : '全部排好了';
      btnCheck.disabled = !filled();
      btnHint.disabled = filled();
      btnHint.textContent = filled()
        ? '先拿掉一句才能用提示'
        : '給我一點提示（−' + HINT_COST + '）';
    }

    function say(text, kind) {
      note.hidden = false;
      note.className = 'po-note' + (kind ? ' is-' + kind : '');
      note.textContent = text;
      lastNote = text;
    }

    /* 放一句進第一個空格 */
    function put(si) {
      var pos = slots.indexOf(null);
      if (pos < 0) return;
      slots[pos] = si;
      bag = bag.filter(function (x) { return x !== si; });
      note.hidden = true;
      render();
    }

    /* 從格子裡拿回來 */
    function take(pos) {
      var si = slots[pos];
      if (si === null) return;
      slots[pos] = null;
      /* 把後面的往前擠，不要留洞 —— 中間有洞很難看也很難按 */
      slots = slots.filter(function (v) { return v !== null; });
      while (slots.length < n) slots.push(null);
      bag.push(si);
      note.hidden = true;
      render();
    }

    /* 檢查。只講「到第幾句為止是對的」，不標出全部錯誤 ——
       全標出來的話，暴力重試會變成最快的解法。 */
    function check() {
      if (!filled()) return;
      var firstBad = -1;
      for (var i = 0; i < n; i++) {
        if (slots[i] !== i) { firstBad = i; break; }
      }
      if (firstBad < 0) { finish(); return; }

      wrongs += 1;
      score = Math.max(0, score - WRONG_COST);
      if (firstBad === 0) {
        say('第 1 句就接不上了。先想想：哪一句不需要看前面，自己就讀得懂？（−' + WRONG_COST + ' 分）', 'bad');
      } else {
        say('前 ' + firstBad + ' 句是對的，第 ' + (firstBad + 1) +
            ' 句接不上。提示：' + set.sentences[firstBad].hint + '（−' + WRONG_COST + ' 分）', 'bad');
      }
      render();
    }

    /* 提示：開第一個還沒排好的空格 */
    function hint() {
      if (filled()) return;
      var pos = slots.indexOf(null);
      if (pos < 0) return;
      if (!hinted[pos]) {
        hinted[pos] = true;
        score = Math.max(0, score - HINT_COST);
      }
      say('第 ' + (pos + 1) + ' 格的提示已經打開了，看格子裡那行字。', 'good');
      render();
    }

    /* ── 排對了 ── */
    function finish() {
      solved = true;
      var rec = saveResult(set.id, score, maxScore(set));

      if (window.QUEST_LOG) {
        window.QUEST_LOG({
          kind: 'order',
          subject: set.subject,
          grade: set.grade,
          term: set.term,
          where: '篇章排序・' + set.title,
          n: n,
          score: Math.round(score / maxScore(set) * 100),
          done: true,
        });
      }

      slotBox.hidden = true; bagBox.hidden = true; bagLabel.hidden = true;
      bar.hidden = true; note.hidden = true; hud.hidden = true;

      var html =
        '<p class="po-done-score">' + score + ' / ' + maxScore(set) + ' 分</p>' +
        '<p class="po-done-sub">' +
          (wrongs === 0 && !Object.keys(hinted).length
            ? '一次就排對，而且沒有用提示。'
            : '排錯 ' + wrongs + ' 次、用了 ' + Object.keys(hinted).length + ' 個提示。') +
        '</p>' +
        '<h3 class="po-sub">排好的樣子</h3>' +
        '<p class="po-para">' +
          set.sentences.map(function (s) { return markCue(s.text, s.cue); }).join('') +
        '</p>' +
        '<p class="po-struct"><b>' + esc(set.genre) + '</b>　' + esc(set.structure) + '</p>' +
        '<h3 class="po-sub">每一句為什麼只能在這裡</h3>';

      html += '<ol class="po-why">';
      set.sentences.forEach(function (s) {
        html += '<li><span class="po-why-cue">' +
          (s.cue ? esc(s.cue) : '（沒有線索詞）') + '</span>' +
          '<span class="po-why-text">' + esc(s.why) + '</span></li>';
      });
      html += '</ol>';

      html += '<p class="po-take">' + esc(set.takeaway) + '</p>';
      html += '<p class="po-done-best">最佳成績 ' + rec.best + ' 分・排過 ' + rec.plays + ' 次</p>';
      html += '<div class="po-done-btns">' +
        '<button type="button" class="po-btn" data-again>再排一次</button>' +
        '<button type="button" class="po-btn po-btn--ghost" data-back>換一篇</button>' +
        '</div>';

      done.innerHTML = html;
      done.hidden = false;
      done.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    wrap.addEventListener('click', function (ev) {
      var t = ev.target;
      var put1 = t.closest('[data-put]');
      if (put1) { put(Number(put1.dataset.put)); return; }
      var take1 = t.closest('[data-take]');
      if (take1) { take(Number(take1.dataset.take)); return; }
      if (t.closest('[data-again]')) { enter({ id: set.id }, null, true); return; }
      if (t.closest('[data-back]')) { window.Router.go('/order'); return; }
    });

    btnCheck.addEventListener('click', check);
    btnHint.addEventListener('click', hint);

    void solved; void lastNote;
    render();
    return wrap;
  }

  /* ══════════════ 進入點 ══════════════ */

  function enter(params, ctx, force) {
    var id = params && params.id;
    var set = null;

    if (id) {
      set = (window.ORDER_SETS || []).filter(function (s) { return s.id === id; })[0] || null;
      if (!set) {
        var miss = el('div', 'po-wrap');
        miss.append(el('h1', 'po-h1', '找不到這一篇'));
        var p = el('p', 'po-empty', '可能是網址打錯了，回去挑一篇吧。');
        miss.append(p);
        window.Shell.show({ title: '篇章排序', styles: '', node: miss, home: '#/' });
        return;
      }
    }

    window.Shell.show({
      title: set ? set.title : '篇章排序',
      styles: '',
      node: set ? playView(set) : listView(),
    });

    /* force 是「再排一次」用的。路由沒變，Shell.show 已經重畫過了，
       這裡不需要再做事 —— 留著參數是為了讓呼叫端讀起來清楚。 */
    void force; void ctx;
  }

  window.Views = window.Views || {};
  window.Views.order = enter;

})();
