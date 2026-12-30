/* 學霸星球 — Service Worker（2026-12-24）
 *
 * 做什麼：讓整站可以離線使用，而且第二次之後用開的都是秒開。
 *
 * 快取策略分兩種：
 *
 *   1. HTML 文件（含被內嵌的舊 app 頁面）→ 網路優先
 *      有網路時永遠拿最新的，沒網路才用快取。
 *      因為 index.html 是 hash 路由，任何 #/xxx 都是同一份文件，
 *      所以離線時從快取撈 /index.html 出來就能走任何路由。
 *
 *   2. 其他資源（JS / CSS / 圖片 / 字型）→ 先給快取，背景更新
 *      馬上從快取回應（所以秒開），同時背景去抓新的存起來，
 *      下次開就是新的。離線時背景那一趟失敗，不影響畫面。
 *
 * 為什麼敢這樣做：這個專案的檔名都帶日期（quest-core-20261223.js），
 * 同一個檔名就是同一份內容。少數就地改的對照表檔（shelf、registry、
 * teach-link、index.html）靠「背景更新」補上，最多慢一輪。
 * 想要立刻生效就把下面的 CACHE 版本號往上加，舊快取會整個砍掉重來。
 */

var CACHE = 'xueba-20261224-48';   /* ← 改版時把尾巴的數字加一 */
var PREFIX = 'xueba-';
var PACK = 'offline-pack-';   /* 使用者自己下載的那一包，命名是 PACK + CACHE */

/* 開機就會用到的東西，裝好的時候先全部抓下來。
 * 這份清單從 index.html 產生；漏掉的檔案不會壞掉，
 * 只是改成第一次用到時才快取。 */
