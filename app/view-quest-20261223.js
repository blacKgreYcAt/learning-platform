/* 學霸星球 — 課程闖關站（原生，2026-12-23）
 *
 * 主程式沒有重寫。quest/index.html 裡那 408 行 inline script 已經抽成
 * quest/quest-core-20261223.js，包成 window.QUEST_INIT()；這裡只負責
 * 把它需要的那幾個 id 準備好，然後依序把主程式和兩個外掛叫起來。
 *
 * 為什麼用同樣的 id：主程式和外掛都是 document.getElementById 抓節點的。
 * 沿用 id 等於那 1100 多行（主程式＋測驗卷＋教學連結＋複習排程）一行都不用改，
 * 之後要逐段重寫也可以慢慢來，不必一次賭上去。
 *
 * 跟原本那一頁的差別：
 *   ・它自己的「🏠 首頁」按鈕不畫了 —— 殼的頂欄已經有返回和品牌。
 *   ・單元上面的「先看教學」會吐 #/lesson?unit=… 的路由（teach-link 自己判斷），
 *     不再是 ../lesson/index.html，所以點下去不會把整個 app 打掉重載。
 *
 * 闖關站內部還是自己切畫面（它本來就沒用 location／history），
 * 所以這一層只有一條路由 #/quest。內部那幾層要不要也變成網址，
 * 等它穩了再說 —— 一次只動一件事。
 */
'use strict';

(function () {

  function el(tag, attrs, text) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (text != null) n.textContent = text;
    return n;
  }

  function build() {
    var wrap = el('div', { class: 'wrap' });

    var bar = el('div', { class: 'topbar' });
    bar.append(
      el('button', { class: 'btn ghost sm', id: 'btn-back', hidden: 'hidden' }, '← 返回'),
      el('span', { class: 'crumb', id: 'crumb' }),
      el('span', { class: 'spacer' }),
      el('button', { class: 'btn ghost sm', id: 'btn-wrong' }, '📕 錯題本'),
      el('button', { class: 'btn ghost sm', id: 'btn-setup' }, '⚙️ 設定'));

    wrap.append(bar, el('div', { id: 'view' }), el('p', { class: 'foot', id: 'foot' }));
    return wrap;
  }

  function enter() {
    var node = build();

    window.Shell.show({
      title: '課程闖關站',
      styles: 'quest',
      node: node,
    });

    /* 畫面放進 DOM 之後才能啟動 —— 主程式是 getElementById 抓節點的。
       順序不能換：兩個外掛都要讀 window.QUEST，那是主程式建的。 */
    window.QUEST_INIT();
    if (window.QUEST_TEACHLINK_INIT) window.QUEST_TEACHLINK_INIT();
    if (window.QUEST_REVIEW_INIT) window.QUEST_REVIEW_INIT();
  }

  window.Views = window.Views || {};
  window.Views.quest = enter;

})();
