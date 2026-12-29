/* 檢查共用元件裡有沒有寫死某一科的用語（2026-12-26）
 *
 * 為什麼需要這一支：
 *
 * 引擎的互動元件本來是替「星際數學探險」寫的，後來國語、社會、自然
 * 都借來用。SortBuckets 就是這樣 —— 它的完成訊息寫死成
 *
 *     「全部分類正確！因數和倍數的差別你抓到了。」
 *     「不是這個籃子，再想想『誰除得盡誰』。」
 *
 * 於是社會課把「風俗習慣／道德／法律」分類完，畫面會說因數和倍數。
 * 孩子真的在手機上看到了，而且這種錯所有既有檢查都抓不到：
 * 資料是對的、格式是對的、語法是對的，只有畫面在說別科的話。
 *
 * 更麻煩的是它只在「做完」的那一刻才出現 —— 把元件建出來看是看不到的，
 * 要真的分類到全對。所以用靜態掃描：
 *
 *   1. 看哪些元件被非數學的科目用到
 *   2. 那些元件的原始碼裡，不准出現綁死某一科的詞
 *
 * 用法：node tools/check-widget-text-20261226.js
 */
'use strict';

const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

/* 綁死某一科的詞。出現在共用元件裡就是問題。 */
const SUBJECT_WORDS = [
  '因數', '倍數', '質數', '合數', '公因數', '公倍數', '除得盡', '約分', '通分',
  '部首', '注音', '成語', '修辭', '譬喻',
  '臺灣', '清帝國', '日治', '原住民',
  '燃燒', '生鏽', '光合作用', '食物鏈',
];

/* ── 已知例外 ──────────────────────────────────────────────
   2026-12-29：這支之前只掃得到 22 個元件裡的 5 個（詳見下面的註解）。
   補齊之後抓到下面這一筆，是真的，但不是現在會看到的錯：
   Timeline 的預設提示寫死「臺灣」，而九個用法裡不傳 hint 的全部是社會科，
   自然科那一個自己傳了。所以畫面上讀起來是對的。

   不現在改的理由：一月初期末考，不動共用引擎。寒假要做的是把 hint 跟
   doneText／wrongText 一樣改成由資料傳入，然後把社會那幾課的提示寫進資料檔。

   每次都會印出來，不要讓它無聲無息地變成常態。 */
const KNOWN = [
  { widget: 'Timeline', file: 'engine/g5-widgets-20261109.js', word: '臺灣',
    why: '只有社會科會落到這個預設，讀起來是對的。寒假改成由資料傳入。' },
];

/* 哪些科目檔算「非數學」 */
const DATA = path.join(ROOT, 'lesson', 'data');
const other = fs.readdirSync(DATA)
  .filter((f) => /^(chinese|social|science)-/.test(f));

/* 這些科目用到哪些元件 */
const used = new Set();
for (const f of other) {
  const src = fs.readFileSync(path.join(DATA, f), 'utf8');
  for (const m of src.matchAll(/new ([A-Z][A-Za-z]+)\s*\(/g)) used.add(m[1]);
}

/* 元件的原始碼。
   2026-12-29：原本是寫死的三支，後來多出來的四支（history / sim / sim2 /
   timeorder，共 19 個元件）完全沒被掃到。清單寫死就一定會過期，改成自己找。 */
const ENGINES = fs.readdirSync(path.join(ROOT, 'engine'))
  .filter((f) => /^g5-.*\.js$/.test(f))
  .sort()
  .map((f) => 'engine/' + f);

const problems = [];
const allowed = [];   /* 命中 KNOWN 的，照樣印出來，只是不算失敗 */
for (const rel of ENGINES) {
  const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  const lines = src.split('\n');

  /* 2026-12-29：原本只認 `^class Name`。lesson engine 裡的元件確實是 class
     （SortBuckets 就是，所以當初那個「因數和倍數」的錯是掃得到的），
     但是 g5-widgets-*.js 那六支全部是縮排的 `function Name(`。
     22 個元件裡，舊版真正掃得到 5 個，另外 17 個完全沒進過檢查 ——
     包含 12-28 之後新做的全部。兩種寫法都要認，縮排也要允許。 */
  const DECL = /^\s*(?:class|function)\s+([A-Z][A-Za-z0-9]*)\b/;

  /* 先把所有元件的起點找出來，一個元件的範圍就到下一個元件開始為止。
     「下一個」不限於 used 裡面的 —— 不然某一科專用的元件會被前一個吃進去。 */
  const decls = [];
  lines.forEach((l, i) => {
    const m = l.match(DECL);
    if (m) decls.push({ name: m[1], line: i });
  });

  for (const name of used) {
    const at = decls.findIndex((d) => d.name === name);
    if (at < 0) continue;
    const start = decls[at].line;
    const end = at + 1 < decls.length ? decls[at + 1].line : lines.length;
    /* 註解不算 —— 註解正是用來解釋這件事的。
       要真的追蹤區塊註解的開關，不能只看行首有沒有星號：
       換行接續的那幾行行首是中文，第一版就被自己的註解絆倒。 */
    let inBlock = false;
    for (let i = start; i < end; i++) {
      const line = lines[i];
      const opens = line.includes('/*');
      const closes = line.includes('*/');
      if (inBlock) { if (closes) inBlock = false; continue; }
      if (opens && !closes) { inBlock = true; continue; }
      if (opens && closes) continue;
      if (/^\s*\/\//.test(line)) continue;
      for (const w of SUBJECT_WORDS) {
        if (!line.includes(w)) continue;
        const known = KNOWN.find((k) =>
          k.widget === name && k.file === rel && k.word === w);
        if (known) { allowed.push('【' + name + '】' + rel + ':' + (i + 1) +
          '  「' + w + '」—— ' + known.why); continue; }
        problems.push('【' + name + '】' + rel + ':' + (i + 1) +
          '  出現「' + w + '」\n      ' + line.trim().slice(0, 90));
      }
    }
  }
}

console.log('非數學科目用到 ' + used.size + ' 個元件：' +
  [...used].sort().join('、') + '\n');

if (allowed.length) {
  console.log('已知例外（不算失敗，但不要讓它變成常態）：');
  allowed.forEach((a) => console.log('  · ' + a));
  console.log('');
}

if (!problems.length) {
  console.log('✓ 這些元件裡沒有寫死任何一科的用語' +
    (allowed.length ? '（上面那 ' + allowed.length + ' 筆已知例外除外）' : ''));
  console.log('  （科目專用的元件不在檢查範圍 —— 只有別科也在用的才算）');
  process.exit(0);
}
problems.forEach((p) => console.log('✗ ' + p));
console.log('\n做法：改成由用的人傳進來（像 doneText／wrongText 那樣），' +
  '預設寫不綁科目的說法。');
process.exit(1);
