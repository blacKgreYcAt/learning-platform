/* 學霸星球 — 路由（2026-12-23）
 *
 * 整站改成單一 app 的第一塊。用 hash 路由（#/quest、#/app/schulte），
 * 理由很實際：
 *   1. Vercel 靜態站不用設 rewrite，重新整理不會 404。
 *   2. 瀏覽器的上一頁／下一頁本來就會動，不用自己做。
 *   3. 「加到主畫面」的 start_url 還是 /index.html，不受影響。
 *
 * 路由表長這樣：
 *   '/'                 首頁
 *   '/app/:id'          收編進來的子 app
 *   '/lesson/:subject'  引導式教學
 * :name 的那一段會當成參數傳給 handler。
 */
'use strict';

(function () {

  var routes = [];      // [{ parts, keys, handler }]
  var missing = null;   // 找不到路由時走這裡
  var started = false;
  var cur = null;       // 目前的路徑
  var prev = null;      // 上一個路徑，給「返回」用

  /* '/lesson/:subject' → { parts:['lesson',':subject'], keys:['subject'] } */
  function compile(pattern, handler) {
    var parts = String(pattern).replace(/^#?\/*/, '').replace(/\/+$/, '');
    parts = parts === '' ? [] : parts.split('/');
    return {
      parts: parts,
      keys: parts.filter(function (p) { return p.charAt(0) === ':'; })
                 .map(function (p) { return p.slice(1); }),
      handler: handler,
    };
  }

  /* hash 裡面還是可以帶查詢字串：#/lesson?subject=math。
     路由比對只看 '?' 之前的部分，後面那一段用 Router.query() 拿。 */
  function rawHash() { return (location.hash || '').replace(/^#/, ''); }

  function pathNow() {
    var h = rawHash().split('?')[0];
    /* 沒有 hash、或只有 '#'，都當成首頁。 */
    return h.replace(/^\/*/, '/').replace(/\/+$/, '') || '/';
  }

  function queryNow() {
    var q = rawHash().split('?').slice(1).join('?');
    var out = {};
    if (!q) return out;
    q.split('&').forEach(function (pair) {
      if (!pair) return;
      var i = pair.indexOf('=');
      var k = i < 0 ? pair : pair.slice(0, i);
      var v = i < 0 ? '' : pair.slice(i + 1);
      try { out[decodeURIComponent(k)] = decodeURIComponent(v); }
      catch (e) { out[k] = v; }
    });
    return out;
  }

  /* 把 query 物件接回字串，給 embed 的網址用。 */
  function queryString(obj) {
    var parts = [];
    Object.keys(obj || {}).forEach(function (k) {
      parts.push(encodeURIComponent(k) + '=' + encodeURIComponent(obj[k]));
    });
    return parts.join('&');
  }

  function match(path) {
    var got = path.replace(/^\/+/, '');
    got = got === '' ? [] : got.split('/');
    for (var i = 0; i < routes.length; i++) {
      var r = routes[i];
      if (r.parts.length !== got.length) continue;
      var params = {}, ok = true;
      for (var j = 0; j < r.parts.length; j++) {
        var want = r.parts[j];
        if (want.charAt(0) === ':') params[want.slice(1)] = decodeURIComponent(got[j]);
        else if (want !== got[j]) { ok = false; break; }
      }
      if (ok) return { route: r, params: params };
    }
    return null;
  }

  function dispatch() {
    var path = pathNow();
    var hit = match(path);
    if (!hit) {
      if (missing) missing(path);
      return;
    }
    /* 跳到同一頁不算移動，否則「返回」會回到自己。 */
    if (path !== cur) { prev = cur; cur = path; }
    hit.route.handler(hit.params, { path: path, from: prev, query: queryNow() });
  }

  window.Router = {

    on: function (pattern, handler) {
      routes.push(compile(pattern, handler));
      return this;
    },

    notFound: function (handler) { missing = handler; return this; },

    /* go('/app/schulte')。跟目前同一頁就不重畫，
       否則點兩次同一張卡片會閃一下。 */
    go: function (path, replace) {
      var want = '#' + (String(path).charAt(0) === '/' ? path : '/' + path);
      /* 連 query 一起比：#/lesson?subject=math 跟 #/lesson?subject=social
         路徑相同、內容不同，不能當成同一頁而不重畫。 */
      if (location.hash === want) return;
      if (replace) location.replace(want);
      else location.hash = want;
    },

    path: pathNow,

    query: queryNow,

    queryString: queryString,

    /* 回上一個去過的路徑；沒有就回首頁。
       用自己記的而不是 history.back()，因為使用者可能是從別的網站
       直接跳進某一個 app，按上一頁會離開整個網站。 */
    back: function () { this.go(prev || '/'); },

    previous: function () { return prev; },

    start: function () {
      if (started) return;
      started = true;
      window.addEventListener('hashchange', dispatch);
      dispatch();
    },
  };

})();
