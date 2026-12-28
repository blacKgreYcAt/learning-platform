/* 檢查 DualTimeline / WhyBoard / CompareGrid 的資料（2026-12-28）
 *
 * 為什麼需要這一支
 * ================
 * 這三個元件的錯幾乎都是「畫面看起來完全正常」的那種：
 *
 *   對照表少一格      → 少的那一格就不會出現，整張表照樣填得完，
 *                       孩子永遠不會知道他漏學了一件事。
 *   兩張卡片的字一樣  → 比對靠字，第一張會被認成第二張。
 *                       孩子放對了卻被說放錯 —— 而且只有他會遇到。
 *   年表的年代打錯字  → 那個事件的格子根本不會被畫出來，
 *                       卡片卻還在上面，於是整個元件永遠玩不完。
 *   只有正解有圖      → 看圖就知道答案，整題失去意義。
 *   圖片路徑打錯      → 破圖。本機看得到快取，線上才破。
 *
 * 全部都是眼睛看不出來的，只能用程式比。
 *
 * 用法：node tools/check-lesson-widgets-20261228.js
 */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');

/* 把課程資料載進來。只要能把 build() 叫起來、看它拿到什麼設定就夠了，
   所以不渲染畫面 —— 用假的元件把 constructor 的參數攔下來。 */
const caught = [];
const spy = (name) => function (opts) {
  caught.push({ widget: name, opts: opts });
  return { mount() { return this; }, destroy() {} };
};

const G5 = new Proxy({}, {
  get(t, k) {
    if (k === 'El') return () => ({ append() {}, classList: { add() {} } });
    if (typeof k !== 'string') return undefined;
    return spy(k);
  },
  has() { return true; },
});

const sandbox = { window: { G5 }, console };
sandbox.window.window = sandbox.window;
vm.createContext(sandbox);

const FILES = fs.readdirSync(path.join(ROOT, 'lesson/data'))
  .filter((f) => f.endsWith('.js'));

/* 只檢查主殼真的載進去的那幾支 —— 資料夾裡還躺著被取代掉的舊版，
   去檢查沒出貨的東西只會製造假警報。 */
const shipped = new Set(
  (fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')
    .match(/src="(lesson\/data\/[^"]+\.js)"/g) || [])
    .map((s) => s.slice(5, -1).split('/').pop()));

let bad = 0;
const fail = (where, msg) => { bad++; console.log('  ✗ ' + where + '：' + msg); };

/* 跳過某一項檢查的時候一定要印出來。
   不印的話「沒有錯誤訊息」會被當成「檢查過了」——
   最危險的檢查是那種靜默通過、其實根本沒跑的。 */
const skip = (where, msg) => { console.log('  · ' + where + '：' + msg + '（跳過）'); };

