/* 學霸星球 — 因果鏈闖關（原生，2026-12-24）
 *
 *   #/chain        挑一條鏈
 *   #/chain/<id>   玩那一條
 *
 * 為什麼要有這個畫面：
 * 闖關站的三選一本質上是在測「記不記得」。這裡每一步只問一件事 ——
 * 「然後呢？」 答對了會告訴你為什麼會接到這一格。整條走完再要求
 * 用一句話收攏，而且那句話也要自己選。
 * 忘了中間一格，可以從前後推回來，這是死背做不到的。
 *
 * 答錯不中斷。社會科的因果本來就要走過才看得懂，
 * 走到一半被踢出去只會讓人不想再玩；錯了就把正確的那一步補上去、
 * 連擊歸零，鏈繼續往下走。
 *
 * 樣式用 .cg- 前綴，全域載入，不走 Shell.useStyles()。
 * 那套機制是給舊元件的通用 class 名稱（.card/.btn/.quiz）擋衝突用的，
 * 新寫的東西有自己的前綴就不需要。
 */
'use strict';

(function () {

  var KEY = 'chain-20261224';
  var BASE = 100;          /* 每一步的基本分 */
  var COMBO_CAP = 3;       /* 連擊倍率上限 */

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

  /* Fisher-Yates，跟闖關站用同一套。不要用 sort(()=>Math.random()-.5)。 */
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function readAll() {
    try { return JSON.parse(localStorage.getItem(KEY)) || {}; }
    catch (e) { return {}; }
  }

  function saveResult(id, score, full) {
    var all = readAll();
    var rec = all[id] || { best: 0, plays: 0, done: false };
    rec.plays += 1;
    if (score > rec.best) rec.best = score;
    if (full) rec.done = true;
    all[id] = rec;
    try { localStorage.setItem(KEY, JSON.stringify(all)); } catch (e) {}
    return rec;
  }

  /* 只拿目前年級／學期的鏈。設定沒讀到就全部顯示，
     寧可多給也不要讓畫面變成空的。 */
  function pool() {
    var all = window.CHAINS || [];
    var s = window.StudySetup && window.StudySetup.read ? window.StudySetup.read() : null;
    if (!s) return all;
    var term = (s.term === 2 || s.term === '下') ? '下' : '上';
    var hit = all.filter(function (c) {
      return Number(c.grade) === Number(s.grade) && c.term === term;
    });
    return hit.length ? hit : all;
  }

  function maxScore(c) {
    /* 每一步加上最後的收攏題，全部滿連擊 */
    var n = c.steps.length + 1, total = 0;
    for (var i = 0; i < n; i++) {
      total += Math.round(BASE * Math.min(1 + 0.5 * i, COMBO_CAP));
    }
    return total;
  }

  /* ══════════════ 第一層：挑一條鏈 ══════════════ */

  function listView() {
    var wrap = el('div', 'cg-wrap');

    wrap.append(el('h1', 'cg-h1', '🔗 因果鏈'));
    var lede = el('p', 'cg-lede');
    lede.textContent = '知識不是一堆名詞，是一串「所以」。每一步只問你一件事：然後呢？';
    wrap.append(lede);

    var list = pool();
    if (!list.length) {
      wrap.append(el('p', 'cg-empty', '這個年級學期還沒有因果鏈。'));
      return wrap;
    }

    var saved = readAll();

    /* 先照科目分組，科目裡面再照單元分；順序都照資料檔出現的順序。
       只有一個科目的時候不印科目標題 —— 那是多餘的一層。 */
    var subjects = [], bySubject = {};
    list.forEach(function (c) {
      var s = c.subject || '其他';
      if (!bySubject[s]) { bySubject[s] = { order: [], groups: {} }; subjects.push(s); }
      var g = bySubject[s];
      if (!g.groups[c.unit]) { g.groups[c.unit] = []; g.order.push(c.unit); }
      g.groups[c.unit].push(c);
    });
    var manySubjects = subjects.length > 1;

    subjects.forEach(function (subject) {
      if (manySubjects) {
        var n = bySubject[subject].order.reduce(function (a, u) {
          return a + bySubject[subject].groups[u].length;
        }, 0);
        var head = el('h2', 'cg-subject');
        head.innerHTML = esc(subject) + '<span class="cg-subject-n">' + n + ' 條</span>';
        wrap.append(head);
      }
      renderUnits(bySubject[subject], manySubjects);
    });

    function renderUnits(g, nested) {
      g.order.forEach(function (unit) {
      wrap.append(el('h3', 'cg-unit' + (nested ? ' is-sub' : ''), unit));
      var grid = el('div', 'cg-grid');
      g.groups[unit].forEach(function (c) {
        var rec = saved[c.id];
        var card = el('button', 'cg-card' + (rec && rec.done ? ' is-done' : ''));
        card.type = 'button';
        card.dataset.id = c.id;
        card.innerHTML =
          '<span class="cg-card-icon">' + esc(c.icon || '🔗') + '</span>' +
          '<span class="cg-card-body">' +
            '<span class="cg-card-title">' + esc(c.title) + '</span>' +
            '<span class="cg-card-meta">' + c.steps.length + ' 步　' +
              (rec && rec.plays
                ? '最佳 ' + rec.best + ' / ' + maxScore(c) + ' 分'
                : '還沒玩過') +
            '</span>' +
          '</span>' +
          (rec && rec.done ? '<span class="cg-card-tick">✔</span>' : '');
        grid.append(card);
      });
      wrap.append(grid);
      });
    }

    wrap.addEventListener('click', function (ev) {
      var card = ev.target.closest('.cg-card[data-id]');
      if (card) window.Router.go('/chain/' + card.dataset.id);
    });

    return wrap;
  }

  /* ══════════════ 第二層：玩一條鏈 ══════════════ */

  function playView(chain) {
    var wrap = el('div', 'cg-wrap cg-play');

    var state = {
      idx: 0,            /* 第幾步還沒答 */
      combo: 0,
      score: 0,
      phase: 'step',     /* step → recap → done */
      locked: false,
    };

    var head = el('div', 'cg-head');
    var hud = el('div', 'cg-hud');
    var trail = el('div', 'cg-trail');
    var ask = el('div', 'cg-ask');
    wrap.append(head, hud, trail, ask);

    head.innerHTML =
      '<span class="cg-head-icon">' + esc(chain.icon || '🔗') + '</span>' +
      '<span class="cg-head-text">' +
        '<span class="cg-head-title">' + esc(chain.title) + '</span>' +
        '<span class="cg-head-unit">' + esc(chain.unit) + '</span>' +
      '</span>';

    function paintHud() {
      var total = chain.steps.length + 1;
      var at = Math.min(state.idx + 1, total);
      hud.innerHTML =
        '<span class="cg-hud-step">第 ' + at + ' / ' + total + ' 步</span>' +
        '<span class="cg-hud-combo' + (state.combo > 1 ? ' is-hot' : '') + '">連擊 ×' +
          (Math.min(1 + 0.5 * state.combo, COMBO_CAP)).toFixed(1).replace(/\.0$/, '') + '</span>' +
        '<span class="cg-hud-score">' + state.score + ' 分</span>';
    }

    /* 已經走過的鏈。只畫結果，不重複畫問句。 */
    function addNode(text, why, bad) {
      if (trail.children.length) trail.append(el('div', 'cg-arrow', '↓'));
      var node = el('div', 'cg-node' + (bad ? ' is-fixed' : ''));
      node.append(el('div', 'cg-node-text', text));
      if (why) {
        var w = el('div', 'cg-node-why');
        w.innerHTML = '<b>為什麼接到這裡：</b>' + esc(why);
        node.append(w);
      }
      if (bad) node.append(el('div', 'cg-node-tag', '這一步剛剛選錯了'));
      trail.append(node);
      node.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    function gain() {
      var mult = Math.min(1 + 0.5 * state.combo, COMBO_CAP);
      var got = Math.round(BASE * mult);
      state.score += got;
      state.combo += 1;
      return got;
    }

    /* ── 出一題 ────────────────────────────── */
    function askStep() {
      var step = chain.steps[state.idx];
      ask.innerHTML = '';
      ask.append(el('p', 'cg-q', state.idx === 0 ? '然後呢？' : '然後呢？接下來會變成什麼？'));

      var opts = shuffle([{ t: step.text, ok: true }]
        .concat(step.wrong.map(function (w) { return { t: w, ok: false }; })));

      var box = el('div', 'cg-opts');
      opts.forEach(function (o) {
        var b = el('button', 'cg-opt', o.t);
        b.type = 'button';
        b.addEventListener('click', function () { pick(b, o, step); });
        box.append(b);
      });
      ask.append(box);
      paintHud();
    }

    function pick(btn, opt, step) {
      if (state.locked) return;
      state.locked = true;

      var buttons = ask.querySelectorAll('.cg-opt');
      for (var i = 0; i < buttons.length; i++) {
        buttons[i].disabled = true;
        if (buttons[i].textContent === step.text) buttons[i].classList.add('is-right');
      }

      var note = el('div', 'cg-note');
      if (opt.ok) {
        var got = gain();
        btn.classList.add('is-picked');
        note.classList.add('is-good');
        note.textContent = '答對了，＋' + got + ' 分';
      } else {
        state.combo = 0;
        btn.classList.add('is-wrong');
        note.classList.add('is-bad');
        note.textContent = '不是這一個。正確的那一步已經補進鏈裡了，看一下為什麼。';
      }
      ask.append(note);

      var go = el('button', 'cg-next', '接下去 →');
      go.type = 'button';
      go.addEventListener('click', function () {
        addNode(step.text, step.why, !opt.ok);
        state.idx += 1;
        state.locked = false;
        if (state.idx < chain.steps.length) askStep();
        else askRecap();
      });
      ask.append(go);
      go.focus();
      paintHud();
    }

    /* ── 收攏題：整條鏈在講什麼 ────────────── */
    function askRecap() {
      state.phase = 'recap';
      ask.innerHTML = '';
      ask.append(el('p', 'cg-q', '整條鏈走完了。下面哪一句，才是這條鏈真正在講的事？'));

      var r = chain.recap;
      var opts = shuffle([{ t: r.text, ok: true }]
        .concat(r.wrong.map(function (w) { return { t: w, ok: false }; })));

      var box = el('div', 'cg-opts');
      opts.forEach(function (o) {
        var b = el('button', 'cg-opt cg-opt--long', o.t);
        b.type = 'button';
        b.addEventListener('click', function () { pickRecap(b, o); });
        box.append(b);
      });
      ask.append(box);
      paintHud();
    }

    function pickRecap(btn, opt) {
      if (state.locked) return;
      state.locked = true;

      var buttons = ask.querySelectorAll('.cg-opt');
      for (var i = 0; i < buttons.length; i++) {
        buttons[i].disabled = true;
        if (buttons[i].textContent === chain.recap.text) buttons[i].classList.add('is-right');
      }
      var note = el('div', 'cg-note');
      if (opt.ok) {
        var got = gain();
        btn.classList.add('is-picked');
        note.classList.add('is-good');
        note.textContent = '就是這句，＋' + got + ' 分';
      } else {
        state.combo = 0;
        btn.classList.add('is-wrong');
        note.classList.add('is-bad');
        note.textContent = '再看一次整條鏈，正確的那句已經標出來了。';
      }
      ask.append(note);

      var go = el('button', 'cg-next', '看結果 →');
      go.type = 'button';
      go.addEventListener('click', finish);
      ask.append(go);
      go.focus();
      paintHud();
    }

    /* ── 結果 ──────────────────────────────── */
    function finish() {
      state.phase = 'done';
      var max = maxScore(chain);
      var pct = Math.round(state.score / max * 100);
      var rec = saveResult(chain.id, state.score, true);

      if (window.QUEST_LOG) {
        window.QUEST_LOG({
          kind: 'chain',
          subject: chain.subject,
          grade: chain.grade,
          term: chain.term,
          where: '因果鏈・' + chain.title,
          n: chain.steps.length + 1,
          score: pct,
          done: true,
        });
      }

      ask.innerHTML = '';
      var done = el('div', 'cg-done');
      done.innerHTML =
        '<div class="cg-done-score">' + state.score + ' <span>/ ' + max + ' 分</span></div>' +
        '<div class="cg-done-sub">' +
          (pct === 100 ? '全對，而且連擊沒斷過。'
           : pct >= 70 ? '不錯。錯的那幾步再看一次「為什麼」就好。'
           : '這條鏈再走一次，第二次會順很多。') +
        '</div>' +
        '<div class="cg-done-recap"><b>一句話記住：</b>' + esc(chain.recap.text) + '</div>' +
        '<div class="cg-done-best">這條鏈的最佳成績：' + rec.best + ' 分（玩過 ' + rec.plays + ' 次）</div>';

      var again = el('button', 'cg-next', '再走一次');
      again.type = 'button';
      again.addEventListener('click', function () { window.Views.chain({ id: chain.id }, null, true); });

      var back = el('button', 'cg-next cg-next--ghost', '換一條');
      back.type = 'button';
      back.addEventListener('click', function () { window.Router.go('/chain'); });

      var row = el('div', 'cg-done-btns');
      row.append(again, back);
      done.append(row);
      ask.append(done);
      paintHud();
    }

    addNode(chain.start, '', false);
    askStep();
    return wrap;
  }

  /* ══════════════ 進場 ══════════════ */

  function enter(params, ctx, force) {
    var id = params && params.id;
    var chain = id && (window.CHAINS || []).filter(function (c) { return c.id === id; })[0];

    if (id && !chain) {
      var miss = el('div', 'cg-wrap');
      miss.append(el('h1', 'cg-h1', '找不到這一條'));
      window.Shell.show({ title: '因果鏈', styles: '', node: miss });
      return;
    }

    window.Shell.show({
      title: chain ? chain.title : '因果鏈',
      styles: '',
      node: chain ? playView(chain) : listView(),
    });

    /* force 是「再走一次」用的。路由沒變，Shell.show 已經重畫過了，
       這裡不需要再做事 —— 留著參數是為了讓呼叫端讀起來清楚。 */
    void force;
  }

  window.Views = window.Views || {};
  window.Views.chain = enter;

})();
