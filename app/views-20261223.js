/* 學霸星球 — 畫面（2026-12-23）
 *
 * 階段 1 只有兩種畫面：
 *   Views.home()      首頁書架，原生
 *   Views.embed(id)   登記表上 kind 還是 'embed' 的，用同源 iframe 掛進殼裡
 *
 * 之後每把一塊原生化，就在這裡多一個 Views.xxx()，
 * 並且把 registry 那一格的 kind 改成 'native'。殼本身不用動。
 */
'use strict';

(function () {

  var R = window.REGISTRY;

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

  /* 書架登記的是真實路徑（'lesson/index.html?subject=math'）。
     殼走路由，所以這裡翻成 '#/lesson?subject=math'。
     翻不出來的（登記表沒有的）就原樣放行，當一般連結用 —— 寧可多一個
     外連，也不要變成死連結。 */
  function toRoute(href) {
    var id = window.REGISTRY_LOOKUP(href);
    if (!id) return { href: href, external: true };
    var q = String(href).split('?')[1] || '';
    return { href: '#/' + id + (q ? '?' + q : ''), external: false };
  }

  /* ══════════════ 首頁 ══════════════ */
  function home() {
    var S = window.SHELF;
    var setup = window.StudySetup.resolve();
    var root = el('div', 'home');

    function save() { window.StudySetup.write(setup); window.Shell.refreshChip(); }
    function keyOf() { return setup.grade + '-' + setup.term; }

    /* ── 標題 ── */
    var head = el('section', 'home-head');
    head.innerHTML =
      '<h1>今天要學<em>哪一科</em>？</h1>' +
      '<p>先選年級，下面就只會出現這個年級念得到的東西。每一科都是先看教學，再進題庫。</p>';
    root.append(head);

    /* ── 年級 / 學期 / 課本 ── */
    var picker = el('section', 'picker');
    picker.setAttribute('aria-label', '選擇年級與學期');
    var pGrade = el('div', 'picker-row'), pTerm = el('div', 'picker-row'),
        pVer = el('div', 'picker-row');
    [['年級', pGrade], ['學期', pTerm], ['課本', pVer]].forEach(function (p) {
      var row = el('div', 'picker-row');
      row.append(el('span', 'picker-label', p[0]));
      p[1].style.gap = '8px';
      row.append(p[1]);
      picker.append(row);
    });
    root.append(picker);

    function chip(label, on, dim, onclick, small) {
      var b = el('button', 'chip' + (small ? ' sm' : '') + (on ? ' on' : '') +
                           (dim ? ' is-empty' : ''), label);
      b.type = 'button';
      b.onclick = onclick;
      return b;
    }

    function renderPicker() {
      pGrade.innerHTML = ''; pTerm.innerHTML = ''; pVer.innerHTML = '';
      S.grades.forEach(function (n) {
        pGrade.append(chip(n + ' 年級', n === setup.grade,
          !S.countAt(n + '-1') && !S.countAt(n + '-2'),
          function () { setup.grade = n; save(); redraw(); }));
      });
      S.terms.forEach(function (p) {
        pTerm.append(chip(p[1], p[0] === setup.term,
          !S.countAt(setup.grade + '-' + p[0]),
          function () { setup.term = p[0]; save(); redraw(); }, true));
      });
      S.versions.forEach(function (p) {
        pVer.append(chip(p[1], p[0] === setup.version, false,
          function () { setup.version = p[0]; save(); redraw(); }, true));
      });
    }

    /* ── 一張卡 ── */
    function card(item, href, note) {
      var r = toRoute(href);
      var a = el('a', 'item');
      a.href = r.href;
      if (r.external) a.rel = 'noopener';
      a.innerHTML =
        '<span class="item-ico" style="background-image:url(\'' + esc(item.icon) + '\')"></span>' +
        '<span class="item-txt">' +
          '<span class="item-title">' + esc(item.title) +
            (item.tag ? '<span class="item-tag">' + esc(item.tag) + '</span>' : '') +
          '</span>' +
          '<span class="item-desc">' + esc(item.desc) + '</span>' +
          (note ? '<span class="item-note">' + esc(note) + '</span>' : '') +
        '</span>';
      return a;
    }

    /* ── 書架一：跟著課本走 ── */
    var shelf1 = el('section', 'shelf');
    var sub1 = el('small');
    var h1 = el('div', 'shelf-head');
    h1.append(el('h2', null, '跟著課本走'), sub1);
    var box1 = el('div');
    shelf1.append(h1, box1);
    root.append(shelf1);

    function renderSubjects() {
      var k = keyOf();
      var termName = setup.term === 1 ? '上學期' : '下學期';
      var vName = (S.versions.filter(function (v) { return v[0] === setup.version; })[0] || [])[1] || '';
      sub1.textContent = setup.grade + ' 年級' + termName + '　' + vName;

      box1.innerHTML = '';
      if (!S.countAt(k)) {
        var blank = el('div', 'blank');
        blank.style.marginBottom = '18px';
        blank.innerHTML = '<b>' + setup.grade + ' 年級' + termName + '還沒有照課本的內容。</b><br>' +
          '目前做好的是四下（自然、社會、數學、國語）和五上、五下。<br>' +
          '換一個年級，或往下看「隨時練」那一區。';
        box1.append(blank);
      }

      S.subjects.forEach(function (sub) {
        var live = S.liveItems(sub, k);
        var wrap = el('div', 'subject' + (live.length ? '' : ' is-blank'));
        var bar = el('div', 'subject-bar');
        bar.innerHTML = '<span class="dot" style="background:' + sub.color + '"></span>' +
          sub.icon + ' ' + esc(sub.name) +
          '<span class="count">' + (live.length ? live.length + ' 項' : '製作中') + '</span>';
        var row = el('div', 'row');
        if (!live.length) row.append(el('div', 'blank', '這一格還沒做。'));
        else live.forEach(function (it) {
          row.append(card(it, S.hrefOf(it, k), S.slotOf(it, k)));
        });
        wrap.append(bar, row);
        box1.append(wrap);
      });
    }

    /* ── 書架二：隨時練 ── */
    var shelf2 = el('section', 'shelf');
    var h2 = el('div', 'shelf-head');
    h2.append(el('h2', null, '隨時練'), el('small', null, '不分年級，想到就玩'));
    var box2 = el('div', 'row');
    shelf2.append(h2, box2);
    S.anytime.forEach(function (it) { box2.append(card(it, it.href, '')); });
    root.append(shelf2);

    /* ── 頁尾 ── */
    var foot = el('footer', 'foot');
    foot.innerHTML = '學霸星球 · 自己做給自己小孩用的。' +
      '<a href="#/parent">📊 家長檢視</a>。' +
      /* 舊首頁是歸檔，不在 app 裡面——直接點會把人帶出去且回不來，所以開新分頁。 */
      '改版前的舊首頁歸檔在 <a href="index-shelf-20261106.html" target="_blank" rel="noopener">index-shelf-20261106.html</a>。';
    root.append(foot);

    function redraw() { renderPicker(); renderSubjects(); }
    redraw();

    return root;
  }

  /* ══════════════ 嵌入式畫面 ══════════════ */
  function embed(id) {
    var spec = R[id];
    var wrap = el('div', 'embed');
    wrap.append(window.Shell.frame(spec.url, {
      setup: spec.setup,
      title: spec.title,
      query: window.Router.queryString(window.Router.query()),
    }));
    return wrap;
  }

  /* ══════════════ 找不到 ══════════════ */
  function missing(path) {
    var root = el('div', 'home');
    var b = el('div', 'blank');
    b.innerHTML = '<b>這個網址在站上找不到。</b><br>' +
      '你輸入的是 <code>' + esc(path) + '</code>。<br>' +
      '可能是舊的書籤 —— 網站在 2026-12-23 改成單一 app，網址格式變了。';
    var go = el('button', 'chip on', '回首頁');
    go.type = 'button';
    go.style.marginTop = '14px';
    go.onclick = function () { window.Router.go('/'); };
    root.append(b, go);
    return root;
  }

  window.Views = { home: home, embed: embed, missing: missing };

})();