for (const f of FILES) {
  if (!shipped.has(f)) continue;
  sandbox.window.LESSON_PACKS = [];
  caught.length = 0;
  try {
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'lesson/data', f), 'utf8'),
      sandbox, { filename: f });
  } catch (e) {
    fail(f, '載不起來 ' + e.message);
    continue;
  }

  /* 把每個 section 的 build() 都叫一次，把設定攔下來 */
  for (const pack of sandbox.window.LESSON_PACKS) {
    for (const u of pack.units || []) {
      for (const s of u.sections || []) {
        for (const b of s.blocks || []) {
          if (b.type !== 'component') continue;
          try { b.build(); } catch (e) {
            fail(f + ' / ' + s.heading, 'build() 爆了 ' + e.message);
          }
        }
      }
    }
  }

  const mine = caught.filter((c) =>
    ['DualTimeline', 'WhyBoard', 'CompareGrid'].includes(c.widget));
  if (!mine.length) continue;
  console.log('\n' + f + '（' + mine.length + ' 處）');

  for (const { widget, opts } of mine) {
    const at = widget;

    /* ── 共同：卡片上的字不可以重複 ── */
    const texts = widget === 'WhyBoard'
      ? (opts.cards || []).map((c) => c.text)
      : widget === 'DualTimeline'
        ? (opts.events || []).filter((e) => !e.given).map((e) => e.text)
        : (opts.cells || []).filter((c) => !c.given).map((c) => c.text);
    const dup = texts.filter((t, i) => texts.indexOf(t) !== i);
    if (dup.length) fail(at, '有字一樣的卡片，比對會錯配 → ' + [...new Set(dup)]);

    /* ── 共同：圖片要嘛都有，要嘛都沒有，而且檔案要在 ── */
    const imgs = widget === 'WhyBoard'
      ? (opts.cards || []).map((c) => c.img)
      : widget === 'CompareGrid' ? (opts.rows || []).map((r) => r.img) : [];
    if (imgs.length) {
      const some = imgs.filter(Boolean).length;
      if (some && some !== imgs.length) {
        fail(at, '只有 ' + some + '/' + imgs.length + ' 張卡有圖 ——'
          + (widget === 'WhyBoard'
            ? '看圖就知道答案了，要嘛都給要嘛都不給'
            : '列頭有的有圖有的沒有，看起來會很亂'));
      }
      for (const src of imgs.filter(Boolean)) {
        if (!fs.existsSync(path.join(ROOT, src.replace(/^\//, '')))) {
          fail(at, '圖片不存在：' + src);
        }
      }
    }

    if (widget === 'DualTimeline') {
      const years = new Set(opts.years || []);
      const tracks = new Set((opts.tracks || []).map((t) => t.id));
      if (tracks.size !== 2) fail(at, '要剛好兩條軌道，現在有 ' + tracks.size);
      for (const e of opts.events || []) {
        if (!years.has(e.year)) {
          fail(at, '「' + e.text + '」的年代 ' + e.year
            + ' 不在 years 裡 —— 這一格畫不出來，卡片會永遠放不掉');
        }
        if (!tracks.has(e.track)) fail(at, '「' + e.text + '」的軌道 ' + e.track + ' 不存在');
        if (!e.given && !e.why) fail(at, '「' + e.text + '」沒有寫放對之後要說什麼');
      }
      if (opts.pivot && !years.has(opts.pivot.year)) {
        fail(at, '轉折點的年份 ' + opts.pivot.year + ' 不在 years 裡，橫幅不會出現');
      }
      /* 年代要由早到晚，不然孩子讀起來是亂的 */
      /* 年代遞增這一條，只有在 years 全是數字的時候才檢查得到。
         自然科的月相用的是「初一、初八、十五、廿二」，Number() 得到 NaN，
         而 NaN <= NaN 永遠是 false —— 這一條會安靜地通過，
         看起來檢查了其實沒有。所以先判斷，不是數字就明講跳過。 */
      const raw = opts.years || [];
      const ys = raw.map(Number);
      if (ys.length && ys.every((y) => !isNaN(y))) {
        if (ys.some((y, i) => i && y <= ys[i - 1])) fail(at, 'years 沒有由早排到晚');
      } else {
        skip(at, 'years 不是數字（' + raw.join('、') + '），先後順序程式比不了');
      }
      if (!(opts.events || []).some((e) => !e.given)) fail(at, '沒有任何一格要填');
    }

    if (widget === 'CompareGrid') {
      const rows = (opts.rows || []).map((r) => r.id);
      const cols = (opts.cols || []).map((c) => c.id);
      const have = new Set((opts.cells || []).map((c) => c.row + '|' + c.col));
      for (const r of rows) for (const c of cols) {
        if (!have.has(r + '|' + c)) {
          const rl = opts.rows.find((x) => x.id === r).label;
          const cl = opts.cols.find((x) => x.id === c).label;
          fail(at, '少一格：' + rl + ' × ' + cl
            + ' —— 表照樣填得完，孩子不會知道漏了這一格');
        }
      }
      for (const c of opts.cells || []) {
        if (!rows.includes(c.row)) fail(at, '「' + c.text + '」的列 ' + c.row + ' 不存在');
        if (!cols.includes(c.col)) fail(at, '「' + c.text + '」的欄 ' + c.col + ' 不存在');
        if (!c.given && !c.why) fail(at, '「' + c.text + '」沒有寫放對之後要說什麼');
      }
      if (rows.length < 2) fail(at, '少於兩列就沒有「對照」可言');
    }

    if (widget === 'WhyBoard') {
      const yes = (opts.cards || []).filter((c) => c.is).length;
      const no = (opts.cards || []).length - yes;
      if (yes < 2) fail(at, '只有 ' + yes + ' 個正解 —— 這個元件是要教「一件事有好幾個原因」');
      if (no < 1) fail(at, '沒有半個錯的選項，點完就過關，沒有在想');
      for (const c of opts.cards || []) {
        if (!c.why) fail(at, '「' + c.text + '」沒有寫為什麼 ——'
          + '只說對錯，他下次還是會選一樣的');
      }
      if (!opts.question) fail(at, '沒有問題句');
    }
  }
  if (!bad) console.log('  ✓ 這一支沒問題');
}

console.log('');
if (bad) {
  console.log('✗ 共 ' + bad + ' 處要修');
  process.exit(1);
}
console.log('✓ 年表、原因卡、對照表的資料都完整');
