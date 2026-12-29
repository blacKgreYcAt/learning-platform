/**
 * 引導式教學　五個模擬元件（2026-12-29）
 *
 * 為什麼要做模擬，而不是再出五題選擇題
 * ====================================
 * 課文裡有一段的標題直接寫著「形狀和時間，其實是同一件事」。
 * 這種主張，選擇題只能「宣稱」—— 題目問「上弦月幾點看得到」，
 * 孩子答對了，證明的也只是他背得起來。
 *
 * 要讓他自己講出為什麼，只有一個辦法：讓那兩件事在同一個畫面上，
 * 被同一隻手指同時推動。他拖著月亮繞一圈，看見形狀在變、時間也在變，
 * 而且永遠一起變 —— 那個「同一件事」是他自己看出來的，不是我寫給他的。
 *
 * 五個模擬各自要證明的那一句
 * ==========================
 *   MoonOrbit   形狀和時間都只看一個數字：繞到離光源多遠的地方。
 *   StarDome    有些星星不是整年看得到 —— 它會沉到地平線下面去。
 *   SunShadow   影子永遠和光源相反；光源越高，影子越短。
 *   WaveShape   兩條滑桿互不相干，所以大小聲和高低音是兩件事。
 *   LightRay    光只走直線；碰到鏡面彈回來，角度一樣；穿過交界面會轉彎。
 *
 * 每一個都有「所以呢」那一關（Ending）：任務做完之後先反問他一個問題，
 * 他自己選對，才把那句話翻出來。只放一段動畫、他看完點下一頁，
 * 跟看影片沒有兩樣。
 *
 * 為什麼不引進繪圖函式庫
 * ======================
 * 這五個模擬全部是三角函數和畫線，Canvas 2D 完全夠用。
 * 外部函式庫壓縮後動輒 1MB，會讓離線包一口氣大一倍以上，
 * 而它買到的只是寫起來方便，不是功能。視覺品質來自怎麼畫
 * （發光、漸層、緩動），不是函式庫。要柏林噪聲就自己寫。
 *
 * 觸控是第一優先
 * ==============
 * 全部用 Pointer Events 自己做拖拉。HTML5 的 draggable 在 iOS / iPadOS
 * Safari 上根本不會觸發 —— 兒子主要就是在手機和平板上玩，用那個
 * 等於這些元件在他的裝置上是壞的。畫布一律 touch-action:none，
 * 不然一拖就變成捲頁面。
 *
 * 每一個模擬同時留一條滑桿，和畫布上的拖拉連動。
 * 一是手指在 375px 的螢幕上拖不準，二是滑桿鍵盤就能動，
 * 不會因為「只能拖」把用鍵盤的人擋在外面。
 *
 * 畫布要處理 devicePixelRatio
 * ===========================
 * 不處理的話，在手機上所有的線都是糊的 —— 畫布的像素只有畫面的三分之一。
 * Painter 統一做掉：ResizeObserver 一量到寬度就重設 width/height，
 * 畫的時候 setTransform(dpr)，所以下面每一支畫圖的程式都只要用 CSS 像素想事情。
 *
 * 一條規矩
 * ========
 * 這支裡面不准出現任何一科專有的詞。所有要對孩子說的話一律由課程資料
 * 傳進來，元件只留不綁科目的預設值。tools/check-widget-text 會擋。
 * 連星星的座標都從資料傳進來 —— 星座的名字不該寫在引擎裡。
 */

'use strict';

