/* 題目品質稽核（2026-12-26）
 *
 * check-quest 只驗格式：十題、三選項、答案索引在範圍內、落點不偏。
 * 格式對不代表題目對。這一支補三種「格式正確但內容有問題」的錯：
 *
 *   1 說明和答案矛盾 —— 說明裡講的是某個沒被標成正解的選項
 *   2 同一課內實質重複 —— 問法和正解都幾乎一樣（不同數字的練習題不算）
 *   3 可機算的數學題答錯 —— 最大公因數、面積、體積等能算的就實際算
 *
 * 第 2 種是實際抓到的：新寫的題和從舊題庫搬過來的題撞在一起
 * （「球有幾個面」對上「球體有幾個面」），兩邊都對，但同一課問兩次。
 * 字串完全比對抓不到，差一個字就溜過去了。
 *
 * 用法：node tools/check-quiz-quality-20261226.js
 */
'use strict';

const fs = require('fs');
const path = require('path');
const DATA = path.join(__dirname, '..', 'quest', 'data');

global.window = { QUEST_BANKS: {} };
for (const f of fs.readdirSync(DATA).filter((x) => x.endsWith('.js'))) {
  try { require(path.join(DATA, f)); } catch (e) { /* 不是題庫就跳過 */ }
}
const BANKS = window.QUEST_BANKS;

/* 稽核過、確認沒問題的誤報。留著是為了讓新寫的題還是會被攔下來 ——
   把門檻調鬆就等於沒有這道檢查了。key 是 題庫/課名/題號。 */
const REVIEWED = {
  'math-5a-han/三角形的邊長關係/10':
    '說明刻意拿「10、10、1」當對照，講為什麼那一組圍得起來。對的。',
  'math-5b-han/多位小數/4':
    '正解是「一樣大」，說明寫 0.3 = 0.30 正是在講這件事。對的。',
  'math-5b-han/時間的乘法/3':
    '正解是「以上都對」，說明本來就要把兩種寫法都列出來。對的。',
  'math-5b-han/時間的乘法/8':
    '同上，「以上都對」的說明一定會提到各個選項。對的。',
  'math-5a-han/四邊形的性質/4+8':
    '一題問對角、一題問對邊，是兩個不同的性質，只是答案都叫「相等」。',
  'math-5a-kang/平行四邊形與三角形的面積/6+7':
    '一題平行四邊形、一題三角形，倒推公式不同（要不要乘 2），不算重複。',
};

const problems = [];
const add = (kind, bank, lesson, key, msg) =>
  problems.push({ kind, bank, lesson, key, msg });

/* ── 1 說明和答案矛盾 ───────────────────────────────── */
function consistency(bank, lesson, q, i) {
  const right = q.choices[q.correct];
  const ex = q.explain || '';
  if (right.length <= 2) return;              /* 太短的選項會誤判 */
  if (ex.includes(right)) return;             /* 有提到正解，沒問題 */
  const hit = q.choices
    .filter((c, k) => k !== q.correct && c.length > 3 && ex.includes(c));
  if (hit.length) {
    add('說明矛盾', bank, lesson, bank + '/' + lesson + '/' + (i + 1),
      '第 ' + (i + 1) + ' 題「' + q.q + '」標為「' + right +
      '」，但說明只提到「' + hit.join('、') + '」');
  }
}

/* ── 2 同一課內實質重複 ─────────────────────────────── */
const strip = (s) => s.replace(/[　\s，。？、「」（）()]/g, '');
/* 去掉數字「和運算符號」。「5/6 − 1/3 等於多少」和「3/8 + 1/8 等於多少」
   去乾淨之後都只剩「等於多少」，就認得出是同型練習題了。 */
const bare = (s) => strip(s).replace(/[0-9０-９.\/+\-−×÷]/g, '');

function similar(a, b) {
  /* 去掉數字之後比字元重疊率。不同數字的同型練習題會被這一步濾掉，
     因為它們去數字之後完全一樣 —— 那是刻意的，不算重複。 */
  const A = new Set(bare(a)), B = new Set(bare(b));
  if (!A.size || !B.size) return 0;
  let n = 0;
  A.forEach((c) => { if (B.has(c)) n++; });
  return n / Math.max(A.size, B.size);
}

