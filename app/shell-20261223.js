/* 學霸星球 — 外殼（2026-12-23）
 *
 * 整站從「19 個各自為政的 HTML」改成一個 app，這是中間那一層。
 * 殼負責三件事，而且只負責這三件：
 *   1. 頂欄（返回／回首頁／年級／家長）—— 全站同一條，改一次到處生效。
 *   2. 把路由指到的畫面放進 #view-host。
 *   3. 還沒原生化的畫面，用同源 iframe 掛進來，並且把它自己的頁首藏掉，
 *      讓它看起來就是殼的一部分。
 *
 * 為什麼舊頁面不改就能收編：全站同源，所以殼可以直接伸手進 iframe 的
 * document 改它。這樣不用動那 12 個檔案，之後逐一原生化時也不會留下
 * 「為了被嵌入而加的程式碼」要清。
 */
'use strict';

(function () {

  var host, bar, titleEl, backBtn, setupChip;
  var currentCleanup = null;      // 上一個畫面的收尾函式

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  /* ── 頂欄 ─────────────────────────────────────── */
  function buildBar() {
    bar = el('header', 'shell-bar');
    var inner = el('div', 'shell-bar-in');

    backBtn = el('button', 'shell-back', '←');
    backBtn.type = 'button';
    backBtn.title = '返回';
    backBtn.setAttribute('aria-label', '返回');
    backBtn.onclick = function () { window.Router.back(); };

    var brand = el('button', 'shell-brand');
    brand.type = 'button';
    brand.innerHTML = '<span class="shell-mark"></span>學霸<em>星球</em>';
    brand.onclick = function () { window.Router.go('/'); };

    titleEl = el('span', 'shell-title');

    setupChip = el('button', 'shell-chip');
    setupChip.type = 'button';
    setupChip.onclick = function () { window.Router.go('/'); };

    var parentBtn = el('button', 'shell-chip shell-chip--ghost', '家長');
    parentBtn.type = 'button';
    parentBtn.onclick = function () { window.Router.go('/parent'); };

    inner.append(backBtn, brand, titleEl, el('span', 'shell-spacer'),
                 setupChip, parentBtn);
    bar.append(inner);
    return bar;
  }

  function refreshChip() {
    var s = window.StudySetup.read();
    setupChip.textContent = s.grade + '年級' + (+s.term === 2 ? '下' : '上');
  }

  /* ── 畫面切換 ─────────────────────────────────── */
  function clearHost() {
    if (currentCleanup) { try { currentCleanup(); } catch (e) {} }
    currentCleanup = null;
    host.innerHTML = '';
  }

  var Shell = window.Shell = {

    /* 每個 view 進場時呼叫。cleanup 會在離開時執行（解除監聽之類的）。 */
    show: function (opts) {
      clearHost();
      Shell.useStyles(opts.styles || '');
      document.body.classList.toggle('is-home', !!opts.home);
      titleEl.textContent = opts.home ? '' : (opts.title || '');
      backBtn.hidden = !!opts.home;
      refreshChip();
      document.title = opts.title ? (opts.title + ' | 學霸星球') : '學霸星球';
      if (opts.node) host.append(opts.node);
      currentCleanup = opts.cleanup || null;
      window.scrollTo(0, 0);
    },

    host: function () { return host; },

    /* 標記現在是哪個畫面。

       2026-12-25（階段 4b）之前這裡做的是另一件事：所有畫面的 CSS 都帶
       media="not all" 掛在 <head>，進到某個畫面才把它翻成 all。能動，但很脆 ——
       只要哪個 view 忘了傳 styles，畫面就會穿著上一個 view 的衣服。

       現在改成那四份 CSS 自己帶範圍（每條選擇器前面都有 [data-screen="x"]），
       無條件載入也不會互相打架。這裡只要把名字寫到容器上就好。
       名字沿用原本的 styles 參數，所以各個 view 一行都不用改；
       新寫的畫面傳空字串，代表「我不需要任何舊樣式」。 */
    useStyles: function (name) {
      if (name) host.setAttribute('data-screen', name);
      else host.removeAttribute('data-screen');
    },

    refreshChip: refreshChip,

    /* ── 小提示 ───────────────────────────────────────
       點到還沒做好的東西時，用這個講一句話就好。
       不用 alert：alert 會擋住整個畫面，小孩還要再按一次確定。
       同時只會有一個，再點一次就換成新的那一句。 */
    toast: function (msg) {
      var old = document.querySelector('.shell-toast');
      if (old) old.remove();
      var t = el('div', 'shell-toast');
      t.setAttribute('role', 'status');
      t.textContent = msg;
      document.body.append(t);
      /* 先掛上去再加 class，動畫才跑得起來 */
      requestAnimationFrame(function () { t.classList.add('is-on'); });
      var kill = function () {
        t.classList.remove('is-on');
        setTimeout(function () { if (t.parentNode) t.remove(); }, 260);
      };
      var timer = setTimeout(kill, 3600);
      t.addEventListener('click', function () { clearTimeout(timer); kill(); });
      return t;
    },

    /* ── 同源 iframe：把還沒原生化的頁面掛進來 ──────────
       回傳 iframe 節點，載入完成後會自動把它自己的頁首藏掉。 */
    frame: function (url, opts) {
      opts = opts || {};
      var f = el('iframe', 'shell-frame');
      f.setAttribute('title', opts.title || '內容');
      f.setAttribute('loading', 'eager');

      var full = url;
      if (opts.setup && window.StudySetup) {
        var q = window.StudySetup.query();
        full += (full.indexOf('?') < 0) ? q : '&' + q.slice(1);
      }
      if (opts.query) full += (full.indexOf('?') < 0 ? '?' : '&') + opts.query;
      f.src = full;

      f.addEventListener('load', function () { adopt(f); });
      return f;
    },
  };

  /* ── 讓嵌進來的頁面看起來像殼的一部分 ────────────────
     只做「拿掉重複的外框」這件事，不動它的內容。
     跨網域會丟錯，所以整段包起來 —— 目前全站同源，但以後若有例外，
     壞掉的也只是頁首沒藏到，頁面本身照常能用。 */
  function adopt(frame) {
    var doc;
    try { doc = frame.contentDocument; } catch (e) { return; }
    if (!doc || !doc.body) return;

    /* 1. 它自己的頂欄：殼已經有一條了，留著會變兩條。 */
    doc.querySelectorAll('.topbar').forEach(function (n) { n.style.display = 'none'; });

    /* 2. 指回網站首頁的連結：在 iframe 裡點下去會把整個 app 套進 iframe，
          變成網站裡面又有一個網站。改成叫外層的殼回首頁。 */
    doc.querySelectorAll('a[href]').forEach(function (a) {
      var href = a.getAttribute('href') || '';
      if (/^(\.\.\/)?index\.html$/.test(href) || href === '/' || href === '../') {
        a.addEventListener('click', function (ev) {
          ev.preventDefault();
          window.Router.go('/');
        });
      }
    });

    /* 3. 頁面自己的捲動交給 iframe，外層不要再出現第二條捲軸。 */
    try { doc.documentElement.style.overflowX = 'hidden'; } catch (e) {}

    /* 4. 它的 <title> 比登記表寫的具體（會隨著頁面裡的狀態變），
          拿來補頂欄的標題。 */
    if (doc.title) {
      var t = doc.title.replace(/^[^\w\u4e00-\u9fff]+/, '').split('|')[0].trim();
      if (t) titleEl.textContent = t;
    }
  }

  /* ── 啟動 ─────────────────────────────────────── */
  Shell.boot = function () {
    document.body.prepend(buildBar());
    host = el('main', 'shell-host');
    host.id = 'view-host';
    document.body.append(host);

    /* 年級在別的分頁被改掉時，頂欄跟著更新。 */
    window.addEventListener('storage', function (e) {
      if (e.key === window.StudySetup.KEY) refreshChip();
    });

    window.Router.start();
  };

})();
