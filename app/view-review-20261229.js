/* 學霸星球 — 複習路線（原生，2026-12-29）
 *
 *   #/review        只有一條就直接開，有多條才列清單
 *   #/review/<id>   走那一條
 *
 * 為什麼要有這個畫面：
 * 同一個單元的東西散在五個地方（引導式教學、題庫、因果鏈、篇章排序、
 * 時光排排看）。平常那樣分是對的，一次只做一件事。但考前要的是順序 ——
 * 先想通因果、再把時間排對、最後才寫題目。沒有順序，最常發生的事是
 * 一坐下來就寫六十題，寫完只知道哪裡不會，不知道為什麼不會。
 *
 * 這裡不新增任何教材，只做兩件事：排順序，顯示進度。
 *
 * 進度是「讀」出來的，不是另外記一份 ——
 * 每一項都去讀那個元件本來就在寫的 localStorage：
 *     因果鏈    chain-20261224      { <id>: {done} }
 *     篇章排序  order-20261225      { <id>: {done} }
 *     引導式教學 g5-progress-<id>-done === '1'
 *     題庫      quest-20261105      .best['<bank>/<unit>/<lesson>']
 *     時光排排看 timeline-20261229   .stamps 含那一關
 * 所以他平常玩過的就已經算完成，不會為了複習被要求再做一次。
 * 代價是這些鍵名一旦改掉，這裡要跟著改 —— 寫在上面就是為了那一天。
 *
 * 關卡不上鎖。考前把孩子擋在第 2 關外面，他只會把網頁關掉；
 * 順序是建議，不是柵欄。
 *
 * 唯一自己存的是最後那段「你講得出來嗎」的打勾（review-20261229）。
 * 那是他對自己的回答，沒有別的地方會記。
 *
 * 樣式用 .rv- 前綴，全域載入，不走 Shell.useStyles()。
 */
'use strict';

