/**
 * 引導式教學　歷史與對照元件（2026-12-28）
 *
 * 為什麼要有這三個
 * ================
 * 社會五上現在二十七個互動裡有十一個是 SortBuckets（丟籃子）。丟籃子能測
 * 「這件事屬於哪一類」，但是社會科真正難的三件事它都測不到：
 *
 *   1. 兩條線同時在走 —— 孩子背得出「1662 鄭成功趕走荷蘭人」，卻答不出
 *      「他為什麼要反清」。因為課本沒把 1644 年明朝滅亡放在旁邊。
 *      單軌年表排得再熟也看不到這件事，要兩條軌道並排才看得到。
 *   2. 為什麼會發生 —— 「鄭成功來臺灣」有三個原因（反清復明、海上貿易、
 *      軍隊缺糧），孩子通常只記得第一個，而且分不出「真的原因」和
 *      「聽起來很像但其實不是的原因」。
 *   3. 三個東西分不清 —— 荷蘭、西班牙、鄭氏，三個政權各自「為什麼來、
 *      怎麼經營、留下什麼」。混在一起背就會互相蓋掉。要並排填才會分開。
 *
 * 所以補這三個：
 *   DualTimeline  兩條軌道的年表，把事件放回正確的年代「和」正確的軌道
 *   WhyBoard      從一堆說法裡挑出真正的原因，挑錯會告訴他錯在哪
 *   CompareGrid   列是對象、欄是問題，整張表自己填完
 *
 * 寫法跟 g5-widgets-20261109.js 一致：constructor 收一包設定，
 * mount(container) 回傳自己，destroy() 收尾。
 *
 * 一條規矩：這三個元件裡「不准」出現任何一科專有的詞。
 * （SortBuckets 當初把「因數和倍數的差別你抓到了」寫死在元件裡，結果社會課
 * 分類完會跳出數學的話。所有對孩子說的話一律由課程資料傳進來，元件只留
 * 不綁科目的預設值。tools/check-widget-text 會擋。）
 */

'use strict';

