/* 學霸星球 — 心智圖牆（原生，2026-12-23）
 *
 * 主程式沒有重寫，是 mindmap/mindmap-core-20261223.js 的 MINDMAP_INIT()。
 * 這裡只負責把它認的那些 id 準備好，再把兩層接成路由：
 *
 *   #/mindmap            選科目
 *   #/mindmap/science    那一套的圖牆
 *
 * 閱讀器（縮放拖曳那個全螢幕疊層）維持原樣，不是路由的一層 ——
 * 它是蓋在圖牆上面的，按上一頁應該退回圖牆而不是關掉閱讀器。
 *
 * 離開畫面時要叫 teardown：拆掉 resize 監聽器，並把閱讀器鎖住的
 * body 捲軸解開。少這一步，進出幾次就積幾個監聽器。
 */
'use strict';

(function () {

  function h(html) {
    var t = document.createElement('div');
    t.innerHTML = html;
    return t.firstElementChild;
  }

  /* 跟 mindmap/index.html 同樣的 id —— 主程式是 getElementById 抓的。
     差別只有它自己的「🏠 首頁」按鈕不畫，殼的頂欄已經有返回。 */
  function build() {
    return h(
      '<div>' +
        '<div class="wrap">' +
          '<div class="topbar">' +
            '<button class="btn ghost sm" id="btn-back" hidden>← 返回</button>' +
            '<span class="crumb" id="crumb"></span>' +
          '</div>' +
          '<h1>🗺️ 心智圖牆</h1>' +
          '<p class="lede">一課一張圖，整課的重點都畫在上面。考前翻一遍比重看一次課本快。</p>' +
          '<p class="mm-setup" id="setup-line"></p>' +
          '<section id="set-card"><div class="set-grid" id="set-list"></div></section>' +
          '<section id="sheet-card" hidden><div id="sheet-list"></div></section>' +
          '<p class="foot" id="foot"></p>' +
        '</div>' +
        '<div class="mm-viewer" id="viewer" hidden>' +
          '<div class="mm-bar">' +
            '<button class="btn ghost sm" id="mm-close" type="button">✕<span class="wide-only"> 關閉</span></button>' +
            '<span class="mm-title" id="mm-title"></span>' +
            '<span class="spacer"></span>' +
            '<button class="btn ghost sm" id="mm-out" type="button" aria-label="縮小">−</button>' +
            '<button class="btn ghost sm" id="mm-fit" type="button"><span class="wide-only">符合畫面</span><span class="narrow-only">全圖</span></button>' +
            '<button class="btn ghost sm" id="mm-in" type="button" aria-label="放大">＋</button>' +
          '</div>' +
          '<div class="mm-stage" id="mm-stage">' +
            '<img id="mm-img" alt="">' +
            '<div class="mm-hint" id="mm-hint"></div>' +
          '</div>' +
          '<div class="mm-foot">' +
            '<button class="btn ghost sm" id="mm-prev" type="button">‹<span class="wide-only"> 上一張</span></button>' +
            '<span class="mm-pos" id="mm-pos"></span>' +
            '<button class="btn ghost sm" id="mm-next" type="button"><span class="wide-only">下一張 </span>›</button>' +
          '</div>' +
        '</div>' +
      '</div>');
  }

  function enter(params) {
    var set = (params && params.set) || window.Router.query().set || '';
    var node = build();

    window.Shell.show({
      title: '心智圖牆',
      styles: 'mindmap',
      node: node,
      cleanup: function () { if (node._teardown) node._teardown(); },
    });

    /* base:'mindmap/' —— 圖庫的 dir 是 '../自然科心智圖'，相對 mindmap/ 寫的。
       殼跑在根目錄，不補這一段那個 '../' 會指到專案外面。 */
    node._teardown = window.MINDMAP_INIT({ base: 'mindmap/', set: set });

    /* 點科目卡片 → 走路由，不讓主程式自己換畫面。
       用 capture 是為了趕在主程式裝在按鈕上的 handler 之前，
       stopPropagation 之後由路由重新進一次 enter()，
       深連結那段會把圖牆畫出來 —— 結果一樣，但網址跟得上。 */
    var list = node.querySelector('#set-list');
    if (list) {
      list.addEventListener('click', function (ev) {
        var card = ev.target.closest('.set-card[data-key]');
        if (!card) return;
        ev.stopPropagation();
        ev.preventDefault();
        window.Router.go('/mindmap/' + card.dataset.key);
      }, true);
    }

    /* 主程式自己那顆「← 返回」是回科目列表（它的第一層），
       按下去網址要跟著退回 #/mindmap，不然畫面跟網址會脫節。 */
    var back = node.querySelector('#btn-back');
    if (back) {
      back.addEventListener('click', function () {
        if (window.Router.path() !== '/mindmap') window.Router.go('/mindmap', true);
      });
    }
  }

  window.Views = window.Views || {};
  window.Views.mindmap = enter;

})();
