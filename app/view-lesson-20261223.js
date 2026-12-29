/* 學霸星球 — 引導式教學（原生，2026-12-23）
 *
 * 取代 lesson/index.html。差別不只是「搬進殼裡」：
 * 原本三層（科目 → 單元地圖 → 課程）都擠在同一個網址，按上一頁會整個離開；
 * 現在三層各有自己的路由。
 *
 *   #/lesson                     科目
 *   #/lesson/math                單元地圖
 *   #/lesson/math/g5-u08-area    那一課
 *
 * 所以：上一頁一次退一層、每一層都能存成書籤、闖關站的「先看教學」
 * 可以直接丟一個真正的網址過來。
 *
 * 引擎本身一行都沒改，還是 engine/g5-lesson-engine-20260807.js。
 */
'use strict';

(function () {

  function packsNow() {
    var setup = window.StudySetup.resolve();
    var term = window.StudySetup.termCh(setup.term);
      /* 2026-12-25：原本只收「版本相符或 any」的包，結果孩子選康軒版時
         數學整科消失 —— 數學的課本是翰林，其他科是康軒，一個版本設定
         描述不了這種情況。
         改成：這一科這個學期如果只有一個版本可選，那它就是唯一的答案，
         不管設定選的是什麼都要顯示。真的有兩個版本並存時才照設定挑。 */
      var all = window.LESSON_PACKS || [];
      function onlyOne(p) {
        var same = all.filter(function (q) {
          return q.key === p.key && q.grade === p.grade && q.term === p.term;
        });
        return same.length === 1;
      }
      return all.filter(function (p) {
        return p.grade === setup.grade && p.term === term &&
          (p.version === 'any' || p.version === setup.version || onlyOne(p));
      });
  }

  function isDone(u) {
    try { return localStorage.getItem('g5-progress-' + u.id + '-done') === '1'; }
    catch (e) { return false; }
  }

  function El() { return window.G5.El.apply(null, arguments); }

  function card(opts) {
    return El('button', {
      class: 'unit is-ready' + (opts.done ? ' is-done' : ''),
      type: 'button',
      onClick: opts.onClick,
    },
      El('span', { class: 'icon' }, opts.icon),
      El('span', { class: 'meta' },
        El('strong', {}, opts.title),
        El('span', {}, opts.sub)),
      El('span', { class: 'tag' }, opts.tag));
  }

  function shell(children) {
    var setup = window.StudySetup.resolve();
    var wrap = El('div', { class: 'wrap lesson-wrap' },
      El('div', { class: 'hero' },
        El('h1', {}, '📖 引導式教學'),
        El('p', {}, '先把概念弄懂，再去闖關站練題目')),
      El('p', { class: 'lesson-setup' },
        setup.grade + ' 年級' + window.StudySetup.termCh(setup.term) +
        '學期　（要換年級請回首頁）'));
    children.forEach(function (c) { wrap.append(c); });
    return wrap;
  }

  /* ── 第一層：科目 ── */
  function subjects() {
    var live = packsNow();
    var list = El('div', { class: 'unit-list' });

    if (!live.length) {
      var s = window.StudySetup.resolve();
      list.append(El('p', { class: 'lesson-blank' },
        s.grade + ' 年級' + window.StudySetup.termCh(s.term) + '學期的引導式教學還沒做。' +
        '闖關站的題庫可能已經有了，可以先回首頁看看。'));
    } else {
      live.forEach(function (p) {
        var done = p.units.filter(isDone).length;
        list.append(card({
          icon: p.icon, title: p.subject,
          sub: p.units.length + ' 個單元・' + p.versionName,
          tag: done + ' / ' + p.units.length,
          done: done === p.units.length,
          onClick: function () { window.Router.go('/lesson/' + p.key); },
        }));
      });
    }

    return shell([El('section', { class: 'card' },
      El('h2', {}, '今天想弄懂哪一科？'),
      El('p', { class: 'sub' }, live.length ? '每一科都是一段一段帶著走，中間可以隨時問老師' : ''),
      list)]);
  }

  /* ── 第二層：單元地圖 ── */
  function units(pack) {
    var list = El('div', { class: 'unit-list' });
    pack.units.forEach(function (u) {
      list.append(card({
        icon: u.icon, title: u.title,
        sub: u.estimatedMinutes + ' 分鐘 · ' + u.subtitle,
        tag: isDone(u) ? '已完成' : '可開始',
        done: isDone(u),
        onClick: function () { window.Router.go('/lesson/' + pack.key + '/' + u.id); },
      }));
    });

    return shell([
      El('section', { class: 'card' },
        El('button', {
          class: 'back-link', type: 'button',
          onClick: function () { window.Router.go('/lesson'); },
        }, '← 回科目'),
        El('h2', {}, pack.icon + '　' + pack.subject + '　' +
                     pack.grade + ' 年級' + pack.term + '學期'),
        El('p', { class: 'sub' }, pack.note || ''),
        list),
      El('p', { class: 'parent-link' },
        El('a', { href: '#/tutor-report' }, '家長：看「問老師」使用紀錄')),
    ]);
  }

  /* ── 第三層：課程 ── */
  function unit(pack, u) {
    var root = El('div', {});

    function intro() {
      root.replaceChildren(El('div', { class: 'lesson-intro' },
        El('h2', { class: 'lesson-title' }, u.icon + ' ' + u.title),
        El('p', { class: 'lesson-text' }, u.subtitle),
        El('h3', { style: 'margin:18px 0 10px;font-size:1.15rem;' }, '學完這個單元，你會：'),
        El('ul', { class: 'objectives' }, (u.objectives || []).map(function (o) {
          return El('li', {}, o);
        })),
        El('div', { class: 'lesson-nav' },
          El('button', {
            class: 'btn btn--primary', type: 'button',
            onClick: function () {
              root.replaceChildren();
              new window.G5.LessonEngine(u, root).start();
            },
          }, '開始學習 →'))));
    }
    intro();

    return El('div', { class: 'wrap lesson-wrap' },
      El('section', { class: 'card' },
        El('button', {
          class: 'back-link', type: 'button',
          onClick: function () { window.Router.go('/lesson/' + pack.key); },
        }, '← 回單元地圖'),
        root));
  }

  /* ── 路由進入點 ──────────────────────────────────
     引擎讀完一課會丟 lesson:exit（完成畫面的「回單元地圖」按鈕）。
     以前是直接換畫面，現在改成走路由，網址才不會跟畫面脫節。
     監聽器掛在 show() 的 cleanup 裡拆掉，不會愈積愈多。 */
  function enter(params) {
    var live = packsNow();
    var q = window.Router.query();

    var key = params.subject || q.subject;
    var uid = params.unit || q.unit;

    /* 兩種進法要分開處理，不能混在同一個迴圈裡：
       有給科目  → 課一定要在那一科裡面找。跨科找到的不算。
       沒給科目  → 舊的深連結（闖關站的「先看教學」）只帶 unit，
                   那時候才去所有科裡面找是誰的。

       原本兩種寫在同一個 forEach 裡：pack 用科目決定，hit 卻一路跨科找，
       兩邊對不上的時候會畫出「社會・單元 1　動物世界」——
       社會的殼裝自然的課，標題還是社會。孩子看到的是別科的內容。
       #/lesson/social?unit=k5a-sci-animals 就重現得出來。 */
    var pack = null, hit = null;
    if (key) {
      live.forEach(function (p) { if (!pack && p.key === key) pack = p; });
      if (pack && uid) {
        hit = pack.units.filter(function (x) { return x.id === uid; })[0] || null;
        /* 科目有、課不在這一科 —— 網址壞了。不要猜，退回這一科的單元清單。 */
        if (!hit && window.console && console.warn) {
          console.warn('引導式教學：「' + pack.subject + '」裡沒有單元 ' + uid
            + '，不跨科去找別人的課。改顯示這一科的單元清單。');
        }
      }
    } else if (uid) {
      live.forEach(function (p) {
        if (hit) return;
        var u = p.units.filter(function (x) { return x.id === uid; })[0];
        if (u) { hit = u; pack = p; }
      });
    }

    if (uid && hit && pack) {
      var onExit = function () { window.Router.go('/lesson/' + pack.key); };
      window.addEventListener('lesson:exit', onExit);
      window.Shell.show({
        title: pack.subject + '・' + hit.title, styles: 'lesson',
        node: unit(pack, hit),
        cleanup: function () { window.removeEventListener('lesson:exit', onExit); },
      });
      return;
    }

    if (pack) {
      window.Shell.show({
        title: '引導式教學・' + pack.subject, styles: 'lesson', node: units(pack),
      });
      return;
    }

    window.Shell.show({ title: '引導式教學', styles: 'lesson', node: subjects() });
  }

  window.Views = window.Views || {};
  window.Views.lesson = enter;

})();
