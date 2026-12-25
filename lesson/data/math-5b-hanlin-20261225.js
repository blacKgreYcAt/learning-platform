/* 引導式教學 — 數學五下：排成翰林的十個單元（2026-12-25）
 *
 * 不新增教材，只做兩件事：
 *   1. 把現有的十課歸到翰林五下的十個單元底下，標題帶上翰林的單元編號。
 *   2. 把五上那三課（小數乘法、容積與容量、線對稱）收進來 ——
 *      翰林把它們排在五下。
 *
 * 為什麼要這樣：math-5b-kang-20261223.js 的十課是照「舊題庫的十課」
 * 一對一做的，而舊題庫的單元是用翰林∩南一推的四個單元。現在知道課本
 * 就是翰林，那十課的內容都還在翰林五下的範圍內，只是分屬不同單元。
 *
 * 對照（翰林五下十單元 → 現有教學）
 * ==================================
 *   1  數的十進位結構        h5b-math-place（2026-12-25 新寫）
 *   2  分數的計算           frac-mul、frac-div、frac-app
 *   3  長方體與正方體的體積   vol-box、vol-unit
 *   4  小數                k5a-decimal-multiply（從五上搬下來）、dec-int、dec-dec
 *   5  生活中的大單位        bigunit
 *   6  時間的乘除           h5b-math-time（2026-12-25 新寫）
 *   7  容積                k5a-volume（從五上搬下來）
 *   8  比率與百分率         ratio、pct
 *   9  表面積              h5b-math-surface（2026-12-25 新寫）
 *   10 線對稱圖形           k5a-symmetry（從五上搬下來）
 *
 * 十個單元都有教學了。新寫的那三個在
 * math-5b-units-hanlin-20261225.js，它要排在這一支前面載入。
 *
 * id 一律不動，讀到一半的進度（g5-progress-<id>）才接得回來。
 */
'use strict';

(function () {

  var packs = window.LESSON_PACKS || [];
  var pack = null;
  for (var i = 0; i < packs.length; i++) {
    if (packs[i].key === 'math' && packs[i].grade === 5 && packs[i].term === '下') {
      pack = packs[i]; break;
    }
  }
  if (!pack) return;

  var own = {};
  (pack.units || []).forEach(function (u) { own[u.id] = u; });

  /* 五上那一支（math-5a-hanlin-20261225.js）先把這三課放到這裡。
     載入順序：index.html 裡五上那一支要排在這一支前面。 */
  var from5a = window.G5_FROM_5A || {};

  function pick(id) { return own[id] || from5a[id] || null; }

  /* 翰林五下的順序。第二欄是要掛上去的單元編號；
     同一個單元有好幾課時，編號相同，用小標分。 */
  var ORDER = [
    ['h5b-math-place', 1, '數的十進位結構'],
    ['h5b-math-time', 6, '時間的乘除'],
    ['h5b-math-surface', 9, '表面積'],
    ['k5a-decimal-multiply', 4, '小數'],
    ['k5b-math-frac-mul', 2, '分數的計算'],
    ['k5b-math-frac-div', 2, '分數的計算'],
    ['k5b-math-frac-app', 2, '分數的計算'],
    ['k5b-math-vol-box', 3, '長方體與正方體的體積'],
    ['k5b-math-vol-unit', 3, '長方體與正方體的體積'],
    ['k5b-math-dec-int', 4, '小數'],
    ['k5b-math-dec-dec', 4, '小數'],
    ['k5b-math-bigunit', 5, '生活中的大單位'],
    ['k5a-volume', 7, '容積'],
    ['k5b-math-ratio', 8, '比率與百分率'],
    ['k5b-math-pct', 8, '比率與百分率'],
    ['k5a-symmetry', 10, '線對稱圖形'],
  ];

  /* 照單元編號排，同一個單元裡維持上面列的先後。 */
  ORDER.sort(function (a, b) { return a[1] - b[1]; });

  /* 換標題用淺拷貝，不動原本的物件 —— 別的頁面還在用同一批單元。 */
  function relabel(unit, no) {
    if (!unit) return null;
    var bare = String(unit.title || '').replace(/^單元\s*\d+[\s　]*/, '');
    var copy = {};
    Object.keys(unit).forEach(function (k) { copy[k] = unit[k]; });
    copy.title = '單元 ' + no + '　' + bare;
    return copy;
  }

  var merged = [];
  ORDER.forEach(function (row) {
    var u = relabel(pick(row[0]), row[1]);
    if (u) merged.push(u);
  });

  if (!merged.length) return;     /* 一個都湊不出來就維持原狀，不要把課弄不見 */

  pack.units = merged;

  /* 版本標示也要改 —— 科目卡上印的是 pack.versionName，
     不改的話畫面會寫「康軒版」，正是這次要修掉的誤導。 */
  pack.version = 'han';
  pack.versionName = '翰林版';
  pack.note = '照翰林五下課本的十個單元排，十個單元都有教學。' +
    '小數乘法、容積與容量、線對稱三課原本放在五上，' +
    '2026-12-25 確認課本是翰林之後移到這裡；' +
    '數的十進位結構、時間的乘除、表面積三課是同一天新寫的。';

})();
