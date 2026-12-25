/* Service Worker 的測試（2026-12-24）
 *
 * 跑法：在專案根目錄下 `node sw-test-20261224.js`
 * 不需要任何套件，也不需要起伺服器。
 *
 * 為什麼要有這一支：sw-20261224.js 是整個專案唯一沒辦法在瀏覽器裡
 * 直接驗的程式 —— 開發用的瀏覽器窗格不給註冊 Service Worker（連一行的
 * 空 SW 都不行）。所以這裡用假的 caches / fetch / self 把它整個跑一遍，
 * 驗安裝容錯、清舊快取、快取優先、背景更新、離線退場，
 * 還有哪些請求不該接手。
 *
 * 改 sw-20261224.js 之後請跑一次。版本號是從檔案讀的，不用改這裡。
 */
const fs = require('fs'), vm = require('vm');
const ORIGIN = 'https://x.test';
/* 版本號從 SW 檔案讀，不要寫死 —— 不然每次改版測試就假性失敗 */
const SW_SRC = fs.readFileSync('sw-20261224.js', 'utf8');
const CACHE_NAME = SW_SRC.match(/var CACHE = '([^']+)'/)[1];
/* 預快取筆數也從檔案推，不要寫死 —— 每加一個資源測試就會假性失敗。
   2026-12-25：原本是數「非空白行」，陣列裡一加註解就會多算。
   改成只數真的有帶路徑字串的行。 */
const PRECACHE_N = SW_SRC.match(/var PRECACHE = \[\n([\s\S]*?)\n\];/)[1]
  .split('\n')
  .filter(l => /'[^']+'/.test(l))
  .length;

/* ── 假的 Cache / CacheStorage ───────────────────── */
class FakeCache {
  constructor(store, f) { this.m = store; this.f = f; }
  async put(req, res) { this.m.set(key(req), res); }
  async match(req) { return this.m.get(key(req)) || undefined; }
  async keys() { return [...this.m.keys()].map(u => ({ url: u })); }
  async add(req) {
    const res = await this.f(req);
    if (!res.ok) throw new Error('add failed ' + key(req));
    this.m.set(key(req), res);
  }
}
const key = r => new URL(typeof r === 'string' ? r : r.url, ORIGIN).href;

function makeCaches(f) {
  const boxes = new Map();
  return {
    boxes,
    async open(n) { if (!boxes.has(n)) boxes.set(n, new Map()); return new FakeCache(boxes.get(n), f); },
    async keys() { return [...boxes.keys()]; },
    async delete(n) { return boxes.delete(n); },
    async match(req) {
      for (const b of boxes.values()) { const h = b.get(key(req)); if (h) return h; }
      return undefined;
    }
  };
}

const res = (body, ok = true, type = 'basic') => ({
  ok, type, _body: body, clone() { return res(body, ok, type); }
});

function load(opts) {
  const listeners = {};
  const sandbox = {
    self: null, caches: opts.caches, fetch: opts.fetch,
    URL, Request: function (u, o) { return { url: new URL(u, ORIGIN).href, opts: o }; },
    Response: { error: () => res('ERR', false) },
    Promise, console
  };
  sandbox.self = {
    addEventListener: (t, f) => { (listeners[t] = listeners[t] || []).push(f); },
    location: { origin: ORIGIN },
    clients: { claim: async () => { sandbox.self._claimed = true; } },
    skipWaiting: () => { sandbox.self._skipped = true; },
    _claimed: false,
    _skipped: false
  };
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync('sw-20261224.js', 'utf8'), sandbox);
  return { listeners, sandbox };
}

function evt(extra) {
  const waits = [];
  return Object.assign({
    waitUntil: p => waits.push(p),
    respondWith: p => { evtOut.response = p; },
    _waits: waits
  }, extra);
}
let evtOut = {};

const req = (path, o = {}) => ({
  url: new URL(path, o.origin || ORIGIN).href,
  method: o.method || 'GET',
  mode: o.mode || 'no-cors',
  destination: o.destination || 'script',
  headers: { has: h => !!(o.range && h === 'range') }
});

