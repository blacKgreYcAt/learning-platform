/* 學霸星球 — 畫面登記表（2026-12-23）
 *
 * 全站每一個「可以去的地方」都登記在這裡，一個地方一格。
 * 殼只認這張表，不認資料夾結構 —— 之後某一格從 embed 換成 native，
 * 改這一行就好，其他地方都不用動。
 *
 *   id      路由用的名字，#/app/<id>
 *   title   頂欄要顯示的名稱
 *   icon    書架卡片用的圖
 *   kind    'embed' = 現階段還是原來那一頁，包在殼裡面
 *           'native' = 已經改寫成殼裡的 view
 *   url     kind 為 embed 時要載入的頁面
 *   setup   true = 要把年級／學期／版本帶進去
 *   note    為什麼還是 embed、什麼時候換掉。寫給之後的自己看。
 */
'use strict';

(function () {

  window.REGISTRY = {

    /* ── 現役的五年級路線（階段 2 改成 native）────────────── */
    quest: {
      title: '課程闖關站', icon: 'assets/icon-compass-20261106.png',
      kind: 'native',
      note: '2026-12-23 改成原生。主程式沒有重寫 —— 408 行 inline script ' +
            '抽成 quest/quest-core-20261223.js，包成 QUEST_INIT()，殼把同名的 id ' +
            '準備好再叫它。內部還是自己切畫面，所以只有 #/quest 一條路由。',
    },
    lesson: {
      title: '引導式教學', icon: 'assets/icon-mathscience-20261104.png',
      kind: 'native',
      note: '2026-12-23 改成原生。三層各有自己的路由：' +
            '#/lesson、#/lesson/math、#/lesson/math/<單元 id>。' +
            '舊的 lesson/index.html 暫時留著 —— 闖關站還是 embed，' +
            '它裡面的「先看教學」連的是那一頁。闖關站原生化之後就可以刪。',
    },
    'tutor-report': {
      title: '問老師紀錄',
      kind: 'embed', url: 'math-science-app/g5-tutor-report-20260808.html',
      note: '家長用的「問老師」使用紀錄。之前沒有登記在表上，' +
            '只能從教學頁中間的一個小連結進去。',
    },
    mindmap: {
      title: '心智圖牆', icon: 'assets/icon-compass-20261106.png',
      kind: 'native',
      note: '2026-12-23 改成原生。兩層各有路由：#/mindmap、#/mindmap/science。' +
            '主程式沒重寫，是 mindmap/mindmap-core-20261223.js 的 MINDMAP_INIT()。' +
            '圖檔路徑靠 base:\'mindmap/\' 補回來，圖檔本身一個位元組都沒動。',
    },
    parent: {
      title: '家長檢視', icon: 'assets/icon-compass-20261106.png',
      kind: 'native',
      note: '2026-12-23 改成原生。主程式沒重寫，是 parent-core-20261223.js 的 ' +
            'PARENT_INIT()，它只認 #report 這一個 id。殼裡的五上數學會看到合併後的 ' +
            '13 個單元（跟教學頁一致），單獨開 parent-20261110.html 是 10 個。',
    },
    chain: {
      title: '因果鏈', icon: 'assets/icon-social-20261104.png',
      kind: 'native',
      note: '2026-12-24 新增，不是從舊頁面搬來的。兩層路由：#/chain、#/chain/<id>。' +
            '題庫問「是什麼」，這裡只問「為什麼會變成這樣」 —— ' +
            '一步一步接因果，整條走完再要求用一句話收攏。' +
            '書架上的 href 直接寫 #/chain，不經過 REGISTRY_LOOKUP（它只翻 embed 的 url）。',
    },
    timeline: {
      title: '臺灣時光排排看', icon: 'assets/icon-social-20261104.png',
      kind: 'native',
      note: '2026-12-29 新增。來源是 Benjamin 自己的草稿（React + dnd-kit），' +
            '搬成原生而不是包成 iframe —— 這站正在拆掉十個 iframe 舊 app，' +
            '再加第十一個是走回頭路。單層路由 #/timeline，關卡在畫面裡切。' +
            '內容超出五上很多（清領、日治、戒嚴到直選都有），所以它是遊戲，' +
            '不是某一課的教學。書架上的 href 直接寫 #/timeline。',
    },
    review: {
      title: '複習路線', icon: 'assets/icon-social-20261104.png',
      kind: 'native',
      note: '2026-12-29 新增。考前把散在五個地方的東西排出順序：' +
            '先因果鏈、再時間軸、再篇章排序、最後題庫。不新增教材。' +
            '進度不自己記一份，是去讀各元件本來就在寫的 localStorage' +
            '（chain-20261224／order-20261225／g5-progress-<id>-done／' +
            'quest-20261105／timeline-20261229）—— 平常玩過的就算完成。' +
            '那幾個鍵名改掉的話，view-review 要跟著改。' +
            '兩層路由：#/review、#/review/<id>；只有一條時 #/review 直接開那一條。',
    },
    order: {
      title: '篇章排序', icon: 'assets/icon-chinese-20261104.png',
      kind: 'native',
      note: '2026-12-25 新增。兩層路由：#/order、#/order/<id>。' +
            '題庫考字詞成語修辭（背得起來），這裡練篇章順序（背不起來）。' +
            '句子打散讓他排回去，但重點是線索詞 —— 關聯詞、時間詞、指示詞。' +
            '排錯只給方向不標答案，不然暴力重試會變成最快的解法。' +
            '書架上的 href 直接寫 #/order，不經過 REGISTRY_LOOKUP（它只翻 embed 的 url）。',
    },
    mathquest: {
      title: '星際數學探險', icon: 'assets/icon-mathscience-20261104.png',
      kind: 'embed', url: 'math-science-app/index.html', setup: true,
      note: '階段 3 它的七個五上單元會併進引導式教學，然後這一格就刪掉。',
    },

    /* ── 手寫的單檔 app：有原始碼，階段 5 移植成 native ───── */
    chinese: {
      title: '語文閣樓', icon: 'assets/icon-chinese-20261104.png',
      kind: 'embed', url: 'chinese-language-app/index.html', setup: true,
      note: '1414 行手寫單檔，可移植。階段 5。',
    },
    science: {
      title: '自然科綜合版', icon: 'assets/icon-natural-20261104.png',
      kind: 'embed', url: 'natural-science-app/index.html', setup: true,
      note: '2778 行，全站最大的一支。階段 5。',
    },
    social: {
      title: '社會科探險', icon: 'assets/icon-social-20261104.png',
      kind: 'embed', url: 'social-studies-app/index.html', setup: true,
      note: '1097 行。階段 5。',
    },
    energy: {
      title: '能源電力廠', icon: 'assets/icon-energy-20261104.png',
      kind: 'embed', url: 'energy-lab-app/index.html',
      note: '1265 行，書架上掛在 5-1／5-2，是現役的。階段 5。',
    },
    schulte: {
      title: '舒爾特方格', icon: 'assets/icon-schulte-20261104.png',
      kind: 'embed', url: 'schulte-grid-app/index.html',
      note: '862 行，計時遊戲。自己存 schulte_*_best，階段 5 併進統一紀錄。',
    },

    /* ── 編譯過的 bundle：repo 裡沒有原始碼，也沒有 sourcemap ──
       這三個沒辦法「移植」，只能整個重做。排在最後，而且要先評估值不值得。 */
    classics: {
      title: '經典大作戰', icon: 'assets/icon-classics-20261104.png',
      kind: 'embed', url: 'classics-splat-app/index.html',
      note: '925KB bundle，內容是論語＋世說新語全文逐字注音。' +
            '要原生化得先把資料從 runtime 撈出來。成本最高。',
    },
    english: {
      title: '英文千詞營', icon: 'assets/icon-english-20261104.png',
      kind: 'embed', url: 'english-app/index.html',
      note: '165KB bundle，Fry 1000 字分年級主題。三個裡面最小，重做最划算。',
    },
    mathlogic: {
      title: '數感邏輯', icon: 'assets/icon-mathlogic-20261104.png',
      kind: 'embed', url: 'math-logic-app/index.html',
      note: '535KB bundle，六個互動模組（24點、四則、九九、19x19、因數、分配律）。' +
            '橫向時會跳「請將手機直式擺放」擋住整面 —— 2026-12-23 量過，' +
            '那是它本來就有的行為，不是包進殼裡才有的；手機直式下六個模組都正常。' +
            '所以在電腦上點進去是看不到東西的，重做時把這個鎖拿掉。',
    },
  };

  /* 書架登記的是真實路徑，殼走的是路由。這張表把前者翻成後者，
     首頁才不用兩邊各維護一份連結。 */
  var BY_PATH = {};
  Object.keys(window.REGISTRY).forEach(function (id) {
    var u = window.REGISTRY[id].url;
    if (u) BY_PATH[u.split('?')[0]] = id;
  });

  window.REGISTRY_LOOKUP = function (href) {
    if (!href) return null;
    var clean = String(href).split('?')[0].split('#')[0].replace(/^\.\//, '');
    if (BY_PATH[clean]) return BY_PATH[clean];
    /* 書架寫的是資料夾（例如 'energy-lab-app/'），補上 index.html 再找一次。 */
    var withIndex = clean.replace(/\/$/, '/index.html');
    return BY_PATH[withIndex] || null;
  };

})();