(function () {
  var G5 = window.G5;
  if (!G5) { console.error('g5-widgets-history：要先載入 g5-lesson-engine'); return; }

  var El = G5.El, shuffle = G5.shuffle, buzz = G5.buzz;

  /* 這三個元件都是靠「卡片上的字」去比對該放哪一格。
     資料裡只要有兩張字一模一樣的卡，第一張就會被認成第二張 ——
     畫面上看起來完全正常，但孩子放對了卻被說放錯。
     這種「看起來沒事」的錯，一定要用程式擋。 */
  function noDupes(who, texts) {
    var seen = {}, dup = [];
    texts.forEach(function (t) {
      if (seen[t]) { if (dup.indexOf(t) < 0) dup.push(t); }
      seen[t] = true;
    });
    if (dup.length) {
      console.error(who + '：有字一樣的卡片，比對會錯配 →', dup);
    }
    return dup.length === 0;
  }

  /* ══════════════════════════════════════════════════
     DualTimeline —— 兩條軌道的年表
     ══════════════════════════════════════════════════
     年代排在左邊一直往下（手機上橫的排不下），右邊兩欄是兩條軌道。
     孩子要做的不只是「這件事在哪一年」，還有「這件事發生在哪一邊」。

     有些格子可以先給（given: true），當作線索；其餘的留白讓他填。
     pivot 是那個「關鍵的一年」，整列會highlight —— 它不用填，
     它存在的意義是讓孩子自己看出上下兩件事其實是同一件事的因果。
  */
  function DualTimeline(opts) {
    this.tracks = opts.tracks;            // [{ id, label, icon }] 固定兩條
    this.years = opts.years;              // ['1624', '1626', …] 由早到晚
    this.events = opts.events;            // [{ track, year, text, why, given }]
    this.pivot = opts.pivot || null;      // { year, label, why }
    this.hint = opts.hint ||
      '還不對。再看一次這件事發生的年代，和它發生在哪一邊。';
    this.wrongTrackHint = opts.wrongTrackHint ||
      '年代對了，但是放錯邊。這件事發生在另外一條軌道上。';
    this.doneText = opts.doneText || '整張表排好了！';
    this.askPick = opts.askPick || '先點一張卡片，再點它要放的格子。';

    var fill = this.events.filter(function (e) { return !e.given; });
    noDupes('DualTimeline', fill.map(function (e) { return e.text; }));
    this.pool = shuffle(fill.map(function (e) { return e.text; }));
    this.total = fill.length;
    this.selected = null;
    this.done = 0;
  }

  DualTimeline.prototype.mount = function (container) {
    var self = this;
    this.poolEl = El('div', { class: 'dualtl-pool' });
    this.note = El('p', { class: 'dualtl-note', role: 'status' }, this.askPick);

    /* ── 上面那排還沒放的卡片 ── */
    this.pool.forEach(function (text) {
      var card = El('button', { class: 'dualtl-card', type: 'button' }, text);
      card.addEventListener('click', function () {
        if (card.classList.contains('is-done')) return;
        self.poolEl.querySelectorAll('.dualtl-card').forEach(function (c) {
          c.classList.remove('is-selected');
        });
        card.classList.add('is-selected');
        self.selected = { text: text, el: card };
        buzz();
      });
      self.poolEl.append(card);
    });

    /* ── 表頭：年代欄 ＋ 兩條軌道 ── */
    var head = El('div', { class: 'dualtl-row dualtl-head' },
      El('span', { class: 'dualtl-year' }, '年代'));
    this.tracks.forEach(function (t) {
      head.append(El('span', { class: 'dualtl-th' },
        (t.icon ? t.icon + ' ' : '') + t.label));
    });

    var grid = El('div', { class: 'dualtl-grid' }, head);

    /* ── 一年一列 ── */
    this.years.forEach(function (year) {
      var isPivot = self.pivot && self.pivot.year === year;
      var row = El('div', {
        class: 'dualtl-row' + (isPivot ? ' is-pivot' : '')
      }, El('span', { class: 'dualtl-year' }, year));

      self.tracks.forEach(function (t) {
        var ev = null;
        for (var i = 0; i < self.events.length; i++) {
          if (self.events[i].year === year && self.events[i].track === t.id) {
            ev = self.events[i]; break;
          }
        }

        /* 這一年這一邊沒有事件：畫一條延續的線，不是空白。
           空白會讓孩子以為「那時候什麼都沒發生」，其實是那個政權還在繼續。 */
        if (!ev) {
          row.append(El('span', { class: 'dualtl-cell is-blank' },
            El('span', { class: 'dualtl-line' })));
          return;
        }

        if (ev.given) {
          row.append(El('span', { class: 'dualtl-cell is-given' }, ev.text));
          return;
        }

        var body = El('span', { class: 'dualtl-body' }, '　');
        var cell = El('button', {
          class: 'dualtl-cell is-slot', type: 'button',
          'aria-label': year + '　' + t.label + '　還沒填',
        }, body);

        cell.addEventListener('click', function () {
          if (!self.selected) { self.note.textContent = self.askPick; return; }
          if (cell.classList.contains('is-filled')) return;

          if (self.selected.text !== ev.text) {
            /* 年代對、軌道錯，給的話要不一樣 —— 這兩種錯的原因差很多，
               講一樣的話等於沒教。 */
            var sameYear = false;
            for (var i = 0; i < self.events.length; i++) {
              if (self.events[i].text === self.selected.text &&
                  self.events[i].year === year) { sameYear = true; break; }
            }
            self.note.textContent = sameYear ? self.wrongTrackHint : self.hint;
            cell.classList.add('is-shake');
            setTimeout(function () { cell.classList.remove('is-shake'); }, 400);
            return;
          }

          body.textContent = ev.text;
          cell.classList.add('is-filled');
          cell.disabled = true;
          self.selected.el.classList.add('is-done');
          self.selected.el.classList.remove('is-selected');
          self.selected = null;
          self.done++;
          self.note.textContent = ev.why;
          buzz();
          if (self.done === self.total) {
            self.note.textContent = self.doneText;
            grid.classList.add('is-complete');
          }
        });

        row.append(cell);
      });

      grid.append(row);

      /* pivot 那一列下面再掛一條橫幅，寫出那一年到底發生什麼。
         這是整個元件的重點：孩子填完上下兩格之後，這條橫幅讓他把
         兩邊連起來。 */
      if (isPivot) {
        grid.append(El('div', { class: 'dualtl-pivot' },
          El('strong', {}, self.pivot.label),
          El('span', {}, self.pivot.why)));
      }
    });

    container.append(El('div', { class: 'dualtl-wrap' },
      this.poolEl, grid, this.note));
    return this;
  };

  DualTimeline.prototype.destroy = function () {};

  /* ══════════════════════════════════════════════════
     WhyBoard —— 哪些才是真正的原因
     ══════════════════════════════════════════════════
     一個問題，底下一堆說法。有的是真的原因，有的聽起來很合理但不是。
     點下去就馬上知道對不對，而且「錯的也要說明為什麼錯」——
     只說「不對」他下次還是會選。

     為什麼不用 ChoiceQuiz：選擇題是四選一挑出唯一解，這裡是
     「一件事可以同時有好幾個原因」，那是不一樣的思考。
  */
  function WhyBoard(opts) {
    this.question = opts.question;
    this.cards = opts.cards;              // [{ text, is, why, icon, img }]
    this.doneText = opts.doneText || '全部找到了！';
    this.askMore = opts.askMore || '還有沒有別的原因？再找找看。';
    this.found = 0;
    this.total = this.cards.filter(function (c) { return c.is; }).length;
    noDupes('WhyBoard', this.cards.map(function (c) { return c.text; }));
  }

  WhyBoard.prototype.mount = function (container) {
    var self = this;
    this.note = El('p', { class: 'whyb-note', role: 'status' },
      '一件事可以有好幾個原因。把真正的原因全部找出來。');

    var board = El('div', { class: 'whyb-board' });

    shuffle(this.cards.slice()).forEach(function (c) {
      var face = El('span', { class: 'whyb-face' },
        c.icon ? El('span', { class: 'whyb-icon' }, c.icon) : '',
        El('span', { class: 'whyb-text' }, c.text));

      /* 圖是選配。沒有圖一樣玩得起來，有圖的時候圖在上面、字壓在下面 ——
         圖裡一個字都不要有（AI 畫出來的中文是亂碼）。 */
      var card = El('button', {
        class: 'whyb-card' + (c.img ? ' has-img' : ''), type: 'button'
      });
      if (c.img) {
        card.append(El('img', {
          class: 'whyb-img', src: c.img, alt: '', loading: 'lazy'
        }));
      }
      card.append(face);

      card.addEventListener('click', function () {
        if (card.classList.contains('is-settled')) return;
        card.classList.add('is-settled');
        card.classList.add(c.is ? 'is-yes' : 'is-no');
        card.append(El('span', { class: 'whyb-why' }, c.why));
        buzz();

        if (c.is) {
          self.found++;
          self.note.textContent = self.found === self.total
            ? self.doneText : self.askMore;
        } else if (self.found < self.total) {
          self.note.textContent = c.why;
        }
        /* 三個都找到之後再點錯的卡，不要把總結蓋掉。
           孩子常常是「找齊了，再把剩下的點開來看看」，
           那一句總結才是這一題真正要教的東西，不能被最後一張錯卡洗掉。
           （錯的理由還是會寫在那張卡自己身上，看得到。） */
      });

      board.append(card);
    });

    container.append(El('div', { class: 'whyb-wrap' },
      El('p', { class: 'whyb-q' }, this.question), board, this.note));
    return this;
  };

  WhyBoard.prototype.destroy = function () {};

  /* ══════════════════════════════════════════════════
     CompareGrid —— 並排填完一張對照表
     ══════════════════════════════════════════════════
     列是「誰」，欄是「同一個問題」。三個政權各問三件事就是九格。
     重點在「同一個問題問每一個對象」—— 混淆就是這樣解掉的。

     手機上九個格子並排會太窄，所以窄螢幕由 CSS 把每一列拆成一張卡，
     欄名變成格子上的小標。結構不變，JS 不用管。
  */
  function CompareGrid(opts) {
    this.rows = opts.rows;                // [{ id, label, icon, img }]
    this.cols = opts.cols;                // [{ id, label }]
    this.cells = opts.cells;              // [{ row, col, text, why, given }]
    this.hint = opts.hint || '還不對。這一格問的是另外一件事。';
    this.wrongRowHint = opts.wrongRowHint ||
      '這句話是對的，但它講的不是這一個。看看是不是別一列的。';
    this.doneText = opts.doneText || '整張表填完了！';
    this.askPick = opts.askPick || '先點一張卡片，再點它要放的格子。';

    var fill = this.cells.filter(function (c) { return !c.given; });
    noDupes('CompareGrid', fill.map(function (c) { return c.text; }));
    this.pool = shuffle(fill.map(function (c) { return c.text; }));
    this.total = fill.length;
    this.selected = null;
    this.done = 0;
  }

  CompareGrid.prototype.mount = function (container) {
    var self = this;

    this.poolEl = El('div', { class: 'cgrid-pool' });
    this.note = El('p', { class: 'cgrid-note', role: 'status' }, this.askPick);

    this.pool.forEach(function (text) {
      var card = El('button', { class: 'cgrid-card', type: 'button' }, text);
      card.addEventListener('click', function () {
        if (card.classList.contains('is-done')) return;
        self.poolEl.querySelectorAll('.cgrid-card').forEach(function (c) {
          c.classList.remove('is-selected');
        });
        card.classList.add('is-selected');
        self.selected = { text: text, el: card };
        buzz();
      });
      self.poolEl.append(card);
    });

    var table = El('div', {
      class: 'cgrid-table',
      style: '--cgrid-cols:' + this.cols.length
    });

    /* 表頭 */
    var head = El('div', { class: 'cgrid-row cgrid-head' },
      El('span', { class: 'cgrid-rowhead' }, '　'));
    this.cols.forEach(function (c) {
      head.append(El('span', { class: 'cgrid-th' }, c.label));
    });
    table.append(head);

    /* 一列一個對象 */
    this.rows.forEach(function (r) {
      var rowhead = El('span', { class: 'cgrid-rowhead' });
      if (r.img) {
        rowhead.append(El('img', {
          class: 'cgrid-rowimg', src: r.img, alt: '', loading: 'lazy'
        }));
      }
      /* 有縮圖就不再放 emoji —— 兩個並排在列頭上只是擠。
         沒有圖的時候 emoji 還是要留著，它是唯一的視覺標記。 */
      rowhead.append(El('span', { class: 'cgrid-rowname' },
        (r.icon && !r.img ? r.icon + ' ' : '') + r.label));

      var row = El('div', { class: 'cgrid-row' }, rowhead);

      self.cols.forEach(function (col) {
        var cell = null;
        for (var i = 0; i < self.cells.length; i++) {
          if (self.cells[i].row === r.id && self.cells[i].col === col.id) {
            cell = self.cells[i]; break;
          }
        }
        if (!cell) { row.append(El('span', { class: 'cgrid-cell is-blank' })); return; }

        /* 欄名也寫進格子裡（窄螢幕用）。寬螢幕由 CSS 藏起來，
           因為上面表頭已經有了。 */
        var tag = El('span', { class: 'cgrid-celltag' }, col.label);

        if (cell.given) {
          row.append(El('span', { class: 'cgrid-cell is-given' }, tag,
            El('span', { class: 'cgrid-body' }, cell.text)));
          return;
        }

        var body = El('span', { class: 'cgrid-body' }, '　');
        var btn = El('button', {
          class: 'cgrid-cell is-slot', type: 'button',
          'aria-label': r.label + '　' + col.label + '　還沒填',
        }, tag, body);

        btn.addEventListener('click', function () {
          if (!self.selected) { self.note.textContent = self.askPick; return; }
          if (btn.classList.contains('is-filled')) return;

          if (self.selected.text !== cell.text) {
            /* 同一欄、別一列 —— 代表他答的是對的事實但配錯對象，
               那正是這張表要治的毛病，所以要講不一樣的話。 */
            var sameCol = false;
            for (var i = 0; i < self.cells.length; i++) {
              if (self.cells[i].text === self.selected.text &&
                  self.cells[i].col === col.id) { sameCol = true; break; }
            }
            self.note.textContent = sameCol ? self.wrongRowHint : self.hint;
            btn.classList.add('is-shake');
            setTimeout(function () { btn.classList.remove('is-shake'); }, 400);
            return;
          }

          body.textContent = cell.text;
          btn.classList.add('is-filled');
          btn.disabled = true;
          self.selected.el.classList.add('is-done');
          self.selected.el.classList.remove('is-selected');
          self.selected = null;
          self.done++;
          self.note.textContent = cell.why || '對了。';
          buzz();
          if (self.done === self.total) {
            self.note.textContent = self.doneText;
            table.classList.add('is-complete');
          }
        });

        row.append(btn);
      });

      table.append(row);
    });

    container.append(El('div', { class: 'cgrid-wrap' },
      this.poolEl, table, this.note));
    return this;
  };

  CompareGrid.prototype.destroy = function () {};

  /* ── 掛上去 ── */
  G5.DualTimeline = DualTimeline;
  G5.WhyBoard = WhyBoard;
  G5.CompareGrid = CompareGrid;
})();
