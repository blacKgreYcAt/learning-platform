/* 手寫計算過程：唯讀顯示（2026-12-29）
 *
 * 為什麼要有這一支：
 * 12-24 做好的手寫計算區（handwrite-20261224.js）寫得進去也存得起來，
 * 但是寫完之後沒有任何地方看得到。當初做它的理由是
 * 「錯題本和家長檢視看得到他是怎麼算的」—— 那一半從來沒接上。
 * 答案對不對，題庫本來就會告訴你；有價值的是中間那幾行。
 * 一題反覆錯三次，看那三次的計算過程，才知道他是每次都卡在通分，
 * 還是通分對了但是加分子的時候連分母一起加。
 *
 * 為什麼不直接改 handwrite-20261224.js：
 * 那支已經完成而且在線上跑。這支只讀它開出來的介面
 * （keyFor / hasInk / readPage / paint / padHFor），不碰它的任何狀態，
 * 也不寫 localStorage。家長檢視本來就該是只讀的。
 *
 * ── 為什麼要裁切 ─────────────────────────────────────────
 * 計算區是 240～420px 高，但他常常只用到上面三分之一。
 * 家長檢視一次列十題，不裁的話整頁都是空格子，要一直往下捲。
 * 所以先算出筆跡真正占到的範圍，只畫那一塊。
 *
 * 作法是先用原本的 paint() 畫到一張離畫面的 canvas，再用 drawImage
 * 把那一塊搬過來 —— 線寬、壓力、曲線全部沿用原本的程式，
 * 不必把畫線的邏輯複製一份出來（複製了就會有兩套，之後只改到一套）。
 * 這支自己只做一件原本沒有的事：算出筆跡的外框。
 *
 * ── 解析度 ───────────────────────────────────────────────
 * 離畫面那張是照「最後要顯示多大」去畫的，不是照原本的頁寬。
 * 照頁寬畫再放大，iPad 上看會糊 —— 他寫的是數字，糊掉就看不出
 * 是 7 還是 1，那就失去意義了。
 */
