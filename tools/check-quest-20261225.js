/* 題庫資料檢查。用法：node tools/check-quest-20261225.js
 *
 * 和 check-chains-20261225.js 同一個用意：以前每次改題庫都臨時寫一支
 * 檢查完就丟。這一支留著。
 *
 * 會抓的問題：
 *   correct 指到不存在的選項（改選項順序時最容易發生）
 *   選項重複（兩個一樣的答案，等於送分或送錯）
 *   沒有 explain（只給對錯不給理由，那就只是考試不是學習）
 *   課 id 重複（進度會互相蓋掉）
 *   混進來的西里爾／希臘字母
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.dirname(__dirname);
const DIR = path.join(ROOT, 'quest', 'data');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

const files = fs.readdirSync(DIR).filter(f => f.endsWith('.js'))
  .filter(f => html.includes('quest/data/' + f)).sort();
if (!files.length) { console.error('index.html 沒有載入任何題庫'); process.exit(1); }

const sandbox = { window: { QUEST_BANKS: {} } };
vm.createContext(sandbox);
for (const f of files) {
  vm.runInContext(fs.readFileSync(path.join(DIR, f), 'utf8'), sandbox, { filename: f });
}

const bad = [];
const STRAY = /[\u0400-\u04FF\u0370-\u03FF]/;
let totalQ = 0, totalL = 0;
const sizes = new Map();

for (const [bid, b] of Object.entries(sandbox.window.QUEST_BANKS)) {
  const note = m => bad.push(`${bid}：${m}`);
  if (!Array.isArray(b.units) || !b.units.length) { note('沒有單元'); continue; }

  const lids = new Set();
  let bq = 0, bl = 0;
  b.units.forEach(u => {
    if (!u.name) note(`單元 ${u.no} 沒有名字`);
    if (!['mid', 'final'].includes(u.exam)) note(`單元 ${u.no} ${u.name} 的 exam 是 ${JSON.stringify(u.exam)}`);
    if (!Array.isArray(u.lessons) || !u.lessons.length) { note(`單元 ${u.no} ${u.name} 沒有課`); return; }

    u.lessons.forEach(l => {
      bl++;
      const at = `${u.name}／${l.name || l.id}`;
      if (!l.id) note(`${at} 沒有 id`);
      if (lids.has(l.id)) note(`${at} 課 id「${l.id}」重複`);
      lids.add(l.id);
      if (!l.name) note(`${l.id} 沒有課名`);
      if (!l.desc) note(`${at} 沒有 desc`);
      if (STRAY.test(l.name + ' ' + (l.desc || ''))) note(`${at} 課名或說明混到非中文字元`);

      if (!Array.isArray(l.quiz) || !l.quiz.length) { note(`${at} 沒有題目`); return; }
      l.quiz.forEach((q, i) => {
        bq++;
        const qa = `${at} 第 ${i + 1} 題`;
        if (!q.q) note(`${qa} 沒有題幹`);
        if (!q.explain) note(`${qa} 沒有 explain`);
        if (!Array.isArray(q.choices) || q.choices.length < 2) {
          note(`${qa} 選項不足`);
        } else {
          if (new Set(q.choices).size !== q.choices.length) note(`${qa} 有重複的選項`);
          if (typeof q.correct !== 'number' || q.correct < 0 || q.correct >= q.choices.length) {
            note(`${qa} correct=${q.correct} 超出 0..${q.choices.length - 1}`);
          }
          q.choices.forEach((c, j) => { if (STRAY.test(String(c))) note(`${qa} 選項 ${j + 1} 混到非中文字元`); });
        }
        if (STRAY.test((q.q || '') + ' ' + (q.explain || ''))) note(`${qa} 題幹或解析混到非中文字元`);
      });
      /* 題數不統一不算錯 —— 四年級那兩份本來就是每課 8 題。
         只在最後列出來讓人看一眼，不擋。 */
      sizes.set(l.quiz.length, (sizes.get(l.quiz.length) || 0) + 1);
    });
  });

  /* 答案分布：全部壓在同一個位置代表選項沒有打散過 */
  const dist = [0, 0, 0];
  b.units.forEach(u => u.lessons.forEach(l => l.quiz.forEach(q => { if (dist[q.correct] !== undefined) dist[q.correct]++; })));
  console.log(`${bid}（${b.versionName}）${b.units.length} 單元 ${bl} 課 ${bq} 題　答案落點 ${dist.join(' / ')}`);
  totalQ += bq; totalL += bl;
}

console.log(`\n合計 ${totalL} 課 ${totalQ} 題`);
console.log('每課題數：' + [...sizes].sort((a,b)=>b[1]-a[1]).map(([n,c])=>`${n} 題 ×${c} 課`).join('、'));
if (bad.length) {
  console.log(`\n✗ ${bad.length} 個問題：`);
  bad.forEach(b => console.log('  ' + b));
  process.exit(1);
}
console.log('✓ 全部通過');
