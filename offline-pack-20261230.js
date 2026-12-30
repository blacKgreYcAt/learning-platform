/* 離線資料包：自己點、自己抓（2026-12-30）
 *
 * 為什麼不直接塞進 service worker 的 PRECACHE
 * ============================================
 * PRECACHE 用的是 `cache.addAll()`，全有全無 —— 其中任何一個檔案抓不到，
 * 整個 service worker 就裝不起來，結果是從「核心能離線」變成「完全沒有離線」。
 * 那八個 iframe 內嵌的舊 app 加上心智圖的圖片有 7 MB，而且是附屬內容；
 * 為了它們賭掉核心的離線能力，不划算。
 *
 * 所以改成按鈕：一個一個抓，某一個失敗就跳過它記下來，其他照抓。
 * 失敗的最壞情況是「那一個東西離線時打不開」，而不是「全部都打不開」。
 *
 * ── 為什麼改版之後要重抓 ─────────────────────────────────
 * 離線包存在自己的快取（offline-pack-<版本>），不跟著 service worker 的
 * 快取一起被清。但是 `caches.match()` 會把所有快取一起找，
 * 所以如果留著舊版的離線包，它可能會蓋過更新過的內容 ——
 * 孩子讀到的是舊教材，而且畫面上沒有任何地方會說。
 *
 * 寧可叫他重抓一次 7 MB，也不要讓這種事發生。所以 service worker 在
 * activate 的時候會把版本對不上的離線包一起刪掉，這一頁就會顯示「要重抓」。
 *
 * ── 核心本來就能離線 ─────────────────────────────────────
 * 要講清楚免得誤會：殼、四科的引導式教學和題庫、因果鏈、排序、
 * 時光排排看、複習路線、家長檢視，這些都在 PRECACHE 裡，裝好就能離線用。
 * 這個包是「額外的那些」。
 */
