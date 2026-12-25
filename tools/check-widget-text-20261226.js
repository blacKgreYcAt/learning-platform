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

/* 元件的原始碼 */
const ENGINES = [
  'engine/g5-lesson-engine-20260807.js',
  'engine/g5-widgets-20261109.js',
  'engine/g5-widgets-5b-20261109.js',
];

const problems = [];
for (const rel of ENGINES) {
  const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  const lines = src.split('\n');
  /* 找出每個 class 的範圍，只檢查被非數學科目用到的那些 */
  for (const name of used) {
    const start = lines.findIndex((l) => new RegExp('^class ' + name + '\\b').test(l));
    if (start < 0) continue;
    let end = lines.length;
    for (let i = start + 1; i < lines.length; i++) {
      if (/^class [A-Z]/.test(lines[i])) { end = i; break; }
    }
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
        if (line.includes(w)) {
          problems.push('【' + name + '】' + rel + ':' + (i + 1) +
            '  出現「' + w + '」\n      ' + line.trim().slice(0, 90));
        }
      }
    }
  }
}

console.log('非數學科目用到 ' + used.size + ' 個元件：' +
  [...used].sort().join('、') + '\n');

if (!problems.length) {
  console.log('✓ 這些元件裡沒有寫死任何一科的用語');
  console.log('  （科目專用的元件不在檢查範圍 —— 只有別科也在用的才算）');
  process.exit(0);
}
problems.forEach((p) => console.log('✗ ' + p));
console.log('\n做法：改成由用的人傳進來（像 doneText／wrongText 那樣），' +
  '預設寫不綁科目的說法。');
process.exit(1);
