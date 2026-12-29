/* 題目有沒有放錯課（2026-12-29）
 *
 * 為什麼需要這一支
 * ================
 * 孩子最早回報的錯是「臺灣我的家」裡面跑出因數倍數。
 * 科目層級的檢查（check-cross-subject）抓不到這種 —— 那一題是數學沒錯，
 * 但它掛在社會的課底下；反過來說，同一科內部搬錯課也一樣看不出來。
 *
 * 搬運＋改名會留下對不上的內容：拿課名的關鍵詞去數題目，0 次就是搬錯了。
 *
 * 怎麼比
 * ======
 * 不靠斷詞。「清帝國時期臺灣發展重心的變化」這種沒有分隔符的課名，
 * 斷詞會變成一整塊，比了等於沒比。改成把課名切成所有 2、3 字的片段，
 * 題目（題幹＋選項＋說明）只要含其中任何一個，就算對得上這一課。
 * 一整課十題全部對不上，才報。
 *
 * 兩種粒度，缺一不可
 * ==================
 *   A 整課搬錯 —— 一整課十題沒有一題提到自己的課名
 *   B 混進一題 —— 十題裡面九題對、一題是別科的
 * A 抓不到 B（九題對就過了），B 抓不到 A（整課都是同一科的話，
 * 本科專有詞命中數不會是 0）。2026-12-29 兩種都種過假的驗證過。
 *
 * B 怎麼判：這一題裡「本科的專有詞」一個都沒命中，而「某一個別科的
 * 專有詞」命中兩個以上。詞表只收幾乎不可能跨科出現的詞，而且至少三個字，
 * 或兩個字但極專有 —— 第一版收了「根」「力」「商」「熱」這種單字，
 * 跑出 105 筆全是誤報（根據、力氣、商人、炎熱）。
 *
 * 只比題庫的課名，不比教學的段落標題
 * ==================================
 * 題庫的課名來自課本目錄，是主題標籤。
 * 教學的段落標題是邀請語 ——「小測驗」「練一練」「動手堆堆看」
 * 「箱子大一倍，包裝紙多幾倍」—— 那是刻意的，拿課名去比會全部誤報。
 *
 * 用法：node tools/check-lesson-placement-20261229.js
 */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.join(__dirname, '..');

/* 2026-12-29 逐題讀過、確認放對的課。課名是描述語，本來就不會出現在題目裡。
   要加請連科目和課名一起寫完整，不要只寫課名 —— 兩科可能有同名的課。 */
const REVIEWED = new Set([
  '數學 5上・折線圖・生活中的統計圖',          // 題目在問「用哪一種圖」，就是這一課
  '數學 5上・公倍數與公因數・解題與應用',      // 剪正方形、公車同時發車，標準應用題
  '數學 5上・立體形體・認識球',                // 題目都說「球」，單字片語比不到
  '國語 5上・字詞基本功・容易寫錯的字',        // 題目是錯別字本身，不會寫「容易寫錯」
  '國語 5上・字詞基本功・多音字',              // 題目在示範多音字，不會點名
  '國語 5下・字音字形・多音字',                // 同上
  '數學 5下・數的十進位結構・大數的乘與除',    // 乘除 10 的次方，整數小數都有
  '自然 4下・力與運動・生活中的力',            // 踢球、騎車、跑步用什麼力
  '自然 4下・大地科學・認識大地',              // 地球組成、岩石、砂、土壤
  '社會 4下・食農生活・農耕時光機',            // 傳統農法對照現代農業
]);

/* 課名裡本來就常見、拿來比沒有意義的片段 */
const STOP = /^(的|與|和|及|或|了|在|是|有|怎|麼|什|什麼|如何|為什|認識|生活|我們|這個|一個|時期|主題|探究|實作)$/;

function grams(name) {
  const s = String(name).replace(/[\s　，。、？！：；「」『』（）()：·0-9０-９]/g, '');
  const out = new Set();
  for (let L = 3; L >= 2; L--) {
    for (let i = 0; i + L <= s.length; i++) {
      const g = s.slice(i, i + L);
      if (!STOP.test(g)) out.add(g);
    }
  }
  return [...out];
}

/* 只收 engine/ 以外的，因為 engine 的真元件會蓋掉攔截用的假元件 */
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

const banks = Object.values(sb.window.QUEST_BANKS || {});
if (banks.length < 5) {
  console.log('✗ 只載到 ' + banks.length + ' 個題庫 —— 太少，這支檢查等於沒跑');
  process.exit(1);
}

let n = 0, seen = 0, skipped = 0;
banks.forEach((b) => (b.units || []).forEach((u) => (u.lessons || []).forEach((l) => {
  const tag = b.subject + ' ' + b.grade + b.term + '・' + u.name + '・' + l.name;
  const g = grams(l.name);
  if (!g.length) return;
  seen++;
  if (REVIEWED.has(tag)) { skipped++; return; }
  const texts = (l.quiz || []).map((q) =>
    [q.q, (q.choices || []).join(' '), q.explain || ''].join(' '));
  if (!texts.length) return;
  const hit = texts.filter((t) => g.some((x) => t.indexOf(x) >= 0)).length;
  if (hit === 0) {
    n++;
    console.log('\n✗ 整課和課名對不上：' + tag);
    console.log('    課名的片段：' + g.slice(0, 8).join('、'));
    console.log('    ' + texts.length + ' 題，0 題提到任何一個');
    console.log('    第 1 題：' + ((l.quiz[0] || {}).q || ''));
  }
})));