function dupes(bank, lesson, quiz) {
  for (let i = 0; i < quiz.length; i++) {
    for (let j = i + 1; j < quiz.length; j++) {
      const a = quiz[i], b = quiz[j];
      /* 同型不同數字的練習題：去數字後一樣，但原文不一樣 —— 放行 */
      const drill = bare(a.q) === bare(b.q) && strip(a.q) !== strip(b.q);
      if (drill) continue;
      const sameAnswer = a.choices[a.correct] === b.choices[b.correct];
      const sim = similar(a.q, b.q);
      if (sim > 0.75 && sameAnswer) {
        add('實質重複', bank, lesson,
          bank + '/' + lesson + '/' + (i + 1) + '+' + (j + 1),
          '第 ' + (i + 1) + ' 題和第 ' + (j + 1) + ' 題問法與正解都幾乎一樣\n' +
          '      A：' + a.q + '\n      B：' + b.q +
          '\n      同一個正解：' + a.choices[a.correct]);
      }
    }
  }
}

/* ── 3 可機算的數學題 ───────────────────────────────── */
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const lcm = (a, b) => (a * b) / gcd(a, b);
const nFactors = (n) => { let c = 0; for (let i = 1; i <= n; i++) if (n % i === 0) c++; return c; };
const num = (s) => { const m = String(s).match(/-?\d+(\.\d+)?/); return m ? parseFloat(m[0]) : null; };

let solved = 0;
function solve(bank, lesson, q, i) {
  const t = q.q;
  let want = null, m;
  if ((m = t.match(/^(\d+)\s*(?:和|與)\s*(\d+)\s*的最大公因數是多少？$/)))
    want = gcd(+m[1], +m[2]);
  else if ((m = t.match(/^(\d+)\s*(?:和|與)\s*(\d+)\s*的最小公倍數是多少？$/)))
    want = lcm(+m[1], +m[2]);
  else if ((m = t.match(/^(\d+)\s*的因數總共有幾個？$/)))
    want = nFactors(+m[1]);
  else if ((m = t.match(/^底\s*(\d+)\s*公分、高\s*(\d+)\s*公分的平行四邊形，面積是多少？$/)))
    want = (+m[1]) * (+m[2]);
  else if ((m = t.match(/^底\s*(\d+)\s*公分、高\s*(\d+)\s*公分的三角形，面積是多少？$/)))
    want = (+m[1]) * (+m[2]) / 2;
  else if ((m = t.match(/^上底\s*(\d+)\s*公分、下底\s*(\d+)\s*公分、高\s*(\d+)\s*公分的梯形，面積是多少？$/)))
    want = ((+m[1]) + (+m[2])) * (+m[3]) / 2;
  else if ((m = t.match(/^邊長\s*(\d+)\s*的正方體，表面積是多少？$/)))
    want = 6 * (+m[1]) ** 2;
  if (want === null) return;
  solved++;
  const got = num(q.choices[q.correct]);
  if (got === null || Math.abs(got - want) > 1e-9) {
    add('算錯', bank, lesson, bank + '/' + lesson + '/' + (i + 1),
      '第 ' + (i + 1) + ' 題「' + t + '」標為「' + q.choices[q.correct] +
      '」，但算出來是 ' + want);
  }
}

/* ── 跑 ─────────────────────────────────────────────── */
let total = 0;
for (const [bank, b] of Object.entries(BANKS)) {
  for (const u of b.units) for (const l of u.lessons) {
    dupes(bank, l.name, l.quiz);
    l.quiz.forEach((q, i) => {
      total++;
      consistency(bank, l.name, q, i);
      if (b.subjectKey === 'math') solve(bank, l.name, q, i);
    });
  }
}

console.log('讀了 ' + Object.keys(BANKS).length + ' 份題庫，共 ' + total + ' 題');
console.log('其中 ' + solved + ' 題用程式實際算過\n');

const known = problems.filter((p) => REVIEWED[p.key]);
const fresh = problems.filter((p) => !REVIEWED[p.key]);

if (known.length) {
  console.log('（' + known.length + ' 處稽核過確認沒問題，不再列出）');
}
if (!fresh.length) {
  console.log('✓ 說明沒有和答案矛盾、同一課內沒有實質重複、能算的都算對');
  process.exit(0);
}
console.log('');
const byKind = {};
fresh.forEach((p) => { (byKind[p.kind] = byKind[p.kind] || []).push(p); });
for (const [kind, list] of Object.entries(byKind)) {
  console.log('✗ ' + kind + '（' + list.length + ' 處）');
  list.forEach((p) => console.log('    【' + p.bank + '】' + p.lesson + '：' + p.msg));
  console.log('');
}
console.log('確認沒問題的話，把 key 加進檔案開頭的 REVIEWED 並寫明理由。');
process.exit(1);
