/* 引導式教學 — 數學五上：排回翰林的順序（2026-12-25）
 *
 * 取代 math-5a-merge-20261223.js。
 *
 * 那一支做的事是「把星際數學探險的十個單元照康軒的順序重排」，
 * 還把折線圖、乘以幾分之一、扇形三個標成「課本沒有」擺到最後。
 * 前提是兒子的數學課本是康軒 —— 2026-12-25 確認那個前提是錯的，
 * 數學是翰林。
 *
 * 所以這一支其實是把事情還原：星際數學探險本來就是翰林版的順序，
 * 它的十個單元和翰林五上的十個單元一對一吻合，連標題裡的編號都對：
 *
 *   單元 1  折線圖            g5-u01-linechart
 *   單元 2  倍數與因數         g5-u02-factors
 *   單元 3  平面圖形           g5-u03-plane
 *   單元 4  公倍數與公因數      g5-u04-common
 *   單元 5  立體形體           g5-u05-solids
 *   單元 6  四則運算           g5-u06-operations
 *   單元 7  擴分約分與加減      g5-u07-fractions
 *   單元 8  面積              g5-u08-area
 *   單元 9  乘以幾分之一        g5-u09-multiply
 *   單元 10 扇形              g5-u10-sector
 *
 * 既然編號本來就對，這一支就不再改標題了 —— 上一版為了配合康軒順序
 * 把「單元 9」改寫成「單元 5」那類動作，現在反而是製造錯誤。
 *
 * lesson/ 自己那三課（當初為了補康軒和翰林的差額而寫的）翰林排在五下，
 * 所以由 math-5b-hanlin-20261225.js 收進五下的 pack，這裡不留：
 *   小數乘法    → 翰林五下 單元 4 小數
 *   容積與容量  → 翰林五下 單元 7 容積
 *   線對稱      → 翰林五下 單元 10 線對稱圖形
 * 教材沒有刪，只是換一個學期掛。留在五上會讓他以為是這學期的進度。
 *
 * id 一律不動。讀到一半的進度存在 g5-progress-<id>，改 id 就接不回來。
 *
 * 做法是改寫既有 pack 的 units，不是再 push 一個新的 ——
 * 同一科同一學期兩個 pack，殼會畫出兩張科目卡。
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

  /* 翰林五上，照課本順序。標題裡的編號原本就是對的，不改。 */
  var ORDER = [
    'g5-u01-linechart',      /* 1  折線圖 */
    'g5-u02-factors',        /* 2  倍數與因數 */
    'g5-u03-plane',          /* 3  平面圖形 */
    'g5-u04-common',         /* 4  公倍數與公因數 */
    'g5-u05-solids',         /* 5  立體形體 */
    'g5-u06-operations',     /* 6  四則運算 */
    'g5-u07-fractions',      /* 7  擴分約分與加減 */
    'g5-u08-area',           /* 8  面積 */
    'g5-u09-multiply',       /* 9  乘以幾分之一 */
    'g5-u10-sector',         /* 10 扇形 */
  ];

  /* 這三課交給五下那一支，所以先存起來給它拿。
     直接丟掉的話，五下載入時 pack.units 已經被換掉就找不到了。 */
  window.G5_FROM_5A = window.G5_FROM_5A || {};
  ['k5a-decimal-multiply', 'k5a-volume', 'k5a-symmetry'].forEach(function (id) {
    if (own[id]) window.G5_FROM_5A[id] = own[id];
  });

  var merged = [];
  ORDER.forEach(function (id) {
    var u = pick(id);
    if (u) merged.push(u);
  });

  if (!merged.length) return;     /* 一個都湊不出來就維持原狀，不要把課弄不見 */

  /* 課本單元 6 的全名是「整數四則運算」。星際數學探險當初寫成
     「四則運算」，差兩個字 —— 孩子拿課本對照時會卡一下，改掉。
     這是唯一需要改標題的一課，其他九課的標題和課本一字不差。 */
  merged.forEach(function (u) {
    if (u.title === '單元 6\u3000四則運算') {
      u.title = '單元 6\u3000整數四則運算';
    }
  });

  pack.units = merged;

  /* 版本標示也要改 —— 科目卡上印的是 pack.versionName，
     不改的話畫面會寫「康軒版」，正是這次要修掉的誤導。 */
  pack.version = 'han';
  pack.versionName = '翰林版';
  pack.note = '照翰林五上課本的順序排，十個單元和課本一對一。' +
    '原本在這裡的小數乘法、容積與容量、線對稱三課，翰林排在五下，已經移到五下。' +
    '這些教學原本一半在「星際數學探險」、一半在這裡，2026-12-23 合成一份；' +
    '2026-12-25 確認課本是翰林之後排回翰林的順序。';

})();
