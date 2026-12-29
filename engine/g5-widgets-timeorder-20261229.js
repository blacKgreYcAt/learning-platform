/**
 * 引導式教學　時間軸排序（2026-12-29）
 *
 * 為什麼要再做一個排序元件
 * ========================
 * 現在已經有兩個跟時間有關的互動，但它們都不是在練「排順序」：
 *
 *   Timeline      每一格都先寫好「最早・舊石器」「接著・新石器早期」，
 *                 孩子只是把卡片對到標籤上。順序是題目送他的。
 *   DualTimeline  年代直接印在左邊那一欄。孩子在練「這件事在哪一年、
 *                 發生在哪一邊」，不是在練先後。
 *
 * 真正難的是：把年代蓋起來，只給事件本身，問他「哪一件先發生」。
 * 這才會逼他去找因果 —— 某件事要能發生，前面一定得先有另一件事。
 * 背年代背得再熟，這一關還是會卡住；反過來，想通因果的孩子就算忘了
 * 年代也排得出來。後者才是我們要的。
 *
 * 一次只開一格
 * ============
 * 整排空格一起開放的話，孩子會用「先把有把握的放兩端」這種考試技巧填完，
 * 中間靠刪去法猜。那就又變成測驗了。
 *
 * 所以一次只開一格，永遠只問同一個問題：「接下來是哪一件？」
 * 每一步都是一個完整的判斷，而且因為只有兩張卡在比（他選的 vs 正解），
 * 排錯的時候問題可以問得很準。
 *
 * 排錯不講答案，問問題
 * ====================
 * 「答錯了，正解是鄭成功先來」—— 這種回饋等於叫他背。
 * 這裡改成反問他一個「答得出來就自己想通」的問題，例如：
 *
 *     荷蘭人要能「投降」，有件事一定要先發生。是哪一件？
 *       ○ 荷蘭人要先在這裡蓋好城、住下來
 *       ○ 另一邊要先打敗別人
 *
 * 他自己選對，順序就是他自己推出來的，不是我告訴他的。
 * 選錯也不直接公布，再給一個更具體的線索讓他選第二次。
 *
 * 同一格連錯兩次才給提示（正確的那張卡會輕輕跳動）。一次就給等於沒讓他想，
 * 永遠不給則會卡死 —— 卡死的孩子就不玩了。
 *
 * 年代是獎品不是線索
 * ==================
 * 卡片上不印年代。放對了才翻出來。先想通因果，再拿到年代當確認，
 * 順序剛好跟「背年代」相反。
 *
 * 拖拉怎麼做
 * ==========
 * 用 Pointer Events 自己做，不用 HTML5 的 draggable。
 * HTML5 drag and drop 在 iOS / iPadOS Safari 上根本不會觸發 —— 兒子主要
 * 就是在手機和平板上玩，用那個等於這個元件在他的裝置上是壞的。
 *
 * 同時留著「點一下選、再點一下放」。手指在小螢幕上拖不準，而且這是
 * 其他元件（DualTimeline、SortBuckets）已經在用的操作，他會。
 * 鍵盤也因此免費支援：卡片和格子都是 button。
 *
 * 放的時候整條時間軸都算數，不是只有那一小格。小螢幕上要把卡片
 * 準確放進一個 40px 高的格子裡太難了，對十歲的手指不友善。
 *
 * 一條規矩
 * ========
 * 這支裡面不准出現任何一科專有的詞。所有要對孩子說的話一律由課程資料
 * 傳進來，元件只留不綁科目的預設值。tools/check-widget-text 會擋。
 */

'use strict';