let pass = 0, fail = 0;
function t(name, cond, info) {
  if (cond) { pass++; console.log('  ✓', name); }
  else { fail++; console.log('  ✗', name, info !== undefined ? JSON.stringify(info) : ''); }
}

(async () => {
  /* ═══ 1. install：預快取，其中一支故意 404 ═══ */
  console.log('\n1. 安裝（含一支抓不到的檔案）');
  {
    let tried = 0;
    const f = async r => { tried++; return key(r).includes('splat-core') ? res('404', false) : res('ok'); };
    const C = makeCaches(f);
    const { listeners, sandbox } = load({ caches: C, fetch: f });
    const e = evt(); listeners.install[0](e);
    /* 2026-12-25 加：少了 skipWaiting，新版會停在「等待中」，
       要所有分頁關掉才接手 —— 重新整理沒有用。
       下面 activate 的 clients.claim 救不了，因為 activate 還沒跑到。 */
    t('install 就呼叫 skipWaiting()，不用關掉所有分頁才換新版',
      sandbox.self._skipped);
    let threw = false;
    try { await Promise.all(e._waits); } catch (err) { threw = true; }
    t('install 不會因為單一檔案失敗就整個掛掉', !threw);
    const box = [...C.boxes.values()][0];
    t('抓得到的都進快取了（' + PRECACHE_N + ' 筆裡少掉 404 那一支）',
      box.size === PRECACHE_N - 1, box.size);
    t('每一筆都去抓過', tried === PRECACHE_N, tried);
    t('404 那支沒被存進去', ![...box.keys()].some(k => k.includes('splat-core')));
    t('外殼 /index.html 有進快取', [...box.keys()].some(k => k.endsWith('/index.html')));
  }

  /* ═══ 2. activate：砍舊留新 ═══ */
  console.log('\n2. 啟用（清舊快取）');
  {
    const C = makeCaches(async () => res('ok'));
    await C.open(CACHE_NAME);
    await C.open('xueba-20261201-9');      // 舊版，該砍
    await C.open('別人的快取');             // 不是我的，不該動
    const { listeners, sandbox } = load({ caches: C, fetch: async () => res('ok') });
    const e = evt(); listeners.activate[0](e); await Promise.all(e._waits);
    const left = await C.keys();
    t('舊版快取被砍掉', !left.includes('xueba-20261201-9'), left);
    t('現行快取留著', left.includes(CACHE_NAME), left);
    t('不是自己的快取沒去動它', left.includes('別人的快取'));
    t('有 clients.claim()，第一次裝好就生效', sandbox.self._claimed);
  }

  /* ═══ 3. 一般資源：先給快取、背景更新 ═══ */
  console.log('\n3. JS/CSS/圖片：先給快取，背景更新');
  {
    const C = makeCaches(async () => res('ok'));
    const box = (await C.open(CACHE_NAME)).m;
    box.set(ORIGIN + '/app/shell-20261223.js', res('舊的'));
    let hits = 0;
    const { listeners } = load({ caches: C, fetch: async () => { hits++; return res('新的'); } });
    evtOut = {}; const e = evt(); listeners.fetch[0](Object.assign(e, { request: req('/app/shell-20261223.js') }));
    const out = await evtOut.response;
    t('立刻回應快取裡的那一份（不等網路）', out._body === '舊的', out._body);
    await Promise.all(e._waits);
    t('背景真的去抓了新的', hits === 1, hits);
    t('快取被換成新的，下次開就是新版', box.get(ORIGIN + '/app/shell-20261223.js')._body === '新的');
  }
  {
    const C = makeCaches(async () => res('ok')); await C.open(CACHE_NAME);
    const { listeners } = load({ caches: C, fetch: async () => res('網路來的') });
    evtOut = {}; const e = evt(); listeners.fetch[0](Object.assign(e, { request: req('/新檔.js') }));
    const out = await evtOut.response;
    t('快取沒有的資源，走網路並存起來', out._body === '網路來的');
    t('存進快取了', (await C.match(req('/新檔.js')))._body === '網路來的');
  }
  {
    const C = makeCaches(async () => res('ok'));
    (await C.open(CACHE_NAME)).m.set(ORIGIN + '/a.js', res('快取版'));
    const { listeners } = load({ caches: C, fetch: async () => { throw new Error('offline'); } });
    evtOut = {}; const e = evt(); listeners.fetch[0](Object.assign(e, { request: req('/a.js') }));
    const out = await evtOut.response;
    t('離線時照樣給快取，背景失敗不影響畫面', out._body === '快取版');
    let threw = false;
    try { await Promise.all(e._waits); } catch (x) { threw = true; }
    t('背景那一趟失敗不會變成未處理的錯誤', !threw);
  }

  /* ═══ 4. HTML 文件：網路優先 ═══ */
  console.log('\n4. HTML 文件：網路優先');
  const doc = p => req(p, { mode: 'navigate', destination: 'document' });
  {
    const C = makeCaches(async () => res('ok'));
    (await C.open(CACHE_NAME)).m.set(ORIGIN + '/index.html', res('快取的外殼'));
    const { listeners } = load({ caches: C, fetch: async () => res('線上最新的') });
    evtOut = {}; const e = evt(); listeners.fetch[0](Object.assign(e, { request: doc('/index.html') }));
    const out = await evtOut.response;
    t('有網路時拿線上最新的，不給快取', out._body === '線上最新的', out._body);
  }
  {
    const C = makeCaches(async () => res('ok'));
    (await C.open(CACHE_NAME)).m.set(ORIGIN + '/index.html', res('快取的外殼'));
    const { listeners } = load({ caches: C, fetch: async () => { throw new Error('offline'); } });
    evtOut = {}; const e = evt(); listeners.fetch[0](Object.assign(e, { request: doc('/index.html') }));
    t('離線時用快取的外殼', (await evtOut.response)._body === '快取的外殼');
  }
  {
    const C = makeCaches(async () => res('ok'));
    (await C.open(CACHE_NAME)).m.set(ORIGIN + '/index.html', res('快取的外殼'));
    const { listeners } = load({ caches: C, fetch: async () => { throw new Error('offline'); } });
    evtOut = {}; const e = evt(); listeners.fetch[0](Object.assign(e, { request: doc('/沒看過的路徑') }));
    t('離線 + 沒快取過的路徑 → 退回外殼（hash 路由進得去）', (await evtOut.response)._body === '快取的外殼');
  }
  {
    const C = makeCaches(async () => res('ok'));
    (await C.open(CACHE_NAME)).m.set(ORIGIN + '/english-app/index.html', res('英文千詞營'));
    const { listeners } = load({ caches: C, fetch: async () => { throw new Error('offline'); } });
    evtOut = {}; const e = evt();
    listeners.fetch[0](Object.assign(e, { request: req('/english-app/index.html', { destination: 'document' }) }));
    t('內嵌的舊 app 離線時給它自己那一份，不會被換成外殼', (await evtOut.response)._body === '英文千詞營');
  }

  /* ═══ 5. 不該接手的請求 ═══ */
  console.log('\n5. 不該接手的請求');
  for (const [name, r] of [
    ['POST 不接手', req('/a.js', { method: 'POST' })],
    ['跨網域不接手', req('/a.js', { origin: 'https://other.test' })],
    ['range 請求不接手（影音用）', req('/a.js', { range: true })]
  ]) {
    const C = makeCaches(async () => res('ok'));
    const { listeners } = load({ caches: C, fetch: async () => res('x') });
    evtOut = {}; listeners.fetch[0](Object.assign(evt(), { request: r }));
    t(name, evtOut.response === undefined);
  }

  console.log('\n通過 ' + pass + ' 項，失敗 ' + fail + ' 項');
  process.exit(fail ? 1 : 0);
})();
