#!/usr/bin/env node
/* 驗「分類／配對／展開圖」這些互動元件的正解。
 *
 * 為什麼需要這支：選擇題的 correct 索引有 check-answer-match 在驗，
 * 但分類卡片該進哪一籃、配對哪個連哪個，同樣是答案，之前沒有任何工具看過。
 * 2026-12-29 人工讀的時候，就是在這裡抓到北斗七星被教成「一年四季都看得到」。
 *
 * 能驗的是結構：籃子不存在、沒有卡的籃子、重複的卡、配對指到空的。
 * 事實對不對（北斗七星到底幾月看得到）驗不了，那只能人讀 —— 不要以為跑綠了就等於內容對。
 * 例外是展開圖：ok 標記可以真的摺摺看，那是幾何不是常識。
 */
const fs = require('fs');
const vm = require('vm');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
process.chdir(ROOT);

/* ---- 把所有元件的 opts 攔下來（排掉 engine/，真的 G5 會蓋掉攔截用的 Proxy）---- */
const srcs = [...fs.readFileSync('index.html', 'utf8').matchAll(/<script src="([^"]+\.js)"/g)]
  .map((m) => m[1])
  .filter((p) => fs.existsSync(p) && !p.startsWith('engine/'));

let cur = [];
const node = () => ({
  append() {}, appendChild() {}, replaceChildren() {}, prepend() {}, insertBefore() {},
  cloneNode() { return node(); }, closest: () => null,
  getBoundingClientRect: () => ({ width: 0, height: 0, top: 0, left: 0 }),
  classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
  setAttribute() {}, removeAttribute() {}, addEventListener() {}, removeEventListener() {},
  style: {}, dataset: {}, querySelector: () => null, querySelectorAll: () => [],
});
const sb = {
  console: { log() {}, warn() {}, error() {} },
  setTimeout: () => 0, clearTimeout() {}, requestAnimationFrame: () => 0,
  location: { hash: '' }, navigator: {},
  localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
  document: Object.assign(node(), {
    createElement: node, createTextNode: node, body: node(),
    documentElement: node(), head: node(), getElementById: () => null,
  }),
};
sb.window = sb; sb.self = sb; sb.globalThis = sb;
sb.window.G5 = new Proxy({}, {
  get: (t, k) => (k === 'El' ? node
    : (typeof k === 'string'
      ? function (o) { cur.push({ w: k, o: o }); return { mount() { return this; }, destroy() {} }; }
      : undefined)),
});
vm.createContext(sb);
for (const f of srcs) {
  try { vm.runInContext(fs.readFileSync(f, 'utf8'), sb, { filename: f }); } catch (e) { /* 資料檔不該炸，別的檔炸了不關這支的事 */ }
}

/* ---- 展開圖：真的摺摺看 ----
 * 格子踩在桌面上的那一面叫 D。往相鄰格走就是把正方體滾過去。
 * 六格走完如果剛好踩過六個不同的面，就摺得起來。 */
function foldsIntoCube(cells) {
  if (!Array.isArray(cells) || cells.length !== 6) return false;
  const key = (r, c) => r + ',' + c;
  const set = new Map(cells.map((p) => [key(p[0], p[1]), p]));
  if (set.size !== 6) return false;                       // 有重複的格子
  const roll = {                                          // D U N S E W
    E: (s) => ({ D: s.W, U: s.E, E: s.D, W: s.U, N: s.N, S: s.S }),
    W: (s) => ({ D: s.E, U: s.W, W: s.D, E: s.U, N: s.N, S: s.S }),
    S: (s) => ({ D: s.N, U: s.S, S: s.D, N: s.U, E: s.E, W: s.W }),
    N: (s) => ({ D: s.S, U: s.N, N: s.D, S: s.U, E: s.E, W: s.W }),
  };
  const start = cells[0];
  const seen = new Map([[key(start[0], start[1]), { D: 0, U: 1, N: 2, S: 3, E: 4, W: 5 }]]);
  const q = [start];
  const steps = [[-1, 0, 'N'], [1, 0, 'S'], [0, -1, 'W'], [0, 1, 'E']];
  while (q.length) {
    const [r, c] = q.shift();
    const st = seen.get(key(r, c));
    for (const [dr, dc, dir] of steps) {
      const k = key(r + dr, c + dc);
      if (!set.has(k) || seen.has(k)) continue;
      seen.set(k, roll[dir](st));
      q.push([r + dr, c + dc]);
    }
  }
  if (seen.size !== 6) return false;                      // 格子沒連在一起
  return new Set([...seen.values()].map((s) => s.D)).size === 6;
}

/* ---- 走過每一課的每一個元件 ---- */
const gate = [];
const advise = [];
let nSort = 0, nPair = 0, nNet = 0;

const txt = (v) => String(v == null ? '' : v).trim();