console.log('\n【A 整課搬錯】比了 ' + seen + ' 課（已稽核放行 ' + skipped + ' 課）'
  + (n ? '，✗ ' + n + ' 課要看' : '，✓ 每一課的題目都對得上自己的課名'));

/* ── B 一題混進別科 ─────────────────────────────────
   詞表只收幾乎不可能跨科出現的詞。改這張表的時候記得：
   單字一定會誤報，「根」來自根據、「力」來自力氣、「商」來自商人。 */
const LEX = {
  自然: ['脊椎動物', '無脊椎', '卵生', '胎生', '恆溫', '變溫', '兩生類', '爬蟲類', '哺乳類',
    '羽毛', '鱗片', '燃燒', '生鏽', '燃點', '助燃', '可燃物', '氧氣', '二氧化碳', '滅火',
    '蠟燭', '鐵釘', '氣孔', '上弦月', '下弦月', '滿月', '新月', '月相', '北極星', '星座',
    '影子', '音調', '振幅', '振動', '折射', '透鏡', '彈簧秤', '槓桿', '摩擦力', '傳導',
    '對流', '輻射', '地層', '化石', '水蒸氣', '蒸發', '凝結', '溶解', '授粉', '光合作用',
    '食物鏈', '棲地'],
  數學: ['因數', '倍數', '公因數', '公倍數', '最簡分數', '通分', '約分', '擴分', '分母',
    '被除數', '除數', '四則運算', '內角和', '對稱軸', '梯形', '平行四邊形', '扇形',
    '圓心角', '半徑', '直徑', '容積', '容量', '長方體', '正方體', '展開圖', '折線圖',
    '平方公分', '立方公分', '百分率', '比率', '質數', '合數', '小數點',
    '最小公倍數', '最大公因數'],
  社會: ['經線', '緯線', '北回歸線', '等高線', '比例尺', '圖例', '原住民', '荷蘭人',
    '西班牙', '鄭成功', '熱蘭遮', '清帝國', '日治', '史前', '大坌坑', '十三行',
    '文化資產', '憲法', '公民', '政府', '季風', '梅雨', '颱風', '平原', '盆地', '丘陵',
    '臺地', '水庫', '農業', '漁業', '貿易', '聚落', '馬關條約', '郡縣', '族群',
    '移民社會', '南島語'],
  國語: ['譬喻', '擬人', '誇飾', '排比', '設問', '映襯', '修辭', '部首', '多音字',
    '形近字', '同音字', '主旨', '主題句', '大意', '成語', '俗諺', '諺語', '錯別字',
    '注音', '筆畫', '形聲字', '記敘文', '說明文', '標點符號', '贅詞', '病句',
    '反義詞', '近義詞'],
};

const qs = [];
banks.forEach((b) => (b.units || []).forEach((u) => (u.lessons || []).forEach((l) =>
  (l.quiz || []).forEach((q, i) => qs.push({ subj: b.subject,
    where: '題庫　' + b.subject + ' ' + b.grade + b.term + '・' + u.name + '・' + l.name
      + '・第 ' + (i + 1) + ' 題',
    text: [q.q, (q.choices || []).join(' '), q.explain || ''].join(' ') })))));

(sb.window.LESSON_PACKS || []).forEach((pk) => (pk.units || []).forEach((u) =>
  (u.sections || []).forEach((s2) => (s2.blocks || []).forEach((b) => {
    if (b.type !== 'component') return;
    cur = [];
    try { b.build(); } catch (e) { /* 有些元件要真的 DOM */ }
    cur.forEach((c) => {
      if (c.w !== 'ChoiceQuiz') return;
      (c.o.questions || []).forEach((q, i) => qs.push({ subj: pk.subject,
        where: '教學　' + pk.subject + ' ' + pk.grade + pk.term + '・'
          + String(u.title).replace(/\s+/g, ' ') + '・' + s2.heading + '・第 ' + (i + 1) + ' 題',
        text: [q.question, (q.options || []).join(' '), q.explanation || ''].join(' ') }));
    });
  }))));

let stray = 0;
qs.forEach((r) => {
  if ((LEX[r.subj] || []).some((w) => r.text.indexOf(w) >= 0)) return;
  Object.keys(LEX).forEach((k) => {
    if (k === r.subj) return;
    const hit = LEX[k].filter((w) => r.text.indexOf(w) >= 0);
    if (hit.length < 2) return;
    stray++;
    console.log('\n✗ 這一題掛在「' + r.subj + '」底下，但像「' + k + '」：' + r.where);
    console.log('    本科專有詞 0 個，' + k + '的命中 ' + hit.length + ' 個：' + hit.join('、'));
    console.log('    ' + r.text.slice(0, 110));
  });
});

console.log('\n【B 混進一題】逐題判斷 ' + qs.length + ' 題（題庫 + 引導式教學）'
  + (stray ? '，✗ ' + stray + ' 題可疑' : '，✓ 沒有一題像是別科的'));

process.exit(n + stray ? 1 : 0);
