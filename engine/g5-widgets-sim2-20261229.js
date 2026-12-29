/**
 * 引導式教學　第二批模擬元件（2026-12-29）
 *
 * 為什麼還要再做四個
 * ==================
 * 2026-12-29 第一次拿到可信的課本依據（康軒五上自然的教師版學思達講義，
 * 附課本頁碼和每個空格的答案）。一對之下，站上的教材缺了整整幾塊，
 * 而那幾塊剛好都是「選擇題考得出來、但考完他還是不懂」的那種：
 *
 *   ScaleProbe  分貝。課本的重點不是「90 分貝會受損」這個數字，
 *               而是「為什麼法律要用分貝判定噪音，不是用好不好聽」。
 *               講義裡有一組實測：同一段音樂放兩次，35 dB 的那次大家寫樂音，
 *               105 dB 的那次大家寫噪音 —— 同一段音樂。
 *               那件事要讓他自己把指針推過去才看得見。
 *
 *   TimbreMatch 音色。課本的活動本來就是「只聽聲音、不看畫面，猜是哪一種」。
 *               關鍵在於：那幾個聲音的音量一樣、音調也一樣，
 *               他還是分得出來 —— 分得出來的那件事就是音色。
 *               選擇題問「音色由什麼決定」他背得起來，
 *               但他從來沒有親耳聽過「一樣大聲、一樣高、聽起來卻不同」。
 *
 *   FairTest    三種變因。這是方法不是事實，所以不能用問的。
 *               讓他自己擺兩組裝置：兩邊一模一樣，什麼都問不出來；
 *               兩邊有兩件事不一樣，數字變了他說不出是哪一件造成的。
 *               只有「剛好差一件事」的時候，答案才算數。
 *               那個限制他撞過一次，比背三個名詞有用。
 *
 *   BrightPair  星等和光年。課本自己把兩件事連起來了 ——
 *               「恆星多數距離地球非常遙遠，因此我們只能看到微弱的星光」。
 *               所以「看起來多亮」是兩個東西合起來的結果：真正多亮、有多遠。
 *               他把距離拉遠，星等的數字就變大，星星就暗下去；
 *               拉到某一格之後整顆消失 —— 肉眼的極限就在那裡。
 *
 * 為什麼是新的一支檔案
 * ====================
 * g5-widgets-sim-20261229.js 已經上線了，它的 Painter / Tasks / Ending / slider
 * 都關在自己的 IIFE 裡面，沒有掛到 G5 上。要用就得去改那一支 ——
 * 但那是已經完成、線上正在跑的檔案。所以這裡重寫一份精簡的同名工具，
 * 樣式沿用它那一套 sim-* 的 class，畫面上看起來是同一家人。
 * 多出來的那幾十行重複，換的是不去動已完成的檔案。
 *
 * 一樣的三條規矩
 * ==============
 *   ・觸控第一優先。拖拉一律 Pointer Events，HTML5 的 draggable 在
 *     iOS Safari 根本不會觸發。畫布 touch-action:none。
 *     每一個拖得到的東西同時有一條滑桿，鍵盤也動得了。
 *   ・畫布處理 devicePixelRatio，不然手機上線條全是糊的。
 *   ・這支裡面不准出現任何一科專有的詞。所有要對孩子說的話
 *     一律由課程資料傳進來，元件只留不綁科目的預設值。
 */

'use strict';