function checkSort(where, o) {
  nSort++;
  const buckets = o.buckets || [];
  const items = o.items || o.cards || [];
  const ids = buckets.map((b) => b.id);
  const labels = {};
  buckets.forEach((b) => { labels[b.id] = txt(b.label); });

  if (buckets.length < 2) gate.push([where, '只有 ' + buckets.length + ' 個籃子，沒東西好分']);
  if (new Set(ids).size !== ids.length) gate.push([where, '籃子的 id 有重複：' + ids.join('、')]);
  buckets.forEach((b) => { if (!txt(b.label)) gate.push([where, '有籃子沒有名字（id ' + b.id + '）']); });

  const used = {};
  items.forEach((it) => {
    const t = txt(it.text || it.label);
    const to = it.bucket || it.to || it.answer;
    if (!t) gate.push([where, '有卡片沒有字']);
    if (!ids.includes(to)) {
      gate.push([where, '卡片「' + t + '」要進的籃子 ' + JSON.stringify(to) + ' 不存在']);
    } else {
      used[to] = (used[to] || 0) + 1;
    }
    if (labels[to] && t === labels[to]) gate.push([where, '卡片「' + t + '」和籃子同名，等於直接寫答案']);
    if (!txt(it.why)) advise.push([where, '卡片「' + t + '」沒有說明，答對了也不知道為什麼']);
  });

  const texts = items.map((it) => txt(it.text || it.label));
  const dup = texts.filter((t, i) => texts.indexOf(t) !== i);
  if (dup.length) gate.push([where, '卡片重複：' + [...new Set(dup)].join('、')]);

  const empty = ids.filter((id) => !used[id]);
  if (empty.length) {
    gate.push([where, '沒有任何卡片屬於「' + empty.map((id) => labels[id]).join('」「') + '」'
      + '，那是永遠選不到的陷阱籃']);
  }
  if (Object.keys(used).length === 1 && items.length > 1) {
    gate.push([where, '所有卡片都進同一個籃子，分不出東西']);
  }
}

function checkPair(where, o) {
  nPair++;
  const L = o.left || [];
  const R = o.right || [];
  const pairs = o.pairs || {};
  const lid = L.map((x) => x.id);
  const rid = R.map((x) => x.id);
  const lt = {}; L.forEach((x) => { lt[x.id] = txt(x.text); });

  if (L.length < 2 || R.length < 2) gate.push([where, '左右各要有兩個以上才配得起來']);
  if (new Set(lid).size !== lid.length) gate.push([where, '左邊的 id 有重複']);
  if (new Set(rid).size !== rid.length) gate.push([where, '右邊的 id 有重複']);
  [...L, ...R].forEach((x) => { if (!txt(x.text)) gate.push([where, '有一邊的項目沒有字（id ' + x.id + '）']); });

  const seenRight = {};
  lid.forEach((id) => {
    if (!(id in pairs)) { gate.push([where, '左邊的「' + lt[id] + '」沒有指定答案']); return; }
    const r = pairs[id];
    if (!rid.includes(r)) {
      gate.push([where, '「' + lt[id] + '」配到的 ' + JSON.stringify(r) + ' 在右邊不存在']);
    } else if (seenRight[r]) {
      gate.push([where, '「' + lt[id] + '」和「' + seenRight[r] + '」配到同一個答案']);
    } else { seenRight[r] = lt[id]; }
  });
  Object.keys(pairs).forEach((k) => {
    if (!lid.includes(k)) gate.push([where, '答案表裡的 ' + JSON.stringify(k) + ' 在左邊不存在']);
  });
  const orphan = rid.filter((r) => !seenRight[r]);
  if (orphan.length) advise.push([where, '右邊有 ' + orphan.length + ' 個永遠配不到（當誘答可以，確認是故意的）']);

  const both = [...L, ...R].map((x) => txt(x.text));
  const dup = both.filter((t, i) => both.indexOf(t) !== i);
  if (dup.length) gate.push([where, '左右有一模一樣的字：' + [...new Set(dup)].join('、')]);
}

function checkNet(where, o) {
  nNet++;
  (o.nets || []).forEach((n, i) => {
    const real = foldsIntoCube(n.cells);
    if (!!n.ok !== real) {
      gate.push([where, '第 ' + (i + 1) + ' 張展開圖標成「' + (n.ok ? '摺得起來' : '摺不起來')
        + '」，但實際摺過是「' + (real ? '摺得起來' : '摺不起來') + '」']);
    }
    if (!txt(n.why)) advise.push([where, '第 ' + (i + 1) + ' 張展開圖沒有說明']);
  });
}

(sb.window.LESSON_PACKS || []).forEach((pk) => {
  (pk.units || []).forEach((u) => (u.sections || []).forEach((s) => (s.blocks || []).forEach((b) => {
    if (b.type !== 'component') return;
    cur = [];
    try { b.build(); } catch (e) { return; }
    cur.forEach((c) => {
      const where = pk.subject + ' ' + pk.grade + '下上'[pk.term === '上' ? 1 : 0]
        + '・' + u.title + '・' + (s.heading || '（無標題）');
      if (c.w === 'SortBuckets') checkSort(where, c.o || {});
      else if (c.w === 'TapPairing') checkPair(where, c.o || {});
      else if (c.w === 'NetGallery') checkNet(where, c.o || {});
    });
  })));
});

/* ---- 報告 ---- */
const total = nSort + nPair + nNet;
if (total < 40) {
  console.error('✗ 只收到 ' + total + ' 個元件，明顯太少 —— 大概是沙箱沒載到資料，不是真的沒問題');
  process.exit(1);
}
console.log('驗了 ' + nSort + ' 組分類、' + nPair + ' 組配對、' + nNet + ' 組展開圖');

if (gate.length) {
  console.log('\n✗ 要修 ' + gate.length + ' 處：');
  gate.forEach(([w, m]) => console.log('  ' + w + '\n      ' + m));
}

if (process.argv.includes('--advisory') && advise.length) {
  console.log('\n— 值得看一眼（不影響通過）—');
  advise.forEach(([w, m]) => console.log('  ' + w + '\n      ' + m));
}

if (!gate.length) {
  console.log('✓ 籃子、配對、展開圖的結構都對得上'
    + (advise.length ? '；另有 ' + advise.length + ' 處值得看一眼（加 --advisory）' : ''));
  console.log('  （注意：這支不驗事實。北斗七星幾月看得到這種事，只有人讀得出來。）');
}
process.exit(gate.length ? 1 : 0);