(function () {
  var G5 = window.G5;
  if (!G5) { console.error('g5-widgets-timeorder：要先載入 g5-lesson-engine'); return; }

  var El = G5.El, shuffle = G5.shuffle, buzz = G5.buzz;

  function reduced() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  /* ══════════════════════════════════════════════════
     TimeOrder —— 把事件排回發生的順序
     ══════════════════════════════════════════════════

     opts.events 由早到晚排好（資料怎麼寫，正解就是那個順序）。
     每一筆：
       text   卡片上的字。不要寫年代，年代放對了才翻出來。
       when   放對之後翻出來的那一行，通常是年代。
       note   放對之後說的話。要說「為什麼它在這個位置」，不是重述事件。
       ask    排錯的時候反問他的問題：
                q        問題本身
                options  [{ text, ok }]，兩到三個
                yes      選對了之後說的話。要把「規則」講出來。
                no       選錯了之後的第二個線索。不要公布答案。

     第一張卡的 ask 要問「哪一件最早、怎麼看出來的」，
     後面每一張問「它要能發生，前面一定要先有什麼」。
  */
  function TimeOrder(opts) {
    this.events = opts.events || [];
    this.intro = opts.intro || '把下面的事件，照發生的先後排進時間軸。';
    this.askNext = opts.askNext || '接下來發生的是哪一件？';
    this.askPick = opts.askPick || '先點一張卡片，再點時間軸；或是直接把卡片拖過去。';
    this.doneText = opts.doneText || '整條時間軸排好了！';
    this.hintText = opts.hintText || '這一格連著錯兩次了，會跳動的那一張就是答案。再看一次它為什麼排在這裡。';
    this.againText = opts.againText || '再玩一次';
    this.startLabel = opts.startLabel || '最早';
    this.endLabel = opts.endLabel || '最晚';

    /* 兩張字一樣的卡會互相認錯：畫面看起來完全正常，但孩子放對了卻被說放錯。
       這種「看起來沒事」的錯一定要用程式擋。 */
    var seen = {}, dup = [];
    this.events.forEach(function (e) {
      if (seen[e.text] && dup.indexOf(e.text) < 0) dup.push(e.text);
      seen[e.text] = true;
    });
    if (dup.length) console.error('TimeOrder：有字一樣的卡片，比對會錯配 →', dup);

    this.total = this.events.length;
  }

  TimeOrder.prototype.mount = function (container) {
    this.root = El('div', { class: 'tord-wrap' });
    container.append(this.root);
    this._reset();
    return this;
  };

  /** 開新的一局。再玩一次也走這裡，所以狀態全部在這裡歸零。 */
  TimeOrder.prototype._reset = function () {
    var self = this;
    this.at = 0;             // 下一個要填的位置
    this.misses = 0;         // 這一格錯幾次了
    this.selected = null;
    this._clearDrag();
    this.root.replaceChildren();

    this.note = El('p', { class: 'tord-note', role: 'status' }, this.intro);

    /* ── 時間軸 ── */
    this.track = El('ol', { class: 'tord-track' });
    this.slots = this.events.map(function (ev, i) {
      var body = El('span', { class: 'tord-slot-body' });
      var btn = El('button', {
        class: 'tord-slot', type: 'button',
        'aria-label': (i + 1) + ' / ' + self.total + '　還沒填',
      }, El('span', { class: 'tord-num' }, String(i + 1)), body);
      btn.addEventListener('click', function () {
        if (!self.selected) { self._say(self.askPick); return; }
        self._try(self.selected.text);
      });
      var li = El('li', { class: 'tord-step' }, btn);
      self.track.append(li);
      return { btn: btn, body: body, li: li };
    });

    /* 整條軌道都可以放，不是只有那一小格 —— 小螢幕上對不準。 */
    this.track.addEventListener('click', function (e) {
      if (e.target.closest('.tord-slot')) return;   // 格子自己處理過了
      if (self.selected) self._try(self.selected.text);
    });

    /* ── 還沒排的卡片 ── */
    this.poolEl = El('div', { class: 'tord-pool' });
    this.cards = {};
    shuffle(this.events.map(function (e) { return e.text; })).forEach(function (text) {
      var card = El('button', { class: 'tord-card', type: 'button' }, text);
      self._wire(card, text);
      self.cards[text] = card;
      self.poolEl.append(card);
    });

    this.askBox = El('div', { class: 'tord-ask', hidden: 'hidden' });

    this.root.append(
      El('div', { class: 'tord-ends' },
        El('span', {}, this.startLabel),
        El('span', { class: 'tord-arrow', 'aria-hidden': 'true' }, '→'),
        El('span', {}, this.endLabel)),
      this.poolEl, this.track, this.askBox, this.note
    );
    this._open();
  };

  /** 把下一格打開。 */
  TimeOrder.prototype._open = function () {
    var self = this;
    this.slots.forEach(function (s, i) {
      s.btn.classList.toggle('is-open', i === self.at);
    });
    if (this.at < this.total) {
      this.slots[this.at].btn.setAttribute(
        'aria-label', (this.at + 1) + ' / ' + this.total + '　' + this.askNext);
    }
  };

  TimeOrder.prototype._say = function (msg) {
    this.note.textContent = msg;
  };

  /* ── 拖拉 ＋ 點選 ────────────────────────────────
     同一組 pointer 事件做兩件事：移動超過 6px 就是拖，沒移動就是點。
     6px 是因為手指按下去本來就會晃一兩個 px，太小會把點誤判成拖。 */
  TimeOrder.prototype._wire = function (card, text) {
    var self = this;

    card.addEventListener('pointerdown', function (e) {
      if (card.disabled || e.button > 0) return;
      self.drag = {
        card: card, text: text, id: e.pointerId,
        x0: e.clientX, y0: e.clientY, moving: false, ghost: null,
      };
      try { card.setPointerCapture(e.pointerId); } catch (err) { /* 捕捉不到就退回一般點擊 */ }
    });

    card.addEventListener('pointermove', function (e) {
      var d = self.drag;
      if (!d || d.id !== e.pointerId) return;

      if (!d.moving) {
        if (Math.abs(e.clientX - d.x0) < 6 && Math.abs(e.clientY - d.y0) < 6) return;
        d.moving = true;
        /* 影子是複製出來的，不是把原卡搬走 —— 原卡留在原地，
           版面不會在拖的時候整個跳動。 */
        var r = card.getBoundingClientRect();
        d.dx = d.x0 - r.left;
        d.dy = d.y0 - r.top;
        d.ghost = El('div', { class: 'tord-ghost' }, text);
        d.ghost.style.width = r.width + 'px';
        document.body.append(d.ghost);
        card.classList.add('is-lifted');
        self.root.classList.add('is-dragging');
      }

      d.ghost.style.left = (e.clientX - d.dx) + 'px';
      d.ghost.style.top = (e.clientY - d.dy) + 'px';

      /* 影子有 pointer-events:none，所以這裡看得到它底下是什麼。 */
      var over = document.elementFromPoint(e.clientX, e.clientY);
      var on = !!(over && over.closest('.tord-track'));
      self.track.classList.toggle('is-over', on);
      d.on = on;
    });

    function end(e) {
      var d = self.drag;
      if (!d || d.id !== e.pointerId) return;
      var wasMoving = d.moving, on = d.on;
      self._clearDrag();

      if (!wasMoving) {            // 沒動 ＝ 點一下，選起來
        if (card.disabled) return;
        self._select(text);
        return;
      }
      if (on) self._try(text);     // 放在軌道上 ＝ 排排看
    }

    card.addEventListener('pointerup', end);
    card.addEventListener('pointercancel', end);

    /* 鍵盤走 click。pointer 那條路沒有送出 click 的只有真的拖，
       拖完 click 不會來，所以這裡不會重複觸發。 */
    card.addEventListener('click', function (e) {
      if (e.detail === 0) self._select(text);   // detail 0 ＝ 鍵盤按的
    });
  };

  TimeOrder.prototype._clearDrag = function () {
    var d = this.drag;
    if (!d) return;
    if (d.ghost && d.ghost.parentNode) d.ghost.remove();
    d.card.classList.remove('is-lifted');
    if (this.root) this.root.classList.remove('is-dragging');
    if (this.track) this.track.classList.remove('is-over');
    try { d.card.releasePointerCapture(d.id); } catch (err) { /* 已經放掉了 */ }
    this.drag = null;
  };

  TimeOrder.prototype._select = function (text) {
    var self = this;
    Object.keys(this.cards).forEach(function (t) {
      self.cards[t].classList.toggle('is-selected', t === text);
    });
    this.selected = { text: text };
    this._say(this.askNext);
    buzz();

    /* 點選之後把要填的那一格捲進畫面。
       小螢幕上卡片區很高，軌道常常在畫面外 —— 孩子點完卡片會以為沒反應。
       （拖的時候不做：他本來就看著要放的地方。） */
    var slot = this.slots[this.at];
    if (slot && slot.btn.getBoundingClientRect().bottom > window.innerHeight) {
      slot.btn.scrollIntoView({
        behavior: reduced() ? 'auto' : 'smooth', block: 'center',
      });
    }
  };

  /* ── 排排看 ──────────────────────────────────── */
  TimeOrder.prototype._try = function (text) {
    var want = this.events[this.at];
    if (!want) return;

    if (text === want.text) { this._place(want); return; }

    /* 排錯了。不講答案，問他一個問題。 */
    this.misses++;
    buzz(30);
    var card = this.cards[text];
    if (card && !reduced()) {
      card.classList.add('is-shake');
      setTimeout(function () { card.classList.remove('is-shake'); }, 420);
    }
    this._ask(want, text);
  };

  TimeOrder.prototype._place = function (ev) {
    var card = this.cards[ev.text];
    var slot = this.slots[this.at];

    slot.body.replaceChildren(
      ev.when ? El('span', { class: 'tord-when' }, ev.when) : null,
      El('span', { class: 'tord-what' }, ev.text)
    );
    slot.btn.classList.add('is-filled');
    slot.btn.classList.remove('is-open');
    slot.btn.disabled = true;
    slot.btn.setAttribute('aria-label',
      (this.at + 1) + ' / ' + this.total + '　' + (ev.when ? ev.when + '　' : '') + ev.text);

    card.classList.add('is-done');
    card.classList.remove('is-selected', 'is-hint');
    card.disabled = true;

    this.selected = null;
    this.misses = 0;
    this.askBox.hidden = true;
    this.askBox.replaceChildren();

    this.at++;
    this._open();
    buzz();

    if (this.at === this.total) { this._finish(); return; }
    this._say(ev.note || this.askNext);
  };

  TimeOrder.prototype._finish = function () {
    var self = this;
    this._say(this.doneText);
    this.track.classList.add('is-complete');
    this.poolEl.replaceChildren(El('button', {
      class: 'tord-again', type: 'button',
      onClick: function () { self._reset(); },
    }, this.againText));
  };

  /* ── 排錯時的引導問題 ───────────────────────────
     問題是掛在「正解」那張卡上的，不是掛在他選錯的那張。
     因為要教的是「這件事為什麼排在這裡」，那跟他剛好選到哪一張無關。
     但還是會把他選的那張寫出來，讓問題有個著力點。 */
  TimeOrder.prototype._ask = function (want, picked) {
    var self = this;
    var ask = want.ask;
    this.askBox.replaceChildren();
    this.askBox.hidden = false;

    if (!ask) {                       // 資料沒寫問題就只能給一句話
      this.askBox.hidden = true;
      this._say(this.askNext);
      this._maybeHint();
      return;
    }

    this.askBox.append(
      El('p', { class: 'tord-ask-picked' }, picked),
      El('p', { class: 'tord-ask-q' }, ask.q)
    );

    var opts = El('div', { class: 'tord-ask-opts' });
    shuffle(ask.options || []).forEach(function (o) {
      var b = El('button', { class: 'tord-ask-opt', type: 'button' }, o.text);
      b.addEventListener('click', function () {
        opts.querySelectorAll('.tord-ask-opt').forEach(function (x) { x.disabled = true; });
        b.classList.add(o.ok ? 'is-right' : 'is-wrong');
        self.askBox.append(El('p', {
          class: 'tord-ask-say' + (o.ok ? ' is-right' : ''),
        }, o.ok ? ask.yes : ask.no));
        buzz();
        /* 選對選錯都要走這一遭。只在選對的時候給提示的話，
           一直選錯的孩子就永遠拿不到提示 —— 那是個會卡死的洞。
           _maybeHint 自己會判斷「這一格錯滿兩次了沒」。 */
        self._maybeHint();
      });
      opts.append(b);
    });
    this.askBox.append(opts);
    this._say(this.askNext);
  };

  /** 同一格連錯兩次，才把正解那張卡輕輕跳起來。一次就給等於沒讓他想。 */
  TimeOrder.prototype._maybeHint = function () {
    if (this.misses < 2) return;
    var want = this.events[this.at];
    var card = want && this.cards[want.text];
    if (!card) return;
    card.classList.add('is-hint');
    this._say(this.hintText);
  };

  TimeOrder.prototype.destroy = function () {
    this._clearDrag();
  };

  G5.TimeOrder = TimeOrder;
})();
