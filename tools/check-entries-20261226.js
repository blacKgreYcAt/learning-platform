/* 檢查每個進入點載入的資料檔是不是跟得上主殼（2026-12-26）
 *
 * 為什麼需要這一支：
 *
 * 這個網站有四個進入點 —— index.html（單一 app 的殼）、
 * lesson/index.html、quest/index.html、parent-20261110.html。
 * 平常只改殼，另外三個就會慢慢落後，而且不會報錯：
 *
 *   quest/index.html 和 parent 指到已經刪掉的題庫檔 →
 *     Vercel 的 catch-all 會回傳 index.html，瀏覽器當成 JS 解析失敗，
 *     結果那一科的題庫整個不見，但畫面不會說什麼。
 *   lesson/index.html 還載著康軒排序的檔 →
 *     單元順序是錯的，但每一課打開來都正常，看不出來。
 *
 * 兩種都是「畫面看起來沒事」的錯，和 12-25 那次課名對不上題目一樣 ——
 * 要用程式去比，不能靠眼睛。
 *
 * 用法：node tools/check-entries-20261226.js
 */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');

/* 每個進入點：檔案路徑，以及它的 src 是相對於哪個資料夾 */
const ENTRIES = [
  { file: 'index.html', base: '.', shell: true },
  { file: 'lesson/index.html', base: 'lesson', folders: ['lesson/data'] },
  { file: 'quest/index.html', base: 'quest', folders: ['quest/data'] },
  { file: 'parent-20261110.html', base: '.',
    folders: ['lesson/data', 'quest/data', 'chain/data',
      'engine', 'math-science-app'] },
];

function scripts(entry) {
  const txt = fs.readFileSync(path.join(ROOT, entry.file), 'utf8');
  const out = [];
  const re = /src="([^"]+\.js)"/g;
  let m;
  while ((m = re.exec(txt))) {
    const f = m[1];
    if (/^https?:/.test(f)) continue;
    out.push(f.startsWith('/') ? f.slice(1)
      : path.normalize(path.join(entry.base, f)));
  }
  return out;
}

let bad = 0;
const say = (s) => { console.log(s); };

/* 殼的清單當基準 */
const shellAll = scripts(ENTRIES[0]);
/* 要比對的不只 data 資料夾：引擎和星際數學探險的單元檔也算內容。
   家長頁少載它們，五上數學教學就會從 10 單元變成 3 單元。 */
const CONTENT = (p) => p.includes('/data/')
  || p.startsWith('engine/') || p.startsWith('math-science-app/');
const shellData = shellAll.filter(CONTENT);

say('基準：index.html 載入 ' + shellData.length + ' 支資料檔\n');

for (const e of ENTRIES) {
  const got = scripts(e);
  const problems = [];

  /* 1. 指到不存在的檔 —— 這個最嚴重，線上會變成解析失敗的 HTML */
  for (const p of got) {
    if (!fs.existsSync(path.join(ROOT, p))) problems.push('404：' + p);
  }

  /* 2. 和殼比對（只比這個進入點負責的資料夾） */
  if (!e.shell) {
    const mine = got.filter(CONTENT);
    for (const folder of e.folders) {
      const want = shellData.filter((p) => p.startsWith(folder));
      const have = mine.filter((p) => p.startsWith(folder));
      want.filter((p) => !have.includes(p))
        .forEach((p) => problems.push('殼裡有、這頁缺：' + p));
      have.filter((p) => !want.includes(p))
        .forEach((p) => problems.push('這頁有、殼裡沒有（過時）：' + p));
    }
  }

  if (problems.length) {
    bad += problems.length;
    say('✗ ' + e.file);
    problems.forEach((p) => say('    ' + p));
  } else {
    say('✓ ' + e.file + '（' + got.length + ' 支）');
  }
}

say('');
if (bad) {
  say('✗ 共 ' + bad + ' 處要修');
  process.exit(1);
}
say('✓ 四個進入點都跟得上主殼');
