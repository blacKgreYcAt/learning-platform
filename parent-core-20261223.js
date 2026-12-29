/* 家長檢視主程式（2026-12-23 從 parent-20261110.html 抽出）
 *
 * 內容跟原本的 inline script 一樣，只包成 window.PARENT_INIT()，
 * 殼把 #report 放進 DOM 之後才叫。它認的就是 #report 這一個 id。
 *
 * 資料來源（練習紀錄、十支題庫、八支教材）殼裡本來就全都載了
 * —— 闖關站和引導式教學原生化的時候加的，所以這裡不用再載一次。
 * 順帶一個差別：殼裡還會載 math-5a-merge-20261223.js，所以五上數學
 * 看到的是合併後的 13 個單元，跟教學頁一致；單獨開這一頁是 10 個。
 */
'use strict';

window.PARENT_INIT = function () {

  var root = document.getElementById('report');
  var BANKS = window.QUEST_BANKS || {};
  var PACKS = window.LESSON_PACKS || [];

  /* ── 讀資料。每一種都可能不存在（新裝置、無痕視窗），所以全部包起來。 ── */
  function read(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (e) { return fallback; }
  }
  var DB = read('quest-20261105', {}) || {};
  DB.best = DB.best || {};
  DB.wrong = DB.wrong || [];
  DB.review = DB.review || {};
  var tutorLog = read('g5-tutor-log', []) || [];
  /* 練習紀錄是 11/10 才加的，以前的練習都沒有留下來，
     所以這一段在舊裝置上會是空的 —— 頁面裡會說明。 */
  var plog = (window.QUEST_LOG && window.QUEST_LOG.read) ? window.QUEST_LOG.read() : [];

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pct(a, b) { return b ? Math.round(a / b * 100) : 0; }

  function ago(ts) {
    if (!ts) return null;
    var d = Math.floor((Date.now() - ts) / 86400000);
    if (d <= 0) return '今天';
    if (d === 1) return '昨天';
    if (d < 7) return d + ' 天前';
    if (d < 30) return Math.round(d / 7) + ' 週前';
    return Math.round(d / 30) + ' 個月前';
  }

  /* 星際數學探險那十個單元的名字。
     它們的課程內容寫死在 math-science-app 自己的檔案裡，
     為了一個名字去載十支 unit 檔不划算，所以在這裡放一張對照表。
     （lesson/ 底下的新單元不用，那些從 LESSON_PACKS 直接讀得到。） */
  var MATH_UNIT_NAMES = {
    'g5-u01-linechart': '折線圖',
    'g5-u02-factors': '倍數與因數',
    'g5-u03-plane': '角、三角形與四邊形',
    'g5-u04-common': '公因數與公倍數',
    'g5-u05-solids': '立體形體',
    'g5-u06-operations': '四則運算',
    'g5-u07-fractions': '分數的加減',
    'g5-u08-area': '面積',
    'g5-u09-multiply': '小數的乘法',
    'g5-u10-sector': '扇形',
  };

  /* ── 把題庫攤平：成績的代號 -> 這是哪一科哪一課 ── */
  function bankId(b) {
    return b.subjectKey + '-' + b.grade + (b.term === '上' ? 'a' : 'b') + '-' + b.version;
  }
  var LESSONS = [];           // {key, subject, grade, term, unit, lesson, total}
  var QMAP = {};              // 題目文字 -> {subject, where}
  Object.keys(BANKS).forEach(function (k) {
    var b = BANKS[k];
    b.units.forEach(function (u) {
      u.lessons.forEach(function (l, i) {
        LESSONS.push({
          key: bankId(b) + '/' + u.no + '/' + i,
          subject: b.subject, grade: b.grade, term: b.term,
          unit: u.name, lesson: l.name, total: l.quiz.length,
        });
        l.quiz.forEach(function (q) {
          if (!QMAP[q.q]) {
            QMAP[q.q] = {
              subject: b.subject,
              where: b.subject + '・' + u.name + '・' + l.name,
            };
          }
        });
      });
    });
  });

  var html = '';

  /* 舒爾特方格的成績是它自己存的（schulte_<難度>_best / _completed），
     要在「沒有任何資料」之前就算出來 —— 不然只玩過舒爾特的話，
     這一頁會說「還沒有紀錄」，可是其實是有的。 */
  var SCH = [
    { k: 'easy',        name: '入門級', spec: '3 × 3',          target: 20 },
    { k: 'medium',      name: '標準級', spec: '5 × 5',          target: 35 },
    { k: 'hard',        name: '進階級', spec: '7 × 7',          target: 60 },
    { k: 'distraction', name: '干擾級', spec: '5 × 5 + 字母干擾', target: 25 }
  ];
  function lsNum(key) {
    var v = parseInt(localStorage.getItem(key), 10);
    return isNaN(v) ? null : v;
  }
  var schRows = SCH.map(function (d) {
    return {
      d: d,
      best: lsNum('schulte_' + d.k + '_best'),
      done: lsNum('schulte_' + d.k + '_completed') || 0
    };
  });
  var schAny = schRows.filter(function (r) { return r.best !== null || r.done; });

  /* 因果鏈：自己存自己的最佳成績（chain-20261224），跟舒爾特一樣，
     所以也要在 anyData 之前算好 —— 不然只玩過因果鏈的孩子會看到
     「這台裝置上還沒有紀錄」。 */
  var chainSaved = {};
  try { chainSaved = JSON.parse(localStorage.getItem('chain-20261224')) || {}; } catch (e) {}
  var chainDefs = (window.CHAINS || []);
  var chainRows = chainDefs.map(function (c) {
    var rec = chainSaved[c.id] || null;
    /* 滿分 = 每一步加最後收攏題，連擊都沒斷。跟遊戲裡算法一致。 */
    var max = 0, n = c.steps.length + 1;
    for (var i = 0; i < n; i++) max += Math.round(100 * Math.min(1 + 0.5 * i, 3));
    return { c: c, rec: rec, max: max };
  }).filter(function (r) { return r.rec && r.rec.plays; });

  /* 篇章排序：也是自己存自己的（order-20261225）。同樣要在 anyData
     之前算好 —— 這是第三次踩同一個坑了（舒爾特、因果鏈、篇章排序）：
     只要是不走 QUEST_LOG 的自存資料，就得記得加進 anyData。 */
  var ordSaved = {};
  try { ordSaved = JSON.parse(localStorage.getItem('order-20261225')) || {}; } catch (e) {}
  var ordDefs = (window.ORDER_SETS || []);
  var ordRows = ordDefs.map(function (o) {
    return { o: o, rec: ordSaved[o.id] || null, max: o.sentences.length * 100 };
  }).filter(function (r) { return r.rec && r.rec.plays; });

  /* ═══════════ 沒有任何資料 ═══════════ */
  var anyData = Object.keys(DB.best).length || DB.wrong.length ||
                tutorLog.length || plog.length || schAny.length ||
                chainRows.length || ordRows.length;
  if (!anyData) {
    root.innerHTML =
      '<section class="card"><h2>這台裝置上還沒有紀錄</h2>' +
      '<p class="pt-warn">紀錄是跟<b>裝置加瀏覽器</b>綁在一起的，不會同步。<br>' +
      '如果他都用 iPad 練，就要在 iPad 上打開這一頁才看得到。' +
      '在這台電腦上看永遠會是空的。</p></section>';
    return;
  }

  /* ═══════════ 一、總覽 ═══════════ */
  var doneLessons = 0, sumScore = 0, sumTotal = 0, weak = [];
  LESSONS.forEach(function (L) {
    var b = DB.best[L.key];
    if (!b) return;
    doneLessons++;
    sumScore += b.score; sumTotal += b.total;
    if (pct(b.score, b.total) < 60) weak.push({ L: L, b: b });
  });

  var reviewKeys = Object.keys(DB.review);
  var dueNow = 0, graduated = 0, boxes = [0, 0, 0, 0, 0];
  reviewKeys.forEach(function (q) {
    var r = DB.review[q];
    if (r.done) { graduated++; return; }
    boxes[Math.min(r.box, 5) - 1]++;
    if (r.due <= Date.now()) dueNow++;
  });

  var lastAt = 0;
  DB.wrong.forEach(function (w) { if (w.at > lastAt) lastAt = w.at; });
  tutorLog.forEach(function (e) { if (e.t > lastAt) lastAt = e.t; });
  plog.forEach(function (e) { if (e.t > lastAt) lastAt = e.t; });

  var rate = pct(sumScore, sumTotal);
  html += '<section class="card"><h2>總覽</h2>' +
    '<div class="pt-cards">' +
    '<div class="pt-card"><b>' + doneLessons + '</b><span>練過的課數</span></div>' +
    /* 一篇成績都沒有的時候别寫 0%，
       那讀起來像「全部答錯」，實際上是「還沒練」。 */
    '<div class="pt-card ' + (!sumTotal ? '' : rate >= 80 ? 'good' : rate >= 60 ? 'warn' : '') + '">' +
      '<b>' + (sumTotal ? rate + '%' : '—') + '</b><span>整體正確率</span></div>' +
    '<div class="pt-card"><b>' + DB.wrong.length + '</b><span>錯題本</span></div>' +
    '<div class="pt-card ' + (dueNow ? 'warn' : '') + '"><b>' + dueNow + '</b><span>今天該複習</span></div>' +
    '</div>' +
    '<p class="pt-note">最後一次練習：<b>' + (ago(lastAt) || '沒有紀錄') + '</b>。' +
    (sumTotal
      ? '（正確率算的是每一課的「最佳成績」，所以會偏高一點 —— ' +
        '要看真正不熟的地方，往下看「最需要注意的題目」。）'
      : '（課程闖關站那邊還沒有任何成績，所以正確率是空的。）') + '</p>' +
    '</section>';

  /* ═══════════ 一點五、最近兩週練了多少 ═══════════ */
  var DAYS = 14;
  function dayStart(ts) { var d = new Date(ts); d.setHours(0, 0, 0, 0); return d.getTime(); }
  var today0 = dayStart(Date.now());
  var bars = [];
  for (var di = DAYS - 1; di >= 0; di--) {
    var d0 = today0 - di * 86400000;
    bars.push({ d0: d0, n: 0, sec: 0, steps: 0, runs: 0 });
  }
  var recent = plog.filter(function (e) { return e.t >= today0 - (DAYS - 1) * 86400000; });
  recent.forEach(function (e) {
    var b = bars[Math.floor((dayStart(e.t) - bars[0].d0) / 86400000)];
    if (!b) return;
    b.n += e.n || 0; b.sec += e.sec || 0; b.steps += e.steps || 0; b.runs++;
  });
  var activeDays = bars.filter(function (b) { return b.runs; }).length;
  var totQ = bars.reduce(function (a, b) { return a + b.n; }, 0);
  var totSec = bars.reduce(function (a, b) { return a + b.sec; }, 0);
  bars.forEach(function (b) { b.min = Math.round(b.sec / 60); });
  var peak = Math.max.apply(null, bars.map(function (b) { return b.min; }).concat([1]));
  var totSteps = bars.reduce(function (a, b) { return a + b.steps; }, 0);

  function mins(sec) {
    if (!sec) return '—';
    /* 不到一分鐘寫「0 分」很蕙，而且跟「—」（沒紀錄）意思不一樣。 */
    if (sec < 60) return '不到 1 分';
    var m = Math.round(sec / 60);
    if (m < 60) return m + ' 分';
    return Math.floor(m / 60) + ' 小時 ' + (m % 60) + ' 分';
  }
  var WD = ['日', '一', '二', '三', '四', '五', '六'];

  html += '<section class="card"><h2>最近兩週練了多少</h2>';
  if (!plog.length) {
    html += '<p class="pt-empty">練習紀錄是 2026-11-10 才加上去的，' +
      '在那之前練的都沒有留下來。<br>' +
      '之後每練完一次（闖關、月考測驗卷、錯題複習、引導式教學、' +
      '舒爾特方格、因果鏈、篇章排序都算）會自動記一筆，' +
      '這一段就會長出來。</p>';
  } else {
    html += '<div class="pt-cards">' +
      '<div class="pt-card ' + (activeDays >= 7 ? 'good' : activeDays >= 3 ? 'warn' : '') + '">' +
        '<b>' + activeDays + '</b><span>有練的天數 / 14</span></div>' +
      '<div class="pt-card"><b>' + totQ + '</b><span>兩週內做的題數</span></div>' +
      /* 「1 小時 39 分」比兩邊的純數字長很多，
         用原尺寸在手機上會折行，把那張卡擐高。 */
      '<div class="pt-card"><b class="sm">' + mins(totSec) + '</b>' +
        '<span>兩週內花的時間</span></div>' +
      (totSteps ? '<div class="pt-card"><b>' + totSteps + '</b>' +
        '<span>引導教學讀的段數</span></div>' : '') +
      '</div>';
    html += '<div class="pt-days">' + bars.map(function (b) {
      var dt = new Date(b.d0);
      var tip = (dt.getMonth() + 1) + '/' + dt.getDate() + '（週' + WD[dt.getDay()] + '）　' +
        (b.runs ? mins(b.sec) + (b.n ? '・' + b.n + ' 題' : '') +
          (b.steps ? '・教學 ' + b.steps + ' 段' : '') : '沒練');
      /* title 只有滑鼠移上去才看得到，手機上等於沒有。
         所以題數直接寫在柱子上面，不靠任何互動。 */
      return '<div class="pt-day" title="' + esc(tip) + '">' +
        '<div class="pt-day-n">' + (b.min || (b.runs ? '<1' : '')) + '</div>' +
        '<div class="pt-day-bar"><i style="height:' +
        (b.runs ? Math.max(8, b.min / peak * 100) : 0) + '%"></i></div>' +
        '<div class="pt-day-l">' + WD[dt.getDay()] + '</div></div>';
    }).join('') + '</div>';
    var d0 = new Date(bars[0].d0);
    html += '<p class="pt-note" style="margin-top:.9rem">' +
      '每一根是一天練了幾分鐘，從 ' +
      (d0.getMonth() + 1) + '/' + d0.getDate() + ' 到今天。' +
      '闖關、月考測驗卷、錯題複習、引導式教學、舒爾特方格、因果鏈、篇章排序都算。<br>' +
      '<b>重點看的是有幾天有練，不是總題數</b> —— ' +
      '一次做五十題再放三個禮拜，記憶效果比每天十題差很多。</p>';
  }
  html += '</section>';

  /* ═══════════ 二、各科掌握度 ═══════════ */
  var bySub = {};
  LESSONS.forEach(function (L) {
    var tag = L.subject + ' ' + L.grade + L.term;
    var s = bySub[tag] || (bySub[tag] = { subject: L.subject, grade: L.grade, term: L.term,
      total: 0, done: 0, hi: 0, mid: 0, lo: 0, score: 0, qs: 0 });
    s.total++;
    var b = DB.best[L.key];
    if (!b) return;
    s.done++; s.score += b.score; s.qs += b.total;
    var p = pct(b.score, b.total);
    if (p >= 80) s.hi++; else if (p >= 60) s.mid++; else s.lo++;
  });

  var subRows = Object.keys(bySub)
    .map(function (k) { return bySub[k]; })
    .filter(function (s) { return s.done; })
    .sort(function (a, b) { return pct(a.score, a.qs) - pct(b.score, b.qs); });

  html += '<section class="card"><h2>各科掌握度</h2>';
  if (!subRows.length) {
    html += '<p class="pt-empty">還沒有任何一課的成績。</p>';
  } else {
    html += subRows.map(function (s) {
      var w = s.done || 1;
      return '<div class="pt-sub">' +
        '<div class="pt-sub-top"><span class="pt-sub-name">' + esc(s.subject) + '</span>' +
        '<span class="pt-note">' + s.grade + ' 年級' + esc(s.term) + '</span>' +
        '<span class="pt-sub-meta">練過 ' + s.done + ' / ' + s.total + ' 課　正確率 ' +
        pct(s.score, s.qs) + '%</span></div>' +
        '<div class="pt-bar">' +
        '<i class="hi" style="width:' + (s.hi / w * 100) + '%"></i>' +
        '<i class="mid" style="width:' + (s.mid / w * 100) + '%"></i>' +
        '<i class="lo" style="width:' + (s.lo / w * 100) + '%"></i>' +
        '</div></div>';
    }).join('');
    html += '<p class="pt-note" style="margin-top:1rem">' +
      '條子是他練過的課：<span style="color:var(--green)">綠＝八成以上</span>　' +
      '<span style="color:var(--amber)">黃＝六到八成</span>　' +
      '<span style="color:var(--red)">紅＝不到六成</span>。' +
      '排序是正確率低的在上面。</p>';
  }
  html += '</section>';

  /* ═══════════ 二點五、專注力訓練 ═══════════

     舒爾特方格一直是自己存自己的（schulte_<難度>_best / _completed），
     跟其他練習完全沒有接起來，所以這一頁以前看不到他練了什麼。
     現在兩邊都接：每完成一輪會寫進統一的練習紀錄（所以上面的長條圖
     算得到），這一段則是把歷史最佳成績讀出來 —— 那些是 2026-12-24
     以前就累積的，沒有時間戳，補不進流水帳，只能單獨顯示。 */
  html += '<section class="card"><h2>專注力訓練</h2>';
  if (!schAny.length) {
    html += '<p class="pt-empty">舒爾特方格還沒有紀錄。</p>';
  } else {
    html += '<div class="pt-cards">' + schRows.map(function (r) {
      var hit = r.best !== null && r.best <= r.d.target;
      return '<div class="pt-card ' + (hit ? 'good' : '') + '">' +
        '<b class="sm">' + (r.best === null ? '—' : r.best + ' 秒') + '</b>' +
        '<span>' + esc(r.d.name) + '　' + esc(r.d.spec) + '<br>' +
        (r.best === null
          ? (r.done ? '完成 ' + r.done + ' 輪，沒留下最佳成績' : '還沒練過')
          : (hit ? '已達標（' + r.d.target + ' 秒內）' : '目標 ' + r.d.target + ' 秒') +
            '・完成 ' + r.done + ' 輪') +
        '</span></div>';
    }).join('') + '</div>';
    html += '<p class="pt-note" style="margin-top:.9rem">' +
      '數字是歷史最佳秒數，綠色表示打到該級的目標時間。' +
      '這個練的是視覺搜尋和專注，不是學科 —— ' +
      '<b>看趨勢就好，不用跟別人比</b>。<br>' +
      '2026-12-24 之後每完成一輪也會記進上面的長條圖；' +
      '在那之前的只留得下最佳成績，沒有逐次紀錄。</p>';
  }
  html += '</section>';

  /* ═══════════ 二點六、因果鏈 ═══════════

     這一段跟上面的正確率不一樣，別用同一把尺看。
     闖關的正確率在問「記不記得」，因果鏈在問「推不推得出來」 ——
     一條鏈第一次走通常會掉幾分，第二次才會順。所以這裡看的是
     「有沒有再走一次、分數有沒有往上」，不是一次就滿分。 */
  html += '<section class="card"><h2>因果鏈</h2>';
  if (!chainRows.length) {
    html += '<p class="pt-empty">因果鏈還沒有紀錄。</p>';
  } else {
    html += '<div class="pt-cards">' + chainRows.map(function (r) {
      var pct = Math.round(r.rec.best / r.max * 100);
      return '<div class="pt-card ' + (pct >= 85 ? 'good' : '') + '">' +
        '<b class="sm">' + pct + '%</b>' +
        '<span>' + esc(r.c.title) + '<br>' +
        esc(r.c.unit) + '・走過 ' + r.rec.plays + ' 次' +
        '</span></div>';
    }).join('') + '</div>';
    html += '<p class="pt-note" style="margin-top:.9rem">' +
      '因果鏈問的是「為什麼會變成這樣」，不是「記不記得」。' +
      '第一次走掉幾分很正常 —— <b>要看的是他願不願意再走一次，第二次有沒有比較順</b>。<br>' +
      '已經走通 ' + chainRows.length + ' / ' + chainDefs.length + ' 條。' +
      '分數含連擊加成，所以連續答對的分數會比較高。</p>';
  }
  html += '</section>';

  /* ═══════════ 二點七、篇章排序 ═══════════

     這一段要看的東西又不一樣。排序有唯一解，所以「排對」本身不稀奇 ——
     值得看的是他花了幾次、用了幾個提示。★ 代表一次就排對而且沒看提示，
     那才表示他是真的讀出線索，不是試出來的。 */
  html += '<section class="card"><h2>篇章排序</h2>';
  if (!ordRows.length) {
    html += '<p class="pt-empty">篇章排序還沒有紀錄。</p>';
  } else {
    html += '<div class="pt-cards">' + ordRows.map(function (r) {
      var pct = Math.round(r.rec.best / r.max * 100);
      return '<div class="pt-card ' + (r.rec.clean ? 'good' : '') + '">' +
        '<b class="sm">' + pct + '%</b>' +
        '<span>' + esc(r.o.title) + (r.rec.clean ? ' ★' : '') + '<br>' +
        esc(r.o.genre) + '・' + esc(r.o.unit) + '・排過 ' + r.rec.plays + ' 次' +
        '</span></div>';
    }).join('') + '</div>';
    var clean = ordRows.filter(function (r) { return r.rec.clean; }).length;
    html += '<p class="pt-note" style="margin-top:.9rem">' +
      '排序只有一種正確答案，所以「排對」不太能說明什麼 —— ' +
      '<b>要看的是 ★ 幾篇</b>（一次就排對、而且沒用提示）。' +
      '那表示他是讀出了關聯詞、時間詞、指示詞，不是靠試的。<br>' +
      '排過 ' + ordRows.length + ' / ' + ordDefs.length + ' 篇，其中 ★ ' + clean + ' 篇。' +
      '扣分來自排錯（每次 −50）和用提示（每格 −40）。</p>';
  }
  html += '</section>';

  /* ═══════════ 三、最需要注意的題目 ═══════════ */
  var stuck = reviewKeys.map(function (q) {
    return { q: q, r: DB.review[q], info: QMAP[q] };
  }).filter(function (x) {
    /* 「答錯一次、還沒輪到複習」的題目 box 本來就是 1，那不是訊號。
       真正該看的是兩種：答錯兩次以上，或者曾經答對過、又掉回第一盒。 */
    return x.info && !x.r.done &&
      (x.r.wrong >= 2 || (x.r.box === 1 && x.r.right >= 1));
  }).sort(function (a, b) {
    if (b.r.wrong !== a.r.wrong) return b.r.wrong - a.r.wrong;
    return a.r.box - b.r.box;
  }).slice(0, 12);

  html += '<section class="card"><h2>最需要注意的題目</h2>';
  if (!stuck.length) {
    html += '<p class="pt-empty">目前沒有反覆答錯、也沒有答對後又退回去的題目。' +
      (reviewKeys.length ? '錯過的題目都在穩穩往上升盒。' : '他還沒累積到錯題。') + '</p>';
  } else {
    html += '<p class="pt-note">這裡只放兩種題目：<b>答錯兩次以上</b>的，' +
      '和<b>曾經答對、後來又答錯掉回第一盒</b>的。' +
      '（只錯過一次、還沒輪到複習的不算 —— 那還看不出什麼。）<br>' +
      '這些是他「看解析時覺得懂了，但是沒有真的記住」的地方。</p>' +
      '<div class="pt-list">' + stuck.map(function (x) {
        var hot = x.r.wrong >= 2;
        /* 回退的那一種要講清楚為什麼上榜，不然家長會看不懂
           「只答錯一次」的題目憑什麼排在這裡。 */
        var why = hot
          ? '答錯 <b class="bad">' + x.r.wrong + '</b> 次'
          : '答對過 <b>' + x.r.right + '</b> 次，後來又答錯掉回來';
        /* 數學題如果他在計算區寫過，把那幾行一起放出來 ——
           「又錯了」看不出什麼，「每次都卡在通分」才改得動。 */
        var ink = window.HandwriteView
          ? window.HandwriteView.slot(x.q, '他最後一次是這樣算的') : '';
        return '<div class="pt-item ' + (hot ? 'hot' : 'warm') + '">' +
          '<div class="pt-item-q">' + esc(x.q) + '</div>' +
          '<div class="pt-item-m">' + esc(x.info.where) + '　·　' + why +
          '　·　現在在第 <b>' + x.r.box + '</b> 盒</div>' + ink + '</div>';
      }).join('') + '</div>';
  }
  html += '</section>';

  /* ═══════════ 四、他說「我不懂」的地方 ═══════════ */
  var tcount = {};
  tutorLog.forEach(function (e) {
    var k = (e.unit || '?') + '||' + (e.q || '?');
    var c = tcount[k] || (tcount[k] = { unit: e.unit, q: e.q, ask: 0, more: 0 });
    if (e.kind === 'more') c.more++; else c.ask++;
  });
  var tRows = Object.keys(tcount).map(function (k) { return tcount[k]; })
    .sort(function (a, b) {
      if (b.more !== a.more) return b.more - a.more;      // 按了「還是不懂」最重要
      return b.ask - a.ask;
    }).slice(0, 10);

  function unitName(id) {
    if (MATH_UNIT_NAMES[id]) return MATH_UNIT_NAMES[id];
    for (var i = 0; i < PACKS.length; i++) {
      var hit = PACKS[i].units.filter(function (u) { return u.id === id; })[0];
      if (hit) return hit.title.replace(/^單元 \d+　/, '');
    }
    return id || '（不明單元）';
  }

  html += '<section class="card"><h2>他按過「我不懂」的地方</h2>';
  if (!tRows.length) {
    html += '<p class="pt-empty">還沒有用過「問老師」。這個功能目前只有' +
      '星際數學探險那十個單元有，其他科的引導教學還沒有做。</p>';
  } else {
    html += '<p class="pt-note">他主動按下去求救的地方。' +
      '有標<b class="bad">還是不懂</b>的最值得看 —— 那代表第一層解釋沒有講通，' +
      '可能要你親自講一次。</p>' +
      '<div class="pt-list">' + tRows.map(function (c) {
        /* more 本身也是一次求救（看完解釋再按一次），
           所以總次數要含它，不然會出現「問了 0 次・還是不懂 1 次」。 */
        return '<div class="pt-item ' + (c.more ? 'hot' : '') + '">' +
          '<div class="pt-item-q">' + esc(c.q) + '</div>' +
          '<div class="pt-item-m">' + esc(unitName(c.unit)) + '　·　' +
          '求救 <b>' + (c.ask + c.more) + '</b> 次' +
          (c.more ? '　·　其中 <b class="bad">' + c.more +
            ' 次是「還是不懂」</b>' : '') +
          '</div></div>';
      }).join('') + '</div>';
  }
  html += '</section>';

  /* ═══════════ 五、引導教學進度 ═══════════ */
  var lessonRows = [];
  PACKS.forEach(function (p) {
    p.units.forEach(function (u) {
      var at = Number(read2('g5-progress-' + u.id));
      var done = read2('g5-progress-' + u.id + '-done') === '1';
      if (!done && !at) return;                          // 完全沒碰過就不列
      lessonRows.push({
        subject: p.subject, grade: p.grade, term: p.term,
        title: u.title.replace(/^單元 \d+　/, ''),
        at: at, total: u.sections.length, done: done,
      });
    });
  });
  Object.keys(MATH_UNIT_NAMES).forEach(function (id) {
    var at = Number(read2('g5-progress-' + id));
    var done = read2('g5-progress-' + id + '-done') === '1';
    if (!done && !at) return;
    lessonRows.push({
      subject: '數學', grade: 5, term: '上',
      title: MATH_UNIT_NAMES[id] + '（星際數學探險）',
      at: at, total: null, done: done,
    });
  });

  function read2(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }

  html += '<section class="card"><h2>引導教學進度</h2>';
  if (!lessonRows.length) {
    html += '<p class="pt-empty">他還沒開始任何一個引導教學單元。' +
      '引導教學是「先弄懂再練題目」的那一半，從首頁各科的第一張卡進去。</p>';
  } else {
    lessonRows.sort(function (a, b) { return (a.done ? 1 : 0) - (b.done ? 1 : 0); });
    html += '<div class="pt-list">' + lessonRows.map(function (r) {
      var meta = r.done ? '<b style="color:var(--green)">已完成</b>'
        : r.total ? '進行到第 <b>' + (r.at + 1) + '</b> 段 / 共 ' + r.total + ' 段'
        /* 星際數學探險的段數寫在它自己的 unit 檔裡，這一頁沒有載，
           所以只講到第幾段，不假裝知道總共幾段。 */
        : '進行到第 <b>' + (r.at + 1) + '</b> 段';
      return '<div class="pt-item' + (r.done ? '' : ' warm') + '">' +
        '<div class="pt-item-q">' + esc(r.title) + '</div>' +
        '<div class="pt-item-m">' + esc(r.subject) + ' ' + r.grade + ' 年級' +
        esc(r.term) + '　·　' + meta + '</div></div>';
    }).join('') + '</div>' +
    '<p class="pt-note" style="margin-top:.8rem">沒做完的排在上面。' +
    '停在中間不一定是壞事 —— 有可能是那一段太難，值得問他一下。</p>';
  }
  html += '</section>';

  /* ═══════════ 六、複習排程 ═══════════ */
  var STEPS = [1, 3, 7, 14, 30];
  html += '<section class="card"><h2>複習排程</h2>';
  if (!reviewKeys.length) {
    html += '<p class="pt-empty">排程是空的。答錯的題目會自動排進來，' +
      '之後在他快忘掉的時候再問一次。</p>';
  } else {
    var live = reviewKeys.length - graduated;
    var maxBox = Math.max.apply(null, boxes.concat([1]));
    html += '<div class="pt-cards">' +
      '<div class="pt-card"><b>' + live + '</b><span>還在複習</span></div>' +
      '<div class="pt-card good"><b>' + graduated + '</b><span>已經畢業</span></div>' +
      '<div class="pt-card ' + (dueNow ? 'warn' : '') + '"><b>' + dueNow + '</b><span>今天到期</span></div>' +
      '</div>';
    html += boxes.map(function (n, i) {
      return '<div class="pt-sub"><div class="pt-sub-top">' +
        '<span class="pt-sub-name">盒 ' + (i + 1) + '</span>' +
        '<span class="pt-note">答對後等 ' + STEPS[i] + ' 天</span>' +
        '<span class="pt-sub-meta">' + n + ' 題</span></div>' +
        '<div class="pt-bar"><i class="' + (i < 2 ? 'lo' : i < 4 ? 'mid' : 'hi') +
        '" style="width:' + (n / maxBox * 100) + '%"></i></div></div>';
    }).join('');
    html += '<p class="pt-note" style="margin-top:1rem">' +
      '健康的樣子是「右邊比左邊多」—— 題目一路往高盒子移動代表他真的記住了。' +
      '如果<b>盒 1 一直堆著下不去</b>，那幾題就是真的沒懂，不是練習次數的問題。</p>';
  }
  html += '</section>';

  /* ═══════════ 七、怎麼用這一頁 ═══════════ */
  html += '<section class="card"><h2>這一頁怎麼看</h2>' +
    '<ol class="pt-howto pt-note">' +
    '<li><b>先看「最需要注意的題目」。</b>' +
    '答錯兩次以上的，通常不是粗心，是某個觀念根本沒建立起來。' +
    '帶他回那一課的引導教學再走一遍，比叫他多寫幾題有用。</li>' +
    '<li><b>再看「還是不懂」。</b>' +
    '那是他看完解釋、又再按一次求救的地方 —— 程式已經盡力了，這幾個點需要你講。</li>' +
    '<li><b>各科掌握度看紅色的比例，不要看正確率。</b>' +
    '正確率算的是每一課的最佳成績，本來就會偏高。紅條多的那一科才是真的要補。</li>' +
    '<li><b>複習排程不用催他每天做。</b>' +
    '間隔是故意拉開的，太早複習記不久。「今天到期」有數字再叫他去點就好。</li>' +
    '</ol></section>';

  /* ═══════════ 八、資料說明 ═══════════ */
  html += '<section class="card"><h2>關於這些資料</h2>' +
    '<p class="pt-warn">紀錄是跟<b>裝置加瀏覽器</b>綁在一起的，不會跨裝置同步。<br>' +
    '他用 iPad 練的東西，在這台電腦上看不到 —— 要在 iPad 上打開這一頁。</p>' +
    '<p class="pt-note" style="margin-top:.9rem">' +
    '所有資料都只存在瀏覽器本機，沒有上傳到任何地方，也沒有任何帳號。<br>' +
    '用無痕視窗練習、或是清掉網站資料，紀錄就會消失。<br>' +
    '這一頁只讀不寫 —— 看這一頁不會改到他的任何進度。</p>' +
    '</section>';

  root.innerHTML = html;
  if (window.HandwriteView) window.HandwriteView.fill(root);
};