(function () {
  var G5 = window.G5;
  if (!G5) { console.error('g5-widgets-sim：要先載入 g5-lesson-engine'); return; }

  var El = G5.El, shuffle = G5.shuffle, buzz = G5.buzz;
  var DEG = Math.PI / 180;

  function reduced() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function norm360(d) { d = d % 360; return d < 0 ? d + 360 : d; }

  /** 兩個角度差幾度（取最短的那一邊，−180 ~ 180）。 */
  function angleGap(a, b) {
    var d = norm360(a - b);
    return d > 180 ? d - 360 : d;
  }

  /** 小時數 → hh:mm。到十分鐘就好，拖的時候不要讓數字一直跳個不停。 */
  function hhmm(h) {
    var m = Math.round((((h % 24) + 24) % 24) * 60 / 10) * 10;
    if (m >= 1440) m -= 1440;
    var hh = Math.floor(m / 60), mm = m % 60;
    return (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm;
  }

  /* ── 顏色 ──────────────────────────────────────
     畫布沒辦法直接吃 CSS 變數，所以 mount 的時候把值讀出來。
     讀得到就用站上的墨水色，讀不到才退回寫死的那一組 ——
     沒有另外開新的配色。 */
  var FALLBACK = {
    cyan: '#16D0F0', lime: '#A9D636', gold: '#FFB03A', orange: '#FF7A1A',
    navy: '#4C8FD6', red: '#FF3355', text: '#E9F6FA', dim: '#8FA8B2',
    ink: '#0A1216', bg: '#0B1418',
  };
  var VARS = {
    cyan: '--ink-cyan', lime: '--ink-lime', gold: '--ink-gold',
    orange: '--ink-orange', navy: '--ink-navy', red: '--ink-red',
    text: '--ink-text', dim: '--ink-dim', ink: '--ink-black', bg: '--ink-bg',
  };
  function palette(el) {
    var out = {}, cs = null;
    try { cs = window.getComputedStyle(el); } catch (e) { /* 沒掛上去就用預設 */ }
    Object.keys(VARS).forEach(function (k) {
      var v = cs && cs.getPropertyValue(VARS[k]);
      out[k] = (v && v.trim()) || FALLBACK[k];
    });
    return out;
  }

  /** #RRGGBB → rgba(...)。畫布要半透明，但色票是十六進位的。 */
  function fade(hex, a) {
    var m = /^#?([0-9a-f]{6})$/i.exec(String(hex).trim());
    if (!m) return hex;
    var n = parseInt(m[1], 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' +
      (n & 255) + ',' + a + ')';
  }

  /* ══════════════════════════════════════════════
     Painter —— 一塊會自己長大、而且不會糊掉的畫布
     ══════════════════════════════════════════════

     手機上不處理 devicePixelRatio 的畫布，線條全是糊的。
     這裡統一處理：量到的寬高是 CSS 像素，畫布的 width/height 乘上 dpr，
     畫之前 setTransform(dpr)，所以 draw(ctx, w, h) 裡面一律用 CSS 像素想事情。

     上限 3 倍：再高也看不出差別，但記憶體是平方成長的。 */
  function Painter(canvas, draw) {
    var self = this;
    this.canvas = canvas;
    this.draw = draw;
    this.w = 0; this.h = 0;
    this.ro = null;
    if (window.ResizeObserver) {
      this.ro = new ResizeObserver(function () { self.measure(); });
      this.ro.observe(canvas);
    }
    this._onWin = function () { self.measure(); };
    window.addEventListener('resize', this._onWin);
  }

  Painter.prototype.measure = function () {
    var r = this.canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;          /* 還沒進畫面，等 observer 再叫一次 */
    var dpr = Math.min(window.devicePixelRatio || 1, 3);
    var pw = Math.round(r.width * dpr), ph = Math.round(r.height * dpr);
    if (this.canvas.width !== pw) this.canvas.width = pw;
    if (this.canvas.height !== ph) this.canvas.height = ph;
    this.w = r.width; this.h = r.height; this.dpr = dpr;
    this.render();
  };

  Painter.prototype.render = function () {
    if (!this.w) { this.measure(); return; }
    var ctx = this.canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.w, this.h);
    this.draw(ctx, this.w, this.h);
  };

  Painter.prototype.stop = function () {
    if (this.ro) { this.ro.disconnect(); this.ro = null; }
    window.removeEventListener('resize', this._onWin);
  };

  /** 畫布上的座標（CSS 像素，和 draw 裡面同一個尺度）。 */
  function at(canvas, e) {
    var r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  /* 拖拉。start 回傳 false 就當作沒按到任何東西（例如按在空白處）。
     沒動超過 6px 就算點一下 —— 手指按下去本來就會晃一兩個 px。 */
  function onDrag(canvas, h) {
    var id = null, moved = false, from = null;
    canvas.addEventListener('pointerdown', function (e) {
      if (e.button > 0) return;
      var p = at(canvas, e);
      if (h.start && h.start(p, e) === false) return;
      id = e.pointerId; moved = false; from = p;
      try { canvas.setPointerCapture(id); } catch (err) { /* 捕捉不到就算了 */ }
      e.preventDefault();
    });
    canvas.addEventListener('pointermove', function (e) {
      if (id === null || e.pointerId !== id) return;
      var p = at(canvas, e);
      if (!moved && Math.abs(p.x - from.x) < 6 && Math.abs(p.y - from.y) < 6) return;
      moved = true;
      if (h.move) h.move(p, from, e);
      e.preventDefault();
    });
    function end(e) {
      if (id === null || e.pointerId !== id) return;
      try { canvas.releasePointerCapture(id); } catch (err) { /* 已經放掉了 */ }
      id = null;
      if (!moved && h.tap) h.tap(from);
      if (h.end) h.end(moved);
    }
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
  }

  /* ══ 任務清單 ══
     「做完了」不能只是跑完動畫。每個模擬都有二到四件要他真的做到的事，
     做到那一刻才打勾，全部打完才有結論。 */
  function Tasks(list) {
    var self = this;
    this.items = (list || []).map(function (t) {
      var tick = El('span', { class: 'sim-tick', 'aria-hidden': 'true' }, '○');
      return {
        def: t, tick: tick, done: false,
        li: El('li', { class: 'sim-task' }, tick,
          El('span', { class: 'sim-task-text' }, t.label)),
      };
    });
    this.el = El('ul', { class: 'sim-tasks' },
      this.items.map(function (i) { return i.li; }));
    this.onAll = null;
    void self;
  }
  Tasks.prototype.mark = function (i) {
    var it = this.items[i];
    if (!it || it.done) return false;
    it.done = true;
    it.li.classList.add('is-done');
    it.tick.textContent = '✓';
    buzz();
    if (this.allDone() && this.onAll) this.onAll();
    return true;
  };
  Tasks.prototype.allDone = function () {
    return this.items.length > 0 &&
      this.items.every(function (i) { return i.done; });
  };

  /* ══ 所以呢 ══
     任務做完之後不直接公布結論，先反問一個問題。他自己選對才翻出來。
     兩次都選錯也翻出來 —— 卡死的孩子就不玩了。 */
  function Ending(cfg) {
    this.cfg = cfg || {};
    this.el = El('div', { class: 'sim-end', hidden: 'hidden' });
    this.opened = false; this.tries = 0; this.shown = false;
  }
  Ending.prototype.open = function () {
    if (this.opened) return;
    this.opened = true;
    var self = this, c = this.cfg;
    this.el.hidden = false;
    this.el.replaceChildren();
    if (c.doneText) this.el.append(El('p', { class: 'sim-done' }, c.doneText));
    if (c.ask && c.ask.q && (c.ask.options || []).length) {
      var box = El('div', { class: 'sim-ask' },
        El('p', { class: 'sim-ask-q' }, c.ask.q));
      var opts = El('div', { class: 'sim-ask-opts' });
      shuffle(c.ask.options).forEach(function (o) {
        var b = El('button', { class: 'sim-ask-opt', type: 'button' }, o.text);
        b.addEventListener('click', function () {
          if (b.disabled) return;
          self.tries++;
          b.disabled = true;
          b.classList.add(o.ok ? 'is-right' : 'is-wrong');
          box.append(El('p', {
            class: 'sim-ask-say' + (o.ok ? ' is-right' : ''),
          }, o.ok ? (c.ask.yes || '') : (c.ask.no || '')));
          buzz();
          if (o.ok || self.tries >= 2) self.reveal();
        });
        opts.append(b);
      });
      box.append(opts);
      this.el.append(box);
    } else {
      this.reveal();
    }
  };
  Ending.prototype.reveal = function () {
    if (this.shown || !this.cfg.why) return;
    this.shown = true;
    this.el.append(El('div', { class: 'sim-why' },
      El('strong', {}, this.cfg.whyTitle || '所以呢'),
      El('p', {}, this.cfg.why)));
  };

  /* ══ 滑桿 ══
     每個模擬都配一條，和畫布上的拖拉連動。
     手指在小螢幕上拖不準，而且滑桿用鍵盤就能動。 */
  function slider(cfg) {
    var input = El('input', {
      type: 'range', class: 'sim-range',
      min: String(cfg.min), max: String(cfg.max), step: String(cfg.step || 1),
      value: String(cfg.value), 'aria-label': cfg.label,
    });
    var out = El('span', { class: 'sim-range-out' }, cfg.out || '');
    var row = El('label', { class: 'sim-row' },
      El('span', { class: 'sim-row-label' }, cfg.label), input, out);
    return { el: row, input: input, out: out };
  }

  /** 相位：亮的那一半是圓弧加半個橢圓。cos 決定橢圓多扁，sin 決定亮哪一邊。 */
  function drawPhase(ctx, cx, cy, r, eps, lit, dark, edge) {
    var c = Math.cos(eps), waxing = Math.sin(eps) >= 0;
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = dark; ctx.fill();

    ctx.save();
    /* 亮在左邊的時候，整個鏡射過去再畫一次，不用寫兩套路徑。 */
    if (!waxing) { ctx.translate(cx, 0); ctx.scale(-1, 1); ctx.translate(-cx, 0); }
    ctx.beginPath();
    ctx.arc(cx, cy, r, -Math.PI / 2, Math.PI / 2, false);    /* 亮的那一側邊緣 */
    if (c > 0) ctx.ellipse(cx, cy, Math.abs(c) * r, r, 0, Math.PI / 2, -Math.PI / 2, true);
    else ctx.ellipse(cx, cy, Math.abs(c) * r, r, 0, Math.PI / 2, Math.PI * 1.5, false);
    ctx.closePath();
    ctx.fillStyle = lit; ctx.fill();
    ctx.restore();

    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = edge; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.restore();
  }

  /** 球體的受光面：平行光從左邊來，所以永遠是左半邊亮。 */
  function drawLitBall(ctx, cx, cy, r, lit, dark, edge) {
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, r, Math.PI / 2, Math.PI * 1.5, false);
    ctx.fillStyle = lit; ctx.fill();
    ctx.beginPath(); ctx.arc(cx, cy, r, -Math.PI / 2, Math.PI / 2, false);
    ctx.fillStyle = dark; ctx.fill();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = edge; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.restore();
  }

  function label(ctx, text, x, y, color, align, size) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.font = '700 ' + (size || 12) + 'px system-ui, -apple-system, sans-serif';
    ctx.textAlign = align || 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function dashedLine(ctx, x1, y1, x2, y2, color, dash, width) {
    ctx.save();
    ctx.setLineDash(dash || [5, 5]);
    ctx.strokeStyle = color;
    ctx.lineWidth = width || 1.5;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.restore();
  }

  function arrow(ctx, x1, y1, x2, y2, color, width) {
    var a = Math.atan2(y2 - y1, x2 - x1), head = 7;
    ctx.save();
    ctx.strokeStyle = color; ctx.fillStyle = color;
    ctx.lineWidth = width || 2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - head * Math.cos(a - 0.4), y2 - head * Math.sin(a - 0.4));
    ctx.lineTo(x2 - head * Math.cos(a + 0.4), y2 - head * Math.sin(a + 0.4));
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function glowDot(ctx, x, y, r, color, glow) {
    ctx.save();
    if (glow) { ctx.shadowColor = color; ctx.shadowBlur = glow; }
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = color; ctx.fill();
    ctx.restore();
  }

  /* ══════════════════════════════════════════════════
     MoonOrbit —— 形狀和時間，其實是同一個數字
     ══════════════════════════════════════════════════

     俯視圖：平行光從左邊來，中間是我們站的地方，外圈的球可以拖著繞一圈。
     同一個畫面上同時給三樣東西，而且三樣都只由「繞到離光源多遠」這一個
     角度決定：

       ・俯視圖上球的位置
       ・從中間看過去那顆球的形狀
       ・它升起、最高、落下的時間

     時間怎麼來的：觀測者所在的地方自轉一圈是一天，正對光源的時候是
     中午十二點。外圈那顆球比光源晚 ε/15 小時經過正上方，所以

         最高 = 12:00 + ε/15 小時　　升起 = 最高 − 6 小時　　落下 = 最高 + 6 小時

     ε = 0 時：06:00 升、12:00 最高、18:00 落（和光源同進同出）
     ε = 90 時：12:00 升、18:00 最高、24:00 落
     ε = 180 時：18:00 升、00:00 最高、06:00 落（整夜都在）
     ε = 270 時：00:00 升、06:00 最高、12:00 落

     所以「它長什麼樣」和「它幾點看得到」是同一個 ε 的兩種寫法 ——
     這就是整個元件要讓他自己看出來的那一句。

     opts.stops 是要他拖到的幾個位置：
       at     離光源的角度（度）。0 = 和光源同方向。
       name   這個位置的名字
       shape  到了之後填進表格的「樣子」
       why    到了之後說的一句話，要說為什麼，不是重述現象
  */
  function MoonOrbit(opts) {
    opts = opts || {};
    this.intro = opts.intro || '把外圈那顆球拖著繞中間轉一圈，看看右邊兩樣東西會怎麼一起變。';
    this.sunLabel = opts.sunLabel || '光從這邊來';
    this.hereLabel = opts.hereLabel || '我們在這裡';
    this.ballLabel = opts.ballLabel || '拖我';
    this.seenLabel = opts.seenLabel || '從中間看過去';
    this.dayLabel = opts.dayLabel || '第幾天';
    this.riseLabel = opts.riseLabel || '升起';
    this.midLabel = opts.midLabel || '最高';
    this.setLabel = opts.setLabel || '落下';
    this.shapeLabel = opts.shapeLabel || '樣子';
    this.whereLabel = opts.whereLabel || '位置';
    this.clockLabels = opts.clockLabels ||
      ['中午', '傍晚', '半夜', '天亮', '中午'];
    this.upLabel = opts.upLabel || '在天上';
    this.sliderLabel = opts.sliderLabel || '繞到哪裡了';
    this.cycleDays = opts.cycleDays || 29.5;
    this.snapWithin = opts.snapWithin || 12;
    this.stops = (opts.stops || []).map(function (s) {
      return { at: norm360(s.at || 0), name: s.name || '', shape: s.shape || '', why: s.why || '' };
    });
    this.ending = new Ending({
      ask: opts.ask, why: opts.why, whyTitle: opts.whyTitle,
      doneText: opts.doneText || '四個位置都拖到了。',
    });
    this.eps = this.stops.length ? this.stops[0].at : 0;
    this.locked = this.stops.map(function () { return false; });
  }

  MoonOrbit.prototype.mount = function (container) {
    var self = this;
    this.root = El('div', { class: 'sim-wrap moon-wrap' });
    container.append(this.root);
    this.col = palette(container);

    this.orbitCv = El('canvas', { class: 'sim-canvas moon-orbit' });
    this.phaseCv = El('canvas', { class: 'sim-canvas moon-phase' });
    this.dayCv = El('canvas', { class: 'sim-canvas moon-day' });

    this.readout = El('p', { class: 'sim-readout' });
    this.note = El('p', { class: 'sim-note', role: 'status' }, this.intro);

    /* 表格：拖到一個位置才填一列。還沒拖到的是問號 —— 他要自己去把它變出來。 */
    this.rows = this.stops.map(function (s) {
      var mini = El('canvas', { class: 'moon-mini', width: '34', height: '34' });
      var cells = {
        shape: El('td', { class: 'moon-cell-shape' }, mini, El('span', {}, '？')),
        rise: El('td', {}, '？'),
        mid: El('td', {}, '？'),
        set: El('td', {}, '？'),
      };
      return {
        mini: mini, cells: cells,
        tr: El('tr', { class: 'moon-row' },
          El('th', { scope: 'row' }, s.name),
          cells.shape, cells.rise, cells.mid, cells.set),
      };
    });
    var table = El('table', { class: 'moon-table' },
      El('thead', {}, El('tr', {},
        El('th', { scope: 'col' }, this.whereLabel),
        El('th', { scope: 'col' }, this.shapeLabel),
        El('th', { scope: 'col' }, this.riseLabel),
        El('th', { scope: 'col' }, this.midLabel),
        El('th', { scope: 'col' }, this.setLabel))),
      El('tbody', {}, this.rows.map(function (r) { return r.tr; })));

    this.slide = slider({
      min: 0, max: 359, step: 1, value: Math.round(this.eps),
      label: this.sliderLabel,
    });
    this.slide.input.addEventListener('input', function () {
      self._set(Number(self.slide.input.value), true);
    });

    this.root.append(
      this.orbitCv,
      this.slide.el,
      El('div', { class: 'moon-seen' },
        El('div', { class: 'moon-seen-box' },
          this.phaseCv,
          El('span', { class: 'moon-seen-cap' }, this.seenLabel)),
        El('div', { class: 'moon-seen-side' }, this.readout)),
      this.dayCv,
      table,
      this.note,
      this.ending.el
    );

    this.orbit = new Painter(this.orbitCv, function (c, w, h) { self._drawOrbit(c, w, h); });
    this.phase = new Painter(this.phaseCv, function (c, w, h) { self._drawSeen(c, w, h); });
    this.day = new Painter(this.dayCv, function (c, w, h) { self._drawDay(c, w, h); });

    onDrag(this.orbitCv, {
      start: function (p) { return self._grab(p); },
      move: function (p) { self._dragTo(p); },
    });

    this._set(this.eps, false);
    return this;
  };

  /* 按在球上才算抓到？不 —— 小螢幕上那顆球只有 24px，按不準。
     按在畫布上任何地方都直接把球轉過去，這對十歲的手指友善得多。 */
  MoonOrbit.prototype._grab = function () { return true; };

  MoonOrbit.prototype._dragTo = function (p) {
    if (!this.geo) return;
    var dx = p.x - this.geo.cx, dy = this.geo.cy - p.y;
    if (!dx && !dy) return;
    var theta = Math.atan2(dy, dx) / DEG;          /* 畫面上的角度 */
    this._set(norm360(theta - 180), true);          /* 光在 180° 的方向 */
  };

  MoonOrbit.prototype._set = function (eps, fromUser) {
    var self = this;
    this.eps = norm360(eps);

    /* 走到某個位置附近就卡進去。卡進去的那一刻才填表格 ——
       「做完了」要他真的拖到，不是把元件建出來就有。 */
    if (fromUser) {
      this.stops.forEach(function (s, i) {
        if (self.locked[i]) return;
        if (Math.abs(angleGap(self.eps, s.at)) > self.snapWithin) return;
        self.eps = s.at;
        self.locked[i] = true;
        self._fill(i);
        self.note.textContent = s.why || s.name;
        buzz();
        if (self.locked.every(Boolean)) self.ending.open();
      });
    }

    this.slide.input.value = String(Math.round(this.eps));
    this.slide.out.textContent = this.dayLabel + ' ' + this._day();
    this.readout.replaceChildren(
      El('span', { class: 'sim-big' }, this.dayLabel + ' ' + this._day()),
      El('span', {}, this.riseLabel + '　' + hhmm(this._times().rise)),
      El('span', {}, this.midLabel + '　' + hhmm(this._times().mid)),
      El('span', {}, this.setLabel + '　' + hhmm(this._times().set))
    );
    this.orbit.render(); this.phase.render(); this.day.render();
  };

  /* 四捨五入會把 180° 算成第 16 天（14.75 → 15 → +1）。
     無條件捨去才會落在 1 / 8 / 15 / 23 這幾個課文裡的日子上。 */
  MoonOrbit.prototype._day = function () {
    return clamp(Math.floor(this.eps / 360 * this.cycleDays) + 1, 1,
      Math.round(this.cycleDays));
  };

  MoonOrbit.prototype._times = function (eps) {
    var e = eps === undefined ? this.eps : eps;
    var mid = 12 + e / 15;
    return { rise: mid - 6, mid: mid, set: mid + 6 };
  };

  MoonOrbit.prototype._fill = function (i) {
    var s = this.stops[i], r = this.rows[i], t = this._times(s.at);
    r.tr.classList.add('is-filled');
    r.cells.shape.replaceChildren(r.mini, El('span', {}, s.shape));
    r.cells.rise.textContent = hhmm(t.rise);
    r.cells.mid.textContent = hhmm(t.mid);
    r.cells.set.textContent = hhmm(t.set);

    /* 小圖是固定尺寸的，不用跟著版面長大，所以自己乘 dpr 畫一次就好。 */
    var dpr = Math.min(window.devicePixelRatio || 1, 3);
    r.mini.width = Math.round(34 * dpr); r.mini.height = Math.round(34 * dpr);
    var ctx = r.mini.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawPhase(ctx, 17, 17, 13, s.at * DEG,
      this.col.gold, fade(this.col.ink, 0.92), fade(this.col.dim, 0.7));
  };

  MoonOrbit.prototype._drawOrbit = function (ctx, w, h) {
    var c = this.col;
    var cx = w * 0.56, cy = h * 0.5;
    var R = Math.min(w * 0.30, h * 0.37);
    this.geo = { cx: cx, cy: cy, R: R };

    /* 光源：畫在左邊外面一點，加幾條平行光。
       平行是重點 —— 光源很遠，所以受光的永遠是左半邊。 */
    var g = ctx.createRadialGradient(-h * 0.1, cy, 4, -h * 0.1, cy, h * 0.62);
    g.addColorStop(0, fade(c.gold, 0.95));
    g.addColorStop(1, fade(c.gold, 0));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(-h * 0.1, cy, h * 0.62, 0, Math.PI * 2); ctx.fill();
    for (var k = -2; k <= 2; k++) {
      var y = cy + k * (h * 0.17);
      arrow(ctx, 6, y, cx - R - 22, y, fade(c.gold, 0.5), 2);
    }
    label(ctx, this.sunLabel, 8, 14, fade(c.gold, 0.9), 'left', 12);

    /* 軌道 */
    ctx.save();
    ctx.setLineDash([4, 6]);
    ctx.strokeStyle = fade(c.cyan, 0.4); ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();

    /* 要拖到的那幾個位置 */
    var self = this;
    this.stops.forEach(function (s, i) {
      var a = (180 + s.at) * DEG;
      var sx = cx + R * Math.cos(a), sy = cy - R * Math.sin(a);
      ctx.save();
      ctx.beginPath(); ctx.arc(sx, sy, 15, 0, Math.PI * 2);
      ctx.strokeStyle = self.locked[i] ? fade(c.lime, 0.95) : fade(c.cyan, 0.45);
      ctx.lineWidth = self.locked[i] ? 2.5 : 1.5;
      ctx.setLineDash(self.locked[i] ? [] : [3, 4]);
      ctx.stroke();
      ctx.restore();
      if (self.locked[i]) label(ctx, '✓', sx, sy, c.lime, 'center', 13);
    });

    /* 中間：我們站的地方。左半邊是白天。 */
    drawLitBall(ctx, cx, cy, 17, fade(c.navy, 0.95), fade(c.ink, 0.95), fade(c.cyan, 0.7));
    label(ctx, this.hereLabel, cx, cy + 32, fade(c.text, 0.8), 'center', 11);

    /* 外圈那顆球 */
    var a2 = (180 + this.eps) * DEG;
    var mx = cx + R * Math.cos(a2), my = cy - R * Math.sin(a2);
    dashedLine(ctx, cx, cy, mx, my, fade(c.cyan, 0.55), [4, 4], 1.4);
    glowDot(ctx, mx, my, 17, fade(c.cyan, 0.16), 0);
    drawLitBall(ctx, mx, my, 12, c.gold, fade(c.ink, 0.95), fade(c.text, 0.6));
    label(ctx, this.ballLabel, mx, my - 24, fade(c.cyan, 0.95), 'center', 11);
  };

  MoonOrbit.prototype._drawSeen = function (ctx, w, h) {
    var c = this.col, r = Math.min(w, h) * 0.42;
    ctx.save();
    ctx.beginPath(); ctx.arc(w / 2, h / 2, r + 6, 0, Math.PI * 2);
    ctx.fillStyle = fade(c.bg, 0.85); ctx.fill();
    ctx.restore();
    drawPhase(ctx, w / 2, h / 2, r, this.eps * DEG,
      c.gold, fade(c.ink, 0.92), fade(c.dim, 0.6));
  };

  /* 一天 24 小時的長條：中午在兩端，晚上在中間。
     這樣「整夜都看得到」會長成一條連在一起的亮帶，不會被切成兩半。 */
  MoonOrbit.prototype._drawDay = function (ctx, w, h) {
    var c = this.col;
    var pad = 10, bx = pad, bw = w - pad * 2, by = h * 0.30, bh = h * 0.34;
    function tx(t) { return bx + ((((t - 12) % 24) + 24) % 24) / 24 * bw; }

    ctx.fillStyle = fade(c.cyan, 0.08);
    ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = fade(c.ink, 0.75);
    ctx.fillRect(tx(18), by, bw / 2, bh);                 /* 18:00 → 06:00 是晚上 */

    var t = this._times(), r0 = (((t.rise - 12) % 24) + 24) % 24, s0 = r0 + 12;
    ctx.fillStyle = fade(c.gold, 0.75);
    ctx.fillRect(bx + r0 / 24 * bw, by + 2, (Math.min(s0, 24) - r0) / 24 * bw, bh - 4);
    if (s0 > 24) ctx.fillRect(bx, by + 2, (s0 - 24) / 24 * bw, bh - 4);

    ctx.strokeStyle = fade(c.dim, 0.5); ctx.lineWidth = 1;
    ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);

    for (var i = 0; i <= 4; i++) {
      var x = bx + i / 4 * bw;
      dashedLine(ctx, x, by, x, by + bh, fade(c.dim, 0.45), [2, 3], 1);
      label(ctx, this.clockLabels[i] || '', x, by + bh + 13, fade(c.dim, 0.95),
        i === 0 ? 'left' : (i === 4 ? 'right' : 'center'), 11);
    }
    label(ctx, this.upLabel, bx, by - 10, fade(c.gold, 0.95), 'left', 11);
    glowDot(ctx, tx(t.mid), by + bh / 2, 4, c.text, 6);
  };

  MoonOrbit.prototype.destroy = function () {
    if (this.orbit) this.orbit.stop();
    if (this.phase) this.phase.stop();
    if (this.day) this.day.stop();
  };

  /* ══════════════════════════════════════════════════
     StarDome —— 有些星星不是整年看得到
     ══════════════════════════════════════════════════

     面向正北看出去的星空。緯度、星星座標、名字全部由資料傳進來 ——
     星座的名字不該寫在引擎裡。

     算法是標準的時角公式：
       地方恆星時 LST = 當地時間 − 12 + 太陽赤經
       時角 HA = LST − 星星的赤經
       sin(高度) = sin(緯度)sin(赤緯) + cos(緯度)cos(赤緯)cos(時角)
     方位角用 acos 那一條算，時角為正（過了中天）就放到西邊。

     投影用最老實的那一種：橫軸是方位角、縱軸是高度，兩軸都等間距。
     變形有，但地平線是一條直線 —— 而這個元件整個重點就是
     「它會不會低到貼著地平線、甚至沉下去」，那條線必須是直的、可信的。

     沉到地平線下面的星星不擦掉，畫淡一點留在原地。
     「它沒有不見，是被地球擋住了」—— 這件事要看得到。
  */
  function StarDome(opts) {
    opts = opts || {};
    this.intro = opts.intro || '左右拖一下星空，或是換個季節，看看哪些星星會沉到地平線下面去。';
    this.lat = opts.latitude === undefined ? 25 : opts.latitude;
    this.latLabel = opts.latitudeLabel || '';
    this.groups = opts.groups || [];
    this.seasons = opts.seasons || [];
    this.dirLabels = opts.dirLabels || ['西北', '北', '東北'];
    this.horizonLabel = opts.horizonLabel || '地平線';
    this.underLabel = opts.underLabel || '地平線下（看不到）';
    this.hourLabel = opts.hourLabel || '幾點';
    this.seasonLabel = opts.seasonLabel || '季節';
    this.altLabel = opts.altLabel || '最高的那顆';
    this.tapHint = opts.tapHint || '點點看你覺得不會動的那一顆。';
    this.tapMiss = opts.tapMiss || '那一顆會跟著轉。再換一顆試試看。';
    this.hour = opts.hour === undefined ? 20 : opts.hour;
    this.season = 0;
    this.tapped = {};
    this.tasks = new Tasks(opts.tasks || []);
    this.taskDefs = opts.tasks || [];
    this.ending = new Ending({
      ask: opts.ask, why: opts.why, whyTitle: opts.whyTitle,
      doneText: opts.doneText || '三件事都做到了。',
    });
    if (!this.groups.length) console.error('StarDome：沒有傳 groups，畫不出任何星星');
  }

  /* 3/21 太陽赤經 0 時，之後每天往前約 24/365.25 小時。
     這是近似，但「秋天的前半夜」和「春天的前半夜」差了快十二個小時，
     近似值的誤差（幾分鐘）在這個尺度下完全不影響結論。 */
  StarDome.prototype._sunRa = function (month, day) {
    var cum = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
    var doy = cum[clamp((month || 1) - 1, 0, 11)] + (day || 15);
    var since = doy - 80;
    if (since < 0) since += 365;
    return since / 365.25 * 24;
  };

  StarDome.prototype._altaz = function (ha, dec) {
    var sl = Math.sin(this.lat * DEG), cl = Math.cos(this.lat * DEG);
    var sd = Math.sin(dec * DEG), cd = Math.cos(dec * DEG);
    var sinAlt = clamp(sl * sd + cl * cd * Math.cos(ha * DEG), -1, 1);
    var alt = Math.asin(sinAlt) / DEG;
    var cosAlt = Math.cos(alt * DEG), az = 0;
    if (cosAlt > 1e-6 && cl > 1e-6) {
      az = Math.acos(clamp((sd - sinAlt * sl) / (cosAlt * cl), -1, 1)) / DEG;
      if (Math.sin(ha * DEG) > 0) az = 360 - az;
    }
    return { alt: alt, az: az };
  };

  /** 這一刻每一顆星在哪裡。回傳的 az 已經換成「離正北幾度」，東邊為正。 */
  StarDome.prototype._sky = function () {
    var self = this;
    var s = this.seasons[this.season] || { month: 1, day: 15 };
    var lst = ((this.hour - 12 + this._sunRa(s.month, s.day)) % 24 + 24) % 24;
    return this.groups.map(function (g) {
      var stars = (g.stars || []).map(function (st) {
        var ha = ((lst - st.ra) % 24 + 24) % 24;
        if (ha > 12) ha -= 24;
        var p = self._altaz(ha * 15, st.dec);
        return { alt: p.alt, off: p.az > 180 ? p.az - 360 : p.az, name: st.name };
      });
      var top = stars.reduce(function (a, b) { return b.alt > a.alt ? b : a; },
        stars[0] || { alt: -99 });
      return { def: g, stars: stars, top: top };
    });
  };

  StarDome.prototype.mount = function (container) {
    var self = this;
    this.root = El('div', { class: 'sim-wrap star-wrap' });
    container.append(this.root);
    this.col = palette(container);

    this.cv = El('canvas', { class: 'sim-canvas star-sky' });
    this.readout = El('div', { class: 'sim-readout star-readout' });
    this.note = El('p', { class: 'sim-note', role: 'status' }, this.intro);

    var seasonRow = El('div', { class: 'sim-choices' },
      this.seasons.map(function (s, i) {
        var b = El('button', {
          class: 'sim-choice' + (i === 0 ? ' is-on' : ''), type: 'button',
        }, s.label);
        b.addEventListener('click', function () {
          self.season = i;
          self.root.querySelectorAll('.sim-choice').forEach(function (x, j) {
            x.classList.toggle('is-on', j === i);
          });
          buzz();
          self._update();
        });
        return b;
      }));

    this.slide = slider({
      min: 18, max: 30, step: 0.25, value: this.hour, label: this.hourLabel,
    });
    this.slide.input.addEventListener('input', function () {
      self.hour = Number(self.slide.input.value);
      self._update();
    });

    this.root.append(
      this.cv,
      El('div', { class: 'sim-row sim-row-choices' },
        El('span', { class: 'sim-row-label' }, this.seasonLabel), seasonRow),
      this.slide.el,
      this.readout,
      this.tasks.el,
      this.note,
      this.ending.el
    );

    this.paint = new Painter(this.cv, function (c, w, h) { self._draw(c, w, h); });

    /* 橫向拖 = 轉時間。一個晚上從左拖到右，星空就轉一圈給他看。 */
    onDrag(this.cv, {
      start: function () { self.dragFrom = self.hour; return true; },
      move: function (p, from) {
        if (!self.paint.w) return;
        self.hour = clamp(self.dragFrom + (p.x - from.x) / self.paint.w * 14, 18, 30);
        self.slide.input.value = String(self.hour);
        self._update();
      },
      tap: function (p) { self._tap(p); },
    });

    this._update();
    return this;
  };

  StarDome.prototype._tap = function (p) {
    var self = this, hit = null;
    (this.hits || []).forEach(function (s) {
      var d = Math.hypot(s.x - p.x, s.y - p.y);
      if (d < 26 && (!hit || d < hit.d)) hit = { g: s.g, d: d };
    });
    if (!hit) { this.note.textContent = this.tapHint; return; }
    this.tapped[hit.g] = true;
    var g = this.groups.filter(function (x) { return x.id === hit.g; })[0];
    var wanted = this.taskDefs.some(function (t) { return t.tap === hit.g; });
    this.note.textContent = wanted
      ? ((g && g.tapNote) || (g && g.label) || '')
      : this.tapMiss;
    buzz();
    void self;
    this._update();
  };

  StarDome.prototype._update = function () {
    var self = this;
    var sky = this._sky();
    this.slide.out.textContent = hhmm(this.hour);

    /* replaceChildren 不會自己攤平陣列 —— 直接丟進去會變成
       「[object HTMLSpanElement]」那一串字。用 apply 攤開。 */
    var parts = [El('span', { class: 'sim-big' },
      (this.seasons[this.season] || {}).label + '　' + hhmm(this.hour) +
      (this.latLabel ? '　' + this.latLabel : ''))];
    sky.forEach(function (g) {
      var a = Math.round(g.top.alt);
      parts.push(El('span', { class: a < 0 ? 'is-under' : '' },
        g.def.label + '　' + self.altLabel + ' ' + a + '°' +
        (a < 0 ? '（' + self.underLabel + '）' : '')));
    });
    this.readout.replaceChildren.apply(this.readout, parts);

    /* 任務：每次狀態變了就全部重算一次。
       「同時成立」的條件要這樣寫才對 —— 分開檢查會讓他在兩個時刻各做一半。 */
    this.taskDefs.forEach(function (t, i) {
      var ok = true;
      if (t.tap) ok = !!self.tapped[t.tap];
      (t.need || []).forEach(function (n) {
        var g = sky.filter(function (x) { return x.def.id === n.group; })[0];
        if (!g) { ok = false; return; }
        if (n.below && g.top.alt >= 0) ok = false;
        if (n.alt !== undefined && g.top.alt < n.alt) ok = false;
      });
      if (ok) self.tasks.mark(i);
    });
    if (this.tasks.allDone()) this.ending.open();

    this.paint.render();
  };

  StarDome.prototype._draw = function (ctx, w, h) {
    var c = this.col, self = this;
    var azSpan = 82, altMin = -16, altMax = 74;
    var top = 16, bot = 30;
    var kx = w / (azSpan * 2), ky = (h - top - bot) / (altMax - altMin);
    function X(off) { return w / 2 + clamp(off, -azSpan, azSpan) * kx; }
    function Y(alt) { return h - bot - (clamp(alt, altMin, altMax) - altMin) * ky; }

    var hy = Y(0);
    var g = ctx.createLinearGradient(0, top, 0, hy);
    g.addColorStop(0, fade(c.navy, 0.20));
    g.addColorStop(1, fade(c.ink, 0.65));
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, hy);

    /* 地平線下面：畫成一塊暗地，但星星照樣畫上去。 */
    ctx.fillStyle = fade(c.ink, 0.92);
    ctx.fillRect(0, hy, w, h - hy);
    ctx.strokeStyle = fade(c.lime, 0.8); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, hy); ctx.lineTo(w, hy); ctx.stroke();
    label(ctx, this.horizonLabel, w - 6, hy - 10, fade(c.lime, 0.9), 'right', 11);

    [0, 1, 2].forEach(function (i) {
      var x = X((i - 1) * azSpan * 0.92);
      label(ctx, self.dirLabels[i] || '', x, hy + 16, fade(c.text, 0.85),
        i === 0 ? 'left' : (i === 2 ? 'right' : 'center'), 12);
    });

    /* 高度刻度，30° 一條。沒有刻度，「低到貼著地平線」只是個印象。 */
    [30, 60].forEach(function (a) {
      dashedLine(ctx, 0, Y(a), w, Y(a), fade(c.dim, 0.25), [3, 6], 1);
      label(ctx, a + '°', 4, Y(a) - 8, fade(c.dim, 0.7), 'left', 10);
    });

    this.hits = [];
    this._sky().forEach(function (grp) {
      var col = grp.def.color === 'gold' ? c.gold
        : (grp.def.color === 'cyan' ? c.cyan : c.text);
      var pts = grp.stars.map(function (s) {
        return { x: X(s.off), y: Y(s.alt), under: s.alt < 0 };
      });
      (grp.def.lines || []).forEach(function (seg) {
        var a = pts[seg[0]], b = pts[seg[1]];
        if (!a || !b) return;
        ctx.save();
        ctx.strokeStyle = fade(col, (a.under && b.under) ? 0.16 : 0.45);
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        ctx.restore();
      });
      pts.forEach(function (p) {
        var big = grp.def.stars.length === 1;
        glowDot(ctx, p.x, p.y, big ? 5 : 3.4,
          p.under ? fade(col, 0.22) : col, p.under ? 0 : (big ? 14 : 8));
        self.hits.push({ x: p.x, y: p.y, g: grp.def.id });
      });
      var t = pts[0];
      if (t) {
        var showTag = self.tapped[grp.def.id] || !grp.def.hideLabel;
        if (showTag) {
          label(ctx, grp.def.label, clamp(t.x, 40, w - 40), t.y - 16,
            fade(col, grp.stars[0].alt < 0 ? 0.45 : 0.95), 'center', 12);
        }
      }
    });
  };

  StarDome.prototype.destroy = function () { if (this.paint) this.paint.stop(); };

  /* ══════════════════════════════════════════════════
     SunShadow —— 影子永遠和光源相反
     ══════════════════════════════════════════════════

     拖著光源走過天空，下面那根棍子的影子跟著變方向和長短。
     兩個畫面：上面是側面示意（只看高度），下面是從正上方往下看的方位圖
     —— 方向要從上面看才看得到，這是拆成兩張圖的唯一理由。

     高度和方位用和 StarDome 同一條公式算，影子長度 = 棍高 / tan(高度)，
     影子方位 = 光源方位 + 180°。中午光源在正南，所以影子指正北。
  */
  function SunShadow(opts) {
    opts = opts || {};
    this.intro = opts.intro || '拖著上面那顆球走過天空，看下面的影子怎麼變。';
    this.lat = opts.latitude === undefined ? 25 : opts.latitude;
    this.dec = opts.declination || 0;
    this.dirs = opts.dirs || ['北', '東北', '東', '東南', '南', '西南', '西', '西北'];
    this.poleLabel = opts.poleLabel || '棍子';
    this.sunLabel = opts.sunLabel || '光源';
    this.shadowLabel = opts.shadowLabel || '影子';
    this.timeLabel = opts.timeLabel || '時間';
    this.highLabel = opts.highLabel || '光源高度';
    this.lenLabel = opts.lenLabel || '影子長度';
    this.dirLabel = opts.dirLabel || '影子指向';
    this.sideNote = opts.sideNote || '側面示意圖：這一張只看光源的高度';
    this.topNote = opts.topNote || '從正上方往下看';
    this.sliderLabel = opts.sliderLabel || '把光源推過天空';
    this.ha = opts.startHa === undefined ? -60 : opts.startHa;
    this.taskDefs = opts.tasks || [];
    this.tasks = new Tasks(this.taskDefs);
    this.ending = new Ending({
      ask: opts.ask, why: opts.why, whyTitle: opts.whyTitle,
      doneText: opts.doneText || '三個位置都找到了。',
    });
  }

  SunShadow.prototype._state = function () {
    var sl = Math.sin(this.lat * DEG), cl = Math.cos(this.lat * DEG);
    var sd = Math.sin(this.dec * DEG), cd = Math.cos(this.dec * DEG);
    var sinAlt = clamp(sl * sd + cl * cd * Math.cos(this.ha * DEG), -1, 1);
    var alt = Math.asin(sinAlt) / DEG;
    var cosAlt = Math.cos(alt * DEG), az = 180;
    if (cosAlt > 1e-6 && cl > 1e-6) {
      az = Math.acos(clamp((sd - sinAlt * sl) / (cosAlt * cl), -1, 1)) / DEG;
      if (Math.sin(this.ha * DEG) > 0) az = 360 - az;
    }
    var len = alt > 0.5 ? 1 / Math.tan(alt * DEG) : 120;
    return { alt: alt, az: az, shadowAz: norm360(az + 180), len: len,
      time: 12 + this.ha / 15 };
  };

  SunShadow.prototype.mount = function (container) {
    var self = this;
    this.root = El('div', { class: 'sim-wrap sun-wrap' });
    container.append(this.root);
    this.col = palette(container);

    this.sideCv = El('canvas', { class: 'sim-canvas sun-side' });
    this.topCv = El('canvas', { class: 'sim-canvas sun-top' });
    this.readout = El('div', { class: 'sim-readout' });
    this.note = El('p', { class: 'sim-note', role: 'status' }, this.intro);

    this.slide = slider({
      min: -88, max: 88, step: 1, value: this.ha, label: this.sliderLabel,
    });
    this.slide.input.addEventListener('input', function () {
      self.ha = Number(self.slide.input.value);
      self._update();
    });

    this.root.append(
      this.sideCv,
      El('p', { class: 'sim-cap' }, this.sideNote),
      this.slide.el,
      this.topCv,
      El('p', { class: 'sim-cap' }, this.topNote),
      this.readout, this.tasks.el, this.note, this.ending.el
    );

    this.side = new Painter(this.sideCv, function (c, w, h) { self._drawSide(c, w, h); });
    this.top = new Painter(this.topCv, function (c, w, h) { self._drawTop(c, w, h); });

    onDrag(this.sideCv, {
      start: function (p) { self._fromX(p); return true; },
      move: function (p) { self._fromX(p); },
    });

    this._update();
    return this;
  };

  SunShadow.prototype._fromX = function (p) {
    if (!this.side.w) return;
    var pad = 22;
    this.ha = clamp((p.x - pad) / (this.side.w - pad * 2) * 176 - 88, -88, 88);
    this.slide.input.value = String(Math.round(this.ha));
    this._update();
  };

  SunShadow.prototype._update = function () {
    var self = this, s = this._state();
    this.slide.out.textContent = hhmm(s.time);
    var dir = this.dirs[Math.round(s.shadowAz / 45) % 8];
    this.readout.replaceChildren(
      El('span', { class: 'sim-big' }, this.timeLabel + '　' + hhmm(s.time)),
      El('span', {}, this.highLabel + '　' + Math.round(s.alt) + '°'),
      El('span', {}, this.dirLabel + '　' + dir),
      El('span', {}, this.lenLabel + '　' +
        (s.len > 20 ? '＞20' : (Math.round(s.len * 10) / 10)) + ' 倍')
    );

    this.taskDefs.forEach(function (t, i) {
      var n = t.need || {}, ok = true;
      if (n.minAlt !== undefined && s.alt < n.minAlt) ok = false;
      if (n.shadowAz !== undefined &&
        Math.abs(angleGap(s.shadowAz, n.shadowAz)) > (n.within || 15)) ok = false;
      if (ok && self.tasks.mark(i) && t.why) self.note.textContent = t.why;
    });
    if (this.tasks.allDone()) this.ending.open();

    this.side.render(); this.top.render();
  };

  SunShadow.prototype._drawSide = function (ctx, w, h) {
    var c = this.col, s = this._state();
    var pad = 22, gy = h - 26, skyH = h - 50;
    function X(ha) { return pad + (ha + 88) / 176 * (w - pad * 2); }
    function Y(alt) { return gy - alt / 90 * skyH; }

    ctx.strokeStyle = fade(c.lime, 0.75); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();

    ctx.save();                                   /* 光源整天走過的那條弧 */
    ctx.setLineDash([4, 5]);
    ctx.strokeStyle = fade(c.gold, 0.35); ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (var a = -88; a <= 88; a += 4) {
      var sinAlt = Math.sin(this.lat * DEG) * Math.sin(this.dec * DEG) +
        Math.cos(this.lat * DEG) * Math.cos(this.dec * DEG) * Math.cos(a * DEG);
      var alt = Math.asin(clamp(sinAlt, -1, 1)) / DEG;
      if (a === -88) ctx.moveTo(X(a), Y(Math.max(alt, 0)));
      else ctx.lineTo(X(a), Y(Math.max(alt, 0)));
    }
    ctx.stroke();
    ctx.restore();

    var px = w / 2, ph = Math.min(44, skyH * 0.26);   /* 棍子 */
    ctx.strokeStyle = c.text; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(px, gy); ctx.lineTo(px, gy - ph); ctx.stroke();
    label(ctx, this.poleLabel, px + 8, gy - ph - 8, fade(c.text, 0.85), 'left', 11);

    /* 影子：方向在這張側面圖上只是示意（左右和光源相反），長短是真的。 */
    var sx = s.alt > 0.5 ? ph * Math.min(s.len, 6) : ph * 6;
    var dirSign = this.ha < 0 ? 1 : -1;
    ctx.save();
    ctx.fillStyle = fade(c.ink, 0.85);
    ctx.beginPath();
    ctx.moveTo(px, gy - 3);
    ctx.lineTo(px + dirSign * sx, gy - 1);
    ctx.lineTo(px + dirSign * sx, gy + 4);
    ctx.lineTo(px, gy + 4);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = fade(c.dim, 0.8); ctx.lineWidth = 1; ctx.stroke();
    ctx.restore();

    var ux = X(this.ha), uy = Y(Math.max(s.alt, 0));   /* 光源 */
    dashedLine(ctx, ux, uy, px, gy - ph, fade(c.gold, 0.5), [4, 4], 1.4);
    glowDot(ctx, ux, uy, 13, c.gold, 18);
    label(ctx, this.sunLabel, ux, uy - 22, fade(c.gold, 0.95), 'center', 11);
    label(ctx, Math.round(s.alt) + '°', ux, uy + 23, fade(c.gold, 0.8), 'center', 11);
  };

  SunShadow.prototype._drawTop = function (ctx, w, h) {
    var c = this.col, s = this._state();
    var cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.40;

    ctx.strokeStyle = fade(c.cyan, 0.35); ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
    for (var i = 0; i < 4; i++) {
      var a = i * 90 * DEG;
      var lx = cx + (R + 14) * Math.sin(a), ly = cy - (R + 14) * Math.cos(a);
      label(ctx, this.dirs[i * 2], lx, ly, fade(c.text, 0.85), 'center', 12);
      dashedLine(ctx, cx, cy, cx + R * Math.sin(a), cy - R * Math.cos(a),
        fade(c.dim, 0.25), [3, 5], 1);
    }

    /* 影子長度壓成根號，不然中午那一下短到看不見、清晨那一下又衝出畫面。 */
    var pr = R * clamp(Math.sqrt(Math.min(s.len, 20) / 5), 0.12, 1);
    var sa = s.shadowAz * DEG;
    var ex = cx + pr * Math.sin(sa), ey = cy - pr * Math.cos(sa);
    ctx.save();
    ctx.strokeStyle = fade(c.ink, 0.95); ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.strokeStyle = fade(c.dim, 0.9); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.restore();
    label(ctx, this.shadowLabel, ex, ey - 14, fade(c.text, 0.9), 'center', 11);

    var ua = s.az * DEG;                            /* 光源在影子的正對面 */
    glowDot(ctx, cx + R * 0.92 * Math.sin(ua), cy - R * 0.92 * Math.cos(ua),
      8, c.gold, 14);
    glowDot(ctx, cx, cy, 5, c.text, 0);
  };

  SunShadow.prototype.destroy = function () {
    if (this.side) this.side.stop();
    if (this.top) this.top.stop();
  };

  /* ══════════════════════════════════════════════════
     WaveShape —— 兩條滑桿互不相干
     ══════════════════════════════════════════════════

     一條滑桿管高低（振幅），一條管疏密（頻率）。
     重點不在波畫得多漂亮，而在「只動一條，另一件事完全沒變」——
     所以畫面上永遠留著一條基準波當對照，而且三個任務分別是：

       只讓它更大（另一條不准動）
       只讓它更密（另一條不准動）
       又小又密

     第三個任務特別重要：如果兩件事真的是同一件事，「小聲的高音」
     就不可能存在。他做得出來，那個等號就自己垮了。

     「聽聽看」用瀏覽器內建的 WebAudio 合成一個單音，沒有外部檔案、
     沒有外部函式庫。按鈕觸發，所以不會自己響。
  */
  function WaveShape(opts) {
    opts = opts || {};
    this.intro = opts.intro || '兩條滑桿各管一件事。一次只動一條，看另一件事會不會跟著變。';
    this.ampLabel = opts.ampLabel || '上下的幅度';
    this.freqLabel = opts.freqLabel || '一秒鐘抖幾下';
    this.baseLabel = opts.baseLabel || '基準（淡的那一條）';
    this.listenLabel = opts.listenLabel || '聽聽看';
    this.ampWords = opts.ampWords || ['比基準小', '和基準一樣', '比基準大'];
    this.freqWords = opts.freqWords || ['比基準疏', '和基準一樣', '比基準密'];
    this.steps = opts.steps || 7;
    this.amp0 = opts.amp || 3;
    this.freq0 = opts.freq || 3;
    this.amp = this.amp0;
    this.freq = this.freq0;
    this.taskDefs = opts.tasks || [];
    this.tasks = new Tasks(this.taskDefs);
    this.ending = new Ending({
      ask: opts.ask, why: opts.why, whyTitle: opts.whyTitle,
      doneText: opts.doneText || '三個都做出來了。',
    });
  }

  /** 單音。沒有 WebAudio 就安靜地算了 —— 聲音本來就是加分的。 */
  WaveShape.prototype._tone = function () {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      if (!WaveShape._ctx) WaveShape._ctx = new AC();
      var c = WaveShape._ctx;
      if (c.state === 'suspended' && c.resume) c.resume();
      var hz = 196 * Math.pow(2, (this.freq - 1) / 3);
      var gain = 0.02 + (this.amp - 1) / (this.steps - 1) * 0.20;
      var o = c.createOscillator(), g = c.createGain(), t0 = c.currentTime;
      o.type = 'sine'; o.frequency.value = hz;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(gain, t0 + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.75);
      o.connect(g); g.connect(c.destination);
      o.start(t0); o.stop(t0 + 0.8);
      return true;
    } catch (e) { return false; }
  };

  WaveShape.prototype.mount = function (container) {
    var self = this;
    this.root = El('div', { class: 'sim-wrap wave-wrap' });
    container.append(this.root);
    this.col = palette(container);

    this.cv = El('canvas', { class: 'sim-canvas wave-cv' });
    this.readout = El('div', { class: 'sim-readout' });
    this.note = El('p', { class: 'sim-note', role: 'status' }, this.intro);

    this.ampS = slider({ min: 1, max: this.steps, step: 1, value: this.amp,
      label: this.ampLabel });
    this.freqS = slider({ min: 1, max: this.steps, step: 1, value: this.freq,
      label: this.freqLabel });
    this.ampS.input.addEventListener('input', function () {
      self.amp = Number(self.ampS.input.value); self._update();
    });
    this.freqS.input.addEventListener('input', function () {
      self.freq = Number(self.freqS.input.value); self._update();
    });

    var listen = El('button', { class: 'sim-btn', type: 'button' }, this.listenLabel);
    listen.addEventListener('click', function () { self._tone(); buzz(); });

    this.root.append(
      this.cv,
      El('p', { class: 'sim-cap' }, this.baseLabel),
      this.ampS.el, this.freqS.el,
      El('div', { class: 'sim-btn-row' }, listen),
      this.readout, this.tasks.el, this.note, this.ending.el
    );

    this.paint = new Painter(this.cv, function (c, w, h) { self._draw(c, w, h); });

    /* 動起來才看得出「抖得比較快」。會暈的人關掉動畫，波形照樣是對的。 */
    if (!reduced()) {
      var tick = function () {
        self.phase = (self.phase || 0) + 0.05;
        self.paint.render();
        self.raf = window.requestAnimationFrame(tick);
      };
      this.raf = window.requestAnimationFrame(tick);
    }

    this._update();
    return this;
  };

  WaveShape.prototype._update = function () {
    var self = this;
    var da = this.amp - this.amp0, df = this.freq - this.freq0;
    var word = function (d, ws) { return d < 0 ? ws[0] : (d === 0 ? ws[1] : ws[2]); };
    this.ampS.out.textContent = String(this.amp);
    this.freqS.out.textContent = String(this.freq);
    this.readout.replaceChildren(
      El('span', { class: 'sim-big' }, this.ampLabel + '：' + word(da, this.ampWords)),
      El('span', { class: 'sim-big' }, this.freqLabel + '：' + word(df, this.freqWords))
    );

    this.taskDefs.forEach(function (t, i) {
      var n = t.need || {}, ok = true;
      if (n.amp === 'up' && da <= 0) ok = false;
      if (n.amp === 'down' && da >= 0) ok = false;
      if (n.amp === 'same' && da !== 0) ok = false;
      if (n.freq === 'up' && df <= 0) ok = false;
      if (n.freq === 'down' && df >= 0) ok = false;
      if (n.freq === 'same' && df !== 0) ok = false;
      if (ok && self.tasks.mark(i) && t.why) self.note.textContent = t.why;
    });
    if (this.tasks.allDone()) this.ending.open();

    this.paint.render();
  };

  WaveShape.prototype._draw = function (ctx, w, h) {
    var c = this.col, self = this;
    var mid = h / 2, pad = 14, span = w - pad * 2;
    var unit = (h / 2 - 18) / this.steps;

    dashedLine(ctx, 0, mid, w, mid, fade(c.dim, 0.45), [4, 5], 1);

    function wave(amp, freq, color, width, dash) {
      var A = amp * unit, k = freq * 2 * Math.PI / span;
      ctx.save();
      if (dash) ctx.setLineDash(dash);
      ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineJoin = 'round';
      ctx.beginPath();
      for (var x = 0; x <= span; x += 2) {
        var y = mid - A * Math.sin(k * x - (self.phase || 0));
        if (!x) ctx.moveTo(pad + x, y); else ctx.lineTo(pad + x, y);
      }
      ctx.stroke();
      ctx.restore();
    }

    wave(this.amp0, this.freq0, fade(c.dim, 0.55), 1.6, [5, 5]);
    wave(this.amp, this.freq, c.cyan, 2.6, null);

    /* 幅度：第一個波峰旁邊的雙箭頭。 */
    var A = this.amp * unit;
    var cx = pad + span / (this.freq * 4) + (this.phase || 0) * span / (this.freq * 2 * Math.PI);
    cx = pad + (((cx - pad) % (span / this.freq)) + span / this.freq) % (span / this.freq);
    arrow(ctx, cx, mid, cx, mid - A, fade(c.lime, 0.9), 1.6);
    arrow(ctx, cx, mid - A, cx, mid, fade(c.lime, 0.9), 1.6);

    /* 疏密：一個完整波長的橫向括號。 */
    var wl = span / this.freq, y0 = h - 10;
    arrow(ctx, pad, y0, pad + wl, y0, fade(c.gold, 0.9), 1.6);
    arrow(ctx, pad + wl, y0, pad, y0, fade(c.gold, 0.9), 1.6);
    label(ctx, String(this.freq), pad + wl / 2, y0 - 10, fade(c.gold, 0.95), 'center', 11);
  };

  WaveShape.prototype.destroy = function () {
    if (this.raf) window.cancelAnimationFrame(this.raf);
    if (this.paint) this.paint.stop();
  };

  /* ══════════════════════════════════════════════════
     LightRay —— 直線、彈回來、轉個彎
     ══════════════════════════════════════════════════

     三個情境共用一塊畫布，各有各要他做到的事：

       straight  把光源拖近拖遠，讓影子比標記大、再比標記小。
                 （課本的題目問「手電筒靠近，影子會變大還是變小」——
                   這裡他自己拖一次就知道，而且知道為什麼。）
       mirror    轉鏡子，讓彈回來的光打中目標；再轉到光原路彈回去。
       water     光從水裡射出來，在水面轉個彎才進到我們的眼睛。
                 改變斜度看它彎多少；垂直射出來完全不彎。

     物理：反射用 r = d − 2(d·n)n；折射用 sinθ₁ / sinθ₂ = n₂ / n₁。

     方向是照課文走的：課文寫「光 → 從水進到空氣 → 轉個彎繼續走」，
     筷子和游泳池這兩個例子也都是水裡的光射出來進到眼睛。
     反過來畫（空氣射進水裡）看起來一樣漂亮，但結論就接不上筷子了。

     水往空氣是「離開法線」，所以空氣那一側的角度比較大，
     最多只能到 48.75 度（再斜就全反射了，那超出課文）。滑桿因此停在 46 度。

     折射那邊同時畫兩條虛線：一條是「如果不彎會走到哪裡」，
     一條是把眼睛看到的光往回延長 —— 第二條停的地方就是
     「眼睛以為筷子在哪裡」。沒有那兩條線，彎了多少是看不出來的。
  */
  function LightRay(opts) {
    opts = opts || {};
    this.intro = opts.intro || '三個情境各有要做到的事。做完一個再換下一個。';
    this.modes = opts.modes || [];
    this.L = opts.labels || {};
    this.ratio = opts.ratio || 1.33;
    this.ending = new Ending({
      ask: opts.ask, why: opts.why, whyTitle: opts.whyTitle,
      doneText: opts.doneText || '三個情境都做完了。',
    });
    this.mode = 0;
    this.lampX = 0.267;       /* 直線傳播：光源位置。這個值讓影子剛好等於標記 */
    this.tilt = -20;          /* 鏡子的傾角，度 */
    this.inAngle = 25;        /* 光在水裡的斜度，度。兩個任務都不會一開始就成立 */
    var self = this;
    this.boards = this.modes.map(function (m) {
      var t = new Tasks(m.tasks || []);
      var end = new Ending({
        why: m.why, whyTitle: m.whyTitle || opts.whyTitle,
        doneText: m.doneText, ask: m.ask,
      });
      t.onAll = function () { end.open(); self._checkAll(); };
      return { tasks: t, end: end, defs: m.tasks || [] };
    });
    if (!this.modes.length) console.error('LightRay：沒有傳 modes，畫不出任何情境');
  }

  LightRay.prototype._checkAll = function () {
    var done = this.boards.every(function (b) { return b.tasks.allDone(); });
    if (done) this.ending.open();
  };

  LightRay.prototype.mount = function (container) {
    var self = this;
    this.root = El('div', { class: 'sim-wrap ray-wrap' });
    container.append(this.root);
    this.col = palette(container);

    this.cv = El('canvas', { class: 'sim-canvas ray-cv' });
    this.readout = El('div', { class: 'sim-readout' });
    this.note = El('p', { class: 'sim-note', role: 'status' }, this.intro);
    this.modeNote = El('p', { class: 'sim-cap' });

    this.tabs = El('div', { class: 'sim-choices' }, this.modes.map(function (m, i) {
      var b = El('button', {
        class: 'sim-choice' + (i === 0 ? ' is-on' : ''), type: 'button',
      }, m.label);
      b.addEventListener('click', function () { self._mode(i); });
      return b;
    }));

    this.slide = slider({ min: 0, max: 100, step: 1, value: 50, label: '　' });
    this.slide.input.addEventListener('input', function () {
      self._fromSlider(Number(self.slide.input.value));
    });

    this.taskHost = El('div', { class: 'ray-tasks' });

    this.root.append(this.tabs, this.cv, this.modeNote, this.slide.el,
      this.readout, this.taskHost, this.note, this.ending.el);

    this.paint = new Painter(this.cv, function (c, w, h) { self._draw(c, w, h); });

    onDrag(this.cv, {
      start: function (p) { self._drag(p); return true; },
      move: function (p) { self._drag(p); },
    });

    this._mode(0);
    return this;
  };

  LightRay.prototype._mode = function (i) {
    var self = this;
    this.mode = i;
    this.root.querySelectorAll('.sim-choice').forEach(function (x, j) {
      x.classList.toggle('is-on', j === i);
    });
    var m = this.modes[i] || {};
    this.modeNote.textContent = m.note || '';
    this.taskHost.replaceChildren(this.boards[i].tasks.el, this.boards[i].end.el);
    var s = this.slide;
    s.input.setAttribute('aria-label', m.sliderLabel || '');
    s.el.querySelector('.sim-row-label').textContent = m.sliderLabel || '';
    /* 範圍要跟著情境換。三個情境共用一條 0~100 的話，
       每個情境都有大半條是拖了不會動的。 */
    if (m.id === 'ray-line') {
      s.input.min = '5'; s.input.max = '34';
      s.input.value = String(Math.round(this.lampX * 100));
    } else if (m.id === 'ray-mirror') {
      s.input.min = '0'; s.input.max = '100';
      s.input.value = String(Math.round(this.tilt + 60));
    } else {
      s.input.min = '0'; s.input.max = '46';
      s.input.value = String(Math.round(this.inAngle));
    }
    buzz();
    void self;
    this._update();
  };

  LightRay.prototype._fromSlider = function (v) {
    var m = this.modes[this.mode] || {};
    if (m.id === 'ray-line') this.lampX = clamp(v / 100, 0.05, 0.34);
    else if (m.id === 'ray-mirror') this.tilt = clamp(v - 60, -60, 40);
    else this.inAngle = clamp(v, 0, 46);
    this._update();
  };

  LightRay.prototype._drag = function (p) {
    var m = this.modes[this.mode] || {}, g = this.geo;
    if (!g) return;
    if (m.id === 'ray-line') {
      this.lampX = clamp(p.x / g.w, 0.05, 0.34);
      this.slide.input.value = String(Math.round(this.lampX * 100));
    } else if (m.id === 'ray-mirror') {
      var a = Math.atan2(p.y - g.my, p.x - g.mx) / DEG;
      if (a > 90) a -= 180; if (a < -90) a += 180;
      this.tilt = clamp(a, -60, 40);
      this.slide.input.value = String(Math.round(this.tilt + 60));
    } else {
      /* 水裡的光源一律畫在垂直線左邊、水面下，所以只看「往左下偏多少」。
         拖到右邊就是 0 度（垂直射出來），不要讓光源整個跳到另一邊。 */
      var dx = g.px - p.x, dy = p.y - g.py;
      this.inAngle = clamp(Math.atan2(dx, Math.max(dy, 1)) / DEG, 0, 46);
      this.slide.input.value = String(Math.round(this.inAngle));
    }
    this._update();
  };

  LightRay.prototype._update = function () {
    var self = this, m = this.modes[this.mode] || {}, b = this.boards[this.mode];
    var L = this.L, out = [];
    var st = this._solve();

    if (m.id === 'ray-line') {
      out.push((L.distance || '光源到擋住它的東西') + '　' +
        Math.round(st.gap) + ' ' + (L.unitStep || '格'));
      out.push((L.shadow || '影子') + '　' + (Math.round(st.ratio * 10) / 10) + ' 倍');
      out.push(st.bigger ? (L.biggerWord || '比標記大')
        : (st.smaller ? (L.smallerWord || '比標記小') : (L.sameWord || '和標記差不多')));
    } else if (m.id === 'ray-mirror') {
      out.push((L.inAngle || '入射角') + '　' + Math.round(st.inA) + '°');
      out.push((L.outAngle || '反射角') + '　' + Math.round(st.inA) + '°');
      out.push(st.hit ? (L.hitWord || '打中了') : (L.missWord || '還沒打中'));
    } else {
      /* 水往空氣是離開垂直線，所以空氣那一側的角度比較大，差要反過來減。 */
      out.push((L.waterIn || L.inAngle || '在水裡的角度') + '　' +
        Math.round(st.inA) + '°');
      out.push((L.refrAngle || '轉彎後的角度') + '　' + Math.round(st.outA) + '°');
      out.push((L.bendWord || '轉了') + ' ' + Math.round(st.outA - st.inA) + '°');
    }
    this.readout.replaceChildren.apply(this.readout, out.map(function (t, k) {
      return El('span', k ? {} : { class: 'sim-big' }, t);
    }));

    b.defs.forEach(function (t, i) {
      var n = t.need || {}, ok = true;
      if (n.shadow === 'bigger' && !st.bigger) ok = false;
      if (n.shadow === 'smaller' && !st.smaller) ok = false;
      if (n.hit && !st.hit) ok = false;
      if (n.incidence !== undefined &&
        Math.abs(st.inA - n.incidence) > (n.within || 4)) ok = false;
      if (n.minIncidence !== undefined && st.inA < n.minIncidence) ok = false;
      if (ok && b.tasks.mark(i) && t.why) self.note.textContent = t.why;
    });

    this.paint.render();
  };

  /* 三個情境的幾何。畫圖和判斷任務都讀這一份，不要算兩次。 */
  LightRay.prototype._solve = function () {
    var g = this.geo || { w: 320, h: 240 };
    var w = g.w, h = g.h, m = this.modes[this.mode] || {};

    if (m.id === 'ray-line') {
      var bx = w * 0.54, wx = w * 0.95, lx = w * this.lampX, ly = h * 0.5;
      var bh = h * 0.22;
      var k = (wx - lx) / Math.max(bx - lx, 1);
      var shadow = bh * k;
      var mark = h * 0.55;
      /* 「比標記大」和「比標記小」中間留一成的中間地帶。
         沒有這一段的話，一載進來必定有一個任務已經成立 ——
         那就不是他做到的，是送他的。 */
      return { kind: 'ray-line', lx: lx, ly: ly, bx: bx, wx: wx, bh: bh,
        shadow: shadow, mark: mark, ratio: k,
        bigger: shadow > mark * 1.1, smaller: shadow < mark * 0.9,
        gap: (bx - lx) / w * 10 };
    }
    if (m.id === 'ray-mirror') {
      var mx = w * 0.46, my = h * 0.70;
      var sx = w * 0.08, sy = h * 0.14;
      var tx = w * 0.88, ty = h * 0.22;
      var d = { x: mx - sx, y: my - sy };
      var dl = Math.hypot(d.x, d.y); d.x /= dl; d.y /= dl;
      var t = this.tilt * DEG;
      var n = { x: Math.sin(t), y: -Math.cos(t) };        /* 鏡面的法線 */
      var dot = d.x * n.x + d.y * n.y;
      var r = { x: d.x - 2 * dot * n.x, y: d.y - 2 * dot * n.y };
      var inA = Math.abs(Math.acos(clamp(Math.abs(dot), -1, 1)) / DEG);
      /* 反射線離目標多近。t<0 表示打到反方向去了，不算。 */
      var vx = tx - mx, vy = ty - my;
      var proj = vx * r.x + vy * r.y;
      var dist = proj > 0 ? Math.abs(vx * r.y - vy * r.x) : 9999;
      return { kind: 'ray-mirror', mx: mx, my: my, sx: sx, sy: sy, tx: tx, ty: ty,
        d: d, n: n, r: r, inA: inA, hit: dist < 20, tilt: t };
    }
    /* 光在水裡（下面），射出來進到空氣（上面）—— 課文就是這個方向。
       離開法線，所以空氣那一側的角度比較大。 */
    var px = w * 0.5, py = h * 0.44;
    var i1 = clamp(this.inAngle, 0, 46) * DEG;
    var t2 = Math.asin(clamp(Math.sin(i1) * this.ratio, -1, 1));
    return { kind: 'ray-water', px: px, py: py, inA: this.inAngle,
      outA: t2 / DEG, i1: i1, t2: t2 };
  };

  LightRay.prototype._draw = function (ctx, w, h) {
    this.geo = { w: w, h: h };
    var m = this.modes[this.mode] || {};
    var s = this._solve();
    if (m.id === 'ray-mirror') { this.geo.mx = s.mx; this.geo.my = s.my; }
    if (m.id === 'ray-water') { this.geo.px = s.px; this.geo.py = s.py; }
    if (s.kind === 'ray-line') this._drawStraight(ctx, w, h, s);
    else if (s.kind === 'ray-mirror') this._drawMirror(ctx, w, h, s);
    else this._drawWater(ctx, w, h, s);
  };

  LightRay.prototype._drawStraight = function (ctx, w, h, s) {
    var c = this.col, L = this.L;
    var top = s.ly - s.bh / 2, bot = s.ly + s.bh / 2;
    function hitY(py) { return s.ly + (py - s.ly) * (s.wx - s.lx) / (s.bx - s.lx); }
    var yT = hitY(top), yB = hitY(bot);

    ctx.save();                                   /* 照得到的地方 */
    ctx.fillStyle = fade(c.gold, 0.10);
    ctx.beginPath();
    ctx.moveTo(s.lx, s.ly); ctx.lineTo(s.wx, 0); ctx.lineTo(s.wx, h); ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.save();                                   /* 影子 */
    ctx.fillStyle = fade(c.ink, 0.92);
    ctx.beginPath();
    ctx.moveTo(s.bx, top); ctx.lineTo(s.wx, yT);
    ctx.lineTo(s.wx, yB); ctx.lineTo(s.bx, bot); ctx.closePath();
    ctx.fill();
    ctx.restore();

    [top, bot].forEach(function (py) {
      ctx.save();
      ctx.strokeStyle = fade(c.gold, 0.85); ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(s.lx, s.ly); ctx.lineTo(s.wx, hitY(py)); ctx.stroke();
      ctx.restore();
    });

    ctx.fillStyle = fade(c.navy, 0.95);           /* 擋住光的東西 */
    ctx.fillRect(s.bx - 5, top, 10, s.bh);
    ctx.fillStyle = fade(c.text, 0.18);           /* 牆 */
    ctx.fillRect(s.wx, 0, w - s.wx, h);
    ctx.fillStyle = fade(c.ink, 0.95);
    ctx.fillRect(s.wx, yT, w - s.wx, yB - yT);

    /* 標記：要比它大、也要比它小，所以兩個任務都看得到基準在哪。 */
    var mTop = s.ly - s.mark / 2, mBot = s.ly + s.mark / 2;
    dashedLine(ctx, s.wx - 16, mTop, w, mTop, fade(c.lime, 0.9), [4, 4], 1.6);
    dashedLine(ctx, s.wx - 16, mBot, w, mBot, fade(c.lime, 0.9), [4, 4], 1.6);
    label(ctx, L.mark || '標記', s.wx - 20, mTop - 8, fade(c.lime, 0.95), 'right', 11);

    glowDot(ctx, s.lx, s.ly, 11, c.gold, 20);
    /* 光源會被拖到很靠邊，標籤置中就會被畫布切掉。夾在兩邊各 40px 之內。 */
    label(ctx, L.lamp || '拖我', clamp(s.lx, 42, w - 42), s.ly - 22,
      fade(c.gold, 0.95), 'center', 11);
    label(ctx, L.board || '', s.bx, top - 10, fade(c.navy, 0.95), 'center', 11);
    label(ctx, L.shadow || '', s.wx - 8, (yT + yB) / 2, fade(c.text, 0.8), 'right', 11);
  };

  LightRay.prototype._drawMirror = function (ctx, w, h, s) {
    var c = this.col, L = this.L;
    var half = Math.min(w, h) * 0.30;
    var ex = Math.cos(s.tilt) * half, ey = Math.sin(s.tilt) * half;

    ctx.save();                                   /* 鏡子 */
    ctx.strokeStyle = fade(c.cyan, 0.95); ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(s.mx - ex, s.my - ey); ctx.lineTo(s.mx + ex, s.my + ey);
    ctx.stroke();
    ctx.restore();
    glowDot(ctx, s.mx + ex, s.my + ey, 9, fade(c.cyan, 0.9), 10);
    label(ctx, L.mirror || '轉我', s.mx + ex, s.my + ey + 18, fade(c.cyan, 0.95),
      'center', 11);

    dashedLine(ctx, s.mx, s.my, s.mx + s.n.x * 46, s.my + s.n.y * 46,
      fade(c.dim, 0.8), [4, 4], 1.4);
    label(ctx, L.normal || '法線', s.mx + s.n.x * 56, s.my + s.n.y * 56,
      fade(c.dim, 0.95), 'center', 10);

    arrow(ctx, s.sx, s.sy, s.mx, s.my, c.gold, 2.4);
    var far = Math.max(w, h) * 1.4;
    arrow(ctx, s.mx, s.my, s.mx + s.r.x * far * 0.5, s.my + s.r.y * far * 0.5,
      s.hit ? c.lime : fade(c.gold, 0.8), 2.4);

    ctx.save();                                   /* 目標 */
    ctx.strokeStyle = s.hit ? c.lime : fade(c.text, 0.6);
    ctx.lineWidth = s.hit ? 3 : 2;
    ctx.beginPath(); ctx.arc(s.tx, s.ty, 14, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(s.tx, s.ty, 5, 0, Math.PI * 2);
    ctx.fillStyle = s.hit ? c.lime : fade(c.text, 0.5); ctx.fill();
    ctx.restore();
    label(ctx, L.target || '目標', s.tx, s.ty - 24,
      s.hit ? c.lime : fade(c.text, 0.75), 'center', 11);

    glowDot(ctx, s.sx, s.sy, 10, c.gold, 18);
    label(ctx, L.lamp || '', s.sx + 14, s.sy - 4, fade(c.gold, 0.95), 'left', 11);
    label(ctx, Math.round(s.inA) + '°', s.mx - 26, s.my - 22, fade(c.gold, 0.95),
      'center', 12);
    label(ctx, Math.round(s.inA) + '°', s.mx + 26, s.my - 22,
      s.hit ? c.lime : fade(c.gold, 0.95), 'center', 12);
  };

  LightRay.prototype._drawWater = function (ctx, w, h, s) {
    var c = this.col, L = this.L;
    var R = Math.min(w, h) * 0.38;

    ctx.fillStyle = fade(c.navy, 0.22);
    ctx.fillRect(0, s.py, w, h - s.py);
    ctx.strokeStyle = fade(c.cyan, 0.8); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, s.py); ctx.lineTo(w, s.py); ctx.stroke();
    label(ctx, L.air || '', 8, s.py - 14, fade(c.text, 0.6), 'left', 11);
    label(ctx, L.water || '', 8, s.py + 16, fade(c.cyan, 0.85), 'left', 11);

    dashedLine(ctx, s.px, s.py - R, s.px, s.py + R, fade(c.dim, 0.8), [4, 4], 1.4);
    label(ctx, L.normal || '垂直線', s.px + 8, s.py - R - 6,
      fade(c.dim, 0.95), 'left', 10);

    /* 光在水裡，往上射出來。深度固定看斜度，所以拖的時候水面那一點不會跑。 */
    var depth = R * Math.cos(s.i1);
    var lx = s.px - R * Math.sin(s.i1), ly = s.py + depth;
    arrow(ctx, lx, ly, s.px, s.py, c.gold, 2.4);

    /* 如果不彎會走到哪裡。沒有這條線，彎了多少是看不出來的。 */
    dashedLine(ctx, s.px, s.py,
      s.px + R * Math.sin(s.i1), s.py - R * Math.cos(s.i1),
      fade(c.dim, 0.55), [5, 5], 1.4);

    /* 真正走的路：離開垂直線，彎得更開。 */
    var ex = s.px + R * Math.sin(s.t2), ey = s.py - R * Math.cos(s.t2);
    arrow(ctx, s.px, s.py, ex, ey, c.cyan, 2.6);
    glowDot(ctx, ex, ey, 9, fade(c.cyan, 0.9), 10);
    label(ctx, L.eye || '眼睛', clamp(ex, 42, w - 42), ey - 20,
      fade(c.cyan, 0.95), 'center', 11);

    /* 把眼睛看到的光往回延長到同樣的深度 —— 停的地方就是他以為的位置。
       它和真的光源差了一段，那一段就是筷子看起來斷掉的量。 */
    var ax = s.px - depth * Math.tan(s.t2);
    dashedLine(ctx, s.px, s.py, ax, ly, fade(c.gold, 0.5), [3, 4], 1.4);
    ctx.save();
    ctx.strokeStyle = fade(c.gold, 0.85); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(ax, ly, 8, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    if (Math.abs(ax - lx) > 14) {
      label(ctx, L.seemsWord || '看起來在這裡', clamp(ax, 54, w - 54), ly + 20,
        fade(c.gold, 0.8), 'center', 10);
    }

    ctx.save();                                   /* 角度弧 */
    ctx.strokeStyle = fade(c.gold, 0.8); ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(s.px, s.py, 32, Math.PI / 2, Math.PI / 2 + s.i1);
    ctx.stroke();
    ctx.strokeStyle = fade(c.cyan, 0.8);
    ctx.beginPath();
    ctx.arc(s.px, s.py, 32, -Math.PI / 2 - s.t2, -Math.PI / 2);
    ctx.stroke();
    ctx.restore();

    label(ctx, Math.round(s.inA) + '°', s.px - 40, s.py + 30, fade(c.gold, 0.95),
      'center', 12);
    label(ctx, Math.round(s.outA) + '°', s.px + 42, s.py - 28, fade(c.cyan, 0.95),
      'center', 12);
    glowDot(ctx, lx, ly, 11, c.gold, 18);
    label(ctx, L.lamp || '拖我', clamp(lx, 42, w - 42), ly + 22,
      fade(c.gold, 0.95), 'center', 11);
  };

  LightRay.prototype.destroy = function () { if (this.paint) this.paint.stop(); };

  G5.MoonOrbit = MoonOrbit;
  G5.StarDome = StarDome;
  G5.SunShadow = SunShadow;
  G5.WaveShape = WaveShape;
  G5.LightRay = LightRay;
})();
