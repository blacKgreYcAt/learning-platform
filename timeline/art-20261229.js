/* 臺灣時光排排看　插圖與地圖（2026-12-29）
 *
 * 從 Benjamin 的草稿（React/JSX）搬過來，一筆一劃照抄，只做機械轉換：
 *   JSX 元件（Ship / Man / Fort）→ 回傳字串的函式
 *   駝峰屬性 strokeWidth → stroke-width
 *   {變數} → 字串串接
 *
 * 為什麼不用 emoji 或照片
 * ======================
 * emoji 在不同裝置長得不一樣，而且找不到「牡丹社事件」這種東西。
 * 照片有版權，而且史料照片對十歲的孩子反而難讀。
 * 自己畫的 64×64 小圖每一張都在講那件事的「一個記得住的畫面」——
 * 看到紅色令旗就想到鄭成功，看到黑板上的アイ就想到公學校教日語。
 *
 * 地圖是整個遊戲的第二條線索
 * ==========================
 * 事實要掛在時間、地點、因果三個結構上。排順序練的是時間和因果，
 * 地圖補的是地點：點一張卡片，圖釘就跳到那件事發生的地方。
 * 排對之後圖釘會依序走過全部地點，用虛線連起來 ——
 * 那條線本身就是一句話：這段歷史在島上怎麼移動。
 *
 * 海岸線是手點出來的座標，不是真的地圖資料，所以不要拿它當地理教材。
 * 它只要讓孩子認得出「這是臺灣」就夠了。
 */

'use strict';