(function () {
  'use strict';

  var CONCURRENCY = 6;    /* 同時抓幾個。手機上開太多反而慢，而且容易逾時 */

  function pack() { return window.OFFLINE_PACK || null; }
  function cacheName() { var p = pack(); return p ? 'offline-pack-' + p.version : null; }

  function mb(n) { return (n / 1048576).toFixed(1) + ' MB'; }

  /* ────────────────────────────────────────────────────────────
     狀態
     ──────────────────────────────────────────────────────────── */

  /**
   * 回傳 { 狀態, 有幾個, 共幾個 }
   *   none     沒抓過
   *   partial  抓了一部分（上次中途關掉，或有幾個失敗）
   *   ready    齊了
   *   unsupported  這個瀏覽器沒有 Cache API
   */
  function status() {
    var p = pack();
    if (!p) return Promise.resolve({ 狀態: 'unsupported', 有幾個: 0, 共幾個: 0 });
    if (!('caches' in window)) {
      return Promise.resolve({ 狀態: 'unsupported', 有幾個: 0, 共幾個: p.files.length });
    }
    /* 先問有沒有，不要直接 open —— caches.open() 查不到就會「建一個空的」，
       等於每個只是打開首頁、從來沒按下載的人，裝置上都多一個空快取。 */
    return caches.has(cacheName()).then(function (yes) {
      return yes ? caches.open(cacheName()).then(function (c) { return c.keys(); }) : [];
    }).then(function (keys) {
      var n = keys.length, total = p.files.length;
      return {
        狀態: n === 0 ? 'none' : (n >= total ? 'ready' : 'partial'),
        有幾個: n, 共幾個: total,
      };
    }).catch(function () {
      return { 狀態: 'unsupported', 有幾個: 0, 共幾個: p.files.length };
    });
  }

  /* ────────────────────────────────────────────────────────────
     抓
     ──────────────────────────────────────────────────────────── */

  /**
   * onStep(已完成, 總數, 失敗數) 每抓完一個叫一次。
   * 回傳 { 成功, 失敗, 失敗清單 }。
   */
  function download(onStep) {
    var p = pack();
    if (!p || !('caches' in window)) {
      return Promise.reject(new Error('這個瀏覽器不支援離線儲存'));
    }
    return caches.open(cacheName()).then(function (cache) {
      return cache.keys().then(function (have) {
        var had = {};
        have.forEach(function (r) {
          try { had[new URL(r.url).pathname] = 1; } catch (e) {}
        });
        /* 已經在裡面的就跳過 —— 中途關掉之後再點，可以接著抓 */
        var todo = p.files.filter(function (f) { return !had[f]; });

        var done = p.files.length - todo.length;
        var failed = [];
        var i = 0;

        function one() {
          if (i >= todo.length) return Promise.resolve();
          var url = todo[i++];
          /* 一定要繞過 http 快取，不然可能把瀏覽器裡的舊副本存進來 */
          return fetch(url, { cache: 'reload' }).then(function (res) {
            if (!res || !res.ok) throw new Error(String(res && res.status));
            return cache.put(url, res);
          }).catch(function () {
            failed.push(url);
          }).then(function () {
            done++;
            if (onStep) { try { onStep(done, p.files.length, failed.length); } catch (e) {} }
            return one();
          });
        }

        var runners = [];
        for (var k = 0; k < Math.min(CONCURRENCY, Math.max(todo.length, 1)); k++) runners.push(one());
        return Promise.all(runners).then(function () {
          return { 成功: p.files.length - failed.length, 失敗: failed.length, 失敗清單: failed };
        });
      });
    });
  }

  function remove() {
    if (!('caches' in window)) return Promise.resolve(false);
    return caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) {
        return k.indexOf('offline-pack-') === 0;
      }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return true; });
  }

  /* ────────────────────────────────────────────────────────────
     畫面
     ──────────────────────────────────────────────────────────── */

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  /** 回傳一塊可以直接放進頁面的區塊。沒有資料就回 null。 */
  function node() {
    var p = pack();
    if (!p) return null;

    var root = el('section', 'op');
    var head = el('div', 'op-head');
    head.append(el('h2', null, '離線資料包'),
      el('small', null, '出門前抓起來，沒網路也能用'));

    var body = el('div', 'op-body');
    var line = el('p', 'op-line');
    var bar = el('div', 'op-bar');
    var fill = el('div', 'op-fill');
    bar.append(fill);
    var btn = el('button', 'op-btn');
    var sub = el('p', 'op-sub');
    var del = el('button', 'op-del', '刪掉已下載的');

    body.append(line, bar, btn, sub, del);
    root.append(head, body);

    var busy = false;

    function setBar(n, total) {
      var pctN = total ? Math.round(n / total * 100) : 0;
      fill.style.width = pctN + '%';
      bar.hidden = !busy && pctN === 0;
    }

    function paint() {
      return status().then(function (s) {
        del.hidden = s.狀態 !== 'ready' && s.狀態 !== 'partial';
        btn.disabled = busy || s.狀態 === 'unsupported';

        if (s.狀態 === 'unsupported') {
          line.textContent = '這個瀏覽器不支援離線儲存。';
          sub.textContent = '用 Safari 或 Chrome 打開，並且把網站加到主畫面。';
          btn.hidden = true; bar.hidden = true; return s;
        }
        btn.hidden = false;

        if (s.狀態 === 'ready') {
          line.textContent = '已經下載好了（' + s.共幾個 + ' 個檔案・' + mb(p.bytes) + '）。';
          sub.textContent = '內嵌的舊 app 和心智圖的圖片現在離線也打得開。'
            + '網站改版之後這一包會自動清掉，到時候再抓一次就好。';
          btn.textContent = '重新下載';
        } else if (s.狀態 === 'partial') {
          line.textContent = '抓到一半（' + s.有幾個 + ' / ' + s.共幾個 + '）。';
          sub.textContent = '再點一次會接著抓，已經抓好的不會重抓。';
          btn.textContent = '繼續下載';
        } else {
          line.textContent = '還沒下載（' + s.共幾個 + ' 個檔案・' + mb(p.bytes) + '）。';
          sub.textContent = '核心內容（四科的教學、題庫、因果鏈、複習路線）'
            + '本來就能離線用，不用等這一包。這裡面是八個內嵌的舊 app 和心智圖的圖片。';
          btn.textContent = '下載（' + mb(p.bytes) + '）';
        }
        setBar(s.有幾個, s.共幾個);
        return s;
      });
    }

    btn.addEventListener('click', function () {
      if (busy) return;
      busy = true;
      btn.disabled = true;
      del.hidden = true;
      bar.hidden = false;
      line.textContent = '下載中…';
      sub.textContent = '可以離開這一頁，但是不要關掉瀏覽器。';

      /* 已經抓齊的時候按鈕寫「重新下載」—— download() 會跳過已經有的檔，
         所以如果不先清掉，按下去什麼事都不會發生，標籤就是在說謊。
         真的重抓才對得起那四個字。「繼續下載」則是要保留已經抓到的。 */
      var first = status().then(function (s) {
        return s.狀態 === 'ready' ? remove() : null;
      });

      first.then(function () {
        return download(function (done, total, failed) {
          line.textContent = '下載中… ' + done + ' / ' + total
            + (failed ? '（' + failed + ' 個失敗，會跳過）' : '');
          setBar(done, total);
        });
      }).then(function (r) {
        busy = false;
        return paint().then(function () {
          if (r.失敗) {
            sub.textContent = '有 ' + r.失敗 + ' 個檔案沒抓到（可能是網路斷了）。'
              + '其他的都好了，再點一次會補抓那幾個。';
          }
        });
      }).catch(function (e) {
        busy = false;
        line.textContent = '下載失敗。';
        sub.textContent = String(e && e.message || e);
        btn.disabled = false;
      });
    });

    del.addEventListener('click', function () {
      if (busy) return;
      if (!confirm('刪掉已經下載的離線資料包？核心內容不受影響，還是可以離線用。')) return;
      remove().then(paint);
    });

    paint();
    return root;
  }

  window.OfflinePack = {
    status: status,
    download: download,
    remove: remove,
    node: node,
    cacheName: cacheName,
  };
})();
