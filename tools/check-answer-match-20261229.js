/* 題目與答案對不對得上（2026-12-29）
 *
 * 為什麼需要這一支
 * ================
 * check-quest 驗格式，check-quiz-quality 驗題庫的內容。
 * 但引導式教學裡的 ChoiceQuiz（一百多題）從來沒有任何檢查碰過 ——
 * 而孩子第一次回報的錯就出在那裡。
 *
 * 這一支把「題庫」和「引導式教學」的選擇題放在一起驗，檢查五件事：
 *
 *   1 答案索引指不到任何選項
 *   2 兩個選項一模一樣 —— 那就有兩個答案都對，孩子答對了也會被判錯
 *   3 說明裡的數字和正解的數字對不上（正解寫 20 天，說明說「所以是 28 天」）
 *   4 說明整句複述的是某個「沒被標成正解」的選項
 *   5 題幹、選項或說明是空的
 *
 * 第 3 種是最值得抓的：它同時代表「答案標錯」和「說明寫錯」兩種可能，
 * 而兩種都會讓孩子學到錯的東西。
 *
 * 用法：node tools/check-answer-match-20261229.js
 */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.join(__dirname, '..');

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
      ? function (o) { cur.push({ w: k, o: o }); return { mount() { return this; }, destroy() {} }; }
      : undefined)) });
vm.createContext(sb);
for (const f of srcs) {
  try { vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), sb, { filename: f }); }
  catch (e) { /* 資料檔偶爾碰到用不到的瀏覽器 API */ }
}

/* 兩邊的欄位名不一樣，先攤成同一種形狀再驗。
   題庫：{ q, choices, correct, explain }
   教學：{ question, options, answer, explanation } */
const all = [];
Object.values(sb.window.QUEST_BANKS || {}).forEach((b) =>
  (b.units || []).forEach((u) => (u.lessons || []).forEach((l) => (l.quiz || []).forEach((q, i) =>
    all.push({ where: '題庫　' + b.subject + ' ' + b.grade + b.term + '・' + u.name
        + '・' + l.name + '・第 ' + (i + 1) + ' 題',
      question: q.q, options: q.choices, answer: q.correct, explanation: q.explain })))));

(sb.window.LESSON_PACKS || []).forEach((pk) => (pk.units || []).forEach((u) =>
  (u.sections || []).forEach((s) => (s.blocks || []).forEach((b) => {
    if (b.type !== 'component') return;
    cur = [];
    try { b.build(); } catch (e) { /* 有些元件要真的 DOM */ }
    cur.forEach((c) => {
      if (c.w !== 'ChoiceQuiz') return;
      (c.o.questions || []).forEach((q, i) =>
        all.push({ where: '教學　' + pk.subject + ' ' + pk.grade + pk.term + '・'
            + String(u.title).replace(/\s+/g, ' ') + '・' + s.heading + '・第 ' + (i + 1) + ' 題',
          question: q.question, options: q.options, answer: q.answer,
          explanation: q.explanation }));
    });
  }))));

if (all.length < 1000) {
  console.log('✗ 只攤到 ' + all.length + ' 題 —— 太少，這支檢查等於沒跑');
  process.exit(1);
}

/* 稽核過、確認沒問題的誤報。要加請連題目一起寫，不要只寫片段。 */
const OK = new Set([]);

const hits = { idx: [], dup: [], num: [], echo: [], empty: [] };

/* 數字比對比想像中難，第一版抓出 18 筆全是誤報，原因有三種：
     ・中文數字 —— 正解「3 個」，說明寫「因數有 1、2、4 三個」
     ・分數 —— 正解「25/40」，說明寫「分子 5 也乘 5 得 25」
     ・對比 —— 說明故意提錯的選項（「兩個都變才是 4 倍」）
   所以：中文數字換成阿拉伯數字，分數同時拆成整串和個別數字，
   並且說明裡有對比詞的時候不報。 */
