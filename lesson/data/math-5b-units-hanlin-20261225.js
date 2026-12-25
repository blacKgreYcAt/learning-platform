/* 引導式教學 — 數學五下，補上翰林才有的三個單元（2026-12-25）
 *
 * 翰林五下十個單元，原本有教學的只有七個。這一支補上剩下三個：
 *   單元 1  數的十進位結構
 *   單元 6  時間的乘除
 *   單元 9  表面積
 *
 * 這三個單元在題庫裡已經有 80 題（math-5b-hanlin-20261225.js），
 * 但「練」不等於「教」—— 題目只能驗收他會不會，不能帶他想通。
 *
 * 密度照五上和 12-23 重做五下時定下的標準：一個單元六到七段，
 * 每一段都要有一個值得想的問題，名詞在回答那個問題的過程中出現。
 *
 * 三個單元各自要打掉的誤解：
 *   十進位結構  「乘 10 就是小數點往右移一格」—— 移動的是數字，不是小數點
 *   時間的乘除  「直式寫完就是答案」—— 直式逢十進一，時間逢六十進一
 *   表面積      「箱子大一倍，包裝紙也多一倍」—— 面積 n×n、體積 n×n×n
 *
 * 載入順序：要排在 math-5b-kang-20261223.js（定義 pack）之後、
 * math-5b-hanlin-20261225.js（重排單元）之前。這一支只負責把單元
 * 加進 pack.units，排序交給後者。
 */
'use strict';