(function () {
  var G5 = window.G5;
  if (!G5) { console.error('g5-widgets-sim2：要先載入 g5-lesson-engine'); return; }

  var El = G5.El, shuffle = G5.shuffle, buzz = G5.buzz;

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  /* append 和 replaceChildren 會把 null 變成字串「null」印在畫面上
     —— El() 會過濾，它們不會。2026-12-29 第一次在手機上玩就看到
     讀數旁邊多出一個「null」。凡是有條件的子節點一律走這兩支。 */
  function put(parent, list) {
    parent.append.apply(parent, list.filter(Boolean));
  }
  function swap(parent, list) {
    parent.replaceChildren.apply(parent, list.filter(Boolean));
  }

  function reduced() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  /* 把 {n}、{name} 這種洞填起來。資料那邊寫一句完整的話，
     這裡只負責換字 —— 不要在元件裡拼句子，拼出來的中文一定很怪。 */
  function fill(tpl, vals) {
    return String(tpl || '').replace(/\{(\w+)\}/g, function (m, k) {
      return Object.prototype.hasOwnProperty.call(vals, k) ? String(vals[k]) : m;
    });
  }

  /* ── 顏色 ──────────────────────────────────────
     畫布吃不到 CSS 變數，所以 mount 的時候把值讀出來。
     讀不到才退回寫死的那一組，沒有另外開新的配色。 */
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

  function fade(hex, a) {
    var m = /^#?([0-9a-f]{6})$/i.exec(String(hex).trim());
    if (!m) return hex;
    var n = parseInt(m[1], 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' +
      (n & 255) + ',' + a + ')';
  }

  /* ══ Painter ══
     量到的是 CSS 像素，畫布的 width/height 乘上 dpr，畫之前 setTransform，
     所以 draw(ctx, w, h) 裡面一律用 CSS 像素想事情。
     上限 3 倍：再高看不出差別，記憶體卻是平方成長。 */
  function Painter(canvas, draw) {
    var self = this;
    this.canvas = canvas;
    this.draw = draw;
    this.w = 0; this.h = 0; this.dpr = 1;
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
    if (!r.width || !r.height) return;       /* 還沒進畫面，等 observer 再叫 */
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

  function at(canvas, e) {
    var r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  /* 拖拉。start 回傳 false 當作沒按到東西。
     沒動超過 6px 算點一下 —— 手指按下去本來就會晃一兩個 px。 */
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
     「做完了」不能只是跑完動畫。做到那一刻才打勾，全部打完才有結論。 */
  function Tasks(list) {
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
     任務做完不直接公布結論，先反問一個問題。他自己選對才翻出來。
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
     手指在小螢幕上拖不準，而且滑桿用鍵盤就能動 ——
     「只能拖」等於把用鍵盤的人擋在外面。 */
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

  function label(ctx, text, x, y, color, align, size) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.font = '700 ' + (size || 12) + 'px system-ui, -apple-system, sans-serif';
    ctx.textAlign = align || 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function glowDot(ctx, x, y, r, color, glow) {
    ctx.save();
    if (glow) { ctx.shadowColor = color; ctx.shadowBlur = glow; }
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = color; ctx.fill();
    ctx.restore();
  }

  /* 一個簡單的單音。沒有 WebAudio 就安靜地算了 ——
     用不到聲音的時候，元件也要照樣玩得完。 */
  var AUDIO = null;
  function tone(waveType, hz, gain, seconds) {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      if (!AUDIO) AUDIO = new AC();
      var c = AUDIO;
      if (c.state === 'suspended' && c.resume) c.resume();
      var o = c.createOscillator(), g = c.createGain(), t0 = c.currentTime;
      var dur = seconds || 0.9;
      o.type = waveType;
      o.frequency.value = hz;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(gain, t0 + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(c.destination);
      o.start(t0); o.stop(t0 + dur + 0.05);
      return true;
    } catch (e) { return false; }
  }

  /* 四種波形的形狀。畫的和聽的用同一組名字，
     所以畫面上那條線和耳朵聽到的保證是同一個東西。 */
  var SHAPE = {
    round: function (t) { return Math.sin(t * Math.PI * 2); },
    angled: function (t) {
      var x = ((t % 1) + 1) % 1;
      return x < 0.25 ? x * 4 : (x < 0.75 ? 2 - x * 4 : x * 4 - 4);
    },
    ramp: function (t) {
      var x = ((t % 1) + 1) % 1;
      return x * 2 - 1;
    },
    flat: function (t) {
      var x = ((t % 1) + 1) % 1;
      return x < 0.5 ? 1 : -1;
    },
  };

  /* 資料用自己的名字，這裡才換成 WebAudio 的。
     不直接用 WebAudio 的英文，是因為那幾個字（triangle、square）
     會和別科的內容撞在一起 —— tools/check-cross-subject 會擋。 */
  var OSC = {
    round: 'sine', angled: 'triangle', ramp: 'sawtooth', flat: 'square',
  };

  /* ══════════════════════════════════════════════════
     ScaleProbe —— 一把可以自己推的量尺
     ══════════════════════════════════════════════════

     為什麼不是一張數字表：數字表讀完就忘，而且讀的人不會發現
     「這個數字本身就是判定的依據」。把指針交到他手上之後，
     每一個任務都在問「推到哪裡才算」—— 那才是用量尺在想事情。

     opts.zones  一段一段的區間，有名字、有顏色濃淡（tone）。
                 指針推進去，下面的讀數就換成那一段的名字和說明。
     opts.marks  量尺上的地標。畫布上只畫一根小刻度（375px 放不下字），
                 字放在下面那排按鈕上 —— 按一下指針就跳過去，
                 所以地標是按得到的，不是只能看的。
     opts.tasks  need: {from, to} 指針落在這個範圍（含兩端）就打勾。
  */
  function ScaleProbe(opts) {
    opts = opts || {};
    this.intro = opts.intro || '把指針推到不同的地方，看看下面的讀數。';
    this.min = opts.min !== undefined ? opts.min : 0;
    this.max = opts.max !== undefined ? opts.max : 100;
    this.step = opts.step || 1;
    this.value = opts.value !== undefined ? opts.value : this.min;
    this.unit = opts.unit || '';
    this.sliderLabel = opts.sliderLabel || '推我';
    this.readLabel = opts.readLabel || '現在的讀數';
    this.markLabel = opts.markLabel || '按一下就跳過去';
    this.zones = opts.zones || [];
    this.marks = opts.marks || [];
    this.decimals = opts.decimals || 0;
    this.taskDefs = opts.tasks || [];
    this.tasks = new Tasks(this.taskDefs);
    this.ending = new Ending({
      ask: opts.ask, why: opts.why, whyTitle: opts.whyTitle,
      doneText: opts.doneText || '任務都做到了。',
    });
  }

  ScaleProbe.prototype._zoneAt = function (v) {
    for (var i = 0; i < this.zones.length; i++) {
      var z = this.zones[i];
      if (v >= z.from && v <= z.to) return z;
    }
    return null;
  };

  ScaleProbe.prototype.mount = function (container) {
    var self = this;
    this.root = El('div', { class: 'sim-wrap probe-wrap' });
    container.append(this.root);
    this.col = palette(container);

    this.cv = El('canvas', { class: 'sim-canvas probe-cv' });
    this.readout = El('div', { class: 'sim-readout' });
    this.note = El('p', { class: 'sim-note', role: 'status' }, this.intro);

    this.sl = slider({
      min: this.min, max: this.max, step: this.step,
      value: this.value, label: this.sliderLabel,
    });
    this.sl.input.addEventListener('input', function () {
      self.value = Number(self.sl.input.value);
      self._update();
    });

    /* 地標按鈕。按一下指針就跳過去 —— 小螢幕上拖到剛好那個數字很難。 */
    var chips = El('div', { class: 'sim-choices probe-marks' });
    this.markBtns = this.marks.map(function (m) {
      var b = El('button', { class: 'sim-choice probe-mark', type: 'button' },
        m.text);
      b.addEventListener('click', function () {
        self.value = clamp(m.at, self.min, self.max);
        self.sl.input.value = String(self.value);
        self._update();
        buzz();
      });
      chips.append(b);
      return b;
    });

    put(this.root, [
      this.cv,
      this.sl.el,
      this.readout,
      this.marks.length ? El('p', { class: 'sim-cap' }, this.markLabel) : null,
      this.marks.length ? chips : null,
      this.tasks.el, this.note, this.ending.el,
    ]);

    this.paint = new Painter(this.cv, function (c, w, h) { self._draw(c, w, h); });

    onDrag(this.cv, {
      start: function (p) { self._fromX(p.x); },
      move: function (p) { self._fromX(p.x); },
      tap: function (p) { self._fromX(p.x); },
    });

    this._update();
    return this;
  };

  ScaleProbe.prototype._pad = function (w) {
    return Math.max(16, Math.min(28, w * 0.07));
  };

  ScaleProbe.prototype._fromX = function (x) {
    if (!this.paint || !this.paint.w) return;
    var pad = this._pad(this.paint.w), span = this.paint.w - pad * 2;
    if (span <= 0) return;
    var raw = this.min + (x - pad) / span * (this.max - this.min);
    var stepped = Math.round(raw / this.step) * this.step;
    this.value = clamp(Number(stepped.toFixed(4)), this.min, this.max);
    this.sl.input.value = String(this.value);
    this._update();
  };

  ScaleProbe.prototype._update = function () {
    var self = this;
    var shown = this.value.toFixed(this.decimals);
    var z = this._zoneAt(this.value);
    this.sl.out.textContent = shown;
    swap(this.readout, [
      El('span', { class: 'sim-big' },
        this.readLabel + '：' + shown + (this.unit ? ' ' + this.unit : '')),
      z ? El('span', { class: 'probe-zone' }, z.label) : null,
    ]);
    if (z && z.note) this.note.textContent = z.note;

    /* 剛好站在某個地標上就把它的說明講出來 —— 那是他推到的，不是他讀到的。 */
    var near = null;
    this.marks.forEach(function (m, i) {
      var on = Math.abs(m.at - self.value) < self.step / 2 + 1e-9;
      self.markBtns[i].classList.toggle('is-on', on);
      if (on) near = m;
    });
    if (near && near.note) this.note.textContent = near.note;

    this.taskDefs.forEach(function (t, i) {
      var n = t.need || {};
      var from = n.from !== undefined ? n.from : -Infinity;
      var to = n.to !== undefined ? n.to : Infinity;
      if (self.value >= from && self.value <= to) {
        if (self.tasks.mark(i) && t.why) self.note.textContent = t.why;
      }
    });
    if (this.tasks.allDone()) this.ending.open();

    this.paint.render();
  };

  ScaleProbe.prototype._draw = function (ctx, w, h) {
    var c = this.col, self = this;
    var pad = this._pad(w), span = w - pad * 2;
    var barTop = h * 0.34, barH = Math.max(18, h * 0.22);
    var TONE = { good: c.lime, warn: c.gold, bad: c.red, plain: c.navy };

    function xOf(v) {
      return pad + (v - self.min) / (self.max - self.min) * span;
    }

    /* 區間的底色 */
    ctx.save();
    ctx.fillStyle = fade(c.ink, 0.7);
    ctx.fillRect(pad, barTop, span, barH);
    ctx.restore();
    this.zones.forEach(function (z) {
      var x1 = xOf(z.from), x2 = xOf(z.to);
      ctx.save();
      ctx.fillStyle = fade(TONE[z.tone] || TONE.plain, 0.3);
      ctx.fillRect(x1, barTop, x2 - x1, barH);
      ctx.strokeStyle = fade(TONE[z.tone] || TONE.plain, 0.75);
      ctx.lineWidth = 1.2;
      ctx.strokeRect(x1 + 0.5, barTop + 0.5, x2 - x1 - 1, barH - 1);
      ctx.restore();
    });

    /* 兩端的數字。中間不標 —— 375px 上標滿會糊成一團。 */
    label(ctx, String(this.min), pad, barTop + barH + 12, fade(c.dim, 0.9),
      'left', 11);
    label(ctx, String(this.max), pad + span, barTop + barH + 12,
      fade(c.dim, 0.9), 'right', 11);

    /* 地標的小刻度 */
    this.marks.forEach(function (m) {
      if (m.at < self.min || m.at > self.max) return;
      var x = xOf(m.at);
      ctx.save();
      ctx.strokeStyle = fade(c.text, 0.55);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x, barTop + barH);
      ctx.lineTo(x, barTop + barH + 6);
      ctx.stroke();
      ctx.restore();
    });

    /* 指針 */
    var px = xOf(this.value);
    ctx.save();
    ctx.strokeStyle = c.cyan; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.shadowColor = c.cyan; ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(px, barTop - 10);
    ctx.lineTo(px, barTop + barH + 10);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.fillStyle = c.cyan;
    ctx.beginPath();
    ctx.moveTo(px, barTop - 4);
    ctx.lineTo(px - 8, barTop - 16);
    ctx.lineTo(px + 8, barTop - 16);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    label(ctx, this.value.toFixed(this.decimals) +
      (this.unit ? ' ' + this.unit : ''),
      clamp(px, pad + 24, pad + span - 24), barTop - 26, c.cyan, 'center', 13);
  };

  ScaleProbe.prototype.destroy = function () {
    if (this.paint) this.paint.stop();
  };

  /* ══════════════════════════════════════════════════
     TimbreMatch —— 一樣大聲、一樣高，還是分得出來
     ══════════════════════════════════════════════════

     這一個的重點全在「控制住的那兩件事」：每一個聲音的頻率一樣、
     音量一樣，只有波的形狀不同。所以他分得出來的時候，
     分的一定不是大小聲、也不是高低音。

     兩個階段：
       先讓他把每一個都聽過一次（也看一次形狀），
       再把名字蓋起來，只給聲音和形狀，問他是哪一個。

     為什麼猜的時候畫面上還留著波形：WebAudio 不是每台裝置都有，
     只靠耳朵的話，沒有聲音的裝置這一關就永遠過不了。
     留著形狀，兩種方式都玩得完 —— 而且「形狀不一樣」本來就是
     這一節要證明的那句話。
  */
  function TimbreMatch(opts) {
    opts = opts || {};
    this.intro = opts.intro || '先一個一個聽過，再來猜。';
    this.sources = opts.sources || [];
    this.hz = opts.hz || 262;
    this.gain = opts.gain || 0.12;
    this.sameLabel = opts.sameLabel || '';
    this.listenLabel = opts.listenLabel || '🔊 再聽一次';
    this.startLabel = opts.startLabel || '蓋起來，開始猜';
    this.nextLabel = opts.nextLabel || '再來一題';
    this.pickLabel = opts.pickLabel || '這是哪一個？';
    this.rightText = opts.rightText || '對了。';
    this.wrongText = opts.wrongText || '不是這個，再聽一次。';
    this.rounds = opts.rounds || 3;
    this.noAudioText = opts.noAudioText ||
      '這台裝置放不出聲音，就看形狀吧 —— 形狀本來就是要看的那一樣。';
    this.taskDefs = opts.tasks || [];
    this.tasks = new Tasks(this.taskDefs);
    this.ending = new Ending({
      ask: opts.ask, why: opts.why, whyTitle: opts.whyTitle,
      doneText: opts.doneText || '全部猜對了。',
    });
    this.heard = {};
    this.right = 0;
    this.quiz = null;
  }

  TimbreMatch.prototype.mount = function (container) {
    var self = this;
    this.root = El('div', { class: 'sim-wrap timbre-wrap' });
    container.append(this.root);
    this.col = palette(container);

    this.cv = El('canvas', { class: 'sim-canvas timbre-cv' });
    this.readout = El('div', { class: 'sim-readout' });
    this.note = El('p', { class: 'sim-note', role: 'status' }, this.intro);

    this.picks = El('div', { class: 'sim-choices timbre-picks' });
    this.btns = this.sources.map(function (s, i) {
      var b = El('button', { class: 'sim-choice', type: 'button' }, s.name);
      b.addEventListener('click', function () { self._pick(i); });
      self.picks.append(b);
      return b;
    });

    this.listenBtn = El('button', { class: 'sim-btn', type: 'button' },
      this.listenLabel);
    this.listenBtn.addEventListener('click', function () {
      self._play(self.quiz !== null ? self.quiz : self.showing);
      buzz();
    });
    this.startBtn = El('button', { class: 'sim-btn', type: 'button' },
      this.startLabel);
    this.startBtn.addEventListener('click', function () { self._newRound(); });

    this.root.append(
      this.cv,
      this.readout,
      El('div', { class: 'sim-btn-row' }, this.listenBtn, this.startBtn),
      El('p', { class: 'sim-cap timbre-cap' }, this.pickLabel),
      this.picks,
      this.tasks.el, this.note, this.ending.el
    );

    this.showing = 0;
    this.paint = new Painter(this.cv, function (c, w, h) { self._draw(c, w, h); });
    this._update();
    return this;
  };

  TimbreMatch.prototype._play = function (i) {
    var s = this.sources[i];
    if (!s) return;
    var ok = tone(OSC[s.wave] || 'sine', this.hz, this.gain);
    if (!ok && !this._warned) {
      this._warned = true;
      this.note.textContent = this.noAudioText;
    }
    return ok;
  };

  /* 猜的時候不換畫面上的波形 —— 換了就等於公布答案。 */
  TimbreMatch.prototype._pick = function (i) {
    if (this.quiz === null) {
      this.showing = i;
      this.heard[i] = true;
      this._play(i);
      var s = this.sources[i];
      if (s && s.note) this.note.textContent = s.note;
      buzz();
      this._update();
      return;
    }
    if (i === this.quiz) {
      this.right++;
      this.note.textContent = this.rightText +
        (this.sources[i].note ? '　' + this.sources[i].note : '');
      buzz();
      /* 答對之後不馬上出下一題 —— 波形會換掉，他就來不及看自己剛剛認出的是什麼。
         按鈕自己會變回來，想繼續的時候他再按。 */
      this.quiz = null;
      this.showing = i;
      this._update();
      return;
    }
    this.note.textContent = this.wrongText;
    buzz(40);
    this._play(this.quiz);
  };

  TimbreMatch.prototype._newRound = function () {
    if (this.right >= this.rounds) return;
    var n = this.sources.length;
    if (!n) return;
    var next = Math.floor(Math.random() * n);
    if (n > 1 && next === this.quizLast) next = (next + 1) % n;
    this.quizLast = next;
    this.quiz = next;
    this._update();
    this._play(next);
  };

  TimbreMatch.prototype._update = function () {
    var self = this;
    var hiding = this.quiz !== null;

    swap(this.readout, [
      El('span', { class: 'sim-big' }, hiding
        ? this.pickLabel + '（' + (this.right + 1) + ' / ' + this.rounds + '）'
        : (this.sources[this.showing] ? this.sources[this.showing].name : '')),
      this.sameLabel ? El('span', { class: 'is-under' }, this.sameLabel) : null,
    ]);

    this.btns.forEach(function (b, i) {
      b.classList.toggle('is-on', !hiding && i === self.showing);
    });
    this.startBtn.hidden = hiding || this.right >= this.rounds;
    this.startBtn.textContent = this.right > 0 ? this.nextLabel : this.startLabel;

    var heardAll = this.sources.length > 0 &&
      this.sources.every(function (s, i) { return self.heard[i]; });
    this.taskDefs.forEach(function (t, i) {
      var n = t.need || {};
      var ok = true;
      if (n.heardAll && !heardAll) ok = false;
      if (n.right !== undefined && self.right < n.right) ok = false;
      if (ok && self.tasks.mark(i) && t.why) self.note.textContent = t.why;
    });
    if (this.tasks.allDone()) this.ending.open();

    if (this.paint) this.paint.render();
  };

  TimbreMatch.prototype._draw = function (ctx, w, h) {
    var c = this.col;
    var which = this.quiz !== null ? this.quiz : this.showing;
    var s = this.sources[which];
    if (!s) return;
    var f = SHAPE[s.wave] || SHAPE.round;
    var pad = 14, span = w - pad * 2, mid = h / 2;
    var amp = h * 0.32, cycles = 2.5;

    ctx.save();
    ctx.setLineDash([4, 5]);
    ctx.strokeStyle = fade(c.dim, 0.4); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(pad, mid); ctx.lineTo(pad + span, mid); ctx.stroke();
    ctx.restore();

    /* 上下兩條界線：每一個聲音都碰到同樣的高度，
       「音量一樣」這件事要在畫面上看得到，不能只寫在字裡。 */
    [mid - amp, mid + amp].forEach(function (y) {
      ctx.save();
      ctx.setLineDash([2, 6]);
      ctx.strokeStyle = fade(c.gold, 0.45); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(pad, y); ctx.lineTo(pad + span, y); ctx.stroke();
      ctx.restore();
    });

    ctx.save();
    ctx.strokeStyle = this.quiz !== null ? c.gold : c.cyan;
    ctx.lineWidth = 2.8; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.shadowColor = ctx.strokeStyle; ctx.shadowBlur = 8;
    ctx.beginPath();
    for (var x = 0; x <= span; x += 1) {
      var y = mid - amp * f(x / span * cycles);
      if (!x) ctx.moveTo(pad + x, y); else ctx.lineTo(pad + x, y);
    }
    ctx.stroke();
    ctx.restore();
  };

  TimbreMatch.prototype.destroy = function () {
    if (this.paint) this.paint.stop();
  };

  /* ══════════════════════════════════════════════════
     FairTest —— 兩邊只能差一件事
     ══════════════════════════════════════════════════

     這一個教的是方法，不是事實，所以不能用問的。
     他自己擺兩組裝置，按下去量，三種結果各自撞一次：

       兩邊一模一樣        數字一樣，什麼都問不出來
       兩邊差兩件以上      數字變了，但他說不出是哪一件造成的
       兩邊剛好差一件      這一次的差別，只可能是那一件造成的

     第二種是重點。孩子的直覺是「多改幾個比較快」，
     撞過一次之後，「其他都要保持一樣」就不再是一句要背的話。

     量三次取平均，跟課本的紀錄表一樣：每一次的數字都帶一點誤差，
     所以單獨一次不算數 —— 為什麼要測三次，也是他自己看出來的。

     opts.factors  每一項有兩個（或更多）選項，選項帶一個 effect，
                   測出來的數字 = base + 兩邊各自選項的 effect 總和 ± jitter。
                   數字只是示意，但「只改一件事才問得出原因」是真的。
  */
  function FairTest(opts) {
    opts = opts || {};
    this.intro = opts.intro || '左右兩邊各擺一組，再按下去量。';
    this.question = opts.question || '';
    this.groupLabels = opts.groupLabels || ['A 組', 'B 組'];
    this.factors = opts.factors || [];
    this.base = opts.base !== undefined ? opts.base : 0;
    this.jitter = opts.jitter !== undefined ? opts.jitter : 0;
    this.trials = opts.trials || 3;
    this.unit = opts.unit || '';
    this.measureName = opts.measureName || '測量結果';
    this.runLabel = opts.runLabel || '量一量';
    this.diffLabel = opts.diffLabel || '兩邊不一樣的地方：{n} 件';
    this.trialLabel = opts.trialLabel || '第 {n} 次';
    this.avgLabel = opts.avgLabel || '平均';
    this.roles = opts.roles || {};
    this.sameText = opts.sameText || '兩邊一模一樣，測出來當然一樣，什麼都問不出來。';
    this.manyText = opts.manyText || '兩邊有 {n} 件事不一樣。數字變了，你說得出是哪一件造成的嗎？';
    this.oneText = opts.oneText || '兩邊只差「{name}」這一件事，所以這個差別只可能是它造成的。';
    this.taskDefs = opts.tasks || [];
    this.tasks = new Tasks(this.taskDefs);
    this.ending = new Ending({
      ask: opts.ask, why: opts.why, whyTitle: opts.whyTitle,
      doneText: opts.doneText || '兩個實驗都設計出來了。',
    });

    /* 兩組的選法。一開始兩邊完全一樣 —— 從「什麼都沒差」開始，
       才看得出來是他自己動出第一個差別的。 */
    this.pickA = this.factors.map(function () { return 0; });
    this.pickB = this.factors.map(function () { return 0; });
    this.ran = null;
  }

  FairTest.prototype._diff = function () {
    var out = [], self = this;
    this.factors.forEach(function (f, i) {
      if (self.pickA[i] !== self.pickB[i]) out.push({ i: i, name: f.name });
    });
    return out;
  };

  FairTest.prototype.mount = function (container) {
    var self = this;
    this.root = El('div', { class: 'sim-wrap fair-wrap' });
    container.append(this.root);

    this.note = El('p', { class: 'sim-note', role: 'status' }, this.intro);
    this.readout = El('div', { class: 'sim-readout' });
    this.result = El('div', { class: 'fair-result' });

    var grid = El('div', { class: 'fair-grid' });
    grid.append(
      El('p', { class: 'fair-head fair-head-a' }, this.groupLabels[0]),
      El('p', { class: 'fair-head fair-head-b' }, this.groupLabels[1])
    );

    this.cells = this.factors.map(function (f, fi) {
      grid.append(El('p', { class: 'fair-factor' }, f.name));
      var row = [];
      [0, 1].forEach(function (g) {
        var box = El('div', { class: 'fair-opts' });
        var bs = f.options.map(function (o, oi) {
          var b = El('button', {
            class: 'sim-choice fair-opt', type: 'button',
            'aria-label': f.name + '　' + self.groupLabels[g] + '　' + o.text,
          }, o.text);
          b.addEventListener('click', function () {
            (g === 0 ? self.pickA : self.pickB)[fi] = oi;
            self.ran = null;
            self._update();
            buzz();
          });
          box.append(b);
          return b;
        });
        grid.append(box);
        row.push(bs);
      });
      return row;
    });

    this.runBtn = El('button', { class: 'sim-btn', type: 'button' }, this.runLabel);
    this.runBtn.addEventListener('click', function () { self._run(); });

    put(this.root, [
      this.question ? El('p', { class: 'fair-q' }, this.question) : null,
      grid,
      this.readout,
      El('div', { class: 'sim-btn-row' }, this.runBtn),
      this.result,
      this.tasks.el, this.note, this.ending.el,
    ]);

    this._update();
    return this;
  };

  FairTest.prototype._valueOf = function (picks) {
    var v = this.base, self = this;
    this.factors.forEach(function (f, i) {
      var o = f.options[picks[i]];
      v += (o && o.effect) || 0;
      void self;
    });
    return v;
  };

  FairTest.prototype._run = function () {
    var self = this;
    var a = this._valueOf(this.pickA), b = this._valueOf(this.pickB);
    var rows = [];
    for (var t = 0; t < this.trials; t++) {
      rows.push({
        a: Math.round(a + (Math.random() * 2 - 1) * this.jitter),
        b: Math.round(b + (Math.random() * 2 - 1) * this.jitter),
      });
    }
    var avg = function (k) {
      var s = 0;
      rows.forEach(function (r) { s += r[k]; });
      return Math.round(s / rows.length);
    };
    this.ran = { rows: rows, avgA: avg('a'), avgB: avg('b') };
    buzz(30);
    this._update();
  };

  FairTest.prototype._update = function () {
    var self = this;
    var d = this._diff();

    this.factors.forEach(function (f, fi) {
      [0, 1].forEach(function (g) {
        var picked = (g === 0 ? self.pickA : self.pickB)[fi];
        self.cells[fi][g].forEach(function (b, oi) {
          b.classList.toggle('is-on', oi === picked);
        });
      });
    });

    var roleLine = [];
    if (d.length === 1 && this.roles.change) {
      roleLine.push(this.roles.change + '：' + d[0].name);
      if (this.roles.keep) {
        roleLine.push(this.roles.keep + '：其他 ' +
          (this.factors.length - 1) + ' 項');
      }
      if (this.roles.measure) {
        roleLine.push(this.roles.measure + '：' + this.measureName);
      }
    }
    swap(this.readout, [
      El('span', { class: 'sim-big' + (d.length === 1 ? '' : ' is-under') },
        fill(this.diffLabel, { n: d.length })),
      roleLine.length ? El('span', { class: 'fair-roles' }, roleLine.join('　|　'))
        : null,
    ]);

    /* 結果表。沒量過就不要畫一張空表 —— 空表只會讓人以為壞掉了。 */
    this.result.replaceChildren();
    if (this.ran) {
      var head = El('tr', {},
        El('th', {}, ''), El('th', {}, this.groupLabels[0]),
        El('th', {}, this.groupLabels[1]));
      var body = this.ran.rows.map(function (r, i) {
        return El('tr', {},
          El('th', {}, fill(self.trialLabel, { n: i + 1 })),
          El('td', {}, String(r.a)), El('td', {}, String(r.b)));
      });
      body.push(El('tr', { class: 'is-avg' },
        El('th', {}, this.avgLabel),
        El('td', {}, String(this.ran.avgA)),
        El('td', {}, String(this.ran.avgB))));
      this.result.append(
        El('p', { class: 'sim-cap' },
          this.measureName + (this.unit ? '（' + this.unit + '）' : '')),
        El('table', { class: 'fair-table' },
          El('thead', {}, head), El('tbody', {}, body))
      );
      if (!d.length) this.note.textContent = this.sameText;
      else if (d.length > 1) {
        this.note.textContent = fill(this.manyText, { n: d.length });
      } else {
        this.note.textContent = fill(this.oneText, { name: d[0].name });
      }
    }

    this.taskDefs.forEach(function (t, i) {
      var n = t.need || {};
      var ok = true;
      if (n.ran && !self.ran) ok = false;
      if (n.only !== undefined) {
        ok = ok && d.length === 1 && d[0].name === n.only;
      }
      if (n.differ !== undefined) ok = ok && d.length === n.differ;
      if (ok && self.tasks.mark(i) && t.why) self.note.textContent = t.why;
    });
    if (this.tasks.allDone()) this.ending.open();
  };

  FairTest.prototype.destroy = function () { /* 沒有畫布也沒有計時器 */ };

  /* ══════════════════════════════════════════════════
     BrightPair —— 看起來多亮，是兩件事合起來的
     ══════════════════════════════════════════════════

     課本自己把這兩件事連起來了：「距離地球非常遙遠，因此我們只能
     看到微弱的星光」。所以「看起來多亮」不是一個數字能決定的 ——
     真正多亮、有多遠，兩個一起。

     四條滑桿（兩顆星各兩條）。右邊那顆拉遠，它就暗下去；
     拉到某一格之後整顆不見了 —— 肉眼的極限就在那裡。
     最關鍵的任務是「做出兩顆看起來一樣亮、但距離差很多的」：
     做得出來，就表示「看起來一樣亮」完全不代表「一樣遠」。

     算法：看起來的亮度 ∝ 真正的亮度 ÷ 距離²，
     再換成等級 = zero − 2.5·log10(亮度)。
     距離加倍，等級加約 1.5 —— 這個關係是真的，
     但這裡的絕對數字只是示意，資料那邊有寫但書。
  */
  function BrightPair(opts) {
    opts = opts || {};
    this.intro = opts.intro || '四條滑桿，兩顆星各兩條。';
    this.names = opts.names || ['甲', '乙'];
    this.powerLabel = opts.powerLabel || '真正的亮度';
    this.distLabel = opts.distLabel || '距離';
    this.distUnit = opts.distUnit || '';
    this.dists = opts.dists || [10, 25, 60, 150, 400, 1000];
    this.powers = opts.powers || [1, 4, 16, 64, 256, 1024];
    this.powerWords = opts.powerWords || null;
    this.gradeLabel = opts.gradeLabel || '看起來的等級';
    this.zero = opts.zero !== undefined ? opts.zero : 1.6;
    this.limit = opts.limit !== undefined ? opts.limit : 6;
    this.limitText = opts.limitText || '（看不到了）';
    this.taskDefs = opts.tasks || [];
    this.tasks = new Tasks(this.taskDefs);
    this.ending = new Ending({
      ask: opts.ask, why: opts.why, whyTitle: opts.whyTitle,
      doneText: opts.doneText || '任務都做到了。',
    });
    this.pi = [2, 4];     /* 真正的亮度，兩顆星的索引 */
    this.di = [0, 3];     /* 距離 */
  }

  /** 看起來的等級。數字越小越亮，這一點和直覺相反，所以要讓他自己看到。 */
  BrightPair.prototype._grade = function (k) {
    var p = this.powers[this.pi[k]], d = this.dists[this.di[k]];
    var b = p / (d * d);
    return this.zero - 2.5 * (Math.log(b) / Math.LN10);
  };

  BrightPair.prototype.mount = function (container) {
    var self = this;
    this.root = El('div', { class: 'sim-wrap bright-wrap' });
    container.append(this.root);
    this.col = palette(container);

    this.cv = El('canvas', { class: 'sim-canvas bright-cv' });
    this.readout = El('div', { class: 'sim-readout' });
    this.note = El('p', { class: 'sim-note', role: 'status' }, this.intro);

    this.rows = [0, 1].map(function (k) {
      var p = slider({
        min: 0, max: self.powers.length - 1, step: 1, value: self.pi[k],
        label: self.names[k] + '　' + self.powerLabel,
      });
      var d = slider({
        min: 0, max: self.dists.length - 1, step: 1, value: self.di[k],
        label: self.names[k] + '　' + self.distLabel,
      });
      p.input.addEventListener('input', function () {
        self.pi[k] = Number(p.input.value); self._update();
      });
      d.input.addEventListener('input', function () {
        self.di[k] = Number(d.input.value); self._update();
      });
      return { p: p, d: d };
    });

    this.root.append(
      this.cv,
      this.readout,
      this.rows[0].p.el, this.rows[0].d.el,
      this.rows[1].p.el, this.rows[1].d.el,
      this.tasks.el, this.note, this.ending.el
    );

    this.paint = new Painter(this.cv, function (c, w, h) { self._draw(c, w, h); });
    this._update();
    return this;
  };

  BrightPair.prototype._update = function () {
    var self = this;
    var g = [this._grade(0), this._grade(1)];

    [0, 1].forEach(function (k) {
      self.rows[k].p.out.textContent = self.powerWords
        ? self.powerWords[self.pi[k]]
        : '×' + self.powers[self.pi[k]];
      self.rows[k].d.out.textContent = String(self.dists[self.di[k]]);
    });

    this.readout.replaceChildren(
      El('span', { class: 'sim-big' + (g[0] > this.limit ? ' is-under' : '') },
        this.names[0] + '　' + this.gradeLabel + ' ' + g[0].toFixed(1) +
        (g[0] > this.limit ? this.limitText : '')),
      El('span', { class: 'sim-big' + (g[1] > this.limit ? ' is-under' : '') },
        this.names[1] + '　' + this.gradeLabel + ' ' + g[1].toFixed(1) +
        (g[1] > this.limit ? this.limitText : ''))
    );

    var near = this.dists[Math.min(this.di[0], this.di[1])];
    var far = this.dists[Math.max(this.di[0], this.di[1])];
    var fartherK = this.di[0] > this.di[1] ? 0 : 1;

    this.taskDefs.forEach(function (t, i) {
      var n = t.need || {}, ok = true;
      if (n.sameLook !== undefined) {
        ok = ok && Math.abs(g[0] - g[1]) <= n.sameLook;
      }
      if (n.distRatio !== undefined) ok = ok && far / near >= n.distRatio;
      if (n.fartherBrighter) {
        ok = ok && self.di[0] !== self.di[1] &&
          g[fartherK] < g[1 - fartherK] - 0.2;
      }
      if (n.invisible) ok = ok && (g[0] > self.limit || g[1] > self.limit);
      if (ok && self.tasks.mark(i) && t.why) self.note.textContent = t.why;
    });
    if (this.tasks.allDone()) this.ending.open();

    this.paint.render();
  };

  BrightPair.prototype._draw = function (ctx, w, h) {
    var c = this.col, self = this;

    /* 背景的幾顆暗星，純粹讓它看起來像一片天空。
       位置寫死，不要每次重畫都跳 —— 跳動會讓人以為那也是變數。 */
    var dots = [[0.12, 0.2], [0.3, 0.72], [0.52, 0.14], [0.68, 0.82],
      [0.86, 0.34], [0.22, 0.46], [0.78, 0.6], [0.44, 0.9]];
    dots.forEach(function (d) {
      glowDot(ctx, d[0] * w, d[1] * h, 1.1, fade(c.text, 0.35), 0);
    });

    [0, 1].forEach(function (k) {
      var g = self._grade(k);
      var cx = w * (k === 0 ? 0.28 : 0.72), cy = h * 0.44;
      var vis = g <= self.limit;
      /* 等級差 1 等，看起來的半徑差一截。壓成這條曲線純粹是為了
         在小畫面上還看得出差別，不是什麼公式。 */
      var r = clamp(13 - g * 1.7, 1.6, 15);
      if (vis) {
        glowDot(ctx, cx, cy, r, c.gold, 8 + r * 1.6);
        glowDot(ctx, cx, cy, r * 0.45, '#FFFFFF', 0);
      } else {
        ctx.save();
        ctx.setLineDash([3, 4]);
        ctx.strokeStyle = fade(c.dim, 0.5); ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(cx, cy, 6, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
      label(ctx, self.names[k], cx, h * 0.14, fade(c.text, 0.9), 'center', 13);
      label(ctx, self.dists[self.di[k]] + (self.distUnit ? ' ' + self.distUnit : ''),
        cx, h * 0.8, fade(c.dim, 0.95), 'center', 11);
      label(ctx, g.toFixed(1), cx, h * 0.92,
        vis ? fade(c.gold, 0.95) : fade(c.dim, 0.8), 'center', 12);
    });
  };

  BrightPair.prototype.destroy = function () {
    if (this.paint) this.paint.stop();
  };

  void reduced;   /* 這四個裡面沒有自己跑的動畫，留著是給之後加的人看的 */

  G5.ScaleProbe = ScaleProbe;
  G5.TimbreMatch = TimbreMatch;
  G5.FairTest = FairTest;
  G5.BrightPair = BrightPair;
})();
