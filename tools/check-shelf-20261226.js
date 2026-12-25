/* 檢查書架格子裡的數字和實際資料對不對（2026-12-26）
 *
 * 為什麼需要這一支：
 *
 * 書架（shelf-20261106.js）每個格子印一行小字，像「330 題・翰林版」
 * 「24 條・翰林版」「10 單元・翰林版」。那些數字是手寫的，
 * 補了內容卻忘記改格子，畫面就會說謊 —— 而且不會報錯。
 *
 * 實際發生過：12-25 補完五下三個單元的教學之後，格子還寫著
 * 「7 / 10 單元」，說明也還寫著「五下還有三個單元只有題庫」。
 * 孩子看到的是「有三個單元沒教學」，其實早就有了。
 *
 * 這一支只比對「數字」。版本名稱（翰林版／康軒版）比不了，
 * 因為那是課本的事實，不是程式算得出來的。
 *
 * 用法：node tools/check-shelf-20261226.js
 */
'use strict';

const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

/* ── 載入實際資料 ───────────────────────────────────── */
global.window = { QUEST_BANKS: {}, CHAINS: [], LESSON_PACKS: [] };

/* 只載入 index.html 真的掛上去的那些檔。
   quest/data 底下還留著舊的康軒題庫（當作重建的來源），
   整個資料夾掃一遍的話會把沒上線的也算進去，數字就對不上了。 */
const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const shipped = [];
const re = /src="((?:quest|chain)\/data\/[^"]+\.js)"/g;
let m;
while ((m = re.exec(indexHtml))) shipped.push(m[1]);
for (const rel of shipped) {
  try { require(path.join(ROOT, rel)); } catch (e) {
    console.log('✗ 載不到 ' + rel + '：' + e.message);
    process.exit(1);
  }
}

/* 題數：科目＋學期 → 題數 */
const quizCount = {};
for (const b of Object.values(window.QUEST_BANKS)) {
  const key = b.subjectKey + '-' + b.grade + (b.term === '上' ? '1' : '2');
  let n = 0;
  b.units.forEach((u) => u.lessons.forEach((l) => { n += l.quiz.length; }));
  quizCount[key] = (quizCount[key] || 0) + n;
}

/* 鏈數：科目＋學期 → 條數 */
const chainCount = {};
for (const c of window.CHAINS) {
  const key = c.subjectKey + '-' + c.grade + (c.term === '上' ? '1' : '2');
  chainCount[key] = (chainCount[key] || 0) + 1;
}

/* ── 讀書架 ─────────────────────────────────────────── */
const shelfSrc = fs.readFileSync(path.join(ROOT, 'shelf-20261106.js'), 'utf8');
global.window.SHELF = null;
// eslint-disable-next-line no-new-func
new Function('window', shelfSrc)(global.window);
const SHELF = global.window.SHELF;
if (!SHELF) { console.log('✗ 讀不到 window.SHELF'); process.exit(1); }

/* ── 比對 ───────────────────────────────────────────── */
const problems = [];

/* 哪些卡片印的是題數、哪些是鏈數 —— 用卡片標題認 */
const KIND = {
  '課程闖關站': { unit: '題', data: quizCount },
  '因果鏈闖關': { unit: '條', data: chainCount },
};

function walk(node, subjectKey) {
  if (Array.isArray(node)) { node.forEach((n) => walk(n, subjectKey)); return; }
  if (!node || typeof node !== 'object') return;
  const sk = node.key || subjectKey;
  if (node.title && KIND[node.title] && node.grades
      && typeof node.grades === 'object') {
    const kind = KIND[node.title];
    for (const [cell, label] of Object.entries(node.grades)) {
      const m = String(label).match(/(\d+)\s*(題|條)/);
      if (!m) continue;
      const said = Number(m[1]);
      const real = kind.data[sk + '-' + cell.replace('-', '')] !== undefined
        ? kind.data[sk + '-' + cell.replace('-', '')]
        : kind.data[sk + '-' + cell.split('-').join('')];
      if (real === undefined) {
        problems.push('【' + sk + '】' + node.title + ' ' + cell +
          ' 格子寫「' + label + '」，但找不到對應的資料');
      } else if (real !== said) {
        problems.push('【' + sk + '】' + node.title + ' ' + cell +
          ' 格子寫 ' + said + ' ' + m[2] + '，實際是 ' + real + ' ' + m[2]);
      }
    }
  }
  for (const v of Object.values(node)) {
    if (v && typeof v === 'object') walk(v, sk);
  }
}
walk(SHELF, null);

console.log('照 index.html 載了 ' + shipped.length + ' 支資料檔，' +
  '比對題庫 ' + Object.keys(quizCount).length +
  ' 組、因果鏈 ' + Object.keys(chainCount).length + ' 組\n');

if (!problems.length) {
  console.log('✓ 書架上的題數和鏈數都和實際資料一致');
  console.log('  （單元數和版本名稱比不了 —— 那要看課本，程式算不出來）');
  process.exit(0);
}
problems.forEach((p) => console.log('✗ ' + p));
process.exit(1);
