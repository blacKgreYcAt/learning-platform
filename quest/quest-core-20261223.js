/* 闖關站主程式（2026-12-23 從 quest/index.html 抽出來）
 *
 * 內容跟原本的 inline script 一模一樣，只多包一層 window.QUEST_INIT。
 * 為什麼要抽：整站變成單一 app 之後，闖關站要能在殼裡被掛上去，
 * 而 inline script 在頁面載入時就跑掉了，殼還沒把畫面放進 DOM。
 *
 * 它認的是 #view / #crumb / #foot / #btn-back 這幾個 id，所以殼重建畫面時
 * 要用同樣的 id —— 這樣主程式一行都不用改。
 *
 * quest/index.html 還留著，自己呼叫一次 QUEST_INIT()；
 * 等殼裡的闖關站確定穩了再刪。
 */
'use strict';

window.QUEST_INIT = function () {
  'use strict';

  var BANKS = window.QUEST_BANKS || {};
  var view = document.getElementById('view');
  var crumb = document.getElementById('crumb');
  var foot = document.getElementById('foot');
  var backBtn = document.getElementById('btn-back');

  var GRADES = [3, 4, 5, 6];
  var VERSIONS = [['kang', '康軒版'], ['nani', '南一版'], ['han', '翰林版']];
  var TERMS = [['上', '上學期'], ['下', '下學期']];
  var RANGES = [['mid', '期中考範圍'], ['final', '期末考範圍'], ['all', '全冊']];

  /* ── 存檔 ──
     進度、錯題、設定都只存在這台瀏覽器。無痕視窗或清掉網站資料就會是空的，
     所以每一次讀寫都包 try：拿不到就當成沒有，不能讓它整頁壞掉。 */
  var KEY = 'quest-20261105';
  function load() {
    try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; }
    catch (e) { return {}; }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch (e) {} }
  var DB = load();

  /* ── 年級／版本／學期：改讀全站共用的那一份（2026-11-06）──
     原本這三個欄位只存在 DB.setup 裡，首頁有自己的一份，兩邊各記各的，
     所以在首頁選了五上、進來這裡可能還停在四下。
     現在這三個以 study-setup 為準（網址參數 > 共用設定 > 預設），
     range（要準備哪次考試）仍然是闖關站自己的事，留在 DB。 */
  DB.setup = DB.setup || { range: 'all' };
  (function () {
    var shared = window.StudySetup.resolve();
    DB.setup.grade = shared.grade;
    DB.setup.version = shared.version;
    DB.setup.term = window.StudySetup.termCh(shared.term);
    if (['mid', 'final', 'all'].indexOf(DB.setup.range) < 0) DB.setup.range = 'all';
  })();

  /** 設定精靈改了年級／版本／學期之後，寫回共用設定，首頁才會跟著變 */
  function syncShared() {
    window.StudySetup.write({
      grade: DB.setup.grade,
      term: window.StudySetup.termNum(DB.setup.term),
      version: DB.setup.version,
    });
  }
  DB.best = DB.best || {};     // 課 -> {score,total}
  DB.wrong = DB.wrong || [];   // 錯題本

  /* Fisher-Yates。不要用 sort(()=>Math.random()-.5)，那個有偏差。 */
  function shuffle(a) {
    var r = a.slice();
    for (var i = r.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = r[i]; r[i] = r[j]; r[j] = t;
    }
    return r;
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ── 依設定挑題庫 ──
     同一個年級學期可能有好幾個版本的檔。先找完全符合版本的；
     找不到就退回 version:'any'（不分版本的舊題庫），總比空白好。 */
  function banksFor(s) {
    var all = Object.keys(BANKS).map(function (k) { return BANKS[k]; });
    var hit = all.filter(function (b) { return b.grade === s.grade && b.term === s.term; });
    var bySubject = {};
    hit.forEach(function (b) {
      var cur = bySubject[b.subjectKey];
      if (!cur || (cur.version === 'any' && b.version === s.version)) bySubject[b.subjectKey] = b;
    });
    return Object.keys(bySubject).map(function (k) { return bySubject[k]; });
  }
  function bankId(b) { return b.subjectKey + '-' + b.grade + (b.term === '上' ? 'a' : 'b') + '-' + b.version; }
  function unitsInRange(b, range) {
    if (range === 'all') return b.units;
    var u = b.units.filter(function (x) { return x.exam === range; });
    return u.length ? u : b.units;   // 該範圍沒標註就全給，不要給空白
  }
  function lKey(b, uNo, i) { return bankId(b) + '/' + uNo + '/' + i; }

  function statsOf(b, range) {
    var us = unitsInRange(b, range), total = 0, done = 0, qs = 0;
    us.forEach(function (u) {
      u.lessons.forEach(function (l, i) {
        total++; qs += l.quiz.length;
        if (DB.best[lKey(b, u.no, i)]) done++;
      });
    });
    return { total: total, done: done, questions: qs, units: us.length };
  }

  function setFoot(t) { foot.textContent = t; }
  function top() { window.scrollTo(0, 0); }

  /* ═══ 設定精靈 ═══ */
  function renderSetup() {
    backBtn.hidden = true;
    crumb.textContent = '';
    var s = DB.setup;
    function chips(name, list, cur) {
      return list.map(function (o) {
        var v = Array.isArray(o) ? o[0] : o, t = Array.isArray(o) ? o[1] : (o + '年級');
        return '<button class="chip' + (v == cur ? ' on' : '') + '" data-set="' + name + '" data-v="' + v + '">' + t + '</button>';
      }).join('');
    }
    view.innerHTML =
      '<h1>🧭 課程<span>闖關站</span></h1>' +
      '<p class="lede">先設定一次：年級、課本版本、學期、要準備的考試。設定會記住，下次進來直接用。</p>' +
      '<div class="setup">' +
        '<div class="step"><div class="step-t">1. 幾年級？</div><div class="chips">' + chips('grade', GRADES, s.grade) + '</div></div>' +
        '<div class="step"><div class="step-t">2. 哪個版本的課本？<small>課本封面或聯絡簿上會寫</small></div><div class="chips">' + chips('version', VERSIONS, s.version) + '</div></div>' +
        '<div class="step"><div class="step-t">3. 上學期還是下學期？</div><div class="chips">' + chips('term', TERMS, s.term) + '</div></div>' +
        '<div class="step"><div class="step-t">4. 要準備哪一次考試？<small>進去之後隨時可以改</small></div><div class="chips">' + chips('range', RANGES, s.range) + '</div></div>' +
        '<button class="btn" id="btn-go">出發去闖關 ▶</button>' +
      '</div>';

    view.querySelectorAll('[data-set]').forEach(function (el) {
      el.addEventListener('click', function () {
        var v = el.dataset.v;
        DB.setup[el.dataset.set] = (el.dataset.set === 'grade') ? +v : v;
        save(); syncShared(); renderSetup();
      });
    });
    document.getElementById('btn-go').addEventListener('click', renderSubjects);
    setFoot('單元名稱照課本目錄，題目是自己出的。進度只存在這台瀏覽器裡。');
  }

  /* ═══ 選科目 ═══ */
  function renderSubjects() {
    var s = DB.setup;
    backBtn.hidden = false;
    backBtn.onclick = renderSetup;
    crumb.innerHTML = '<b>' + s.grade + '年級' + s.term + '學期</b>　' +
      (VERSIONS.filter(function (v) { return v[0] === s.version; })[0] || ['', ''])[1];

    var list = banksFor(s);
    var html = '<h1>選一科<span>開始</span></h1>' +
      '<p class="lede">' + s.grade + ' 年級' + s.term + '學期・範圍：' +
      (RANGES.filter(function (r) { return r[0] === s.range; })[0] || ['', '全冊'])[1] + '</p>';

    if (!list.length) {
      html += '<div class="quiz"><div class="q-text">這個年級學期還沒有題庫</div>' +
        '<p class="empty">目前已經做好的是：<br>' +
        Object.keys(BANKS).map(function (k) {
          var b = BANKS[k];
          return '・' + b.grade + '年級' + b.term + '學期　' + b.subject +
                 '（' + b.versionName + '，' + b.units.length + ' 單元）';
        }).join('<br>') +
        '<br><br>回上一步換一個年級或學期試試。</p></div>';
    } else {
      html += '<div class="grid">';
      list.forEach(function (b) {
        var st = statsOf(b, s.range);
        html += '<button class="card' + (st.done === st.total && st.total ? ' done' : '') + '" data-b="' + bankId(b) + '">' +
          '<div class="card-ico">' + b.icon + '</div>' +
          '<div class="card-name">' + esc(b.subject) + '</div>' +
          '<div class="card-sub">' + esc(unitsInRange(b, s.range).map(function (u) { return u.name; }).join('・')) + '</div>' +
          '<div class="card-meta">' + st.units + ' 單元 ' + st.total + ' 課 ' + st.questions + ' 題　完成 ' + st.done + '/' + st.total + '</div>' +
          '</button>';
      });
      html += '</div>';
      if (list.some(function (b) { return b.version === 'any'; })) {
        html += '<p class="foot">沒有標出版本的題庫不綁特定課本：四下那兩科是從舊的 App 搬過來的，國語則是按語文能力分的 —— 內容都能用，只是單元編排沒有對齊某一家課本。</p>';
      }
    }
    view.innerHTML = html;
    view.querySelectorAll('[data-b]').forEach(function (el) {
      el.addEventListener('click', function () { renderUnits(el.dataset.b); });
    });
    setFoot('');
    top();
  }

  function findBank(id) {
    var all = Object.keys(BANKS).map(function (k) { return BANKS[k]; });
    return all.filter(function (b) { return bankId(b) === id; })[0];
  }

  /* ═══ 單元與課 ═══ */
  function renderUnits(id) {
    var b = findBank(id), s = DB.setup;
    backBtn.hidden = false;
    backBtn.onclick = renderSubjects;
    crumb.innerHTML = '<b>' + esc(b.subject) + '</b>　' + b.grade + '年級' + b.term + '學期・' + esc(b.versionName);

    var st = statsOf(b, s.range);
    var html = '<h1>' + b.icon + ' ' + esc(b.title || b.subject) + '</h1>' +
      '<div class="chips" style="margin:.2rem 0 1.2rem">' +
      RANGES.map(function (r) {
        return '<button class="chip sm' + (r[0] === s.range ? ' on' : '') + '" data-range="' + r[0] + '">' + r[1] + '</button>';
      }).join('') + '</div>' +
      '<div class="prog"><div class="prog-row"><span>已完成 <b>' + st.done + '</b> / ' + st.total + ' 課</span><span>' + st.questions + ' 題</span></div>' +
      '<div class="prog-bg"><div class="prog-fill" style="width:' + (st.total ? st.done / st.total * 100 : 0) + '%"></div></div></div>';

    unitsInRange(b, s.range).forEach(function (u) {
      html += '<h2>' + (u.icon || '') + ' 單元 ' + u.no + '　' + esc(u.name) + '</h2><div class="grid">';
      u.lessons.forEach(function (l, i) {
        var best = DB.best[lKey(b, u.no, i)];
        html += '<button class="card' + (best ? ' done' : '') + '" data-u="' + u.no + '" data-l="' + i + '">' +
          (l.icon ? '<div class="card-ico">' + l.icon + '</div>' : '') +
          '<div class="card-name">' + esc(l.name) + '</div>' +
          '<div class="card-sub">' + esc(l.desc || '') + '</div>' +
          '<div class="card-meta">' + (best ? '最佳 ' + best.score + '/' + best.total : l.quiz.length + ' 題・還沒挑戰') + '</div>' +
          '</button>';
      });
      html += '</div>';
    });
    view.innerHTML = html;
    view.querySelectorAll('[data-range]').forEach(function (el) {
      el.addEventListener('click', function () { DB.setup.range = el.dataset.range; save(); renderUnits(id); });
    });
    view.querySelectorAll('[data-u]').forEach(function (el) {
      el.addEventListener('click', function () { startQuiz(id, +el.dataset.u, +el.dataset.l); });
    });
    setFoot('');
    top();
  }

  /* ═══ 闖關 ═══ */
  var run = null;

  function startQuiz(id, uNo, lIdx) {
    var b = findBank(id);
    var u = b.units.filter(function (x) { return x.no === uNo; })[0];
    var l = u.lessons[lIdx];

    run = {
      id: id, b: b, u: u, l: l, uNo: uNo, lIdx: lIdx,
      items: shuffle(l.quiz).map(function (q) {
        // 選項也洗牌，順便把「哪一個是正解」帶著走
        return { q: q, pairs: shuffle(q.choices.map(function (c, i) { return { text: c, ok: i === q.correct }; })) };
      }),
      i: 0, score: 0, wrong: [],
      startedAt: Date.now()      // 2026-11-10：給練習紀錄算花了多久
    };
    backBtn.hidden = false;
    backBtn.onclick = function () { renderUnits(id); };
    crumb.innerHTML = '<b>' + esc(b.subject) + '</b>　' + esc(u.name) + '　' + esc(l.name);
    renderQ();
  }

  /* 答錯的題目要連「他當時是怎麼算的」一起看 —— 只知道答錯，
     改不到他真正卡住的那一步。沒有筆跡的題目會回空字串。 */
  function hwSlot(q, cap) {
    return window.HandwriteView ? window.HandwriteView.slot(q, cap) : '';
  }

  /* 手寫計算區：一次只掛一個，換題先拆掉舊的，不然 canvas 會越疊越多 */
  var hw = null;
  function mountHandwrite(questionText) {
    if (hw) { hw.destroy(); hw = null; }
    if (!window.Handwrite) return;
    /* 只有數學需要寫算式。國語社會自然寫了也沒用，徒增畫面。 */
    if (!run || !run.b || run.b.subject !== '數學') return;
    var quiz = view.querySelector('.quiz');
    var after = view.querySelector('#after');
    if (!quiz) return;
    var slot = document.createElement('div');
    if (after) quiz.insertBefore(slot, after); else quiz.appendChild(slot);
    hw = window.Handwrite({ mount: slot, key: window.Handwrite.keyFor(questionText) });
  }

  function renderQ() {
    var it = run.items[run.i], n = run.items.length;
    view.innerHTML =
      '<div class="prog"><div class="prog-row"><span>第 <b>' + (run.i + 1) + '</b> 題 / ' + n + '</span><span>答對 ' + run.score + '</span></div>' +
      '<div class="prog-bg"><div class="prog-fill" style="width:' + (run.i / n * 100) + '%"></div></div></div>' +
      '<div class="quiz"><div class="q-text">' + esc(it.q.q) + '</div><div class="opts">' +
      it.pairs.map(function (p, i) { return '<button class="opt" data-i="' + i + '">' + esc(p.text) + '</button>'; }).join('') +
      '</div><div id="after"></div></div>';
    view.querySelectorAll('.opt').forEach(function (el) {
      el.addEventListener('click', function () { answer(+el.dataset.i); }, { once: true });
    });
    mountHandwrite(it.q.q);
    top();
  }

  function answer(picked) {
    var it = run.items[run.i], ci = -1;
    it.pairs.forEach(function (p, i) { if (p.ok) ci = i; });

    view.querySelectorAll('.opt').forEach(function (el, i) {
      el.disabled = true;
      if (i === ci) el.classList.add('right');
      else if (i === picked) el.classList.add('wrong');
    });

    var ok = picked === ci;
    if (ok) run.score++;
    else {
      var rec = {
        q: it.q.q, answer: it.pairs[ci].text, explain: it.q.explain,
        where: run.b.subject + '・' + run.u.name + '・' + run.l.name,
        at: Date.now()
      };
      run.wrong.push(rec);
      // 錯題本：同一題只留一筆最新的，不然重練幾次就塞滿重複
      DB.wrong = DB.wrong.filter(function (w) { return w.q !== rec.q; });
      DB.wrong.unshift(rec);
      if (DB.wrong.length > 200) DB.wrong.length = 200;
      save();
    }

    document.getElementById('after').innerHTML =
      '<div class="explain"><b>' + (ok ? '答對了！' : '正解：' + esc(it.pairs[ci].text)) + '</b><br>' + esc(it.q.explain) + '</div>' +
      '<div class="next-row"><button class="btn" id="btn-next">' +
      (run.i + 1 < run.items.length ? '下一題 →' : '看結果 →') + '</button></div>';

    document.getElementById('btn-next').addEventListener('click', function () {
      run.i++;
      if (run.i < run.items.length) renderQ(); else finish();
    });
  }

  function finish() {
    /* 2026-11-10：寫一筆練習紀錄（log-20261110.js）。
       沒載那支外掛就什麼都不做，闖關流程完全不受影響。 */
    if (typeof window.QUEST_LOG === 'function') {
      window.QUEST_LOG({
        kind: 'quest',
        subject: run.b.subject, grade: run.b.grade, term: run.b.term,
        where: run.u.name + '・' + run.l.name,
        n: run.items.length, score: run.score,
        sec: (Date.now() - run.startedAt) / 1000
      });
    }
    var k = lKey(run.b, run.uNo, run.lIdx), best = DB.best[k];
    // 只在更好的時候覆蓋，免得重練手滑把好成績蓋掉
    if (!best || run.score > best.score) {
      DB.best[k] = { score: run.score, total: run.items.length };
      save();
    }
    var pct = Math.round(run.score / run.items.length * 100);
    var word = pct === 100 ? '全對！這一課你會了。'
      : pct >= 80 ? '很好，錯的看一下就補起來了。'
      : pct >= 60 ? '及格，下面錯的再讀一次。'
      : '先把下面錯的看懂，再挑戰一次。';

    var html = '<div class="quiz" style="text-align:center">' +
      '<div class="score">' + run.score + '<small> / ' + run.items.length + '</small></div>' +
      '<p style="margin-top:.7rem;color:var(--dim)">' + esc(word) + '</p>' +
      '<div class="next-row" style="justify-content:center">' +
      '<button class="btn ghost" id="b-again">再挑戰一次</button>' +
      '<button class="btn" id="b-units">回單元列表</button></div></div>';

    if (run.wrong.length) {
      html += '<h2>錯題複習（' + run.wrong.length + '）</h2><div class="review">' +
        run.wrong.map(function (w) {
          return '<div class="ri"><div class="ri-q">' + esc(w.q) + '</div>' +
            '<div class="ri-a">正解：' + esc(w.answer) + '</div><div>' + esc(w.explain) + '</div>' +
            hwSlot(w.q, '你剛才是這樣算的') + '</div>';
        }).join('') + '</div>';
    }
    view.innerHTML = html;
    if (window.HandwriteView) window.HandwriteView.fill(view);
    document.getElementById('b-again').addEventListener('click', function () { startQuiz(run.id, run.uNo, run.lIdx); });
    document.getElementById('b-units').addEventListener('click', function () { renderUnits(run.id); });
    top();
  }

  /* ═══ 錯題本 ═══ */
  function renderWrong() {
    backBtn.hidden = false;
    backBtn.onclick = renderSubjects;
    crumb.textContent = '';
    var html = '<h1>📕 錯<span>題本</span></h1>';
    if (!DB.wrong.length) {
      html += '<p class="lede">還沒有錯題。去闖幾關之後，答錯的題目會自動收進這裡。</p>';
    } else {
      html += '<p class="lede">收錄最近答錯的 ' + DB.wrong.length + ' 題，同一題只留最新一次。</p>' +
        '<div class="review">' + DB.wrong.map(function (w) {
          return '<div class="ri"><div class="ri-q">' + esc(w.q) + '</div>' +
            '<div class="ri-a">正解：' + esc(w.answer) + '</div><div>' + esc(w.explain) + '</div>' +
            '<div class="ri-where">' + esc(w.where) + '</div>' +
            hwSlot(w.q, '他當時是這樣算的') + '</div>';
        }).join('') + '</div>' +
        '<div class="next-row" style="justify-content:flex-start"><button class="btn ghost" id="b-clear">清空錯題本</button></div>';
    }
    view.innerHTML = html;
    if (window.HandwriteView) window.HandwriteView.fill(view);
    var c = document.getElementById('b-clear');
    if (c) c.addEventListener('click', function () {
      if (confirm('確定要清空錯題本嗎？清掉就救不回來了。')) { DB.wrong = []; save(); renderWrong(); }
    });
    setFoot('');
    top();
  }

  document.getElementById('btn-wrong').addEventListener('click', renderWrong);
  document.getElementById('btn-setup').addEventListener('click', renderSetup);

  /* ── 給外掛模組用的介面（2026-11-06）──
     月考測驗卷（exam-20261106.js）要用到題庫、存檔和這裡的幾個小工具。
     與其把它整段塞進這個檔案，不如開一道窄門讓它自己是一個檔。
     只導出「讀資料」和「畫面交還」會用到的東西，不導出內部的 render* 流程。 */
  window.QUEST = {
    BANKS: BANKS,
    DB: DB,
    save: save,
    shuffle: shuffle,
    esc: esc,
    view: view,
    crumb: crumb,
    backBtn: backBtn,
    setFoot: setFoot,
    top: top,
    banksFor: banksFor,
    bankId: bankId,
    unitsInRange: unitsInRange,
    RANGES: RANGES,
    /** 回到科目列表 —— 測驗卷結束後要能交還畫面 */
    home: function () { renderSubjects(); },
    /** 寫進錯題本，格式跟闖關模式一致（同一題只留最新一筆） */
    addWrong: function (rec) {
      DB.wrong = DB.wrong.filter(function (w) { return w.q !== rec.q; });
      DB.wrong.unshift(rec);
      if (DB.wrong.length > 200) DB.wrong.length = 200;
      save();
    }
  };
  if (typeof window.QUEST_EXAM_INIT === 'function') window.QUEST_EXAM_INIT();

  /* ── 起手 ── */
  if (!Object.keys(BANKS).length) {
    view.innerHTML = '<div class="quiz"><div class="q-text">題庫沒載入</div>' +
      '<p class="empty">data/ 底下的檔沒讀到。如果是用 file:// 直接開檔，請改用本機伺服器，或從首頁進來。</p></div>';
  } else {
    renderSubjects();
  }
};