(function () {

  var G5 = window.G5;
  if (!G5) return;

  var El = G5.El,
      ChoiceQuiz = G5.ChoiceQuiz,
      TapPairing = G5.TapPairing,
      SortBuckets = G5.SortBuckets,
      CompareToggle = G5.CompareToggle,
      LabeledDiagram = G5.LabeledDiagram,
      NetGallery = G5.NetGallery;

  /* 小工具：畫一列位值表格，單元 1 用。
     自己做而不用現成元件，是因為位值表要「對齊小數點」，
     現有的元件沒有一個能表達那件事。 */
  function placeRow(cells, highlight) {
    var row = El('div', { class: 'place-row' });
    cells.forEach(function (c, i) {
      var cell = El('div', {
        class: 'place-cell' + (highlight === i ? ' is-on' : '') +
               (c.point ? ' is-point' : ''),
      });
      cell.append(El('div', { class: 'place-digit' }, c.digit));
      cell.append(El('div', { class: 'place-name' }, c.name || ''));
      row.append(cell);
    });
    return row;
  }

  /* 小工具：邊長／表面積／體積對照表，單元 9 用。
     本來想直接用 VolumeStack，但它的讀數只說「容積是幾立方公分、
     等於幾毫升」，一個字都沒提表面積 —— 擺在表面積單元反而在拆台。
     這一段要讓人看到的是「兩個數字成長的速度不一樣」，
     所以三列要同時看得到，不能藏在分頁後面。 */
  function scaleTable(rows) {
    var t = El('div', { class: 'scale-table' });
    t.append(El('div', { class: 'scale-row is-head' },
      El('span', {}, '邊長'), El('span', {}, '表面積'), El('span', {}, '體積')));
    rows.forEach(function (n) {
      var r = El('div', { class: 'scale-row' });
      r.append(El('span', {}, n + ' 公分'));
      r.append(El('span', {}, (6 * n * n) + ' 平方公分'));
      r.append(El('span', {}, (n * n * n) + ' 立方公分'));
      t.append(r);
    });
    return { mount: function (c) { c.append(t); return this; },
             destroy: function () {} };
  }

  /* ══════════════ 翰林單元 1　數的十進位結構 ══════════════ */
  var place = {
    id: 'h5b-math-place', grade: 5, semester: 2, order: 1,
    title: '數的十進位結構',
    subtitle: '小數點不會動，動的是數字',
    icon: '🔢', estimatedMinutes: 30,
    objectives: [
      '說出每一個位子代表多少，包含億以上和小數點右邊',
      '用「數字往左搬一格」解釋乘以 10，而不是說「小數點往右移」',
      '把大數四位一撇，正確讀出萬、億這一級',
      '知道 0.3 和 0.30 為什麼一樣大，0.3 和 0.03 為什麼差十倍',
    ],
    wrapUp: '整個單元只有一句話：每往左一格，值變成十倍。' +
      '大數和小數不是兩件事，是同一把尺往兩邊延伸。' +
      '記住「數字在搬家」，乘 10 除 10 就不會再搞錯方向。',
    sections: [

      { heading: '先看一件怪事', blocks: [
        { type: 'text', text: '3.5 乘以 10 等於 35。' },
        { type: 'text', text: '很多人會這樣記：「乘 10 就把小數點往右移一格」。' +
          '算出來是對的，所以這個說法活得很久。' },
        { type: 'text', text: '但它是錯的。而且錯的地方會在後面害你 —— ' +
          '等到要算 0.05 乘 1000，照這個說法搬，很容易搬錯格數。' },
        { type: 'callout', title: '真正的問題', text:
          '小數點是用來標出「個位在哪裡」的記號。\n' +
          '它是這把尺上的原點。原點怎麼會自己跑？' },
      ]},

      { heading: '一把尺，每一格差十倍', blocks: [
        { type: 'text', text: '先把位子排出來看。左邊是大的，右邊是小的，' +
          '每往左一格，值就變成十倍。' },
        { type: 'component', build: function () {
          var wrap = El('div', {});
          wrap.append(placeRow([
            { digit: '百', name: '100' },
            { digit: '十', name: '10' },
            { digit: '個', name: '1' },
            { digit: '•', name: '', point: true },
            { digit: '十分', name: '0.1' },
            { digit: '百分', name: '0.01' },
            { digit: '千分', name: '0.001' },
          ]));
          wrap.append(El('p', { class: 'dec-note' },
            '小數點左右兩邊是同一把尺，沒有分成兩種東西。'));
          return { mount: function (c) { c.append(wrap); return this; },
                   destroy: function () {} };
        } },
        { type: 'text', text: '注意小數點兩邊是對稱的嗎？' +
          '往左是十倍、百倍，往右是十分之一、百分之一。' +
          '同一個規則往兩邊延伸而已。' },
        { type: 'callout', title: '所以「位值」在說什麼', text:
          '同一個數字 5，站在十位是 50，站在十分位是 0.5。\n' +
          '數字本身沒變，是它站的位子決定它值多少。' },
      ]},

      { heading: '回到那件怪事：到底誰在動', blocks: [
        { type: 'text', text: '3.5 裡面，3 站在個位、5 站在十分位。' +
          '乘以 10 之後變成 35：3 跑到十位、5 跑到個位。' },
        { type: 'text', text: '兩個數字都往左升了一格。它們的值因此都變成十倍，' +
          '整個數當然就變成十倍。' },
        { type: 'component', build: function () {
          return new CompareToggle({
            options: [
              { label: '❌ 小數點往右移',
                note: '算出來會對，但解釋是錯的。小數點是標出個位的記號，' +
                      '它不動。這個說法在 0.05 乘 1000 這種題目最容易搬錯格數。',
                render: function (body) {
                  body.append(placeRow([
                    { digit: '3', name: '個' },
                    { digit: '•', name: '', point: true },
                    { digit: '5', name: '十分' },
                  ]));
                  body.append(El('p', { class: 'dec-note' }, '↓ 小數點自己跑過去？'));
                  body.append(placeRow([
                    { digit: '3', name: '十' },
                    { digit: '5', name: '個' },
                    { digit: '•', name: '', point: true },
                  ], 2));
                } },
              { label: '✅ 數字往左搬一格',
                note: '每個數字升一格，值就變成十倍。乘 100 就搬兩格、' +
                      '除以 10 就往右搬一格 —— 同一個規則，方向不會記錯。',
                render: function (body) {
                  /* 小數點兩排都畫在同一個位子上 —— 這一欄要證明的
                     就是它沒有動，畫出來比用講的有力。 */
                  body.append(placeRow([
                    { digit: '', name: '十' },
                    { digit: '3', name: '個' },
                    { digit: '•', name: '', point: true },
                    { digit: '5', name: '十分' },
                  ]));
                  body.append(El('p', { class: 'dec-note' },
                    '↓ 3 和 5 各往左搬一格，小數點待在原地'));
                  body.append(placeRow([
                    { digit: '3', name: '十' },
                    { digit: '5', name: '個' },
                    { digit: '•', name: '', point: true },
                    { digit: '', name: '十分' },
                  ], 0));
                } },
            ],
          });
        } },
        { type: 'callout', title: '為什麼「後面加 0」只對整數有效', text:
          '35 乘 10 加一個 0 變 350，剛好等於每個數字往左搬一格，所以答對了。\n' +
          '但 3.5 後面加 0 變成 3.50，那還是 3.5。\n' +
          '加 0 從來不是規則，只是整數的巧合。' },
      ]},

      { heading: '往左延伸：億以上的大數', blocks: [
        { type: 'text', text: '同一把尺一直往左延伸，就會碰到萬和億。' +
          '中文的大數單位每四位換一個，所以讀大數要「四位一撇」。' },
        { type: 'text', text: '530000000 看起來很難讀。切成 5|3000|0000 就簡單了：' +
          '最前面那一段是「億」，中間那段是「萬」—— 五億三千萬。' },
        { type: 'component', build: function () {
          return new TapPairing({
            left: [
              { id: 'a', text: '30000000' },
              { id: 'b', text: '300000000' },
              { id: 'c', text: '20500000' },
              { id: 'd', text: '99999999' },
            ],
            right: [
              { id: 'r1', text: '三千萬' },
              { id: 'r2', text: '三億' },
              { id: 'r3', text: '兩千零五十萬' },
              { id: 'r4', text: '九千九百九十九萬九千九百九十九' },
            ],
            pairs: { a: 'r1', b: 'r2', c: 'r3', d: 'r4' },
          });
        } },
        { type: 'callout', title: '最後一個最值得看', text:
          '99999999 是八個 9，比一億少 1。\n' +
          '一億是 1 後面八個 0 —— 這兩個數只差 1，但長得完全不一樣。' },
      ]},

      { heading: '往右延伸：0.3 和 0.30 到底一不一樣', blocks: [
        { type: 'text', text: '先想清楚再往下看：0.3 和 0.30，哪一個大？' +
          '那 0.3 和 0.03 呢？' },
        { type: 'text', text: '0.3 是 3 個十分之一。0.30 是 3 個十分之一加 0 個百分之一 —— ' +
          '加了 0 等於沒加，所以一樣大。' },
        { type: 'text', text: '但 0.03 的 3 站在百分位，只有 0.3 的十分之一。' +
          '位子變了，值就變了。' },
        { type: 'component', build: function () {
          return new SortBuckets({
            buckets: [
              { id: 'same', label: '和 0.5 一樣大' },
              { id: 'diff', label: '和 0.5 不一樣' },
            ],
            items: [
              { text: '0.50', bucket: 'same',
                why: '末尾加 0 不改變大小。5 還是站在十分位。' },
              { text: '0.500', bucket: 'same',
                why: '一樣。後面補幾個 0 都不影響 5 站在哪裡。' },
              { text: '0.05', bucket: 'diff',
                why: '5 跑到百分位了，只有 0.5 的十分之一。' },
              { text: '五分之一', bucket: 'diff',
                why: '五分之一是 0.2，不是 0.5。二分之一才是。' },
              { text: '十分之五', bucket: 'same',
                why: '十分位的 5 就是 5/10，化簡是 1/2。' },
              { text: '5.0', bucket: 'diff',
                why: '5 站在個位，是 0.5 的十倍。小數點的位子不一樣。' },
            ],
          });
        } },
        { type: 'callout', title: '判斷小數大小的順序', text:
          '從左邊開始一格一格比，不要比位數多寡。\n' +
          '0.5 比 0.409 大，雖然 0.409 看起來「比較長」。' },
      ]},

      { heading: '練一練', blocks: [
        { type: 'component', build: function () {
          return new ChoiceQuiz({ questions: [
            { question: '4.26 乘以 100 等於多少？',
              options: ['426', '42.6', '4260'],
              answer: 0,
              explanation: '每個數字往左搬兩格：4 到百位、2 到十位、6 到個位，得 426。' },
            { question: '0.05 乘以 1000 等於多少？',
              options: ['50', '5', '500'],
              answer: 0,
              explanation: '往左搬三格：0.05 → 0.5 → 5 → 50。一格一格搬就不會錯。' },
            { question: '920 除以 100 等於多少？',
              options: ['9.2', '92', '0.92'],
              answer: 0,
              explanation: '除以 100 是往右搬兩格：920 → 92 → 9.2。' },
            { question: '「乘以 10」真正發生的事是什麼？',
              options: ['每個數字往左搬一格', '小數點往右移動一格', '後面加一個 0'],
              answer: 0,
              explanation: '小數點是標出個位的記號，它不動。後面加 0 只對整數剛好成立。' },
            { question: '一個數乘以 100 之後是 65，這個數原本是多少？',
              options: ['0.65', '6.5', '650'],
              answer: 0,
              explanation: '倒推就是除以 100，往右搬兩格：65 → 6.5 → 0.65。' },
            { question: '下列哪一個數最大？',
              options: ['0.5', '0.45', '0.409'],
              answer: 0,
              explanation: '從十分位開始比：5 大於 4，所以 0.5 最大。位數多不代表數字大。' },
            { question: '3.07 的 7 代表多少？',
              options: ['7 個百分之一', '7 個十分之一', '7 個千分之一'],
              answer: 0,
              explanation: '7 站在百分位，所以是 0.07。' },
          ] });
        } },
      ]},

    ],
  };

  /* ══════════════ 翰林單元 6　時間的乘除 ══════════════ */
  var time = {
    id: 'h5b-math-time', grade: 5, semester: 2, order: 6,
    title: '時間的乘除',
    subtitle: '逢六十進一，直式不會幫你做',
    icon: '⏰', estimatedMinutes: 30,
    objectives: [
      '說出時間為什麼不能直接用一般的直式計算',
      '把「2 小時 80 分」這種沒進位的答案自己改對',
      '算時間的除法時，先換成同一個小單位再除',
      '算經過時間時，借位借的是 60 不是 10',
    ],
    wrapUp: '時間唯一的特別之處就是「滿 60 進一」。' +
      '其他全部和平常的加減乘除一樣。' +
      '所以算完一定要多做一個動作：檢查分有沒有超過 60、秒有沒有超過 60。',
    sections: [

      { heading: '2 小時 80 分是什麼意思', blocks: [
        { type: 'text', text: '一部影片 1 小時 40 分，看兩遍要多久？' },
        { type: 'text', text: '用直式算：小時 1 加 1 等於 2，分 40 加 40 等於 80。' +
          '所以是「2 小時 80 分」。' },
        { type: 'text', text: '算式沒有錯，但沒有人會這樣說話。問題出在哪裡？' },
        { type: 'callout', title: '直式只做了一半的工作', text:
          '它幫你把數字加起來了，但沒有幫你進位。\n' +
          '因為直式是照「逢十進一」做的，而時間是「逢六十進一」。' },
      ]},

      { heading: '兩套規矩，差在哪裡', blocks: [
        { type: 'text', text: '平常的數字，個位滿 10 就往十位進 1。' +
          '時間不是 —— 分滿 60 才往小時進 1。' },
        { type: 'component', build: function () {
          return new CompareToggle({
            options: [
              { label: '🔟 平常的數',
                note: '個位滿 10 進 1。直式天生就是為了這套規矩設計的，' +
                      '所以它會自動幫你做。',
                render: function (body) {
                  body.append(El('p', { class: 'dec-note' },
                    '  48 + 40 = 88　（沒滿 100，不進位）'));
                  body.append(El('p', { class: 'dec-note' },
                    '  68 + 40 = 108　（滿 100，進位）'));
                } },
              { label: '🕐 時間',
                note: '分滿 60 就進 1 小時。直式不知道這件事，所以你得自己做。',
                render: function (body) {
                  body.append(El('p', { class: 'dec-note' },
                    '  48 分 + 40 分 = 88 分 = 1 小時 28 分　（滿 60，要進位）'));
                  body.append(El('p', { class: 'dec-note' },
                    '  20 分 + 30 分 = 50 分　（沒滿 60，不用動）'));
                } },
            ],
          });
        } },
        { type: 'text', text: '所以剛剛那題：2 小時 80 分，' +
          '把 80 分裡的 60 分換成 1 小時，答案是 3 小時 20 分。' },
        { type: 'callout', title: '一句話記住', text:
          '時間的計算 ＝ 普通的計算 ＋ 一個額外步驟。\n' +
          '那一步就是：檢查分有沒有超過 60。' },
      ]},

      { heading: '時間的乘法：先各乘各的，最後統一進位', blocks: [
        { type: 'text', text: '2 小時 20 分乘以 3。' +
          '時歸時、分歸分，各乘各的：6 小時 60 分。' },
        { type: 'text', text: '60 分剛好滿一小時，所以是 7 小時整。' },
        { type: 'text', text: '順序很重要：先全部乘開，最後才一次處理進位。' +
          '邊乘邊進位很容易漏掉。' },
        { type: 'component', build: function () {
          return new ChoiceQuiz({ questions: [
            { question: '45 分 × 3 等於多少？',
              options: ['2 小時 15 分', '1 小時 35 分', '135 小時'],
              answer: 0,
              explanation: '45 × 3 = 135 分。135 ÷ 60 = 2 餘 15，所以是 2 小時 15 分。' },
            { question: '1 分 40 秒 × 3 等於多少？',
              options: ['5 分', '3 分 120 秒', '4 分 20 秒'],
              answer: 0,
              explanation: '3 分 120 秒，120 秒剛好是 2 分，合起來 5 分整。' },
            { question: '3 小時 45 分 × 2 等於多少？',
              options: ['7 小時 30 分', '6 小時 90 分', '6 小時 30 分'],
              answer: 0,
              explanation: '6 小時 90 分，90 分 = 1 小時 30 分，所以是 7 小時 30 分。' },
            { question: '每天練琴 25 分鐘，一週七天共練多久？',
              options: ['2 小時 55 分', '1 小時 75 分', '175 小時'],
              answer: 0,
              explanation: '25 × 7 = 175 分，175 ÷ 60 = 2 餘 55。' },
          ] });
        } },
      ]},

      { heading: '時間的除法：先換成同一個單位', blocks: [
        { type: 'text', text: '3 小時平分成 2 份，每份多久？' },
        { type: 'text', text: '3 ÷ 2 = 1 餘 1 小時。餘下的 1 小時不能丟掉，' +
          '要換成 60 分再繼續除：60 ÷ 2 = 30 分。所以是 1 小時 30 分。' },
        { type: 'callout', title: '更省事的做法', text:
          '一開始就全部換成分（或秒），除完再換回去。\n' +
          '3 小時 = 180 分，180 ÷ 2 = 90 分 = 1 小時 30 分。\n' +
          '換成同一個單位之後，它就只是普通的除法。' },
        { type: 'text', text: '順便擋一個常見的錯：1 小時 ÷ 4 = 0.25 小時，' +
          '但 0.25 小時不是 25 分。要乘 60 才變成分 —— 0.25 × 60 = 15 分。' },
        { type: 'component', build: function () {
          return new ChoiceQuiz({ questions: [
            { question: '2 小時 30 分平分成 5 份，每份多久？',
              options: ['30 分', '25 分', '50 分'],
              answer: 0,
              explanation: '全換成分：150 分，150 ÷ 5 = 30 分。' },
            { question: '跑 3 圈共 7 分 30 秒，平均每圈多久？',
              options: ['2 分 30 秒', '2 分 10 秒', '2 分 50 秒'],
              answer: 0,
              explanation: '450 秒 ÷ 3 = 150 秒 = 2 分 30 秒。' },
            { question: '1 小時 ÷ 4 等於多少？',
              options: ['15 分', '25 分', '0.25 分'],
              answer: 0,
              explanation: '60 ÷ 4 = 15 分。小數 0.25 要乘 60 才變成分，不能直接當分讀。' },
            { question: '6 小時 40 分 ÷ 4 等於多少？',
              options: ['1 小時 40 分', '1 小時 10 分', '2 小時'],
              answer: 0,
              explanation: '400 分 ÷ 4 = 100 分 = 1 小時 40 分。' },
          ] });
        } },
      ]},

      { heading: '經過時間：借位借的是 60', blocks: [
        { type: 'text', text: '從 9:20 到 11:05，經過多久？' },
        { type: 'text', text: '用減法：11 時 05 分減 9 時 20 分。' +
          '分不夠減 —— 5 減不掉 20。' },
        { type: 'text', text: '這時候要向小時借 1。但借過來的不是 10，是 60：' +
          '5 加 60 等於 65，65 減 20 等於 45 分。小時剩 10 減 9 等於 1。' +
          '所以是 1 小時 45 分。' },
        { type: 'callout', title: '為什麼借 60', text:
          '借位借的永遠是「上一級有多少」。\n' +
          '平常上一級是 10 所以借 10，時間的上一級是 60 所以借 60。\n' +
          '規則沒變，變的只是那個數。' },
        { type: 'component', build: function () {
          return new SortBuckets({
            wide: true,
            buckets: [
              { id: 'mul', label: '用乘或除' },
              { id: 'sub', label: '用減（算經過時間）' },
            ],
            items: [
              { text: '電影 14:30 開始，片長 2 小時 50 分，幾點結束', bucket: 'mul',
                why: '知道起點和長度求終點，是加上去 —— 和經過時間相反。' },
              { text: '從 8:15 到 10:40，經過多久', bucket: 'sub',
                why: '兩個時刻求中間長度，用減法。分不夠減就向時借 60。' },
              { text: '一節課 40 分，連上四節共多久', bucket: 'mul',
                why: '同樣長度重複幾次，用乘法。' },
              { text: '某店 9:30 開門、21:00 關門，營業多久', bucket: 'sub',
                why: '兩個時刻相減，21:00 − 9:30 = 11 小時 30 分。' },
              { text: '5 小時的工作四個人平分，每人多久', bucket: 'mul',
                why: '平分用除法。先換成 300 分再除以 4。' },
              { text: '火車 23:40 出發，3 小時後到站，幾點到', bucket: 'mul',
                why: '加上去。跨過午夜要記得減 24。' },
            ],
          });
        } },
      ]},

      { heading: '練一練', blocks: [
        { type: 'component', build: function () {
          return new ChoiceQuiz({ questions: [
            { question: '1 小時 40 分 + 1 小時 40 分 等於多少？',
              options: ['3 小時 20 分', '2 小時 80 分', '2 小時 20 分'],
              answer: 0,
              explanation: '2 小時 80 分，80 分裡的 60 分換成 1 小時，得 3 小時 20 分。' },
            { question: '8:50 的 40 分鐘後是幾點？',
              options: ['9:30', '8:90', '9:10'],
              answer: 0,
              explanation: '50 + 40 = 90 分 = 1 小時 30 分，所以是 9:30。' },
            { question: '算 10:15 減 7:40，分不夠減要怎麼辦？',
              options: ['向時借 60 分', '向時借 100 分', '直接用 40 減 15'],
              answer: 0,
              explanation: '借 1 小時變 60 分：75 − 40 = 35 分，時 9 − 7 = 2，共 2 小時 35 分。' },
            { question: '火車 23:40 出發，3 小時後到站，到站是幾點？',
              options: ['2:40', '26:40', '3:40'],
              answer: 0,
              explanation: '跨過午夜，超過 24 要減掉 24，所以是隔天 2:40。' },
            { question: '一節課 40 分、下課 10 分，第三節課結束時共過多久？',
              options: ['2 小時 20 分', '2 小時 30 分', '2 小時'],
              answer: 0,
              explanation: '三節課 120 分 + 中間兩次下課 20 分 = 140 分。最後一次下課不算。' },
            { question: '時間計算和一般計算最大的差別是什麼？',
              options: ['時間逢六十進一，一般逢十進一', '時間不能用直式', '時間只能用加法'],
              answer: 0,
              explanation: '只差這一點。其他全部一樣，但這一點要自己做，直式不會幫你。' },
          ] });
        } },
      ]},

    ],
  };

  /* ══════════════ 翰林單元 9　表面積 ══════════════ */
  var surface = {
    id: 'h5b-math-surface', grade: 5, semester: 2, order: 9,
    title: '表面積',
    subtitle: '包起來要多少紙，和裡面裝多少是兩件事',
    icon: '🎁', estimatedMinutes: 30,
    objectives: [
      '分清楚表面積和體積各自在回答什麼問題',
      '用展開圖說明長方體為什麼是「三組、每組兩個」',
      '算出長方體和正方體的表面積',
      '說出邊長變 2 倍時，表面積變 4 倍、體積變 8 倍的理由',
    ],
    wrapUp: '表面積是外皮，體積是裡面。' +
      '面積是兩個長度相乘，體積是三個 —— 所以邊長一變，兩者不會同步。' +
      '東西愈大，裝得愈多，相對來說包裝紙反而愈省。',
    sections: [

      { heading: '要買多大的包裝紙', blocks: [
        { type: 'text', text: '一個正方體禮盒，邊長 10 公分。要包起來，' +
          '包裝紙至少要多大？' },
        { type: 'text', text: '很多人第一個反應是算「10 × 10 × 10 = 1000」。' +
          '那是錯的 —— 那個數字回答的是「裡面能裝多少」，不是「外面要包多少」。' },
        { type: 'callout', title: '兩個不同的問題', text:
          '裡面能裝多少 → 體積 → 長 × 寬 × 高 → 立方公分\n' +
          '外面要包多少 → 表面積 → 六個面加起來 → 平方公分\n' +
          '連單位都不一樣，因為一個是三個長度相乘、一個是兩個。' },
      ]},

      { heading: '拆開來看：到底有幾個面', blocks: [
        { type: 'text', text: '把盒子沿著邊剪開攤平，就看得到全部的面。' +
          '這叫展開圖。' },
        { type: 'text', text: '先玩玩看：下面哪些圖摺起來會變成正方體？' +
          '六個格子不代表一定摺得起來。' },
        { type: 'component', build: function () {
          return new NetGallery({
            nets: [
              { cells: [[0, 1], [1, 0], [1, 1], [1, 2], [1, 3], [2, 1]], ok: true,
                why: '一排四個當側面繞一圈，上下各補一個當底和蓋 —— 最標準的展開圖。' },
              { cells: [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0], [2, 1]], ok: false,
                why: '二乘三擠在一起，摺的時候會有兩個面重疊、另外兩邊露空。' },
              { cells: [[0, 1], [1, 1], [2, 0], [2, 1], [2, 2], [3, 1]], ok: true,
                why: '中間那一直排繞一圈，左右兩個蓋住剩下的兩面，摺得起來。' },
              { cells: [[0, 0], [1, 0], [1, 1], [1, 2], [2, 2], [2, 3]], ok: true,
                why: '階梯形也可以。只要繞一圈不重疊、上下各有一個蓋，就成立。' },
            ],
          });
        } },
        { type: 'callout', title: '六個面，但只有三種', text:
          '長方體相對的面一模一樣。\n' +
          '上和下一樣、前和後一樣、左和右一樣 —— 三組，每組兩個。\n' +
          '所以算三個面再乘 2 就好，不用一個一個算六次。' },
      ]},

      { heading: '所以公式長這樣', blocks: [
        { type: 'text', text: '長 5、寬 4、高 3 的長方體，三種面分別是：' +
          '長乘寬 20、長乘高 15、寬乘高 12。' },
        { type: 'text', text: '每種兩個，所以表面積是 (20 + 15 + 12) × 2 = 94 平方公分。' },
        { type: 'component', build: function () {
          return new LabeledDiagram({
            caption: '點點看三組面各是哪兩個',
            parts: [
              { icon: '⬛', name: '上面和下面',
                description: '長 × 寬。盒子放在桌上時，貼桌面的那一面和朝天的那一面。' },
              { icon: '🟦', name: '前面和後面',
                description: '長 × 高。從正面看過去那一面，和它背後那一面。' },
              { icon: '🟩', name: '左面和右面',
                description: '寬 × 高。兩側的面，通常是最窄的那一組。' },
            ],
          });
        } },
        { type: 'text', text: '正方體更簡單：六個面都一樣大。' +
          '邊長 3 的話，一面是 9，表面積就是 9 × 6 = 54。' },
        { type: 'callout', title: '別和體積搞混', text:
          '邊長 3 的正方體：表面積 54 平方公分，體積 27 立方公分。\n' +
          '數字不一樣，單位也不一樣。看到題目先問自己 ——\n' +
          '這題在問外皮，還是在問裡面？' },
      ]},

      { heading: '箱子大一倍，包裝紙多幾倍', blocks: [
        { type: 'text', text: '邊長從 10 變成 20，邊長是 2 倍。' +
          '那表面積呢？先猜再看。' },
        { type: 'text', text: '一個面從 10 × 10 = 100 變成 20 × 20 = 400 —— ' +
          '是 4 倍，不是 2 倍。因為長和寬「都」乘了 2。' },
        { type: 'text', text: '六個面都一樣變，所以整個表面積也是 4 倍。' },
        { type: 'text', text: '體積呢？從 1000 變成 8000，是 8 倍 —— ' +
          '因為長、寬、高三個都乘了 2。' },
        { type: 'component', build: function () {
          return scaleTable([1, 2, 3, 4]);
        } },
        { type: 'text', text: '換小一點的數字，四列擺在一起看。邊長從 1 變 2，' +
          '表面積 6 變 24（4 倍），體積 1 變 8（8 倍）。' +
          '邊長再變 3 倍，表面積 9 倍、體積 27 倍 —— 差距愈拉愈開。' },
        { type: 'callout', title: '這就是整個單元最重要的一句話', text:
          '邊長變 n 倍 → 表面積變 n × n 倍 → 體積變 n × n × n 倍。\n' +
          '因為面積是兩個長度相乘，體積是三個。\n' +
          '三者永遠不會同步，這不是巧合，是定義決定的。' },
      ]},

      { heading: '幾個會讓人想一下的狀況', blocks: [
        { type: 'text', text: '把兩個一樣的正方體併成一個長方體，' +
          '體積剛好 2 倍 —— 這沒問題。但表面積呢？' },
        { type: 'text', text: '貼在一起的那兩個面藏起來了，不用再包。' +
          '所以表面積「小於」2 倍。' },
        { type: 'text', text: '反過來，把一個正方體切成兩半，' +
          '體積不變，但會露出兩個新的切面，所以表面積變大。' },
        { type: 'component', build: function () {
          return new SortBuckets({
            wide: true,
            buckets: [
              { id: 'up', label: '表面積變大' },
              { id: 'down', label: '表面積變小或不變' },
            ],
            items: [
              { text: '把一塊正方體切成兩半', bucket: 'up',
                why: '多露出兩個切面。體積沒變，外皮變多。' },
              { text: '把兩塊正方體貼在一起', bucket: 'down',
                why: '貼合的兩個面藏起來了，所以比分開時的總和少。' },
              { text: '把黏土捏成同體積但更接近正方體的形狀', bucket: 'down',
                why: '體積固定時，愈接近正方體，表面積愈小。' },
              { text: '把黏土壓成同體積的薄片', bucket: 'up',
                why: '愈扁，上下兩個大面就愈大，表面積跟著變大。' },
            ],
          });
        } },
        { type: 'callout', title: '生活裡看得到', text:
          '為什麼大包裝比較便宜？部分原因就在這裡 ——\n' +
          '裝的東西（體積）長得比包材（表面積）快。' },
      ]},

      { heading: '練一練', blocks: [
        { type: 'component', build: function () {
          return new ChoiceQuiz({ questions: [
            { question: '邊長 3 的正方體，表面積是多少？',
              options: ['54', '27', '9'],
              answer: 0,
              explanation: '一面 3 × 3 = 9，六面 9 × 6 = 54。27 是體積，不要搞混。' },
            { question: '長 5、寬 4、高 3 的長方體，表面積是多少？',
              options: ['94', '60', '47'],
              answer: 0,
              explanation: '(20 + 15 + 12) × 2 = 94。三組面各算一次再乘 2。' },
            { question: '包一個禮盒要算的是什麼？',
              options: ['表面積', '體積', '周長'],
              answer: 0,
              explanation: '包裝紙貼在外面，所以算表面積。要知道裝得下多少才算體積。' },
            { question: '正方體邊長變成 2 倍，表面積變成幾倍？',
              options: ['4 倍', '2 倍', '8 倍'],
              answer: 0,
              explanation: '每個面的長和寬都乘 2，所以一面變 4 倍，整體也是 4 倍。' },
            { question: '接上題，體積變成幾倍？',
              options: ['8 倍', '4 倍', '6 倍'],
              answer: 0,
              explanation: '長寬高都乘 2，2 × 2 × 2 = 8 倍。和表面積不同步。' },
            { question: '兩個一樣的正方體貼在一起，表面積會？',
              options: ['小於原本兩個的總和', '剛好是 2 倍', '大於 2 倍'],
              answer: 0,
              explanation: '貼合的那兩個面藏起來了，不用再包，所以比 2 倍少。' },
            { question: '體積相同的兩個長方體，表面積一定相同嗎？',
              options: ['不一定，愈接近正方體表面積愈小', '一定相同', '一定不同'],
              answer: 0,
              explanation: '體積 8 可以是 2×2×2（表面積 24）或 1×1×8（表面積 34）。' },
          ] });
        } },
      ]},

    ],
  };

  /* 加進五下的 pack。排序交給 math-5b-hanlin-20261225.js。 */
  var packs = window.LESSON_PACKS || [];
  for (var i = 0; i < packs.length; i++) {
    var p = packs[i];
    if (p.key === 'math' && p.grade === 5 && p.term === '下') {
      p.units = (p.units || []).concat([place, time, surface]);
      break;
    }
  }

})();
