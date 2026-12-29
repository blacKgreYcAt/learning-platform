/* 手寫計算區（2026-12-24）
 *
 * 為什麼要有這一支：
 * 五年級數學開始需要寫直式、畫線段圖。以前他是心算完直接點選項，
 * 錯了只知道「錯了」，不知道錯在哪一步。有地方可以寫，
 * 錯題本和家長檢視才看得到「他是怎麼算的」—— 那比答案本身有價值。
 *
 * 為什麼不做成原生 app：2026-12-24 評估過，免費 Apple ID 的簽章 7 天就過期，
 * 而網頁的 Pointer Events 認得出 Apple Pencil，連壓力都拿得到。
 * 拿不到的只有 PencilKit 那種墨水質感。
 *
 * ── 手掌不會畫到螢幕（palm rejection）──────────────────────
 * 作法不是去猜哪一個觸控是手掌，而是：這台裝置只要用過一次筆，
 * 之後就只收筆、不收手指。沒有筆的裝置（手機、電腦）照常用手指和滑鼠。
 * 這個旗標存在 localStorage，所以換一課也還記得。
 *
 * ── 筆跡怎麼存 ─────────────────────────────────────────
 * 用題目文字的雜湊當 key，不是用「第幾題」—— 題目每次都會洗牌，
 * 而且同一題在闖關和測驗卷裡是同一題，計算過程應該跟著題目走。
 *
 * 座標存的是「當時畫布的 CSS 寬度」底下的位置，另外把那個寬度一起存。
 * 讀的時候按比例縮放，所以 iPad 上寫的、手機上看也對得起來。
 *
 * 每一筆畫存成一個字串，數字是跟前一個點的差值：
 *   "起點x,起點y,起點壓力,Δx,Δy,Δ壓力,Δx,Δy,Δ壓力,..."
 * 差值幾乎都是個位數，所以一頁手寫大約 10KB 上下。
 * localStorage 總共只有 5MB，所以有上限：超過就從最舊的開始丟。
 */
