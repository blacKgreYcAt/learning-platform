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
  'math-5a-han/認識因數/8':
    '正解「兩者都不是」，說明當然要同時提到質數和合數。子字串誤判。',
  'math-5a-kang/質數與合數/5': '同上。',
  'math-5a-han/角錐與圓錐/5':
    '問底面（圓形），說明順帶講側面攤開是扇形。對照，不是矛盾。',
  'math-5a-han/通分與分數大小比較/4':
    '正解「一樣大」，說明當然要寫出 1/4 和 2/8 兩個分數。',
  'math-5a-kang/通分與比大小/4': '同上。',
  'math-5a-han/三角形的面積/10':
    '正解 2 倍，說明拿「兩個都變才是 4 倍」當對照。對的。',
  'math-5a-kang/線對稱圖形/9':
    '正解 1 條，說明拿「正三角形才有 3 條」當對照。對的。',
  'math-5b-han/認識線對稱與對稱點、對稱邊/9': '同上。',
  'math-5b-han/億以上的大數/9':
    '正解 1 億，說明拿 99999999 當對照說明它比較小。對的。',
  'math-5b-han/長方體與正方體的體積/1':
    '「長乘寬」是正解「長乘寬高」的子字串，純粹是比對方式造成的。',
  'math-5b-kang/長方體與正方體的體積/1': '同上。',
  'math-5b-han/觀察表面積/7':
    '正解「變大」，說明拿「體積則不變」當對照。對的。',
  'science-5a-kang/空氣與燃燒有什麼關係/5':
    '「助燃」是正解「不助燃而且比空氣重」的子字串。',
  'science-5b-kang/熱是如何傳播/6':
    '正解「鐵」，說明拿木頭塑膠當不良導體的對照。對的。',
  'science-4b-any/力的特性/6':
    '正解「以上都是」，說明當然要列出各個選項。',
  'science-4b-any/連通管現象/7':
    '說明用「重量」解釋壓力平衡，講的是同一件事。',
  'science-4b-any/能源轉換/3':
    '「電池」是正解「太陽能電池板將光轉為電」的子字串。',
  'chinese-5a-any/成語用得對不對#1+成語用得對不對#2':
    '同一課裡三題共用題幹「下列哪一句的成語用得正確？」，但選項完全不同，'
    + '是這個題型本來的樣子。',
  'chinese-5a-any/成語用得對不對#1+成語用得對不對#8': '同上。',
  'math-5b-han/億以上的大數#9+多位小數#3':
    '題幹都是「下列哪一個數最大？」，但一題比整數、一題比小數，選項完全不同。',
};

const problems = [];
const add = (kind, bank, lesson, key, msg) =>
  problems.push({ kind, bank, lesson, key, msg });

/* ── 1 說明和答案矛盾 ───────────────────────────────── */
function consistency(bank, lesson, q, i) {
  const right = q.choices[q.correct];
  const ex = q.explain || '';
  if (ex.includes(right)) return;             /* 有提到正解，沒問題 */
  /* 門檻一度設成「超過 3 個字」，結果「7 種」這種三個字的選項被濾掉，
     漏抓了「30 枝筆」那一題 —— 說明寫 7 種、答案卻標 6 種。
     改成 1 個字以上，誤報交給 REVIEWED 白名單處理。 */
  const hit = q.choices
    .filter((c, k) => k !== q.correct && c.length > 1 && ex.includes(c));
  if (hit.length) {
    add('說明矛盾', bank, lesson, bank + '/' + lesson + '/' + (i + 1),
      '第 ' + (i + 1) + ' 題「' + q.q + '」標為「' + right +
      '」，但說明只提到「' + hit.join('、') + '」');
  }
}

/* ── 2 同一課內實質重複 ─────────────────────────────── */
/* 括號不能去。去掉之後「3 + 4 × 5」和「(3 + 4) × 5」會變成同一題，
   那是兩題在考相反的事情。 */
const strip = (s) => s.replace(/[　\s，。？、「」]/g, '');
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

/* ── 2b 同一單元內跨課重複 ──────────────────────────
   「畫線對稱圖形」整整五題和隔壁的「認識線對稱」一模一樣。
   只看單課內部的話完全抓不到，但孩子是一課一課接著做的。 */
function crossLesson(bank, unit) {
  const seen = {};
  unit.lessons.forEach((l, li) => {
    l.quiz.forEach((q, i) => {
      const k = strip(q.q);
      if (seen[k]) {
        add('跨課重複', bank, unit.name,
          bank + '/' + seen[k].l + '#' + seen[k].i + '+' + l.name + '#' + (i + 1),
          '「' + seen[k].l + '」第 ' + seen[k].i + ' 題和「' + l.name +
          '」第 ' + (i + 1) + ' 題完全一樣：' + q.q);
      } else {
        seen[k] = { l: l.name, i: i + 1 };
      }
    });
  });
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
  for (const u of b.units) {
    crossLesson(bank, u);
    for (const l of u.lessons) {
    dupes(bank, l.name, l.quiz);
    l.quiz.forEach((q, i) => {
      total++;
      consistency(bank, l.name, q, i);
      if (b.subjectKey === 'math') solve(bank, l.name, q, i);
    });
    }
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