(function () {

  /* ── 共用的小零件 ───────────────────────────── */

  function ship(flag, sail) {
    sail = sail || '#fff';
    return '<path d="M0 48q8-5 16 0t16 0 16 0 16 0v16H0z" fill="#1583a0"/>' +
      '<path d="M30 10h3v34h-3z" fill="#6b3f22"/>' +
      '<path d="M33 14q17 9 14 25H33z" fill="' + sail + '"/>' +
      '<path d="M29 18q-13 8-13 21h13z" fill="' + sail + '" opacity=".85"/>' +
      '<path d="M33 5h13l-4 4 4 4H33z" fill="' + flag + '"/>' +
      '<path d="M9 41h47l-8 13H17z" fill="#8c5230"/>' +
      '<path d="M9 41h47l-2 4H11z" fill="#b87444"/>';
  }

  function man(x, c, y) {
    return '<g transform="translate(' + x + ' ' + (y || 0) + ')">' +
      '<circle cy="34" r="5.5" fill="#e8b48c"/>' +
      '<path d="M-8 58q0-17 8-17t8 17z" fill="' + c + '"/></g>';
  }

  function fort(c) {
    return '<path d="M8 32h6v-5h6v5h8v-5h8v5h8v-5h6v5h6v24H8z" fill="' + c + '"/>' +
      '<path d="M27 56V45q5-7 10 0v11z" fill="#4a2418"/>' +
      '<path d="M8 38h48v3H8z" fill="#0002"/>';
  }

  /* ── 21 張事件插圖：[底色, 內容] ───────────────── */

  var ART = {
    indigenous: ['#bfe3c0',
      '<path d="M0 46l18-26 14 17 12-13 20 24v16H0z" fill="#3f8f5b"/>' +
      '<path d="M14 40l18-15 18 15z" fill="#a8742f"/>' +
      '<path d="M18 40h28v14H18z" fill="#d9a657"/>' +
      '<path d="M28 43h8v11h-8z" fill="#5a3418"/>' +
      '<path d="M0 54h64v10H0z" fill="#2f7448"/>'],

    dutch: ['#bfe8f0', ship('#f07a1f')],

    spain: ['#fde3b0',
      fort('#d6a24a') +
      '<path d="M31 8h2v20h-2z" fill="#5a3418"/>' +
      '<path d="M33 8h16v11H33z" fill="#d1332e"/>' +
      '<path d="M33 11.5h16v4H33z" fill="#ffd23f"/>' +
      '<path d="M0 56h64v8H0z" fill="#1583a0"/>'],

    expel: ['#d8eef5',
      fort('#b9b2a4') +
      '<path d="M0 56h64v8H0z" fill="#1583a0"/>' +
      '<path d="M44 8l3 8 8-3-3 8 8 3-8 3 3 8-8-3-3 8-3-8-8 3 3-8-8-3 8-3-3-8 8 3z" fill="#f07a1f"/>' +
      '<circle cx="44" cy="24" r="5" fill="#ffd23f"/>'],

    koxinga: ['#ffdcc8',
      '<path d="M10 6h3v54h-3z" fill="#5a3418"/>' +
      '<path d="M13 8h26l-6 9 6 9H13z" fill="#d1332e"/>' +
      '<g transform="translate(36 -2)">' +
      '<path d="M-14 62q0-22 14-22t14 22z" fill="#1f6f8b"/>' +
      '<circle cy="33" r="8" fill="#e8b48c"/>' +
      '<path d="M-9 31q9-15 18 0z" fill="#454a55"/>' +
      '<path d="M-1 17h2v7h-2z" fill="#d1332e"/></g>'],

    qing: ['#ffe7a8',
      '<path d="M4 28q12-3 16-13h24q4 10 16 13z" fill="#c2412d"/>' +
      '<path d="M12 28h40v26H12z" fill="#f4d9b0"/>' +
      '<path d="M16 28h4v26h-4zm28 0h4v26h-4z" fill="#c2412d"/>' +
      '<path d="M26 36h12v18H26z" fill="#6b2a1c"/>' +
      '<path d="M6 54h52v5H6z" fill="#a9a294"/>'],

    port: ['#d5efe0',
      '<path d="M10 24h30v30H10z" fill="#d9ab6b"/>' +
      '<path d="M10 24l30 30m0-30L10 54" stroke="#a8742f" stroke-width="3"/>' +
      '<path d="M10 24h30v30H10z" fill="none" stroke="#a8742f" stroke-width="3"/>' +
      '<path d="M43 42q0 13 9 13t9-13z" fill="#fff"/>' +
      '<path d="M47 37q-3-4 0-8m7 8q-3-4 0-8" stroke="#5c8f76" stroke-width="2" fill="none"/>' +
      '<path d="M16 21q3-14 16-12-1 12-16 12z" fill="#3f8f5b"/>'],

    mudan: ['#e2ecc9',
      '<path d="M0 64V18l18-8 8 54zM64 64V14l-16-6-10 56z" fill="#6f8a5a"/>' +
      '<path d="M0 64V18l18-8-6 54zM64 64V14l-16-6 8 56z" fill="#567046"/>' +
      '<path d="M24 58h16l3 6H21z" fill="#1583a0"/>' +
      man(32, '#b3282d', -3) +
      '<path d="M42 20v36" stroke="#5a3418" stroke-width="2"/>' +
      '<path d="M42 12l3 9h-6z" fill="#777"/>'],

    province: ['#cfe6f7',
      '<path d="M6 34h52v22H6z" fill="#b9826a"/>' +
      '<path d="M25 56V45q7-9 14 0v11z" fill="#4a2418"/>' +
      '<path d="M14 20h36v14H14z" fill="#d1332e"/>' +
      '<path d="M8 21q8-2 10-9h28q2 7 10 9z" fill="#3c4a5c"/>' +
      '<path d="M6 34h52v3H6z" fill="#fff5"/>' +
      '<path d="M0 56h64v8H0z" fill="#7a9a6a"/>'],

    cede: ['#f5e3e3',
      '<path d="M14 8h34v44H14z" fill="#fff" stroke="#c9b9a5" stroke-width="1.5"/>' +
      '<path d="M20 17h22M20 24h22M20 31h14" stroke="#8b8b99" stroke-width="2.5"/>' +
      '<circle cx="38" cy="43" r="5" fill="#d1332e"/>' +
      '<path d="M58 22L36 48l-3 7 7-4 21-26z" fill="#33415c"/>'],

    school: ['#fff0bf',
      '<path d="M6 10h52v30H6z" fill="#2f6b55" stroke="#a8742f" stroke-width="3"/>' +
      '<text x="32" y="31" text-anchor="middle" font-size="16" fill="#fff">アイ</text>' +
      man(18, '#33415c', 8) + man(46, '#33415c', 8)],

    rail: ['#d6ebf5',
      '<circle cx="17" cy="11" r="6" fill="#fff"/>' +
      '<circle cx="29" cy="7" r="5" fill="#fff"/>' +
      '<path d="M12 18h7v12h-7z" fill="#22272f"/>' +
      '<path d="M6 28h34v18H6z" fill="#33415c"/>' +
      '<path d="M38 16h20v30H38z" fill="#d1332e"/>' +
      '<path d="M43 21h10v10H43z" fill="#cdeaf5"/>' +
      '<circle cx="15" cy="48" r="6" fill="#22272f"/>' +
      '<circle cx="31" cy="48" r="6" fill="#22272f"/>' +
      '<circle cx="49" cy="48" r="6" fill="#22272f"/>' +
      '<path d="M0 55h64v3H0z" fill="#7b5b3a"/>'],

    culture: ['#ffe0d0',
      '<path d="M22 36h20l3 28H19z" fill="#8c5230"/>' +
      '<g transform="translate(0 -16)">' + man(32, '#33415c') + '</g>' +
      '<path d="M42 20l14-8v18l-14-6z" fill="#f07a1f"/>' +
      man(9, '#1f6f8b', 12) + man(55, '#3f8f5b', 12)],

    kominka: ['#eee5f0',
      '<path d="M10 14h44v5H10zM14 24h36v4H14z" fill="#d1332e"/>' +
      '<path d="M18 14h5v46h-5zm23 0h5v46h-5z" fill="#d1332e"/>' +
      '<path d="M6 9q26 6 52 0v5H6z" fill="#8f1f1f"/>' +
      '<path d="M0 58h64v6H0z" fill="#b9b2a4"/>'],

    wwii: ['#cdeaf7',
      '<circle cx="50" cy="14" r="7" fill="#ffd23f"/>' +
      '<path d="M14 36q10-3 15 3 4-20 20-22-2 18-12 27-6 6-15 4l-9 6 3-9q-4-4-2-9z" fill="#fff"/>' +
      '<circle cx="19" cy="39" r="1.5" fill="#222"/>' +
      '<path d="M11 40l-9 5m4-2l-1-5m-1 6l-1 5" stroke="#3f8f5b" stroke-width="2.5"/>'],

    e228: ['#dcdde3',
      '<path d="M32 8c9 12 12 17 12 23a12 12 0 01-24 0c0-6 3-11 12-23z" fill="#f07a1f"/>' +
      '<path d="M32 20c5 6 6 9 6 12a6 6 0 01-12 0c0-3 1-6 6-12z" fill="#ffd23f"/>' +
      '<path d="M23 42h18v16H23z" fill="#fff"/>' +
      '<path d="M16 58h32v4H16z" fill="#6d7382"/>'],

    martial: ['#d9d9de',
      '<path d="M32 12a16 15 0 0116 15q0 15-16 15l-10 7 1-9q-7-5-7-13a16 15 0 0116-15z" fill="#fff"/>' +
      '<path d="M22 24h20v13H22z" fill="#d1332e"/>' +
      '<path d="M26 24v-4q6-8 12 0v4" stroke="#d1332e" stroke-width="3" fill="none"/>' +
      '<circle cx="32" cy="30" r="2.5" fill="#fff"/>' +
      '<path d="M0 55q8-7 16 0t16 0 16 0 16 0" stroke="#6d7382" stroke-width="3" fill="none"/>'],

    'export': ['#fbe4b5',
      '<path d="M6 56V30l14-9v9l14-9v9l14-9v35z" fill="#33415c"/>' +
      '<path d="M48 10h8v46h-8z" fill="#c2412d"/>' +
      '<path d="M12 38h7v7h-7zm13 0h7v7h-7zm13 0h7v7h-7z" fill="#ffd23f"/>' +
      '<circle cx="49" cy="7" r="4" fill="#fff"/>' +
      '<circle cx="42" cy="5" r="3" fill="#fff"/>' +
      '<path d="M0 56h64v8H0z" fill="#1583a0"/>'],

    formosa: ['#33415c',
      man(14, '#3f8f5b', 6) + man(32, '#f07a1f', 6) + man(50, '#1583a0', 6) +
      '<g><path d="M21 22v28" stroke="#c99a5b" stroke-width="3"/>' +
      '<path d="M21 7q7 9 3 14h-6q-4-5 3-14z" fill="#ffb52e"/></g>' +
      '<g><path d="M39 22v28" stroke="#c99a5b" stroke-width="3"/>' +
      '<path d="M39 7q7 9 3 14h-6q-4-5 3-14z" fill="#ffb52e"/></g>' +
      '<g><path d="M57 22v28" stroke="#c99a5b" stroke-width="3"/>' +
      '<path d="M57 7q7 9 3 14h-6q-4-5 3-14z" fill="#ffb52e"/></g>'],

    lift: ['#c9efe6',
      '<path d="M14 32h36v26H14z" fill="#ffb52e"/>' +
      '<path d="M21 32V20q0-11 11-11 9 0 11 8" stroke="#6d7382" stroke-width="5" fill="none"/>' +
      '<circle cx="32" cy="43" r="4" fill="#5a3418"/>' +
      '<path d="M30 44h4v8h-4z" fill="#5a3418"/>'],

    vote: ['#ffd9d2',
      '<path d="M10 30h44v28H10z" fill="#d1332e"/>' +
      '<path d="M10 30h44v5H10z" fill="#a82420"/>' +
      '<path d="M20 31h24v2.5H20z" fill="#3a0e0c"/>' +
      '<path d="M23 8h18v24H23z" fill="#fff"/>' +
      '<path d="M27 18l4 4 7-9" stroke="#d1332e" stroke-width="3" fill="none"/>'],
  };

  /** 一張 64×64 的事件插圖。找不到就回傳空字串，不要讓整個畫面掛掉。 */
  function pic(id) {
    var a = ART[id];
    if (!a) { console.warn('timeline art：沒有這張圖 →', id); return ''; }
    return '<svg class="tl-pic" viewBox="0 0 64 64" aria-hidden="true">' +
      '<path d="M0 0h64v64H0z" fill="' + a[0] + '"/>' + a[1] + '</svg>';
  }

  /* ── 臺灣地圖 ──────────────────────────────── */

  var COAST = [121.54,25.30,121.69,25.21,121.76,25.15,122.00,25.01,121.83,24.86,
    121.83,24.70,121.87,24.59,121.80,24.45,121.75,24.30,121.65,24.15,121.63,23.98,
    121.60,23.85,121.52,23.60,121.50,23.46,121.45,23.30,121.38,23.10,121.22,22.87,
    121.16,22.75,121.01,22.60,120.90,22.35,120.89,22.19,120.86,22.10,120.85,21.90,
    120.74,21.92,120.70,22.08,120.66,22.25,120.59,22.37,120.45,22.46,120.26,22.61,
    120.17,22.90,120.15,23.00,120.05,23.13,120.13,23.38,120.13,23.58,120.18,23.80,
    120.40,24.07,120.50,24.27,120.67,24.49,120.75,24.62,120.86,24.70,120.91,24.85,
    121.07,25.04,121.24,25.12,121.35,25.17,121.42,25.18,121.47,25.27];

  function px(lon, lat) { return [(lon - 119.35) * 91.7, (25.55 - lat) * 100]; }

  var PTS = [];
  for (var i = 0; i < COAST.length / 2; i++) PTS.push(px(COAST[2 * i], COAST[2 * i + 1]));

  function mid(a, b) { return ((a[0] + b[0]) / 2) + ' ' + ((a[1] + b[1]) / 2); }

  /* 每個座標點用二次貝茲的中點串起來，海岸線才會是圓的不是折線 */
  var SHAPE = 'M' + mid(PTS[PTS.length - 1], PTS[0]) +
    PTS.map(function (p, n) {
      return 'Q' + p[0] + ' ' + p[1] + ' ' + mid(p, PTS[(n + 1) % PTS.length]);
    }).join('') + 'z';

  var PEAKS = [[121.35,24.5,1],[121.3,24.2,1.2],[121.2,23.88,1.25],
    [121.02,23.52,1.4],[120.9,23.15,1.15],[120.75,22.75,1]];

  var ISLETS = [[119.6,23.57,5],[119.53,23.66,3],[121.49,22.66,3],[121.55,22.05,4]];

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  /**
   * 畫整張地圖。
   *   ev     現在要標出來的事件（可以不給）
   *   trail  排對之後要連起來的那一串事件（可以是空陣列）
   */
  function island(ev, trail) {
    trail = trail || [];
    var out = '<svg class="tl-island" viewBox="0 0 275 385" role="img" aria-label="' +
      esc(ev ? '地圖：' + ev.title + '，發生在' + ev.place : '臺灣地圖') + '">';

    out += '<defs><clipPath id="tl-land"><path d="' + SHAPE + '"/></clipPath></defs>';
    /* 兩圈外光暈，讓島從海裡浮出來 */
    out += '<path d="' + SHAPE + '" fill="none" stroke="#fff" stroke-opacity=".13" stroke-width="26" stroke-linejoin="round"/>';
    out += '<path d="' + SHAPE + '" fill="none" stroke="#fff" stroke-opacity=".2" stroke-width="11" stroke-linejoin="round"/>';
    out += '<path d="' + SHAPE + '" transform="translate(3 5)" fill="#06485c"/>';

    /* 事件寫「全臺灣」的時候整座島亮一點 */
    var whole = !!(ev && ev.at && ev.at[0] === 120.95);
    out += '<path d="' + SHAPE + '" fill="' + (whole ? '#a5d86e' : '#7cc36a') + '"/>';

    out += '<g clip-path="url(#tl-land)">';
    out += '<path d="' + SHAPE + '" fill="none" stroke="#f6e3a4" stroke-width="7"/>';
    PEAKS.forEach(function (p) {
      var c = px(p[0], p[1]);
      out += '<g transform="translate(' + c[0] + ' ' + c[1] + ') scale(' + p[2] + ')">' +
        '<path d="M-20 14Q-8-4 0-17 8-4 20 14z" fill="#3f8f5b"/>' +
        '<path d="M0-17Q8-4 20 14H4Q8 0 0-17z" fill="#2c7049"/>' +
        '<path d="M0-17l5 8-5-1-4 2z" fill="#fff"/></g>';
    });
    out += '</g>';

    ISLETS.forEach(function (p) {
      var c = px(p[0], p[1]);
      out += '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="' + p[2] +
        '" fill="#7cc36a" stroke="#f6e3a4" stroke-width="1.5"/>';
    });

    /* 海浪和燈塔，純粹是為了讓它看起來像一張給孩子的地圖 */
    out += '<path d="M22 120q7-6 14 0t14 0M30 292q7-6 14 0t14 0M212 246q7-6 14 0t14 0" ' +
      'stroke="#fff" stroke-opacity=".5" stroke-width="2.5" fill="none" stroke-linecap="round"/>';
    out += '<g transform="translate(18 150)"><path d="M24 0h2v24h-2z" fill="#6b3f22"/>' +
      '<path d="M27 3q15 8 11 19H27zM23 6Q12 12 12 22h11z" fill="#fff"/>' +
      '<path d="M5 25h42l-7 11H13z" fill="#e8472f"/></g>';

    if (trail.length > 1) {
      out += '<polyline points="' + trail.map(function (e) {
        return px(e.at[0], e.at[1]).join(',');
      }).join(' ') + '" fill="none" stroke="#fff" stroke-width="2.5" stroke-dasharray="5 5"/>';
    }

    if (ev) {
      var p = px(ev.at[0], ev.at[1]);
      var right = p[0] > 160;
      out += '<g class="tl-pin" style="transform:translate(' + p[0] + 'px,' + p[1] + 'px)">' +
        '<circle class="tl-ring" r="13" fill="none" stroke="#e8472f" stroke-width="3"/>' +
        '<path d="M0 0C-4-9-11-13-11-21a11 11 0 0122 0C11-13 4-9 0 0z" fill="#e8472f" stroke="#fff" stroke-width="2"/>' +
        '<circle cy="-21" r="4" fill="#fff"/>' +
        '<text x="' + (whole ? 0 : 6) + '" y="19" text-anchor="' +
        (whole ? 'middle' : right ? 'end' : 'start') + '">' + esc(ev.place) + '</text></g>';
    }

    return out + '</svg>';
  }

  window.TimelineArt = { pic: pic, island: island, has: function (id) { return !!ART[id]; } };
})();
