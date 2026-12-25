/* 檢查 service worker 的快取版本有沒有跟上內容（2026-12-26）
 *
 * 為什麼需要這一支：
 *
 * sw-20261224.js 開頭有 var CACHE = 'xueba-20261224-N'。孩子的裝置
 * 是用這個字串認快取的 —— 字串沒變，就繼續吃舊檔。
 *
 * 所以「內容改了、版本號沒加」會變成最難發現的一種錯：
 * 伺服器上是對的，git 是對的，檢查工具全過，但孩子的平板上
 * 還是舊的。12-26 就發生過 —— 把「再接再厲」的答案修好、推上去了，
 * 版本號卻還停在四個 commit 以前，孩子那邊看到的還是錯的答案。
 *
 * 這一支比對「最後一次改版本號」和「最後一次改內容」哪個比較新。
 *
 * 用法：node tools/check-cache-20261226.js
 */
'use strict';

const { execSync } = require('child_process');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const git = (c) => execSync(c, { cwd: ROOT, encoding: 'utf8' }).trim();

/* 會被孩子的裝置快取、而且是內容的那些路徑 */
const CONTENT = [
  'quest/data', 'chain/data', 'lesson/data', 'engine', 'math-science-app',
  'shelf-20261106.js', 'index.html',
];

/* 最後一次「真的改了 CACHE 這一行」的 commit —— 不是最後一次改這個檔。
   只動註解或改快取清單都不算換版本。 */
const bumps = git('git log --format=%H -- sw-20261224.js').split('\n');
let swCommit = null;
let version = null;
for (const h of bumps) {
  const diff = git('git show ' + h + ' -- sw-20261224.js');
  const m = diff.match(/^\+var CACHE = '([^']+)'/m);
  if (m) { swCommit = h; version = m[1]; break; }
}
if (!swCommit) { console.log('✗ 找不到任何換版本號的 commit'); process.exit(1); }

const swTime = Number(git('git log -1 --format=%ct ' + swCommit));

/* 版本號之後還改過哪些內容 */
const after = git('git log --format=%H --since=@' + swTime +
  ' -- ' + CONTENT.join(' ')).split('\n').filter((h) => h && h !== swCommit);

console.log('目前的快取版本：' + version);
console.log('是在 ' + swCommit.slice(0, 7) + '（' +
  git('git log -1 --format=%ad --date=short ' + swCommit) + '）設的\n');

/* 工作目錄裡沒提交的內容改動也要算 */
const dirty = git('git status --porcelain -- ' + CONTENT.join(' '))
  .split('\n').filter(Boolean);

if (!after.length && !dirty.length) {
  console.log('✓ 版本號是內容改完之後才設的，孩子的裝置會拿到新的');
  process.exit(0);
}

console.log('✗ 設了版本號之後又改過內容，但版本號沒再加');
console.log('  孩子的裝置會繼續吃舊快取 —— 修好的內容他看不到。\n');
after.forEach((h) => console.log('    ' + git(
  'git log -1 --format="%h %s" ' + h)));
dirty.forEach((d) => console.log('    （還沒提交）' + d.trim()));
console.log('\n  做法：把 sw-20261224.js 開頭 CACHE 字串尾巴的數字加一。');
process.exit(1);
