/* 引導式教學 — 數學五上：把兩個 app 的單元併成一份（2026-12-23）
 *
 * 在這之前，五上數學的教學分散在兩個地方：
 *   星際數學探險（翰林版順序）  10 個單元，window.G5_UNITS
 *   lesson/ 的「康軒補充三課」   3 個單元，math-5a-kang-20261109.js
 * 結果是點進新殼的數學五上只看得到 3 張卡，另外 10 張要去另一個 app 找。
 *
 * 這一支不新增任何教材，只做一件事：把 13 個單元收進同一個 pack，
 * 而且照「康軒五上課本的順序」排 —— 不是把兩串接起來而已。
 *
 * 對照的依據是闖關站五上數學題庫（quest/data/math-5a-kang-20261106.js）
 * 的 5 個單元 14 課，那是照康軒課本抄的：
 *
 *   康軒單元                      對應到的教學單元
 *   1 因數與倍數                  倍數與因數、公倍數與公因數
 *   2 分數的加減                  擴分約分與加減
 *   3 整數的四則運算與小數乘法    四則運算、小數乘法
 *   4 多邊形與面積                平面圖形、面積
 *   5 容積、容量與線對稱          立體形體、容積與容量、線對稱
 *
 * 剩下三個是康軒五上沒有、但翰林有做的，排在最後另外標示：
 *   折線圖          康軒排在別的年級
 *   乘以幾分之一    其實是分數乘法，康軒排在五下
 *   扇形            康軒排在別的年級
 * 不刪掉的理由：教材本身是好的，而且兒子有興趣的時候可以先看。
 *
 * 做法是改寫既有 pack 的 units，不是再 push 一個新的 ——
 * 同一科同一學期出現兩個 pack，殼會畫出兩張科目卡，那又回到零碎。
 */
'use strict';

(function () {

  var packs = window.LESSON_PACKS || [];
  var pack = null;
  for (var i = 0; i < packs.length; i++) {
    if (packs[i].key === 'math' && packs[i].grade === 5 && packs[i].term === '上') {
      pack = packs[i]; break;
    }
  }
  if (!pack) return;              /* 沒載到五上的 pack 就什麼都不做 */

  var G = window.G5_UNITS || {};

  /* lesson/ 原本那三個單元 */
  var own = {};
  (pack.units || []).forEach(function (u) { own[u.id] = u; });

  function pick(id) { return own[id] || G[id] || null; }

  /* 康軒五上的順序。後面那一段是康軒沒有的。 */
  var ORDER = [
    'g5-u02-factors',        /* 1-1 倍數與因數 */
    'g5-u04-common',         /* 1-2 公因數與公倍數 */
    'g5-u07-fractions',      /* 2   分數的加減 */
    'g5-u06-operations',     /* 3-1 四則運算 */
    'k5a-decimal-multiply',  /* 3-2 小數乘法（康軒有、翰林沒教到，所以當初補的） */
    'g5-u03-plane',          /* 4-1 多邊形與內角和 */
    'g5-u08-area',           /* 4-2 面積 */
    'g5-u05-solids',         /* 5-0 立體形體（容積的先備觀念） */
    'k5a-volume',            /* 5-1 容積與容量 */
    'k5a-symmetry',          /* 5-2 線對稱 */
  ];

  var EXTRA = [
    'g5-u01-linechart',      /* 折線圖 */
    'g5-u09-multiply',       /* 乘以幾分之一 ＝ 分數乘法，康軒在五下 */
    'g5-u10-sector',         /* 扇形 */
  ];

  /* 翰林的單元標題帶著它自己的編號（「單元 9　乘以幾分之一」）。
     照康軒順序重排之後那個號碼會對不上，小孩看了只會更亂，所以改掉。
     用淺拷貝換標題，不動 G5_UNITS 原本的物件 ——
     星際數學探險那一頁還在用同一批單元，不要影響到它。
     id 保持原樣，之前讀到一半的進度（g5-progress-<id>）才接得回來。 */
  function label(unit, text) {
    if (!unit) return null;
    var bare = String(unit.title || '').replace(/^單元\s*\d+[\s　]*/, '');
    var copy = {};
    Object.keys(unit).forEach(function (k) { copy[k] = unit[k]; });
    copy.title = text + bare;
    return copy;
  }

  var merged = [];
  ORDER.forEach(function (id, i) {
    var u = label(pick(id), '單元 ' + (i + 1) + '　');
    if (u) merged.push(u);
  });
  EXTRA.forEach(function (id) {
    var u = label(pick(id), '課本沒有　');
    if (u) merged.push(u);
  });

  if (!merged.length) return;     /* 一個都湊不出來就維持原狀，不要把課弄不見 */

  pack.units = merged;
  pack.note = '照康軒五上課本的順序排。前十個單元對得上課本的五個大單元，' +
    '最後三個（折線圖、乘以幾分之一、扇形）康軒五上沒有 —— ' +
    '那是翰林的進度，留著給有興趣的時候看。' +
    '這些教學原本一半在「星際數學探險」、一半在這裡，2026-12-23 合成一份。';

})();
