/* 產生「離線資料包」的清單（2026-12-30）
 *
 * 為什麼需要這一支
 * ================
 * service worker 的 PRECACHE 裝好就會抓，那是「開機就要有」的核心：
 * 殼、引擎、四科的教學和題庫、樣式、圖示。裝完就能離線用。
 *
 * 但是站上還有八個 iframe 內嵌的舊 app（經典大作戰、英文千詞營、
 * 數感邏輯、星際數學探險……）和心智圖的圖片，合起來 8 MB。
 * 這些不適合放進 PRECACHE —— `cache.addAll()` 是全有全無，
 * 其中任何一個抓不到，整個 service worker 就裝不起來，
 * 結果會從「部分離線」變成「完全沒有離線」。為了 8 MB 的附屬內容
 * 賭掉核心的離線能力，不划算。
 *
 * 所以改成讓使用者自己點一個按鈕去抓，抓的時候一個一個來、
 * 某一個失敗就跳過它，不影響其他。清單就是這一支產生的。
 *
 * ── 為什麼清單要用程式產生 ──────────────────────────────
 * 手寫的清單一定會過期。這一支直接問 git 有哪些檔案會被部署，
 * 再扣掉已經在 PRECACHE 裡的、扣掉沒人載的舊版資料檔。
 *
 * 用法：
 *   node tools/gen-offline-pack-20261230.js          產生／更新清單
 *   node tools/gen-offline-pack-20261230.js --check   只檢查有沒有過期
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'offline-pack-manifest-20261230.js');
const SW = path.join(ROOT, 'sw-20261224.js');

/* 四個進入點。沒有被它們任何一個載到的 data 檔就是沒人用的舊版，
   不要放進離線包 —— 使用者抓的每一個 byte 都要有人看得到。 */
const ENTRIES = ['index.html', 'lesson/index.html',
  'quest/index.html', 'parent-20261110.html'];

/* 這些本來就不該被瀏覽器要到，或是由別的機制處理 */
const SKIP = [
  /\.(md|sh|py|command)$/,
  /^tools\//,
  /^sw-test/,
  /^sw-\d+\.js$/,       /* service worker 自己 */
  /^\.claude\//,
  /^\.gitignore$/,
  /^vercel\.json$/,
];

function swText() { return fs.readFileSync(SW, 'utf8'); }

function cacheVersion() {
  const m = swText().match(/var CACHE = '([^']+)'/);
  if (!m) throw new Error('在 sw 裡找不到 CACHE 版本');
  return m[1];
}

function precached() {
  const m = swText().match(/var PRECACHE = \[([\s\S]*?)\n\];/);
  if (!m) throw new Error('在 sw 裡找不到 PRECACHE');
  return new Set([...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1].replace(/^\//, '')));
}

function tracked() {
  const out = execFileSync('git', ['-c', 'core.quotepath=false', 'ls-files'],
    { cwd: ROOT, encoding: 'utf8' });
  return out.split('\n').filter(Boolean);
}

/* 進入點載了哪些東西（只看 src/href，相對路徑要換算回根目錄） */
function loadedByEntries() {
  const got = new Set();
  for (const e of ENTRIES) {
    const dir = path.dirname(e) === '.' ? '' : path.dirname(e) + '/';
    const txt = fs.readFileSync(path.join(ROOT, e), 'utf8');
    for (const m of txt.matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g)) {
      const f = m[1];
      if (/^https?:/.test(f)) continue;
      got.add(f.startsWith('/') ? f.slice(1)
        : path.posix.normalize(dir + f));
    }
  }
  return got;
}

function build() {
  const pre = precached();
  const loaded = loadedByEntries();
  const files = [];
  let bytes = 0;

  for (const f of tracked()) {
    if (SKIP.some((re) => re.test(f))) continue;
    if (pre.has(f)) continue;

    /* git 裡留著六個早就不存在的 submodule 指標，不是真的檔案 */
    let st;
    try { st = fs.statSync(path.join(ROOT, f)); } catch (e) { continue; }
    if (!st.isFile()) continue;

    /* 沒人載的舊版資料檔 */
    if (/\/data\/.*\.js$/.test(f) && !loaded.has(f)) continue;

    files.push('/' + f);
    bytes += st.size;
  }
  files.sort();
  return { version: cacheVersion(), bytes, files };
}

function render(pack) {
  return `/* 離線資料包的清單（${new Date().toISOString().slice(0, 10)}）
 *
 * 這個檔案是產生出來的，不要手改 ——
 * 改了也會被 node tools/gen-offline-pack-20261230.js 蓋掉。
 *
 * 裡面是「PRECACHE 沒有、但使用者點下載之後要抓下來」的檔案：
 * 八個 iframe 內嵌的舊 app、心智圖的圖片、三個獨立進入點和它們的樣式。
 * 沒人載的舊版資料檔已經排除掉了。
 *
 * version 一定要和 sw 的 CACHE 一致：離線包的快取是用它命名的，
 * 改版之後舊的離線包會被 service worker 清掉，使用者重抓一次 ——
 * 寧可多抓一次，也不要孩子讀到舊的內容。
 */
'use strict';

window.OFFLINE_PACK = {
  version: '${pack.version}',
  bytes: ${pack.bytes},
  files: [
${pack.files.map((f) => `    '${f}',`).join('\n')}
  ],
};
`;
}

const pack = build();
const text = render(pack);

if (process.argv.includes('--check')) {
  const cur = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
  /* 產生日期那一行每天都會變，比對的時候忽略它 */
  const strip = (s) => s.replace(/離線資料包的清單（[^）]*）/, '離線資料包的清單');
  if (strip(cur) === strip(text)) {
    console.log(`✓ 離線包清單是最新的：${pack.files.length} 個檔案，` +
      `${(pack.bytes / 1048576).toFixed(1)} MB，版本 ${pack.version}`);
    process.exit(0);
  }
  console.log('✗ 離線包清單過期了');
  console.log(`  現在應該是 ${pack.files.length} 個檔案 / ` +
    `${(pack.bytes / 1048576).toFixed(1)} MB / 版本 ${pack.version}`);
  const old = cur.match(/version: '([^']+)'/);
  const oldN = (cur.match(/^    '\//gm) || []).length;
  if (old) console.log(`  檔案裡寫的是 ${oldN} 個檔案 / 版本 ${old[1]}`);
  console.log('\n做法：node tools/gen-offline-pack-20261230.js');
  process.exit(1);
}

fs.writeFileSync(OUT, text);
console.log(`已寫入 ${path.relative(ROOT, OUT)}`);
console.log(`  ${pack.files.length} 個檔案，${(pack.bytes / 1048576).toFixed(1)} MB`);
console.log(`  版本 ${pack.version}`);