(function () {
  'use strict';

  var PAD = 12;         /* 外框往外留的空白（和筆跡同一套頁座標） */
  var MIN_SIDE = 56;    /* 外框的最小邊長，免得只寫一個點就被放到超大 */
  var MAX_ZOOM = 1.5;   /* 最多放大幾倍 */
  var MAX_H = 240;      /* 顯示高度的上限（px） */

  /* 為什麼要限制放大：
     他在手機上寫（容器 277px），家長在平板或電腦上看（容器 650px 以上），
     不設限就會整個撐滿，一題的計算過程占掉半個畫面，十題要捲很久。
     而且 1:1 本來就看得懂 —— 那是他自己寫的大小。放大一點是給大人看的，
     放大三倍只是把字變醜。高度上限則是擋住另一種：他寫滿整頁的時候。 */

  /* ────────────────────────────────────────────────────────────
     筆跡的外框

     和 handwrite-20261224.js 的 encode() 對應：
       "起點x,起點y,起點壓力,Δx,Δy,Δ壓力,..."，全部整數。
     這裡只需要座標，所以壓力那一格跳過。
     ──────────────────────────────────────────────────────────── */

  function bounds(page) {
    var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    var list = (page && page.s) || [];
    for (var s = 0; s < list.length; s++) {
      var n = String(list[s]).split(','), x = 0, y = 0;
      for (var i = 0; i + 2 < n.length; i += 3) {
        var a = +n[i], b = +n[i + 1];
        if (isNaN(a) || isNaN(b)) break;
        if (i === 0) { x = a; y = b; } else { x += a; y += b; }
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
    if (minX === Infinity) return null;
    return { x0: minX, y0: minY, x1: maxX, y1: maxY };
  }

  /** 把 [a,b] 撐到至少 min 寬，然後夾回 [lo,hi] 裡面。 */
  function widen(a, b, min, lo, hi) {
    if (b - a < min) {
      var need = (min - (b - a)) / 2;
      a -= need; b += need;
    }
    if (a < lo) { b += lo - a; a = lo; }
    if (b > hi) { a -= b - hi; b = hi; }
    return [Math.max(lo, a), Math.min(hi, b)];
  }

  /* ────────────────────────────────────────────────────────────
     對外
     ──────────────────────────────────────────────────────────── */

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function has(qText) {
    var H = window.Handwrite;
    if (!H || qText == null) return false;
    try { return H.hasInk(H.keyFor(qText)); } catch (e) { return false; }
  }

  /**
   * 給用字串拼畫面的地方用（題庫和家長頁都是這樣拼的）。
   * 沒有筆跡就回空字串，所以呼叫端可以無條件接上去，不用自己先問。
   */
  function slot(qText, caption) {
    if (!has(qText)) return '';
    return '<figure class="hwv" data-hwv-key="' + esc(window.Handwrite.keyFor(qText)) + '">' +
      '<figcaption class="hwv-cap">' + esc(caption || '他是這樣算的') + '</figcaption>' +
      '<canvas class="hw-view"></canvas></figure>';
  }

  function paintOne(fig) {
    var H = window.Handwrite;
    var key = fig.getAttribute('data-hwv-key');
    var cv = fig.querySelector('canvas');
    if (!H || !key || !cv) return;

    var page = H.readPage(key);
    if (!page || !page.s.length) { fig.hidden = true; return; }

    /* w 是 0 的頁面是 12-29 修掉的那個 bug 留下來的：下筆時還沒量到寬度，
       所有 x 都被乘成 0。那種資料畫出來是一條貼著左邊的直線，
       與其顯示一條假的線，不如整塊不要出現。 */
    if (!page.w) { fig.hidden = true; return; }
    var pageW = page.w;
    var pageH = H.padHFor(pageW);

    var b = bounds(page);
    if (!b) { fig.hidden = true; return; }

    var xs = widen(b.x0 - PAD, b.x1 + PAD, MIN_SIDE, 0, pageW);
    var ys = widen(b.y0 - PAD, b.y1 + PAD, MIN_SIDE, 0, pageH);
    var cropW = xs[1] - xs[0], cropH = ys[1] - ys[0];
    if (cropW <= 0 || cropH <= 0) { fig.hidden = true; return; }

    var box = Math.round(fig.clientWidth || cv.clientWidth || 0);
    if (!box) return;                       /* 還沒進版面，等下一幀 */

    var scale = Math.min(box / cropW, MAX_ZOOM);
    if (cropH * scale > MAX_H) scale = MAX_H / cropH;
    var outW = Math.round(cropW * scale);
    var outH = Math.round(cropH * scale);

    /* 離畫面那張照「顯示大小」去畫，不是照頁寬 —— 不然放大會糊 */
    var dpr = Math.min(window.devicePixelRatio || 1, 3);

    var off = document.createElement('canvas');
    H.paint(off, page, Math.round(pageW * scale), Math.round(pageH * scale));

    cv.width = Math.round(outW * dpr);
    cv.height = Math.round(outH * dpr);
    cv.style.width = outW + 'px';
    cv.style.height = outH + 'px';

    var ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.drawImage(off,
      Math.round(xs[0] * scale * dpr), Math.round(ys[0] * scale * dpr),
      cv.width, cv.height,
      0, 0, cv.width, cv.height);
    fig.hidden = false;
  }

  /** 把 root 底下所有的佔位都畫出來。innerHTML 設完之後呼叫一次。 */
  function fill(root) {
    var list = (root || document).querySelectorAll('figure.hwv[data-hwv-key]');
    Array.prototype.forEach.call(list, function (fig) {
      if (fig.clientWidth) paintOne(fig);
      /* 版面還沒算出來的時候 clientWidth 是 0，畫出來會是空的 */
      else requestAnimationFrame(function () { paintOne(fig); });
    });
  }

  /* 轉向或改視窗大小之後要重畫：canvas 的像素是固定的，
     容器變寬了不重畫就會糊，變窄了會被擠出去。 */
  var pending = null;
  window.addEventListener('resize', function () {
    if (pending) clearTimeout(pending);
    pending = setTimeout(function () { pending = null; fill(document); }, 150);
  });

  window.HandwriteView = { has: has, slot: slot, fill: fill, paintOne: paintOne };
})();