var PRECACHE = [
  '/',
  '/index.html',
  '/study-setup-20261106.js',
  '/practice-log-20261110.js',
  '/shelf-20261106.js',
  '/app/router-20261223.js',
  '/app/registry-20261223.js',
  '/app/shell-20261223.js',
  '/app/views-20261223.js',
  '/engine/g5-lesson-engine-20260807.js',
  '/engine/g5-widgets-20261109.js',
  '/engine/g5-widgets-5b-20261109.js',
  '/engine/g5-widgets-history-20261228.js',
  '/engine/g5-widgets-timeorder-20261229.js',
  '/engine/g5-widgets-sim-20261229.js',
  '/engine/g5-widgets-sim2-20261229.js',
  '/math-science-app/g5-unit01-linechart-20260807.js',
  '/math-science-app/g5-unit02-factors-20260807.js',
  '/math-science-app/g5-unit03-plane-20260808.js',
  '/math-science-app/g5-unit04-common-20260807.js',
  '/math-science-app/g5-unit05-solids-20260808.js',
  '/math-science-app/g5-unit06-operations-20260807.js',
  '/math-science-app/g5-unit07-fractions-20260807.js',
  '/math-science-app/g5-unit08-area-20260808.js',
  '/math-science-app/g5-unit09-multiply-20260807.js',
  '/math-science-app/g5-unit10-sector-20260808.js',
  '/lesson/data/math-5a-kang-20261109.js',
  '/lesson/data/science-5a-kang-20261229-book.js',
  '/lesson/data/social-5a-kang-20261229.js',
  '/lesson/data/chinese-5a-20261229.js',
  '/lesson/data/science-5b-kang-20261109.js',
  '/lesson/data/social-5b-kang-20261109.js',
  '/lesson/data/chinese-5b-20261110.js',
  '/lesson/data/math-5b-kang-20261223.js',
  '/lesson/data/math-5a-hanlin-20261225.js',
  '/lesson/data/math-5b-units-hanlin-20261225.js',
  '/lesson/data/math-5b-hanlin-20261225.js',
  '/app/view-lesson-20261223.js',
  '/handwrite-20261224.js',
  '/handwrite-view-20261229.js',
  '/offline-pack-manifest-20261230.js',
  '/offline-pack-20261230.js',
  '/quest/data/science-5a-kang-20261229.js',
  '/quest/data/social-5a-kang-20261229.js',
  '/chain/chain-20261224.css',
  '/chain/data/chain-social-5a-20261224.js',
  '/chain/data/chain-science-5a-20261224.js',
  '/chain/data/chain-science-5b-20261224.js',
  '/chain/data/chain-math-5a-20261225.js',
  '/chain/data/chain-chinese-5a-20261229.js',
  '/chain/data/chain-chinese-5b-20261226.js',
  '/chain/data/chain-social-5a-more-20261226.js',
  '/chain/data/chain-social-5b-20261226.js',
  '/chain/data/chain-math-5a-more-20261226.js',
  '/chain/data/chain-math-5b-20261225.js',
  '/chain/data/chain-math-5b-more-20261226.js',
  '/order/order-20261225.css',
  '/timeline/timeline-20261229.css',
  '/order/data/order-chinese-5a-20261225.js',
  '/order/data/order-chinese-5b-20261225.js',
  '/order/data/order-social-5a-20261225.js',
  '/order/data/order-science-5a-20261225.js',
  '/order/data/order-science-5b-20261225.js',
  '/timeline/data/taiwan-20261229.js',
  '/timeline/art-20261229.js',
  '/review/review-20261229.css',
  '/review/data/social-5a-final-20261229.js',
  '/app/view-review-20261229.js',
  '/app/view-order-20261225.js',
  '/app/view-timeline-20261229.js',
  '/app/view-chain-20261224.js',
  '/quest/data/math-5a-hanlin-20261226.js',
  '/quest/data/chinese-5a-any-20261106.js',
  '/quest/data/science-5b-kang-20261109.js',
  '/quest/data/social-5b-kang-20261109.js',
  '/quest/data/chinese-5b-20261110.js',
  '/quest/data/math-5b-hanlin-20261225.js',
  '/quest/data/science-4b-any-20261105.js',
  '/quest/data/social-4b-any-20261105.js',
  '/quest/exam-20261106.js',
  '/quest/quest-core-20261223.js',
  '/quest/teach-link-20261109.js',
  '/quest/review-20261110.js',
  '/app/view-quest-20261223.js',
  '/mindmap/data-20261109.js',
  '/mindmap/mindmap-core-20261223.js',
  '/app/view-mindmap-20261223.js',
  '/parent-core-20261223.js',
  '/app/view-parent-20261223.js',
  '/app/tokens-20261223.css',
  '/splat-core-20261104.css',
  '/splat-hub-shelf-20261106.css',
  '/splat-typescale-20261109.css',
  '/app/shell-20261223.css',
  '/handwrite-20261224.css',
  '/handwrite-view-20261229.css',
  '/offline-pack-20261230.css',
  /* 2026-12-25 階段 4b：上面那十支已經合併成下面四份帶範圍的，
     index.html 不再載它們，所以也不用快取。來源檔還留在原處，
     是給 tools/scope-css-20261225.py 讀的。 */
  '/app/view-lesson-20261225.css',
  '/app/view-quest-20261225.css',
  '/app/view-mindmap-20261225.css',
  '/app/view-parent-20261225.css',
  '/site-20261110.webmanifest',
  '/assets/apple-touch-icon-20261110.png',
  '/assets/social-5a-20261228/cp-20261228.webp',
  '/assets/social-5a-20261228/es-20261228.webp',
  '/assets/social-5a-20261228/nl-20261228.webp',
  '/assets/social-5a-20261228/pn-20261228.webp',
  '/assets/social-5a-20261228/sh-20261228.webp',
  '/assets/science-5a-20261228/fish-20261228.webp',
  '/assets/science-5a-20261228/amph-20261228.webp',
  '/assets/science-5a-20261228/rept-20261228.webp',
  '/assets/science-5a-20261228/bird-20261228.webp',
  '/assets/science-5a-20261228/mamm-20261228.webp',
  '/assets/science-5a-20261228/burn-20261228.webp',
  '/assets/science-5a-20261228/rust-20261228.webp',
  '/assets/social-5a-20261228/tpk-20261228.webp',
  '/assets/social-5a-20261228/why-base-20261228.webp',
  '/assets/social-5a-20261228/why-church-20261228.webp',
  '/assets/social-5a-20261228/why-crown-20261228.webp',
  '/assets/social-5a-20261228/why-farm-20261228.webp',
  '/assets/social-5a-20261228/why-gold-20261228.webp',
  '/assets/social-5a-20261228/why-trade-20261228.webp',
  '/assets/social-5a-20261228/zheng-20261228.webp',
  '/assets/favicon-180-20261110.png',
  '/assets/favicon-32-20261110.png',
  '/assets/icon-192-20261110.png',
  '/assets/icon-512-20261110.png',
  '/assets/icon-brain-20261104.png',
  '/assets/icon-bulb-20261104.png',
  '/assets/icon-chinese-20261104.png',
  '/assets/icon-classics-20261104.png',
  '/assets/icon-compass-20261106.png',
  '/assets/icon-crane-20261104.png',
  '/assets/icon-crop-20261104.png',
  '/assets/icon-device-20261104.png',
  '/assets/icon-earth-20261104.png',
  '/assets/icon-energy-20261104.png',
  '/assets/icon-english-20261104.png',
  '/assets/icon-fish-20261104.png',
  '/assets/icon-force-20261104.png',
  '/assets/icon-game-20261104.png',
  '/assets/icon-gear-20261104.png',
  '/assets/icon-house-20261104.png',
  '/assets/icon-mask-20261104.png',
  '/assets/icon-maskable-512-20261110.png',
  '/assets/icon-mathlogic-20261104.png',
  '/assets/icon-mathscience-20261104.png',
  '/assets/icon-microscope-20261104.png',
  '/assets/icon-natural-20261104.png',
  '/assets/icon-pickaxe-20261104.png',
  '/assets/icon-recycle-20261104.png',
  '/assets/icon-rock-20261104.png',
  '/assets/icon-rocket-20261104.png',
  '/assets/icon-ruler-20261104.png',
  '/assets/icon-schulte-20261104.png',
  '/assets/icon-social-20261104.png',
  '/assets/icon-splash-20261104.png',
  '/assets/icon-star-20261104.png',
  '/assets/icon-sun-20261104.png',
  '/assets/icon-tractor-20261104.png',
  '/assets/icon-tree-20261104.png',
  '/assets/icon-veg-20261104.png',
  '/assets/icon-water-20261104.png',
  '/assets/icon-wave-20261104.png'
];

