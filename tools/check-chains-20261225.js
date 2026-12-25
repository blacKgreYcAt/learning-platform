/* 因果鏈資料檢查。用法：node tools/check-chains-20261225.js
 *
 * 之前每次改資料都臨時寫一支來檢查，寫完就丟，下次又得重寫，
 * 而且會忘記上次檢查過什麼。這一支留下來。
 *
 * 真的抓到過的問題：
 *   - 誤打的西里爾字母（「後面три句」—— 看起來像中文，其實不是）
 *   - 錯誤選項和正確答案寫成一樣的字
 *   - 單元名稱打錯一個字，結果那一條自己獨立成一個單元
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.dirname(__dirname);
const DIR = path.join(ROOT, 'chain', 'data');

/* 只檢查目前 index.html 真的有載的那幾支 —— 被取代的舊檔留在磁碟上
   是給產生器讀的，不該拿它們的內容來擋。 */
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const files = fs.readdirSync(DIR)
  .filter(f => f.endsWith('.js'))
  .filter(f => html.includes('chain/data/' + f))
  .sort();

if (!files.length) { console.error('index.html 裡沒有載入任何因果鏈資料檔'); process.exit(1); }

const sandbox = { window: { CHAINS: [] } };
vm.createContext(sandbox);
for (const f of files) {
  vm.runInContext(fs.readFileSync(path.join(DIR, f), 'utf8'), sandbox, { filename: f });
}
const chains = sandbox.window.CHAINS;

const bad = [];
const note = (id, msg) => bad.push(`${id}：${msg}`);

/* 看起來像中文、其實不是的字：西里爾、希臘。混進來肉眼幾乎看不出來。 */
const STRAY = /[\u0400-\u04FF\u0370-\u03FF]/;
const scan = (id, where, s) => {
  if (typeof s !== 'string') return;
  const m = s.match(STRAY);
  if (m) note(id, `${where} 混到非中文字元「${m[0]}」(U+${m[0].codePointAt(0).toString(16).toUpperCase()})`);
};

const seen = new Set();
const byUnit = new Map();

for (const c of chains) {
  const id = c.id || '(沒有 id)';
  if (seen.has(id)) note(id, 'id 重複');
  seen.add(id);

  for (const k of ['subject', 'subjectKey', 'grade', 'term', 'unit', 'icon', 'title', 'start', 'steps', 'recap']) {
    if (c[k] === undefined || c[k] === null || c[k] === '') note(id, `缺少 ${k}`);
  }
  if (!['上', '下'].includes(c.term)) note(id, `term 應該是上或下，實際是 ${JSON.stringify(c.term)}`);

  const key = `${c.subjectKey}|${c.grade}|${c.term}|${c.unit}`;
  byUnit.set(key, (byUnit.get(key) || 0) + 1);

  scan(id, 'title', c.title);
  scan(id, 'start', c.start);

  if (!Array.isArray(c.steps) || c.steps.length !== 5) {
    note(id, `步驟應該是 5 步，實際 ${Array.isArray(c.steps) ? c.steps.length : '不是陣列'}`);
  } else {
    c.steps.forEach((s, i) => {
      const at = `第 ${i + 1} 步`;
      if (!s.text) note(id, `${at} 沒有 text`);
      if (!s.why) note(id, `${at} 沒有 why`);
      scan(id, `${at} text`, s.text);
      scan(id, `${at} why`, s.why);
      if (!Array.isArray(s.wrong) || s.wrong.length !== 2) {
        note(id, `${at} 錯誤選項應該 2 個，實際 ${Array.isArray(s.wrong) ? s.wrong.length : '不是陣列'}`);
      } else {
        s.wrong.forEach((w, j) => {
          scan(id, `${at} 錯誤選項 ${j + 1}`, w);
          if (w === s.text) note(id, `${at} 錯誤選項 ${j + 1} 和正確答案一模一樣`);
        });
        if (s.wrong[0] === s.wrong[1]) note(id, `${at} 兩個錯誤選項一模一樣`);
      }
    });
  }

  if (!c.recap || !c.recap.text) note(id, 'recap 沒有 text');
  else {
    scan(id, 'recap', c.recap.text);
    if (!Array.isArray(c.recap.wrong) || c.recap.wrong.length !== 2) {
      note(id, `recap 錯誤選項應該 2 個，實際 ${Array.isArray(c.recap && c.recap.wrong) ? c.recap.wrong.length : '不是陣列'}`);
    } else {
      c.recap.wrong.forEach((w, j) => {
        scan(id, `recap 錯誤選項 ${j + 1}`, w);
        if (w === c.recap.text) note(id, `recap 錯誤選項 ${j + 1} 和正確答案一樣`);
      });
    }
  }
}

/* 只有一條的單元多半是單元名打錯字 —— 提醒，不擋。 */
const lonely = [...byUnit].filter(([, n]) => n === 1).map(([k]) => k.split('|').slice(1).join(' '));

console.log(`讀了 ${files.length} 支資料檔，共 ${chains.length} 條鏈、${chains.length * 6} 題`);
const bySub = {};
for (const c of chains) {
  const k = `${c.subject} ${c.grade} 年級${c.term}`;
  bySub[k] = (bySub[k] || 0) + 1;
}
Object.entries(bySub).sort().forEach(([k, n]) => console.log(`  ${k}：${n} 條`));

if (lonely.length) {
  console.log(`\n只有一條的單元 ${lonely.length} 個（確認不是單元名打錯字）：`);
  lonely.forEach(u => console.log('  ' + u));
}

if (bad.length) {
  console.log(`\n✗ ${bad.length} 個問題：`);
  bad.forEach(b => console.log('  ' + b));
  process.exit(1);
}
console.log('\n✓ 全部通過');
