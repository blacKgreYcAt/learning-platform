/* 跨科重複檢查（2026-12-29）
 *
 * 為什麼需要這一支
 * ================
 * 孩子說「社會裡面看到自然」。那天查出來的主因是路由把容器和內容
 * 分開找（已修，守門在 check-route-pairing-20261229.js）。
 * 但還有第二種可能：內容真的被複製貼上過去了。
 *
 * 搬運＋改名會留下對不上的內容 —— 這是這個專案已經踩過的坑。
 * 所以這一支把所有出貨中的內容攤平成一條一條的文字
 * （題目、教學段落、元件裡的卡片、因果鏈、篇章排序），
 * 比對「同一句話是不是同時掛在兩個科目底下」。
 *
 * 用法：node tools/check-cross-subject-20261229.js
 */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.join(__dirname, '..');

/* 共用元件的通用提示語本來就四科共用，不是內容。
   要加白名單請寫完整句子，不要寫片段 —— 片段會把真的重複也放過。 */
const GENERIC = [
  '這句話是對的，但講的是另外一個。',
];

const srcs = [...fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')
  .matchAll(/<script src="([^"]+\.js)"/g)].map((m) => m[1])
  .filter((p) => fs.existsSync(path.join(ROOT, p)) && !p.startsWith('engine/'));

let cur = [];
const node = () => ({ append() {}, appendChild() {}, replaceChildren() {}, remove() {},
  classList: { add() {}, remove() {}, contains: () => false }, setAttribute() {},
  addEventListener() {}, style: {}, dataset: {}, querySelector: () => null,
  querySelectorAll: () => [] });
const sb = { console: { log() {}, warn() {}, error() {} }, setTimeout: () => 0,
  clearTimeout() {}, location: { hash: '' }, navigator: {},
  localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
  document: Object.assign(node(), { createElement: node, body: node(),
    documentElement: node(), head: node(), getElementById: () => null }) };
sb.window = sb; sb.self = sb; sb.globalThis = sb;
sb.window.G5 = new Proxy({}, { get: (t, k) => (k === 'El' ? node
  : (typeof k === 'string'
      ? function (o) { cur.push(o); return { mount() { return this; }, destroy() {} }; }
      : undefined)) });
vm.createContext(sb);
for (const f of srcs) {
  try { vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), sb, { filename: f }); }
  catch (e) { /* 資料檔偶爾碰到用不到的瀏覽器 API，不影響內容清單 */ }
}

const items = [];
const add = (subj, where, text) => {
  if (!subj || !text) return;
  const t = String(text).trim();
  if (t.length >= 8 && GENERIC.indexOf(t) < 0) items.push({ subj, where, text: t });
};

Object.values(sb.window.QUEST_BANKS || {}).forEach((b) =>
  (b.units || []).forEach((u) => (u.lessons || []).forEach((l) => (l.quiz || []).forEach((q) =>
    add(b.subject, '題庫 ' + b.grade + b.term + '・' + u.name + '・' + l.name, q.q)))));

(sb.window.CHAINS || []).forEach((c) => {
  const w = '因果鏈「' + (c.title || c.id) + '」';
  add(c.subject, w, c.title);
  (c.steps || c.nodes || []).forEach((s) => add(c.subject, w, s.text || s.label));
});

(sb.window.ORDER_SETS || []).forEach((o) => {
  const w = '排序「' + (o.title || o.id) + '」';
  add(o.subject, w, o.title);
  (o.items || o.lines || []).forEach((s) => add(o.subject, w, s.text));
});

(sb.window.LESSON_PACKS || []).forEach((pk) => (pk.units || []).forEach((u) =>
  (u.sections || []).forEach((s) => {
    const w = '教學 ' + pk.grade + pk.term + '・' + String(u.title).replace(/\s+/g, ' ')
      + '・' + s.heading;
    (s.blocks || []).forEach((b) => {
      if (b.type === 'text' || b.type === 'callout') add(pk.subject, w, b.text);
      if (b.type === 'component') {
        cur = [];
        try { b.build(); } catch (e) { /* 有些元件要真的 DOM 才建得起來 */ }
        cur.forEach((o) => {
          const seen = new Set();
          try {
            JSON.stringify(o, (k, v) => {
              if (typeof v === 'string' && v.length >= 8 && !seen.has(v)) {
                seen.add(v); add(pk.subject, w, v);
              }
              return v;
            });
          } catch (e) { /* 有環的物件跳過 */ }
        });
      }
    });
  })));

if (items.length < 500) {
  console.log('✗ 只攤到 ' + items.length + ' 條文字 —— 太少，這支檢查等於沒跑');
  process.exit(1);
}

/* 比對前先把標點和空白拿掉：改一個逗號不該讓重複躲過去。 */
const by = {};
items.forEach((it) => {
  const k = it.text.replace(/[\s　，。、？！：；「」『』（）(),.?!~—\-…]/g, '');
  if (k.length >= 8) (by[k] = by[k] || []).push(it);
});

let n = 0;
Object.values(by).forEach((group) => {
  const subs = [...new Set(group.map((g) => g.subj))];
  if (subs.length < 2) return;
  n++;
  console.log('\n✗ 同一句掛在 ' + subs.join(' 和 ') + ' 兩科底下：');
  console.log('   「' + group[0].text.slice(0, 90) + '」');
  [...new Set(group.map((g) => g.subj + '　' + g.where))].forEach((w) =>
    console.log('     · ' + w));
});

console.log('\n攤平 ' + items.length + ' 條內容'
  + (n ? '，✗ ' + n + ' 句跨科重複' : '，✓ 沒有任何一句同時掛在兩科底下'));
process.exit(n ? 1 : 0);
