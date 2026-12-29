/* 路由配對檢查（2026-12-29）
 *
 * 為什麼需要這一支
 * ================
 * 2026-12-28 之前，引導式教學的路由是這樣寫的：
 *
 *     live.forEach(function (p) {
 *       if (!pack && key && p.key === key) pack = p;        // 容器看科目
 *       if (!hit && uid) { ...找 uid...; if (u) hit = u; }   // 內容跨全科找
 *     });
 *     window.Shell.show({ title: pack.subject + '・' + hit.title, node: unit(pack, hit) });
 *
 * 容器用科目決定、內容跨科找，兩邊對不上時畫出來的是
 * 「社會・單元 1　動物世界」—— 社會的標題配自然的課。
 * 孩子看到的是別科的內容，而畫面上沒有任何地方寫著「出錯了」。
 *
 * 這種錯不會自己叫，只能用程式釘住。所以這一支直接把真正的
 * app/view-lesson-*.js 載起來跑，用假的 Shell 接住它要畫什麼，
 * 然後檢查「標題上的科目」和「實際畫出來的課」是不是同一科。
 *
 * 用法：node tools/check-route-pairing-20261229.js
 */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const srcs = [...html.matchAll(/<script src="([^"]+\.js)"/g)].map((m) => m[1])
  .filter((p) => fs.existsSync(path.join(ROOT, p)));

/* 只要資料和這一支 view。其他的（引擎、別的畫面）用不到，
   而且載進來會蓋掉攔截用的假元件。 */
const viewFile = srcs.filter((p) => /app\/view-lesson-.*\.js$/.test(p))[0];
if (!viewFile) { console.log('✗ index.html 沒有載引導式教學的畫面'); process.exit(1); }
const dataFiles = srcs.filter((p) => /\/data\/.*\.js$/.test(p) || /math-science-app\//.test(p));

/* 夠用就好的假 DOM。少一個方法 enter() 就會爆，而「爆了」會被當成
   檢查失敗 —— 那是對的，寧可吵也不要默默跳過。 */
const el = () => ({
  append() {}, appendChild() {}, prepend() {}, replaceChildren() {}, remove() {},
  insertBefore() {}, removeChild() {}, cloneNode() { return el(); },
  classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
  setAttribute() {}, removeAttribute() {}, getAttribute: () => null,
  addEventListener() {}, removeEventListener() {}, focus() {}, scrollIntoView() {},
  style: {}, dataset: {}, textContent: '', innerHTML: '',
  children: [], childNodes: [], firstChild: null, nextElementSibling: null,
  parentNode: null, closest: () => null,
  querySelector: () => null, querySelectorAll: () => [],
  getBoundingClientRect: () => ({ top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0 }),
});

let shown = null;
const sb = {
  console: { log() {}, warn() {}, error() {} },
  setTimeout: () => 0, clearTimeout() {},
  document: Object.assign(el(), { createElement: el, body: el(), documentElement: el(),
    getElementById: () => null, head: el() }),
  location: { hash: '' },
  navigator: {},
  localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
};
sb.window = sb; sb.self = sb; sb.globalThis = sb;
sb.window.LESSON_PACKS = [];
sb.window.G5 = new Proxy({}, { get: (t, k) => (k === 'El' ? el
  : (typeof k === 'string' ? function () { return { mount() { return this; }, destroy() {} }; }
     : undefined)) });
sb.window.addEventListener = function () {};
sb.window.removeEventListener = function () {};
sb.window.Shell = { show(o) { shown = o; } };
vm.createContext(sb);

for (const f of dataFiles) {
  try { vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), sb, { filename: f }); }
  catch (e) { /* 資料檔偶爾會碰到用不到的瀏覽器 API，不影響 units 清單 */ }
}
if (!sb.window.LESSON_PACKS.length) {
  console.log('✗ 一個課程包都沒載到 —— 這支檢查等於沒跑，先修這裡'); process.exit(1);
}