self.addEventListener('install', function (ev) {
  /* 2026-12-25：少了這一行，新版會一直停在「等待中」，
     要等所有分頁全部關掉才接手 —— 重新整理沒有用。
     孩子在平板上分頁幾乎不會關，結果就是改了內容他拿不到，
     換再多次 CACHE 版本號也到不了他那裡。
     （下面 activate 的 clients.claim 救不了：activate 根本還沒跑到。） */
  self.skipWaiting();
  ev.waitUntil(
    caches.open(CACHE).then(function (cache) {
      /* 一個一個加，不用 addAll —— addAll 只要一個檔 404 就整批失敗 */
      return Promise.all(PRECACHE.map(function (url) {
        return cache.add(new Request(url, { cache: 'reload' })).catch(function () {
          /* 單一檔案抓不到就跳過，不要讓整個安裝失敗 */
        });
      }));
    })
  );
});

self.addEventListener('activate', function (ev) {
  ev.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        if (k !== CACHE && k.indexOf(PREFIX) === 0) return caches.delete(k);
        /* 2026-12-30：使用者自己抓的離線資料包（offline-pack-20261230.js）
           存在自己的快取裡，不跟著上面那行一起清。但是 caches.match() 會把
           所有快取一起找，所以留著舊版的離線包會蓋過更新過的內容 ——
           孩子讀到舊教材，畫面上不會有任何地方說。版本對不上就刪掉，
           頁面會顯示「還沒下載」，請他重抓一次。 */
        if (k.indexOf(PACK) === 0 && k !== PACK + CACHE) return caches.delete(k);
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

function isDoc(req) {
  return req.mode === 'navigate' || req.destination === 'document';
}

function keepable(res) {
  return res && res.ok && res.type === 'basic';
}

self.addEventListener('fetch', function (ev) {
  var req = ev.request;

  if (req.method !== 'GET') return;
  if (req.headers.has('range')) return;

  var url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;

  /* ── HTML 文件：網路優先 ───────────────────────── */
  if (isDoc(req)) {
    ev.respondWith(
      fetch(req).then(function (res) {
        if (keepable(res)) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () {
        return caches.match(req).then(function (hit) {
          if (hit) return hit;
          /* 連自己都沒快取到，就給外殼 —— hash 路由進得去任何畫面 */
          return caches.match('/index.html').then(function (shell) {
            return shell || Response.error();
          });
        });
      })
    );
    return;
  }

  /* ── 其他資源：先給快取，背景更新 ───────────────── */
  ev.respondWith(
    caches.match(req).then(function (hit) {
      var live = fetch(req).then(function (res) {
        if (keepable(res)) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () {
        return hit || Response.error();
      });

      /* 有快取就立刻回應，背景那一趟自己跑完 */
      if (hit) { ev.waitUntil(live.catch(function () {})); return hit; }
      return live;
    })
  );
});