(function () {

  var KEY = 'review-20261229';

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function readJSON(k) {
    try { return JSON.parse(localStorage.getItem(k)) || {}; }
    catch (e) { return {}; }
  }

  /* 自己的存檔：{ <routeId>: { told: [索引] } } */
  function readMine() { return readJSON(KEY); }
  function saveMine(all) {
    try { localStorage.setItem(KEY, JSON.stringify(all)); } catch (e) {}
  }

  /* ── 一個項目做完了沒 ──
     讀的是別人的存檔，所以每一種都要分開問。
     拿不到就當成沒做 —— 寧可顯示「還沒」，不要謊報完成。 */
  function isDone(it) {
    try {
      if (it.kind === 'chain')  { var c = readJSON('chain-20261224')[it.id]; return !!(c && c.done); }
      if (it.kind === 'order')  { var o = readJSON('order-20261225')[it.id]; return !!(o && o.done); }
      if (it.kind === 'lesson') { return localStorage.getItem('g5-progress-' + it.id + '-done') === '1'; }
      if (it.kind === 'quest')  {
        var db = readJSON('quest-20261105');
        var best = db.best || {};
        return !!best[it.bank + '/' + it.unit + '/' + it.lesson];
      }
      if (it.kind === 'timeline') {
        var g = readJSON('timeline-20261229');
        return !!(g && Array.isArray(g.stamps) && g.stamps.indexOf(it.level) >= 0);
      }
    } catch (e) {}
    return false;
  }

  /* 點下去要去哪裡。
     題庫和時光排排看沒有深連結可以直接跳到某一課／某一關，
     所以只能帶到站口，再用 where 告訴他進去之後點哪裡。
     （要修的話得動 quest 的路由，那是另一件事，不在考前做。） */
  function hrefOf(it, route) {
    if (it.kind === 'chain')    return '#/chain/' + it.id;
    if (it.kind === 'order')    return '#/order/' + it.id;
    if (it.kind === 'lesson')   return '#/lesson/' + route.subjectKey + '/' + it.id;
    if (it.kind === 'timeline') return '#/timeline';
    if (it.kind === 'quest')    return '#/quest';
    return '#/';
  }

  function whereOf(it, route) {
    if (it.kind === 'quest') {
      return '進去之後：' + route.subject + ' → 單元 ' + it.unit + ' → ' + it.title;
    }
    if (it.kind === 'timeline') {
      return '進去之後：選第 ' + (it.level + 1) + ' 關';
    }
    return '';
  }

  var KIND_NAME = {
    chain: '因果鏈', order: '篇章排序', lesson: '引導式教學',
    quest: '題庫', timeline: '時光排排看',
  };

  /* ── 一個項目一張卡 ── */
  function itemCard(it, route) {
    var done = isDone(it);
    var a = el('a', 'rv-item' + (done ? ' is-done' : ''));
    a.href = hrefOf(it, route);

    var mark = el('span', 'rv-mark');
    mark.textContent = done ? '✓' : '';
    mark.setAttribute('aria-hidden', 'true');
    a.append(mark);

    var body = el('div', 'rv-item-body');
    var top = el('div', 'rv-item-top');
    top.append(el('span', 'rv-kind', KIND_NAME[it.kind] || ''));
    if (it.unit) top.append(el('span', 'rv-unit', '單元 ' + it.unit));
    body.append(top);
    body.append(el('div', 'rv-item-name', it.title));
    if (it.note) body.append(el('div', 'rv-item-note', it.note));
    var w = whereOf(it, route);
    if (w) body.append(el('div', 'rv-item-where', w));
    a.append(body);

    /* 螢幕報讀要聽得出做完沒有，不能只靠一個打勾符號 */
    a.setAttribute('aria-label',
      (KIND_NAME[it.kind] || '') + '　' + it.title + (done ? '　已完成' : '　還沒做'));
    return a;
  }

  /* ── 一關一段 ── */
  function stageBlock(st, idx, route) {
    var sec = el('section', 'rv-stage');
    var dones = st.items.filter(function (i) { return isDone(i); }).length;
    if (dones === st.items.length) sec.classList.add('is-clear');

    var h = el('h2', 'rv-stage-name');
    h.append(el('span', 'rv-stage-text', st.name));
    h.append(el('span', 'rv-stage-count', dones + '／' + st.items.length));
    sec.append(h);

    sec.append(el('p', 'rv-stage-why', st.why));

    var list = el('div', 'rv-items');
    st.items.forEach(function (it) { list.append(itemCard(it, route)); });
    sec.append(list);
    return sec;
  }

  /* ── 最後那段：你講得出來嗎 ──
     這一段沒有答案可以看。考卷對幾題不是標準，
     能不能自己把為什麼講出來才是。 */
  function tellBlock(route) {
    var mine = readMine();
    var rec = mine[route.id] || { told: [] };

    var sec = el('section', 'rv-tell');
    sec.append(el('h2', 'rv-tell-name', '最後一關　你講得出來嗎'));
    sec.append(el('p', 'rv-tell-intro', route.tell.intro));

    var count = el('p', 'rv-tell-count');
    var list = el('div', 'rv-asks');

    function paint() {
      count.textContent = '講得出來　' + rec.told.length + '／' + route.tell.asks.length;
      sec.classList.toggle('is-clear', rec.told.length === route.tell.asks.length);
    }

    route.tell.asks.forEach(function (ask, i) {
      var on = rec.told.indexOf(i) >= 0;
      var b = el('button', 'rv-ask' + (on ? ' is-on' : ''));
      b.type = 'button';
      b.setAttribute('aria-pressed', on ? 'true' : 'false');

      var box = el('span', 'rv-box', on ? '✓' : '');
      box.setAttribute('aria-hidden', 'true');
      b.append(box);

      var body = el('div', 'rv-ask-body');
      body.append(el('div', 'rv-ask-q', ask.q));
      body.append(el('div', 'rv-ask-back', '卡住的話回　' + ask.back));
      b.append(body);

      b.addEventListener('click', function () {
        var at = rec.told.indexOf(i);
        if (at >= 0) rec.told.splice(at, 1); else rec.told.push(i);
        var all = readMine();
        all[route.id] = rec;
        saveMine(all);
        b.classList.toggle('is-on', at < 0);
        b.setAttribute('aria-pressed', at < 0 ? 'true' : 'false');
        box.textContent = at < 0 ? '✓' : '';
        paint();
      });
      list.append(b);
    });

    sec.append(count);
    sec.append(list);
    sec.append(el('p', 'rv-tell-hint', route.tell.hint));
    paint();
    return sec;
  }

  /* ── 整條路線 ── */
  function renderRoute(route) {
    var wrap = el('div', 'rv');

    var head = el('header', 'rv-head');
    head.append(el('h1', 'rv-title', route.title));
    head.append(el('p', 'rv-sub', route.unitName + '　' + route.subject));
    head.append(el('p', 'rv-intro', route.intro));

    var why = el('p', 'rv-why');
    why.append(el('span', 'rv-why-tag', '為什麼是這個順序'));
    why.append(document.createTextNode(route.why));
    head.append(why);

    /* 總進度。題目寫幾題不算，這裡算的是「走過幾關」 */
    var all = [];
    route.stages.forEach(function (s) { all = all.concat(s.items); });
    var dones = all.filter(isDone).length;
    var bar = el('div', 'rv-bar');
    bar.setAttribute('role', 'img');
    bar.setAttribute('aria-label', '進度 ' + dones + '／' + all.length);
    var fill = el('span', 'rv-bar-fill');
    fill.style.width = (all.length ? Math.round(dones / all.length * 100) : 0) + '%';
    bar.append(fill);
    head.append(bar);
    head.append(el('p', 'rv-bar-text', dones + '／' + all.length + ' 項走過了'));
    wrap.append(head);

    route.stages.forEach(function (st, i) { wrap.append(stageBlock(st, i, route)); });
    if (route.tell) wrap.append(tellBlock(route));

    var foot = el('p', 'rv-foot',
      '走過的進度是從你平常玩的紀錄讀出來的 —— 以前玩過的就已經算了。');
    wrap.append(foot);
    return wrap;
  }

  /* ── 多條路線時的清單 ── */
  function renderList(routes) {
    var wrap = el('div', 'rv');
    wrap.append(el('h1', 'rv-title', '複習路線'));
    wrap.append(el('p', 'rv-intro', '考前照順序走，不用自己在書架上東翻西找。'));
    var list = el('div', 'rv-items');
    routes.forEach(function (r) {
      var a = el('a', 'rv-item');
      a.href = '#/review/' + r.id;
      a.append(el('span', 'rv-mark', ''));
      var body = el('div', 'rv-item-body');
      body.append(el('div', 'rv-item-name', r.title));
      body.append(el('div', 'rv-item-note', r.unitName + '　' + r.subject));
      a.append(body);
      list.append(a);
    });
    wrap.append(list);
    return wrap;
  }

  /* 只拿目前年級／學期的。設定讀不到就全部顯示 ——
     寧可多給，也不要讓畫面變成空的。 */
  function pool() {
    var all = window.REVIEW_ROUTES || [];
    var s = null;
    try { s = window.StudySetup && window.StudySetup.resolve(); } catch (e) {}
    if (!s) return all;
    var term = window.StudySetup.termCh ? window.StudySetup.termCh(s.term) : null;
    var hit = all.filter(function (r) {
      return r.grade === s.grade && (!term || r.term === term);
    });
    return hit.length ? hit : all;
  }

  function enter(params) {
    var id = params && params.id;
    var rs = pool();
    var route = id ? (window.REVIEW_ROUTES || []).filter(function (r) { return r.id === id; })[0]
      : (rs.length === 1 ? rs[0] : null);

    if (id && !route) {
      var miss = el('div', 'rv');
      miss.append(el('p', 'rv-intro', '找不到這條複習路線。'));
      window.Shell.show({ title: '複習路線', styles: '', node: miss });
      return;
    }

    window.Shell.show({
      title: route ? route.title : '複習路線',
      styles: '',
      node: route ? renderRoute(route) : renderList(rs),
    });
  }

  window.Views.review = enter;

})();