const CN = { 零: 0, 一: 1, 兩: 2, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
function nums(t) {
  let s = String(t);
  /* 「十五」「二十」這種先不處理 —— 教材裡的量詞幾乎都是個位數 */
  s = s.replace(/[零一兩二三四五六七八九](?=[個條天度倍面張片種類次層])/g,
    (c) => String(CN[c]));
  s = s.replace(/(\d+)\s*點\s*(\d+)/g, '$1.$2');          // 「3 點 5」→ 3.5
  const out = new Set();
  (s.match(/\d+(?:\.\d+)?(?:\s*\/\s*\d+)?/g) || []).forEach((x) => {
    const v = x.replace(/\s+/g, '');
    out.add(v);
    v.split('/').forEach((part) => { if (part) out.add(part); });  // 分數也拆開
  });
  return [...out];
}

/* 說明在「拿錯的選項來對比」的時候，出現別的數字是正常的，不是矛盾。 */
const CONTRAST = /才是|才會|如果|若是|會把|不是|而非|否則|反而|例如|比較|只有|一條都沒有|都不/;

all.forEach((q) => {
  const tag = q.where;
  if (OK.has(tag)) return;
  const opts = q.options || [];

  if (!q.question || !String(q.question).trim()
      || opts.some((o) => !o || !String(o).trim())
      || !q.explanation || !String(q.explanation).trim()) {
    hits.empty.push(tag + '\n       題幹／選項／說明有空的');
    return;
  }
  if (!(q.answer >= 0 && q.answer < opts.length)) {
    hits.idx.push(tag + '\n       answer = ' + q.answer + '，但只有 ' + opts.length + ' 個選項');
    return;
  }

  /* 2 兩個選項一樣 —— 孩子點了另一個同樣對的也會被判錯 */
  const seen = {};
  opts.forEach((o, i) => {
    const k = String(o).replace(/\s+/g, '');
    if (seen[k] !== undefined) {
      hits.dup.push(tag + '\n       選項 ' + (seen[k] + 1) + ' 和 ' + (i + 1)
        + ' 一模一樣：「' + o + '」');
    } else seen[k] = i;
  });

  const right = String(opts[q.answer]);
  const exp = String(q.explanation);

  /* 3 說明的數字對不上正解的數字。
     只在「正解有數字、說明也有數字」的時候才比得了；
     正解的數字只要有一個出現在說明裡就算過 —— 說明常常會多提別的數字
     （「0 度是赤道，66.5 度是北極圈」），那是在解釋錯的選項，不是矛盾。 */
  const rn = nums(right), en = nums(exp);
  if (rn.length && en.length && !rn.some((x) => en.indexOf(x) >= 0)
      && !CONTRAST.test(exp)) {
    /* 再確認一次：說明的數字是不是剛好等於某個錯的選項？是的話幾乎確定標錯了。 */
    let points = -1;
    opts.forEach((o, i) => {
      if (i === q.answer) return;
      const on = nums(o);
      if (on.length && on.every((x) => en.indexOf(x) >= 0)) points = i;
    });
    hits.num.push(tag + '\n       「' + q.question + '」'
      + '\n       標的正解：選項 ' + (q.answer + 1) + '「' + right + '」'
      + '\n       說明：' + exp
      + (points >= 0 ? '\n       ⚠ 說明的數字剛好是選項 ' + (points + 1)
          + '「' + opts[points] + '」' : ''));
  }

  /* 4 說明整句複述了某個錯的選項，而完全沒提到正解。
     正解是「以上都對」這一類的時候跳過 —— 那種題目的說明本來就
     一定要去講其他選項，不講反而是錯的。 */
  if (/以上都對|以上皆是|都正確|兩個都對|全部都對/.test(right)) return;
  const clean = (t) => String(t).replace(/[\s　，。、？！：；「」『』（）(),.?!~—\-…]/g, '');
  const ce = clean(exp), cr = clean(right);
  if (cr.length >= 3 && ce.indexOf(cr) < 0) {
    opts.forEach((o, i) => {
      if (i === q.answer) return;
      const co = clean(o);
      if (co.length >= 4 && ce.indexOf(co) >= 0) {
        hits.echo.push(tag + '\n       「' + q.question + '」'
          + '\n       標的正解：「' + right + '」（說明沒提到）'
          + '\n       說明裡複述的卻是選項 ' + (i + 1) + '「' + o + '」'
          + '\n       說明：' + exp);
      }
    });
  }
});

/* 哪些算「錯」、哪些只是「要人看一眼」
   ─────────────────────────────────
   idx / dup / empty 是程式說了算的 —— 索引指不到、兩個選項一樣、欄位是空的，
   沒有任何一種情況是對的。這三項當關卡。

   num / echo 不行。2026-12-29 第一次跑出 43 筆，逐一讀完全部是誤報：
   說明在講推理過程而不是複述答案（「1661 年開始圍攻，隔年投降」對應
   正解 1662 年），或是故意拿錯的選項來對比（「兩個都變才是 4 倍」）。
   寫得好的說明本來就會這樣。所以這兩項只在加 --advisory 的時候印出來，
   而且不影響離開碼 —— 它們是寫新題目時自己檢查用的，不是關卡。 */
const GATE = ['idx', 'dup', 'empty'];
const ADVISE = ['num', 'echo'];
const titles = { idx: '答案索引指不到選項', dup: '兩個選項一模一樣',
  num: '說明的數字和正解對不上', echo: '說明複述的是沒被標成正解的選項',
  empty: '題幹／選項／說明是空的' };
const advisory = process.argv.indexOf('--advisory') > 0;

let bad = 0;
GATE.forEach((k) => {
  if (!hits[k].length) return;
  bad += hits[k].length;
  console.log('\n【' + titles[k] + '】' + hits[k].length + ' 題');
  hits[k].forEach((m) => console.log('  ✗ ' + m));
});

let note = 0;
ADVISE.forEach((k) => { note += hits[k].length; });
if (advisory) {
  ADVISE.forEach((k) => {
    if (!hits[k].length) return;
    console.log('\n〔參考〕' + titles[k] + '　' + hits[k].length + ' 題　（要人讀過才算數）');
    hits[k].forEach((m) => console.log('  · ' + m));
  });
}

console.log('\n驗了 ' + all.length + ' 題（題庫 + 引導式教學）'
  + (bad ? '，✗ ' + bad + ' 題答案對不上' : '，✓ 答案索引、選項、欄位都沒問題')
  + (note ? '；另有 ' + note + ' 題說明值得人讀一眼（node ' +
      'tools/check-answer-match-20261229.js --advisory 看）' : ''));
process.exit(bad ? 1 : 0);
