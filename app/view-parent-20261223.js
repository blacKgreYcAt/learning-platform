/* 學霸星球 — 家長檢視（原生，2026-12-23）
 *
 * 主程式沒有重寫，是 parent-core-20261223.js 的 PARENT_INIT()。
 * 它只認 #report 一個 id，所以這裡就是把 #report 準備好再叫它。
 *
 * 它要的資料（練習紀錄、十支題庫、八支教材）殼裡本來就全載了 ——
 * 闖關站和引導式教學原生化的時候加的。
 */
'use strict';

(function () {

  function enter() {
    var wrap = document.createElement('div');
    wrap.className = 'wrap';
    wrap.innerHTML =
      '<div class="hero">' +
        '<h1>📊 家長檢視</h1>' +
        '<p>他練了什麼、卡在哪裡　·　資料只存在這台裝置，沒有上傳任何地方</p>' +
      '</div>' +
      '<div id="report"></div>';

    window.Shell.show({ title: '家長檢視', styles: 'parent', node: wrap });
    window.PARENT_INIT();
  }

  window.Views = window.Views || {};
  window.Views.parent = enter;

})();