(function () {
  'use strict';

  var KEY = 'handwrite-20261224';
  var PEN_SEEN = 'handwrite-pen-seen';
  var MAX_PAGES = 120;          /* 最多留幾頁 */
  var MAX_BYTES = 600 * 1024;   /* 總量上限，約 localStorage 的八分之一 */

  /* ────────────────────────────────────────────────────────────
     儲存
     ──────────────────────────────────────────────────────────── */

  function loadAll() {
    try {
      var raw = localStorage.getItem(KEY);
      var o = raw ? JSON.parse(raw) : {};
      return (o && typeof o === 'object' && !(o instanceof Array)) ? o : {};
    } catch (e) { return {}; }
  }

  function saveAll(all) {
    try {
      localStorage.setItem(KEY, JSON.stringify(all));
      return true;
    } catch (e) {
      /* 滿了就丟掉最舊的一半再試一次。丟不掉也不能讓作答中斷。 */
      try {
        var keys = Object.keys(all).sort(function (a, b) {
          return (all[a].t || 0) - (all[b].t || 0);
        });
        keys.slice(0, Math.ceil(keys.length / 2)).forEach(function (k) { delete all[k]; });
        localStorage.setItem(KEY, JSON.stringify(all));
        return true;
      } catch (e2) { return false; }
    }
  }

  /** 超過上限就從最舊的開始丟。 */
  function trim(all) {
    var keys = Object.keys(all);
    keys.sort(function (a, b) { return (all[b].t || 0) - (all[a].t || 0); });  // 新的在前
    var kept = 0, bytes = 0;
    keys.forEach(function (k) {
      var size = JSON.stringify(all[k]).length;
      if (kept >= MAX_PAGES || bytes + size > MAX_BYTES) { delete all[k]; return; }
      kept++; bytes += size;
    });
    return all;
  }

  /** 題目文字 → 短 key。只要穩定就好，不需要防碰撞等級的雜湊。 */
  function keyFor(text) {
    var s = String(text == null ? '' : text), h = 5381;
    for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return 'q' + (h >>> 0).toString(36) + '-' + (s.length % 1000);
  }

  function readPage(key) {
    var p = loadAll()[key];
    return (p && p.s instanceof Array) ? p : null;
  }

  function hasInk(key) {
    var p = readPage(key);
    return !!(p && p.s.length);
  }

  function writePage(key, page) {
    var all = loadAll();
    if (!page || !page.s.length) delete all[key];
    else all[key] = page;
    saveAll(trim(all));
  }

  /* ────────────────────────────────────────────────────────────
     筆畫的編碼：差值 + 整數
     ──────────────────────────────────────────────────────────── */

  /** points: [{x,y,p}] → "x,y,p,dx,dy,dp,..."（全部整數，壓力是 0~100） */
  function encode(points) {
    if (!points.length) return '';
    var out = [], px = 0, py = 0, pp = 0;
    points.forEach(function (pt, i) {
      var x = Math.round(pt.x), y = Math.round(pt.y), p = Math.round(pt.p * 100);
      if (i === 0) out.push(x, y, p);
      else out.push(x - px, y - py, p - pp);
      px = x; py = y; pp = p;
    });
    return out.join(',');
  }

  function decode(str) {
    if (!str) return [];
    var n = str.split(','), pts = [], x = 0, y = 0, p = 0;
    for (var i = 0; i + 2 < n.length; i += 3) {
      var a = +n[i], b = +n[i + 1], c = +n[i + 2];
      if (isNaN(a) || isNaN(b) || isNaN(c)) break;
      if (i === 0) { x = a; y = b; p = c; }
      else { x += a; y += b; p += c; }
      pts.push({ x: x, y: y, p: p / 100 });
    }
    return pts;
  }

  /* ────────────────────────────────────────────────────────────
     畫
     ──────────────────────────────────────────────────────────── */

  var INK = '#EAF4F7';
  var BASE_W = 2.6;

  /** 壓力 → 線寬。沒有壓力資訊的（滑鼠、手指）會拿到 0.5，寬度剛好在中間。 */
  function widthOf(p) { return BASE_W * (0.45 + 1.05 * (p || 0.5)); }

  /** 一筆畫。用中點接二次曲線，線才不會一節一節的。 */
  function drawStroke(ctx, pts, scale) {
    if (!pts.length) return;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = INK;

    if (pts.length === 1) {
      ctx.beginPath();
      ctx.arc(pts[0].x * scale, pts[0].y * scale, widthOf(pts[0].p) * scale / 2, 0, Math.PI * 2);
      ctx.fillStyle = INK;
      ctx.fill();
      return;
    }
    /* 每一段各自的線寬，所以一段一段畫 */
    for (var i = 1; i < pts.length; i++) {
      var a = pts[i - 1], b = pts[i];
      ctx.beginPath();
      ctx.lineWidth = widthOf((a.p + b.p) / 2) * scale;
      ctx.moveTo(a.x * scale, a.y * scale);
      if (i + 1 < pts.length) {
        var c = pts[i + 1];
        ctx.quadraticCurveTo(b.x * scale, b.y * scale,
          (b.x + c.x) / 2 * scale, (b.y + c.y) / 2 * scale);
      } else {
        ctx.lineTo(b.x * scale, b.y * scale);
      }
      ctx.stroke();
    }
  }

  /** 把整頁畫到一個 canvas 上。家長檢視之後也會用這一支。 */
  function paint(canvas, page, cssW, cssH) {
    var dpr = Math.min(window.devicePixelRatio || 1, 3);
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    var ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);
    if (!page || !page.s.length) return;
    var scale = page.w ? (cssW / page.w) : 1;
    page.s.forEach(function (str) { drawStroke(ctx, decode(str), scale); });
  }

  /* ────────────────────────────────────────────────────────────
     元件
     ──────────────────────────────────────────────────────────── */

  /* 畫布高度跟著寬度走：手機上 240，iPad 橫放可以到 420。
     寫直式需要縱向空間，固定 240 在 iPad 上太擠。
     筆跡是照寬度等比縮放的，所以同一頁在不同寬度看都對得起來。 */
  function padHFor(w) { return Math.round(Math.min(420, Math.max(240, w * 0.45))); }
  var ERASER_R = 14;      /* 橡皮擦的半徑：碰到就整筆刪掉 */

  function penSeen() { try { return localStorage.getItem(PEN_SEEN) === '1'; } catch (e) { return false; } }
  function markPen() { try { localStorage.setItem(PEN_SEEN, '1'); } catch (e) {} }

  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }

  /**
   * opts: { mount, key, label }
   * mount 底下會長出一塊可收合的計算區。回傳物件有 destroy()。
   */
  function Handwrite(opts) {
    opts = opts || {};
    var key = opts.key;
    var root = el('div', 'hw');
    var page = readPage(key) || { w: 0, s: [], t: 0 };
    var strokes = page.s.slice();        /* 已完成的筆畫（字串） */
    var open = strokes.length > 0;       /* 有舊的計算就直接打開 */
    var mode = 'pen';                    /* pen | eraser */
    var cur = null;                      /* 正在畫的那一筆 */
    var erasing = false;                 /* 橡皮擦正在被拖著 */
    var cssW = 0, padH = 240;

    /* ── 版面 ── */
    var toggle = el('button', 'hw-toggle');
    var body = el('div', 'hw-body');
    var canvas = el('canvas', 'hw-canvas');
    var bar = el('div', 'hw-bar');
    var btnPen = el('button', 'hw-tool is-on', '✏️ 筆');
    var btnEr = el('button', 'hw-tool', '🧽 橡皮擦');
    var btnUndo = el('button', 'hw-tool', '↩︎ 復原');
    var btnClear = el('button', 'hw-tool hw-danger', '清除');
    var hint = el('span', 'hw-hint');

    bar.appendChild(btnPen); bar.appendChild(btnEr);
    bar.appendChild(btnUndo); bar.appendChild(btnClear); bar.appendChild(hint);
    body.appendChild(canvas); body.appendChild(bar);
    root.appendChild(toggle); root.appendChild(body);
    (opts.mount || document.body).appendChild(root);

    function label() {
      if (open) return '✏️ ' + (opts.label || '計算區') + '　▾';
      return '✏️ ' + (opts.label || '計算區') +
        (strokes.length ? '（有上次寫的）' : '') + '　▸';
    }

    function syncHint() {
      hint.textContent = penSeen()
        ? '只收 Apple Pencil，手掌碰到不會畫到'
        : '可以用手指或滑鼠；用過一次 Apple Pencil 之後就只收筆';
    }

    function repaint() {
      if (!cssW) return;
      paint(canvas, { w: page.w || cssW, s: strokes }, cssW, padH);
      if (cur && cur.length) {
        var ctx = canvas.getContext('2d');
        drawStroke(ctx, cur, 1);
      }
    }

    function measure() {
      var w = Math.round(body.clientWidth || root.clientWidth || 0);
      if (!w || w === cssW) return;
      cssW = w;
      padH = padHFor(w);
      canvas.style.width = cssW + 'px';
      canvas.style.height = padH + 'px';
      repaint();
    }

    function persist() {
      page = { w: page.w || cssW, s: strokes, t: Date.now() };
      writePage(key, strokes.length ? page : null);
      toggle.textContent = label();
    }

    /* ── 輸入 ── */

    function accepts(ev) {
      if (ev.pointerType === 'pen') { if (!penSeen()) { markPen(); syncHint(); } return true; }
      if (ev.pointerType === 'touch') return !penSeen();   /* 這就是 palm rejection */
      return true;                                          /* 滑鼠一律收 */
    }

    function pos(ev) {
      var r = canvas.getBoundingClientRect();
      return {
        x: (ev.clientX - r.left) * (cssW / r.width),
        y: (ev.clientY - r.top) * (padH / r.height),
        p: ev.pressure > 0 ? ev.pressure : 0.5
      };
    }

    function eraseAt(pt) {
      var before = strokes.length;
      var scale = page.w ? (cssW / page.w) : 1;
      strokes = strokes.filter(function (str) {
        return !decode(str).some(function (q) {
          var dx = q.x * scale - pt.x, dy = q.y * scale - pt.y;
          return dx * dx + dy * dy <= ERASER_R * ERASER_R;
        });
      });
      if (strokes.length !== before) { repaint(); persist(); }
    }

    function onDown(ev) {
      if (!accepts(ev)) return;
      /* 2026-12-29：還沒量到畫布寬度就下筆的話，pos() 會把每一個 x
         都乘上 0，整筆畫塌成一條貼著左邊的直線，而且 page.w 也會存成 0，
         之後永遠畫不回來。measure() 原本只在 rAF 裡跑，所以「打開就馬上寫」
         是有可能搶在它前面的。這裡先補量一次；真的量不到就這一筆不收 ——
         寧可漏一筆，也不要存一筆救不回來的。 */
      if (!cssW) measure();
      if (!cssW) return;
      ev.preventDefault();
      /* 抓住指標，手滑出畫布外還是繼續畫。某些情況（合成事件、
         指標已經放開）會丟 NotFoundError，不該讓它中斷畫線。 */
      try { canvas.setPointerCapture(ev.pointerId); } catch (e) {}
      if (mode === 'eraser') { erasing = true; eraseAt(pos(ev)); cur = null; return; }
      /* 第一筆決定這一頁的參考寬度 */
      if (!page.w) page.w = cssW;
      cur = [pos(ev)];
      repaint();
    }

    function onMove(ev) {
      if (mode === 'eraser') {
        if (erasing && accepts(ev)) eraseAt(pos(ev));
        return;
      }
      if (!cur) return;
      if (!accepts(ev)) return;
      ev.preventDefault();
      /* 同一個事件可能夾帶好幾個中間點，拿得到就一起畫，線會更順。
         注意要擋空陣列 —— 合成事件和某些瀏覽器會回空的，
         直接用的話整筆畫就只剩下起點。 */
      var co = ev.getCoalescedEvents ? ev.getCoalescedEvents() : null;
      var pts = (co && co.length) ? co : [ev];
      pts.forEach(function (e2) { cur.push(pos(e2)); });
      repaint();
    }

    function onUp(ev) {
      if (mode === 'eraser') { erasing = false; cur = null; return; }
      if (!cur) return;
      if (cur.length) {
        /* 存的是「參考寬度」底下的座標，所以先換算回去 */
        var k = page.w ? (page.w / cssW) : 1;
        strokes.push(encode(cur.map(function (q) { return { x: q.x * k, y: q.y * k, p: q.p }; })));
      }
      cur = null;
      repaint();
      persist();
    }

    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);

    /* ── 按鈕 ── */
    function setMode(m) {
      mode = m;
      btnPen.classList.toggle('is-on', m === 'pen');
      btnEr.classList.toggle('is-on', m === 'eraser');
      canvas.classList.toggle('is-eraser', m === 'eraser');
    }
    btnPen.addEventListener('click', function () { setMode('pen'); });
    btnEr.addEventListener('click', function () { setMode('eraser'); });
    btnUndo.addEventListener('click', function () {
      if (!strokes.length) return;
      strokes.pop(); repaint(); persist();
    });
    btnClear.addEventListener('click', function () {
      if (!strokes.length) return;
      if (!confirm('清掉這一題的計算過程？')) return;
      strokes = []; page.w = 0; repaint(); persist();
    });

    toggle.addEventListener('click', function () {
      open = !open;
      root.classList.toggle('is-open', open);
      toggle.textContent = label();
      if (open) requestAnimationFrame(measure);
    });

    var ro = null;
    if (window.ResizeObserver) { ro = new ResizeObserver(measure); ro.observe(root); }
    else window.addEventListener('resize', measure);

    root.classList.toggle('is-open', open);
    toggle.textContent = label();
    syncHint();
    requestAnimationFrame(measure);

    return {
      el: root,
      destroy: function () {
        if (ro) ro.disconnect(); else window.removeEventListener('resize', measure);
        if (root.parentNode) root.parentNode.removeChild(root);
      }
    };
  }

  Handwrite.keyFor = keyFor;
  Handwrite.hasInk = hasInk;
  Handwrite.readPage = readPage;
  Handwrite.paint = paint;      /* 家長檢視用：把一頁畫到任意 canvas */
  Handwrite.KEY = KEY;
  Handwrite.padHFor = padHFor;

  window.Handwrite = Handwrite;
})();