/* 這一支 view 只吃「設定裡的年級學期版本」，測試時固定成五上康軒。 */
sb.window.StudySetup = {
  resolve: () => ({ grade: 5, term: 1, version: 'kang' }),
  termCh: (t) => (t === 1 || t === '1' || t === '上' ? '上' : '下'),
};
let query = {};
sb.window.Router = { query: () => query, go() {}, path: () => '/lesson' };
try { vm.runInContext(fs.readFileSync(path.join(ROOT, viewFile), 'utf8'), sb,
  { filename: viewFile }); }
catch (e) { console.log('✗ 載不起來 ' + viewFile + '：' + e.message); process.exit(1); }
const enter = sb.window.Views && sb.window.Views.lesson;
if (!enter) { console.log('✗ view 沒有註冊 window.Views.lesson'); process.exit(1); }

/* 每一科挑一個真的單元 id 來測 */
const live = sb.window.LESSON_PACKS.filter((p) => p.grade === 5 && p.term === '上');
const pick = {};
live.forEach((p) => { if (p.units && p.units.length) pick[p.key] = {
  subject: p.subject, unit: p.units[0].id, title: p.units[0].title.replace(/\s+/g, ' ') }; });
const keys = Object.keys(pick);
if (keys.length < 2) { console.log('✗ 可測的科目不到兩科'); process.exit(1); }

let bad = 0, ran = 0;
function run(name, params, q, check) {
  shown = null; query = q || {};
  try { enter(params, { query: query }); }
  catch (e) { console.log('  ✗ ' + name + '：enter() 爆了 ' + e.message); bad++; return; }
  ran++;
  const title = (shown && shown.title) || '(沒畫東西)';
  const msg = check(title);
  if (msg) { console.log('  ✗ ' + name + '\n       畫出來的標題：' + title + '\n       ' + msg); bad++; }
}

console.log('五上可測的科目：' + keys.map((k) => pick[k].subject).join('、') + '\n');

/* ① 科目 × 自己的單元 —— 一定要進得去 */
console.log('① 科目配自己的單元，要進得去');
keys.forEach((k) => {
  const w = pick[k];
  run(w.subject + ' / ' + w.unit, { subject: k, unit: w.unit }, {}, (title) =>
    title.indexOf(w.subject) === 0 && title.indexOf(w.title.replace(/^單元\s*\d+\s*/, '')) > 0
      ? null : '應該是「' + w.subject + '・' + w.title + '」');
});

/* ② 科目 × 別科的單元 —— 絕對不可以畫出別科的課 */
console.log('\n② 科目配別科的單元，不可以畫出別科的課');
keys.forEach((a) => keys.forEach((b) => {
  if (a === b) return;
  const me = pick[a], other = pick[b];
  const other2 = other.title.replace(/^單元\s*\d+\s*/, '');
  run(me.subject + ' 的殼 + ' + other.subject + ' 的單元(' + other.unit + ')',
    { subject: a, unit: other.unit }, {}, (title) =>
      title.indexOf(other2) >= 0
        ? '把「' + other.subject + '」的課畫進「' + me.subject + '」裡了' : null);
  /* query 形式（闖關站的深連結走這一條） */
  run(me.subject + ' 的殼 + ?unit=' + other.unit,
    { subject: a }, { unit: other.unit }, (title) =>
      title.indexOf(other2) >= 0
        ? '把「' + other.subject + '」的課畫進「' + me.subject + '」裡了' : null);
}));

/* ③ 只給單元、不給科目 —— 要自己找到正確的那一科（先看教學走這一條） */
console.log('\n③ 只給單元不給科目，要落在正確的科');
keys.forEach((k) => {
  const w = pick[k];
  run('?unit=' + w.unit, {}, { unit: w.unit }, (title) =>
    title.indexOf(w.subject) === 0 ? null : '應該落在「' + w.subject + '」');
});

console.log('\n跑了 ' + ran + ' 種進法，' + (bad ? '✗ ' + bad + ' 種畫錯' : '✓ 沒有一種會畫出別科的內容'));
process.exit(bad ? 1 : 0);
