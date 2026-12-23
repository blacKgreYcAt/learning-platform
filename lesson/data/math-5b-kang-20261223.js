/* 引導式教學 — 數學 五年級下學期（2026-12-23）
 *
 * 取代 math-5b-kang-20261110.js（舊檔保留不刪，index.html 改載這一支）。
 *
 * 為什麼重做：
 *   舊版四個單元要蓋十課，一個單元只有四段。五上是一個單元七段只教一課，
 *   密度差了三到五倍 —— 等於五下的孩子拿到的是摘要，不是教學。
 *   這一版改成「闖關站一課 = 教學一個單元」，十課十個單元，
 *   每個單元六到七段，跟五上同一個標準。
 *
 * 對齊：單元 id 跟 quest/data/math-5b-kang-20261110.js 的十課一一對應，
 *   闖關站每一課上面的「先看教學」直接連到對應的單元。
 *
 * 單元劃分仍是推測的（康軒五下數學課本目錄還沒拿到，用翰林∩南一的交集
 *   再扣掉康軒五上教過的推出來）。拿到目錄之後要調整的是「哪幾課歸哪一個
 *   大單元、第幾課」，每一課教的內容本身不會變。
 */
'use strict';

(function () {
  var G5 = window.G5;
  var TapPairing = G5.TapPairing, ChoiceQuiz = G5.ChoiceQuiz,
      LabeledDiagram = G5.LabeledDiagram, CompareToggle = G5.CompareToggle,
      SortBuckets = G5.SortBuckets, AreaModel = G5.AreaModel,
      GroupSplit = G5.GroupSplit, SimplifyTool = G5.SimplifyTool,
      VolumeStack = G5.VolumeStack;

  /* ══════════════ 1　分數的乘法 ══════════════ */
  var fracMul = {
    id: 'k5b-math-frac-mul', grade: 5, semester: 2, order: 1,
    title: '分數的乘法',
    subtitle: '分母為什麼要相乘？切兩次就看懂了',
    icon: '🍰', estimatedMinutes: 30,
    objectives: [
      '用切蛋糕說出分數乘分數為什麼是分子乘分子、分母乘分母',
      '判斷乘出來的答案會比原來大還是小，並說出理由',
      '會在相乘之前先約分，而不是乘完才約',
      '看到題目裡的「的」，知道那是乘法的信號',
    ],
    wrapUp: '分數乘法最容易被當成死公式背。其實分母相乘只是「切了兩次」，' +
      '分子相乘只是「拿了幾塊」。看得見的東西不用背。',
    sections: [

      { heading: '先別套公式：把蛋糕切兩次', blocks: [
        { type: 'text', text: '二分之一 的 三分之一 是多少？先不要算，用手比。' },
        { type: 'text', text: '把一塊蛋糕切成兩半，拿走一半。' +
          '再把手上那一半切成三份，拿其中一份。' +
          '現在手上這一塊，是「原本整塊蛋糕」的幾分之幾？' },
        { type: 'text', text: '關鍵在最後這句話 —— 要跟「原本整塊」比，不是跟「那一半」比。' },
        { type: 'component', build: function () {
          return new AreaModel({ a: { n: 1, d: 2 }, b: { n: 1, d: 3 } });
        } },
        { type: 'callout', title: '所以公式是算出來的，不是規定的', text:
          '橫著切 2 刀、直著切 3 刀，整塊就被分成 2 乘 3 等於 6 格。\n' +
          '你拿到的是 1 乘 1 等於 1 格。\n' +
          '分母相乘 = 整體被切成幾份。分子相乘 = 你拿到幾份。' },
      ]},

      { heading: '換一組數字，公式還是同一套', blocks: [
        { type: 'text', text: '剛剛分子都是 1，看不太出來分子為什麼也要相乘。換一組看看。' },
        { type: 'text', text: '四分之三 的 五分之二 —— 橫著切 4 份取 3 份，直著切 5 份取 2 份。' },
        { type: 'component', build: function () {
          return new AreaModel({ a: { n: 3, d: 4 }, b: { n: 2, d: 5 } });
        } },
        { type: 'text', text: '重疊的格子有 3 乘 2 等於 6 格，整塊有 4 乘 5 等於 20 格，' +
          '所以是 二十分之六，約分之後是 十分之三。' },
      ]},

      { heading: '乘法一定變大嗎？跟 1 比就知道', blocks: [
        { type: 'text', text: '很多人卡在這裡：明明是乘法，答案怎麼比原來小？' +
          '問題出在一個從低年級帶上來的舊印象 ——「乘就是變大」。' +
          '那句話只在「乘大於 1 的數」的時候成立。' },
        { type: 'component', build: function () {
          return new CompareToggle({ options: [
            { label: '乘大於 1 的數', note: '答案變大。例如 8 乘 1.5 等於 12。' +
              '大於 1 代表「比一整份還多」，當然變多。' },
            { label: '乘等於 1 的數', note: '答案不變。8 乘 1 還是 8。' +
              '任何數乘 1 都是自己，這就是 1 的身分。' },
            { label: '乘小於 1 的數', note: '答案變小。8 乘 四分之一 等於 2。' +
              '小於 1 代表「連一整份都不到」，取出來的當然比原來少。' },
          ] });
        } },
        { type: 'callout', title: '考試的時候先做這一步', text:
          '算出答案之後，回頭看一眼乘的那個數跟 1 誰大。\n' +
          '乘了一個小於 1 的數卻算出更大的答案，一定是哪裡算錯了。\n' +
          '這一招不用多花時間，但是可以擋掉一大半的粗心。' },
      ]},

      { heading: '先約分再乘，不要乘完才約', blocks: [
        { type: 'text', text: '八分之五 乘 十五分之四，直接乘會得到 一百二十分之二十，' +
          '然後你要面對一個三位數的約分。' },
        { type: 'text', text: '但是如果先看：分子的 4 和分母的 8 有公因數 4，' +
          '分子的 5 和分母的 15 有公因數 5。先約掉，剩下 二分之一 乘 三分之一，' +
          '答案 六分之一。數字小很多，也不容易算錯。' },
        { type: 'component', build: function () {
          return new SimplifyTool({ n: 20, d: 120 });
        } },
        { type: 'text', text: '上面這個工具是「乘完才約」的版本，你可以感覺一下要點幾次。' +
          '先約分的話，這幾步在乘之前就做完了。' },
      ]},

      { heading: '整數乘分數：把整數看成分母 1', blocks: [
        { type: 'text', text: '12 乘 四分之三 怎麼算？把 12 看成 一分之十二 就行了。' +
          '分子 12 乘 3 等於 36，分母 1 乘 4 等於 4，答案 9。' },
        { type: 'text', text: '不過這一題用圖想更快：把 12 顆平分成 4 堆，每堆 3 顆，取 3 堆。' },
        { type: 'component', build: function () {
          return new GroupSplit({ total: 12, parts: 4, take: 3 });
        } },
        { type: 'callout', title: '兩種想法要都會', text:
          '算式法（看成分母 1）在數字難看的時候比較可靠。\n' +
          '分堆法在數字漂亮的時候比較快，而且應用題常常就是這個情境。\n' +
          '會一種可以算對，兩種都會才看得懂題目在講什麼。' },
      ]},

      { heading: '題目裡的「的」就是乘', blocks: [
        { type: 'text', text: '應用題不會寫「請計算乘法」。它會用「的」這個字。' +
          '「全班的三分之一」「水桶的五分之二」—— 看到「某某的幾分之幾」，就是乘。' },
        { type: 'component', build: function () {
          return new SortBuckets({
            buckets: [
              { id: 'mul', label: '用乘法' },
              { id: 'no', label: '不是乘法' },
            ],
            items: [
              { text: '一條繩子長 8 公尺，用掉它的 四分之三', bucket: 'mul',
                why: '「它的 四分之三」—— 基準量是整條繩子，取其中一部分，用乘。' },
              { text: '一盒餅乾 24 片，分給 6 個人', bucket: 'no',
                why: '平分給幾個人是除法。沒有出現「的幾分之幾」。' },
              { text: '果汁有 五分之四 公升，喝掉其中的 二分之一', bucket: 'mul',
                why: '基準量是那 五分之四 公升，取它的一半，用乘。' },
              { text: '一袋米 10 公斤，每天吃 五分之一 公斤，可以吃幾天', bucket: 'no',
                why: '問「裡面有幾個 五分之一」，這是除法。' },
              { text: '書有 200 頁，今天讀了全書的 十分之一', bucket: 'mul',
                why: '「全書的 十分之一」，基準量是 200 頁，用乘。' },
            ],
            wide: true,
          });
        } },
      ]},

      { heading: '小測驗', blocks: [
        { type: 'component', build: function () {
          return new ChoiceQuiz({ questions: [
            { question: '三分之二 乘 五分之四 等於多少？',
              options: ['十五分之八', '八分之十五', '十五分之六'],
              answer: 0,
              explanation: '分子 2 乘 4 等於 8，分母 3 乘 5 等於 15。' },
            { question: '20 乘 五分之三 等於多少？',
              options: ['12', '60', '4'],
              answer: 0,
              explanation: '20 平分成 5 堆每堆 4，取 3 堆就是 12。' },
            { question: '不用計算，判斷 6 乘 七分之五 會比 6 大還是小？',
              options: ['比 6 小，因為 七分之五 小於 1', '比 6 大，因為是乘法', '剛好等於 6'],
              answer: 0,
              explanation: '乘一個小於 1 的數會變小。這一步不用算就能判斷。' },
            { question: '一條彩帶 15 公尺，做勞作用掉 三分之二，用掉幾公尺？',
              options: ['10 公尺', '5 公尺', '45 公尺'],
              answer: 0,
              explanation: '「用掉 三分之二」的基準量是 15 公尺。15 乘 三分之二 等於 10。' },
            { question: '做分數乘法時，什麼時候約分最省力？',
              options: ['乘之前先把分子和分母的公因數約掉', '一定要乘完才能約', '不可以約分'],
              answer: 0,
              explanation: '先約，數字變小，後面不容易算錯，也省下一堆約分的步驟。' },
          ] });
        } },
      ]},
    ],
  };

  /* ══════════════ 2　分數的除法 ══════════════ */
  var fracDiv = {
    id: 'k5b-math-frac-div', grade: 5, semester: 2, order: 2,
    title: '分數的除法',
    subtitle: '除以分數為什麼要乘倒數',
    icon: '➗', estimatedMinutes: 32,
    objectives: [
      '說出除法的兩種意思：平分成幾份，和裡面有幾個',
      '用「裡面有幾個」解釋為什麼除以分數要乘倒數',
      '說出倒數是什麼，並寫出一個數的倒數',
      '判斷除出來的答案會比原來大還是小',
    ],
    wrapUp: '「除以分數就是乘倒數」是一句很好用的口訣，但是口訣會忘。' +
      '記得住的是那個畫面：一公升裡面裝得下幾個 四分之一 公升的杯子。',
    sections: [

      { heading: '除法其實有兩種意思', blocks: [
        { type: 'text', text: '12 除以 3，你可以這樣讀：' },
        { type: 'component', build: function () {
          return new CompareToggle({ options: [
            { label: '平分成 3 份', note: '12 顆糖平分給 3 個人，每人幾顆？答案 4 顆。' +
              '這叫等分除 —— 知道有幾份，求每一份多少。' },
            { label: '裡面有幾個 3', note: '12 顆糖，每 3 顆裝一包，可以裝幾包？答案 4 包。' +
              '這叫包含除 —— 知道每一份多少，求有幾份。' },
          ] });
        } },
        { type: 'callout', title: '為什麼要分清楚', text:
          '整數除法的時候兩種算出來都一樣，分不分都沒差。\n' +
          '可是碰到「除以分數」，只有第二種讀法講得通 ——\n' +
          '你沒辦法把東西「平分成 四分之一 個人」，但是你可以問「裡面裝得下幾個 四分之一」。' },
      ]},

      { heading: '裡面有幾個：看得見的除法', blocks: [
        { type: 'text', text: '一公升的果汁，用 四分之一 公升的杯子裝，可以裝幾杯？' },
        { type: 'text', text: '一公升切成四等份，每份就是 四分之一 公升。所以裝得下 4 杯。' },
        { type: 'text', text: '寫成算式：1 除以 四分之一 等於 4。' },
        { type: 'callout', title: '注意這件怪事', text:
          '被除數是 1，答案卻變成 4 —— 除法居然把數字變大了。\n' +
          '這不是算錯。杯子愈小，裝得下的杯數愈多，這很合理。\n' +
          '「除就是變小」跟「乘就是變大」一樣，都是低年級留下來的誤會。' },
        { type: 'component', build: function () {
          return new ChoiceQuiz({ questions: [
            { question: '2 公升的水，用 二分之一 公升的瓶子裝，要幾個瓶子？',
              options: ['4 個', '1 個', '2 個'],
              answer: 0,
              explanation: '每 1 公升可以裝 2 瓶，2 公升就是 4 瓶。' +
                '算式是 2 除以 二分之一 等於 4。' },
            { question: '3 公尺的緞帶，每 三分之一 公尺剪一段，可以剪幾段？',
              options: ['9 段', '1 段', '3 段'],
              answer: 0,
              explanation: '每 1 公尺可以剪 3 段，3 公尺就是 9 段。' },
          ] });
        } },
      ]},

      { heading: '倒數：乘起來等於 1 的那一對', blocks: [
        { type: 'text', text: '兩個數相乘等於 1，它們就互為倒數。' +
          '四分之一 的倒數是 4，因為 四分之一 乘 4 等於 1。' },
        { type: 'text', text: '分數求倒數就是把分子分母對調。整數要先看成分母 1，' +
          '所以 5 的倒數是 五分之一。' },
        { type: 'component', build: function () {
          return new TapPairing({
            left: [
              { id: 'a', text: '三分之二' },
              { id: 'b', text: '5' },
              { id: 'c', text: '八分之一' },
              { id: 'd', text: '七分之五' },
            ],
            right: [
              { id: 'r1', text: '二分之三' },
              { id: 'r2', text: '五分之一' },
              { id: 'r3', text: '8' },
              { id: 'r4', text: '五分之七' },
            ],
            pairs: { a: 'r1', b: 'r2', c: 'r3', d: 'r4' },
          });
        } },
        { type: 'callout', title: '0 沒有倒數', text:
          '任何數乘 0 都是 0，永遠湊不出 1，所以 0 沒有倒數。\n' +
          '這也是為什麼除法裡除數不能是 0。' },
      ]},

      { heading: '為什麼可以改成乘倒數', blocks: [
        { type: 'text', text: '回到裝果汁。1 除以 四分之一 等於 4，而 1 乘 4 也等於 4。' +
          '再試一個：2 除以 二分之一 等於 4，而 2 乘 2 也等於 4。' },
        { type: 'text', text: '每一次都對得上。原因是這樣：問「裡面有幾個 四分之一」，' +
          '等於問「一份裡面有 4 個，那總共有幾個」—— 所以是乘以 4。' },
        { type: 'callout', title: '一句話版本', text:
          '除數愈小，裝得下的份數愈多。\n' +
          '除以 四分之一，就是每一整份都可以切出 4 小份，所以總數要乘 4。\n' +
          '倒數就是在回答「一整份可以切出幾小份」。' },
      ]},

      { heading: '分數除以分數', blocks: [
        { type: 'text', text: '規則一樣：把除號改成乘號，後面那個分數上下對調。' },
        { type: 'text', text: '六分之五 除以 三分之二 等於 六分之五 乘 二分之三。' +
          '先約分：5 和 2 沒得約，3 和 6 可以約掉 3，剩下 二分之五 乘 二分之一，' +
          '也就是 四分之五。' },
        { type: 'component', build: function () {
          return new ChoiceQuiz({ questions: [
            { question: '四分之三 除以 二分之一 等於多少？',
              options: ['二分之三', '八分之三', '三分之二'],
              answer: 0,
              explanation: '改成 四分之三 乘 2，等於 四分之六，約分成 二分之三。' },
            { question: '五分之二 除以 3 等於多少？',
              options: ['十五分之二', '五分之六', '三分之十'],
              answer: 0,
              explanation: '3 的倒數是 三分之一。五分之二 乘 三分之一 等於 十五分之二。' },
            { question: '改成乘法的時候，要把哪一個數上下對調？',
              options: ['除號後面那一個（除數）', '除號前面那一個（被除數）', '兩個都要對調'],
              answer: 0,
              explanation: '只有除數要換成倒數。被除數完全不動 —— 這是最常錯的地方。' },
          ] });
        } },
      ]},

      { heading: '除出來會變大還是變小', blocks: [
        { type: 'text', text: '跟乘法一樣，看除數跟 1 誰大。' },
        { type: 'component', build: function () {
          return new CompareToggle({ options: [
            { label: '除以大於 1 的數', note: '答案變小。12 除以 4 等於 3。' +
              '每一份比較大，份數就比較少。' },
            { label: '除以等於 1 的數', note: '答案不變。12 除以 1 還是 12。' },
            { label: '除以小於 1 的數', note: '答案變大。12 除以 四分之一 等於 48。' +
              '每一份很小，所以可以分出很多份。' },
          ] });
        } },
        { type: 'callout', title: '檢查用', text:
          '除以一個小於 1 的分數，答案一定比被除數大。\n' +
          '如果你算出來比較小，九成是忘了對調，直接乘下去了。' },
      ]},

      { heading: '小測驗', blocks: [
        { type: 'component', build: function () {
          return new ChoiceQuiz({ questions: [
            { question: '8 除以 五分之二 等於多少？',
              options: ['20', '五分之十六', '四分之五'],
              answer: 0,
              explanation: '8 乘 二分之五 等於 20。除以小於 1 的數，答案變大，合理。' },
            { question: '三分之一 的倒數是多少？',
              options: ['3', '三分之一', '負三分之一'],
              answer: 0,
              explanation: '分子分母對調得到 一分之三，就是 3。' },
            { question: '一桶水 六分之五 公升，每次倒出 十二分之一 公升，可以倒幾次？',
              options: ['10 次', '十二分之五 次', '2 次'],
              answer: 0,
              explanation: '六分之五 除以 十二分之一 等於 六分之五 乘 12 等於 10。' },
            { question: '不用計算，判斷 7 除以 八分之三 會比 7 大還是小？',
              options: ['比 7 大，因為 八分之三 小於 1', '比 7 小，因為是除法', '一樣大'],
              answer: 0,
              explanation: '除數小於 1，份數會變多，答案比被除數大。' },
            { question: '為什麼除法可以改寫成乘倒數？',
              options: ['因為問「裡面有幾個除數」，等於問「一整份切出幾小份再乘總份數」',
                '因為課本規定的', '因為乘法比較好算'],
              answer: 0,
              explanation: '倒數在回答「一整份可以切出幾小份」。懂了這句，口訣忘了也推得回來。' },
          ] });
        } },
      ]},
    ],
  };

  /* ══════════════ 3　分數乘除的應用 ══════════════ */
  var fracApp = {
    id: 'k5b-math-frac-app', grade: 5, semester: 2, order: 3,
    title: '分數乘除的應用',
    subtitle: '題目沒說要乘還是要除，自己怎麼判斷',
    icon: '🧭', estimatedMinutes: 28,
    objectives: [
      '拿到應用題先判斷答案該變大還是變小，再決定用乘或用除',
      '找得出題目裡的基準量（那個「的」前面的東西）',
      '分辨「求一部分」和「求有幾份」兩種題型',
      '會處理要算兩步的題目',
    ],
    wrapUp: '這一課沒有新公式，全部都是前兩課學過的。' +
      '難的從來不是計算，是看懂題目在問什麼。先想大小，再找基準量，順序不要顛倒。',
    sections: [

      { heading: '動筆之前先問一句話', blocks: [
        { type: 'text', text: '「答案應該比原來大，還是比原來小？」' },
        { type: 'text', text: '這句話花三秒，但是可以擋掉大部分的錯。' +
          '因為乘和除弄反的時候，答案的大小一定會跑到相反的方向，一眼就看得出來。' },
        { type: 'callout', title: '舉例', text:
          '「一條 8 公尺的繩子，用掉 四分之三，用掉多少？」\n' +
          '用掉的一定比整條短 —— 答案要比 8 小。\n' +
          '8 乘 四分之三 等於 6，比 8 小，合理。\n' +
          '如果算成 8 除以 四分之三 等於 三分之三十二，比 8 大，那就知道反了。' },
      ]},

      { heading: '找出基準量：「的」前面那個', blocks: [
        { type: 'text', text: '分數題目一定有一個「跟誰比」的對象，那就是基準量。' +
          '中文裡它幾乎都站在「的」前面。' },
        { type: 'component', build: function () {
          return new LabeledDiagram({
            parts: [
              { icon: '📏', name: '基準量',
                description: '被拿來當成「一整份」的那個量。「全班的三分之一」，基準量是全班。' },
              { icon: '🔍', name: '比較量',
                description: '從基準量裡取出來的那一部分，也就是題目要你求的東西。' },
              { icon: '🧮', name: '分率',
                description: '那個分數本身，說明比較量佔基準量的幾分之幾。' },
            ],
            caption: '三個東西知道其中兩個，就能求第三個。這是所有分數應用題的骨架。',
          });
        } },
        { type: 'callout', title: '陷阱在這裡', text:
          '「喝掉果汁的 二分之一，再喝掉剩下的 二分之一」——\n' +
          '第二個 二分之一 的基準量不是原來那瓶，是「剩下的」。\n' +
          '基準量換了，同樣的分數代表的量就不一樣。' },
      ]},

      { heading: '兩種題型，兩種算法', blocks: [
        { type: 'component', build: function () {
          return new CompareToggle({ options: [
            { label: '求一部分 → 用乘',
              note: '已知整份，要求其中一部分。「15 公尺的 三分之二 是多少」，' +
                '15 乘 三分之二 等於 10。答案比整份小。' },
            { label: '求有幾份 → 用除',
              note: '已知每份多少，要求有幾份。「15 公尺，每 三分之二 公尺剪一段，剪幾段」，' +
                '15 除以 三分之二 等於 二十二點五。答案通常比較大。' },
            { label: '已知部分求整份 → 也用除',
              note: '「某數的 三分之二 是 10，某數是多少」，10 除以 三分之二 等於 15。' +
                '這一型最容易被看成乘法，要小心。' },
          ] });
        } },
      ]},

      { heading: '練習分辨', blocks: [
        { type: 'component', build: function () {
          return new SortBuckets({
            buckets: [
              { id: 'mul', label: '用乘法' },
              { id: 'div', label: '用除法' },
            ],
            items: [
              { text: '一瓶果汁 四分之三 公升，喝掉它的 三分之一，喝了多少', bucket: 'mul',
                why: '已知整份（四分之三 公升），求其中一部分。' },
              { text: '一瓶果汁 四分之三 公升，每次喝 八分之一 公升，可以喝幾次', bucket: 'div',
                why: '已知每份多少，求有幾份。' },
              { text: '一本書讀了 五分之二，剛好是 60 頁，全書幾頁', bucket: 'div',
                why: '已知部分求整份。60 除以 五分之二 等於 150。' },
              { text: '一袋麵粉 6 公斤，用掉 三分之一，用了幾公斤', bucket: 'mul',
                why: '已知整份求部分。' },
              { text: '緞帶長 五分之四 公尺，要平分成 4 段，每段多長', bucket: 'div',
                why: '平分成幾份是等分除。' },
              { text: '水桶能裝 10 公升，現在裝了 五分之三 滿，裝了幾公升', bucket: 'mul',
                why: '「10 公升的 五分之三」，求部分。' },
            ],
            wide: true,
          });
        } },
      ]},

      { heading: '要算兩步的題目', blocks: [
        { type: 'text', text: '「一條繩子 12 公尺，先用掉 三分之一，剩下的再用掉 二分之一，' +
          '最後剩幾公尺？」' },
        { type: 'text', text: '第一步：用掉 12 乘 三分之一 等於 4 公尺，剩下 8 公尺。' },
        { type: 'text', text: '第二步：再用掉 8 乘 二分之一 等於 4 公尺，最後剩 4 公尺。' },
        { type: 'callout', title: '為什麼不能直接加', text:
          '三分之一 加 二分之一 等於 六分之五，用 12 乘 六分之五 等於 10 —— 這是錯的。\n' +
          '因為兩個分數的基準量不同：第一個是整條 12 公尺，第二個是剩下的 8 公尺。\n' +
          '基準量不同的分數不能直接相加。' },
        { type: 'component', build: function () {
          return new ChoiceQuiz({ questions: [
            { question: '一盒餅乾 24 片，弟弟吃了 四分之一，妹妹吃了剩下的 三分之一，妹妹吃幾片？',
              options: ['6 片', '8 片', '2 片'],
              answer: 0,
              explanation: '弟弟吃 6 片，剩 18 片。妹妹吃 18 乘 三分之一 等於 6 片。' +
                '注意妹妹的基準量是 18 不是 24。' },
            { question: '上一題，最後剩幾片？',
              options: ['12 片', '10 片', '14 片'],
              answer: 0,
              explanation: '24 減 6 減 6 等於 12 片。' },
          ] });
        } },
      ]},

      { heading: '小測驗', blocks: [
        { type: 'component', build: function () {
          return new ChoiceQuiz({ questions: [
            { question: '一袋米 五分之四 公斤，平分裝成 2 包，每包幾公斤？',
              options: ['五分之二 公斤', '五分之八 公斤', '十分之四 公斤'],
              answer: 0,
              explanation: '平分用除法。五分之四 除以 2 等於 五分之二。' },
            { question: '某數的 四分之三 是 18，某數是多少？',
              options: ['24', '十三點五', '72'],
              answer: 0,
              explanation: '已知部分求整份，用除。18 除以 四分之三 等於 24。' },
            { question: '一條路 長 八分之七 公里，走了它的 七分之四，走了幾公里？',
              options: ['二分之一 公里', '十四分之七 公里', '八分之七 公里'],
              answer: 0,
              explanation: '八分之七 乘 七分之四，先約掉 7，得 八分之四，約分成 二分之一。' },
            { question: '判斷題目該用乘還是用除，最快的方法是什麼？',
              options: ['先想答案該比原來大還是小', '看題目有沒有分數', '看數字大小'],
              answer: 0,
              explanation: '先判斷方向，再選運算。方向錯了，算得再快也沒用。' },
            { question: '「喝掉半瓶，再喝掉剩下的一半」，總共喝掉全瓶的幾分之幾？',
              options: ['四分之三', '全部', '二分之一'],
              answer: 0,
              explanation: '先喝 二分之一，剩 二分之一；再喝剩下的一半就是 四分之一。' +
                '合起來 四分之三。兩個 二分之一 的基準量不同，不能直接相加。' },
          ] });
        } },
      ]},
    ],
  };

  /* ══════════════ 4　小數除以整數 ══════════════ */
  var decInt = {
    id: 'k5b-math-dec-int', grade: 5, semester: 2, order: 4,
    title: '小數除以整數',
    subtitle: '小數點為什麼可以直接往上搬',
    icon: '🔢', estimatedMinutes: 26,
    objectives: [
      '說出商的小數點為什麼對齊被除數的小數點',
      '會在不夠除的時候補 0 繼續除',
      '算完會回頭用乘法檢查',
      '知道除不盡的時候要照題目要求四捨五入',
    ],
    wrapUp: '這一課只有一個真正的重點：小數點位置不是用背的，' +
      '是因為每一位的位值在直式裡本來就對齊。位值對齊了，小數點自然就在那裡。',
    sections: [

      { heading: '用錢來想最快', blocks: [
        { type: 'text', text: '12 點 6 元平分給 3 個人，每人多少錢？' },
        { type: 'text', text: '12 元平分給 3 個人，每人 4 元。剩下 0 點 6 元，' +
          '也就是 6 角，平分給 3 個人每人 2 角，就是 0 點 2 元。' },
        { type: 'text', text: '所以每人 4 點 2 元。' },
        { type: 'callout', title: '注意發生了什麼', text:
          '整數的部分除出整數，小數的部分除出小數，兩邊各算各的，互不干擾。\n' +
          '這就是為什麼直式裡商的小數點，可以直接對著被除數的小數點點下去。' },
      ]},

      { heading: '直式：位值對齊，小數點就定位了', blocks: [
        { type: 'text', text: '直式除法是一位一位往下除的。被除數的個位對著商的個位，' +
          '十分位對著商的十分位 —— 位值本來就是對齊的。' },
        { type: 'component', build: function () {
          return new LabeledDiagram({
            parts: [
              { icon: '1️⃣', name: '先把小數點點好',
                description: '還沒開始算，就先在商的位置對著被除數的小數點點一個點。' +
                  '先點好就不會忘。' },
              { icon: '2️⃣', name: '當成整數除',
                description: '點好之後，接下來完全照整數除法做，不用再管小數點。' },
              { icon: '3️⃣', name: '不夠除就補 0',
                description: '除到最後還有餘數，在被除數後面補 0 繼續除。' +
                  '小數點後面補 0 不改變大小。' },
            ],
            caption: '順序很重要：先點小數點，再開始算。反過來最容易忘。',
          });
        } },
      ]},

      { heading: '整數部分不夠除的時候', blocks: [
        { type: 'text', text: '2 點 4 除以 8，整數部分 2 不夠被 8 除。這時候商的個位寫 0，' +
          '點上小數點，再往下除。' },
        { type: 'text', text: '24 個十分之一 除以 8 等於 3 個十分之一，所以答案是 0 點 3。' },
        { type: 'component', build: function () {
          return new ChoiceQuiz({ questions: [
            { question: '1 點 5 除以 5 等於多少？',
              options: ['0 點 3', '3', '0 點 03'],
              answer: 0,
              explanation: '整數部分 1 不夠除，商的個位是 0。15 個十分之一 除以 5 等於 3 個十分之一。' },
            { question: '0 點 72 除以 9 等於多少？',
              options: ['0 點 08', '0 點 8', '8'],
              answer: 0,
              explanation: '72 個百分之一 除以 9 等於 8 個百分之一，也就是 0 點 08。' +
                '十分位不夠除要補 0，很多人漏掉這個 0。' },
          ] });
        } },
      ]},

      { heading: '除不盡：補 0 繼續除', blocks: [
        { type: 'text', text: '7 除以 4。整數部分除完商 1，餘 3。' +
          '7 可以看成 7 點 0，在小數點後面補 0，就變成 30 個十分之一。' },
        { type: 'text', text: '30 除以 4 商 7 餘 2，再補一個 0 變 20 個百分之一，' +
          '20 除以 4 商 5，整除。答案 1 點 75。' },
        { type: 'callout', title: '為什麼補 0 不會改變答案', text:
          '7 和 7 點 0 和 7 點 00 是同一個數。\n' +
          '小數點後面補 0 只是把「沒有十分位」寫得更清楚，大小完全一樣。\n' +
          '所以補 0 繼續除是合法的，不是作弊。' },
      ]},

      { heading: '算完一定要檢查', blocks: [
        { type: 'text', text: '除法最好檢查：把商乘回除數，應該要得到被除數。' },
        { type: 'text', text: '1 點 75 乘 4 等於 7，對上了。' },
        { type: 'callout', title: '小數點錯位，一眼就看得出來', text:
          '如果你算成 17 點 5，乘回去是 70，差了十倍 —— 馬上知道小數點點錯位置。\n' +
          '小數除法最常見的錯就是小數點，而這個檢查法專門抓這種錯。' },
        { type: 'component', build: function () {
          return new ChoiceQuiz({ questions: [
            { question: '9 點 6 除以 4 等於多少？',
              options: ['2 點 4', '24', '0 點 24'],
              answer: 0,
              explanation: '2 點 4 乘 4 等於 9 點 6，檢查通過。' },
            { question: '某人算 5 點 4 除以 6，得到 9。哪裡錯了？',
              options: ['答案應該小於 1，因為被除數比除數小', '沒有錯', '應該等於 90'],
              answer: 0,
              explanation: '5 點 4 比 6 小，平分成 6 份每份一定不到 1。正確答案是 0 點 9。' +
                '乘回去 0 點 9 乘 6 等於 5 點 4，對。' },
          ] });
        } },
      ]},

      { heading: '小測驗', blocks: [
        { type: 'component', build: function () {
          return new ChoiceQuiz({ questions: [
            { question: '8 點 4 除以 7 等於多少？',
              options: ['1 點 2', '12', '0 點 12'],
              answer: 0,
              explanation: '1 點 2 乘 7 等於 8 點 4。' },
            { question: '3 除以 8 等於多少？',
              options: ['0 點 375', '2 點 666', '3 點 8'],
              answer: 0,
              explanation: '補 0 繼續除：30 除以 8 商 3 餘 6，60 除以 8 商 7 餘 4，' +
                '40 除以 8 商 5。答案 0 點 375。' },
            { question: '做小數除以整數的直式時，第一步應該做什麼？',
              options: ['先在商的位置對著被除數的小數點點好小數點', '先把小數點去掉', '先四捨五入'],
              answer: 0,
              explanation: '先點好再算，就不會算到最後忘記點。' },
            { question: '6 瓶飲料共 4 點 5 公升，平均每瓶幾公升？',
              options: ['0 點 75 公升', '7 點 5 公升', '1 點 33 公升'],
              answer: 0,
              explanation: '4 點 5 除以 6 等於 0 點 75。檢查：0 點 75 乘 6 等於 4 點 5。' },
            { question: '檢查小數除法答案最快的方法是什麼？',
              options: ['把商乘回除數，看是否等於被除數', '再除一次', '看答案好不好看'],
              answer: 0,
              explanation: '乘回去對不上，通常就是小數點位置錯了。' },
          ] });
        } },
      ]},
    ],
  };

  /* ══════════════ 5　小數除以小數 ══════════════ */
  var decDec = {
    id: 'k5b-math-dec-dec', grade: 5, semester: 2, order: 5,
    title: '小數除以小數',
    subtitle: '除數有小數，先把它變整數',
    icon: '📐', estimatedMinutes: 28,
    objectives: [
      '說出為什麼被除數和除數同時放大相同倍數，答案不會變',
      '會看除數決定要放大幾倍',
      '知道餘數的小數點要跟著被除數原來的位置',
      '會照題目要求把商四捨五入到指定的位數',
    ],
    wrapUp: '除數變整數之後，這一課就回到上一課了。' +
      '唯一真正新的東西是「同時放大，答案不變」這個性質 —— 還有餘數那個陷阱。',
    sections: [

      { heading: '為什麼可以同時放大', blocks: [
        { type: 'text', text: '先看整數：6 除以 2 等於 3。' +
          '把兩邊都乘 10，變成 60 除以 20，還是等於 3。' },
        { type: 'text', text: '再乘 10：600 除以 200，仍然是 3。' },
        { type: 'callout', title: '除法的不變性', text:
          '被除數和除數同時乘以相同的數（0 除外），商不會改變。\n' +
          '因為除法就是在問「倍數關係」，兩邊一起放大，倍數關係不變。\n' +
          '分數的擴分其實是同一件事 —— 分數本來就是除法。' },
        { type: 'component', build: function () {
          return new CompareToggle({ options: [
            { label: '只放大被除數', note: '60 除以 2 等於 30。商變成 10 倍了 —— 不行。' },
            { label: '只放大除數', note: '6 除以 20 等於 0 點 3。商變成十分之一 —— 也不行。' },
            { label: '兩邊同時放大', note: '60 除以 20 等於 3。商不變 —— 這才是我們要的。' },
          ] });
        } },
      ]},

      { heading: '放大幾倍？看除數', blocks: [
        { type: 'text', text: '目標只有一個：把除數變成整數。所以放大幾倍完全由除數決定，' +
          '跟被除數沒有關係。' },
        { type: 'text', text: '除數 0 點 4，小數點後一位，兩邊乘 10。' +
          '除數 0 點 25，小數點後兩位，兩邊乘 100。' },
        { type: 'component', build: function () {
          return new TapPairing({
            left: [
              { id: 'a', text: '除數 0 點 3' },
              { id: 'b', text: '除數 0 點 12' },
              { id: 'c', text: '除數 1 點 5' },
              { id: 'd', text: '除數 0 點 025' },
            ],
            right: [
              { id: 'r1', text: '兩邊乘 10' },
              { id: 'r2', text: '兩邊乘 100' },
              { id: 'r3', text: '兩邊乘 10（也是一位）' },
              { id: 'r4', text: '兩邊乘 1000' },
            ],
            pairs: { a: 'r1', b: 'r2', c: 'r3', d: 'r4' },
          });
        } },
        { type: 'callout', title: '在直式上怎麼做', text:
          '不用真的重寫算式。把除數和被除數的小數點，同時往右移相同的位數就好。\n' +
          '被除數位數不夠就補 0。例如 3 除以 0 點 25，\n' +
          '小數點都右移兩位，變成 300 除以 25 等於 12。' },
      ]},

      { heading: '餘數的陷阱', blocks: [
        { type: 'text', text: '這是五下小數除法最容易錯、也最常出現在考卷上的地方。' },
        { type: 'text', text: '7 點 6 除以 0 點 3，商取到整數。兩邊乘 10 變成 76 除以 3，' +
          '商 25 餘 1。' },
        { type: 'callout', title: '餘數不是 1', text:
          '商是 25 沒錯，但是餘數要看「原來的被除數」。\n' +
          '放大的時候餘數也跟著放大了 10 倍，所以真正的餘數是 1 除以 10 等於 0 點 1。\n' +
          '檢查：0 點 3 乘 25 等於 7 點 5，再加 0 點 1 等於 7 點 6。對了。' },
        { type: 'text', text: '記法：商不用還原，餘數一定要還原。' +
          '因為放大的是「總量」和「每份的量」，份數（商）當然不變；' +
          '但是分剩下的那一點點，是總量的一部分，所以跟著被放大了。' },
        { type: 'component', build: function () {
          return new ChoiceQuiz({ questions: [
            { question: '9 點 7 除以 0 點 4，商取整數，餘數是多少？',
              options: ['0 點 1', '1', '0 點 4'],
              answer: 0,
              explanation: '97 除以 4 商 24 餘 1，餘數還原除以 10 等於 0 點 1。' +
                '檢查：0 點 4 乘 24 等於 9 點 6，加 0 點 1 等於 9 點 7。' },
            { question: '放大之後，商和餘數哪一個需要還原？',
              options: ['只有餘數要還原', '只有商要還原', '兩個都要還原'],
              answer: 0,
              explanation: '商是份數，兩邊同時放大份數不變。餘數是剩下的量，被放大了要除回去。' },
          ] });
        } },
      ]},

      { heading: '除不盡的時候', blocks: [
        { type: 'text', text: '很多小數除法除不盡，題目會告訴你取到第幾位。' +
          '規則是：多除一位，再四捨五入。' },
        { type: 'text', text: '「取到小數第一位」就要除到小數第二位，看第二位決定進不進。' },
        { type: 'component', build: function () {
          return new ChoiceQuiz({ questions: [
            { question: '1 除以 0 點 7，取到小數第一位，等於多少？',
              options: ['1 點 4', '1 點 5', '1 點 42'],
              answer: 0,
              explanation: '10 除以 7 等於 1 點 428…，第二位是 2，捨去，得 1 點 4。' },
            { question: '要取到小數第二位，應該除到第幾位？',
              options: ['第三位', '第二位', '第四位'],
              answer: 0,
              explanation: '多除一位才有東西可以四捨五入。' },
          ] });
        } },
      ]},

      { heading: '小數除法在生活裡做什麼', blocks: [
        { type: 'text', text: '最常見的用途是比單價 —— 哪一個比較划算。' },
        { type: 'text', text: '甲牌洗髮精 750 毫升賣 225 元，乙牌 400 毫升賣 136 元。' +
          '算每毫升多少錢：甲是 225 除以 750 等於 0 點 3 元，' +
          '乙是 136 除以 400 等於 0 點 34 元。甲比較便宜。' },
        { type: 'callout', title: '為什麼要算單價', text:
          '大瓶的總價一定比較高，但是不代表比較貴。\n' +
          '要比較就要換成同一個單位 —— 每一毫升多少錢。\n' +
          '這是小數除法在超市裡每天都用得到的地方。' },
      ]},

      { heading: '小測驗', blocks: [
        { type: 'component', build: function () {
          return new ChoiceQuiz({ questions: [
            { question: '4 點 8 除以 0 點 6 等於多少？',
              options: ['8', '0 點 8', '80'],
              answer: 0,
              explanation: '兩邊乘 10 變成 48 除以 6 等於 8。' },
            { question: '3 除以 0 點 25 等於多少？',
              options: ['12', '1 點 2', '0 點 12'],
              answer: 0,
              explanation: '兩邊乘 100，被除數補 0 變成 300 除以 25 等於 12。' +
                '除以小於 1 的數答案變大，合理。' },
            { question: '要把 0 點 125 這個除數變成整數，兩邊要乘多少？',
              options: ['1000', '100', '10'],
              answer: 0,
              explanation: '小數點後有三位，所以乘 1000。' },
            { question: '8 點 5 除以 0 點 6，商取整數，商和餘數分別是多少？',
              options: ['商 14 餘 0 點 1', '商 14 餘 1', '商 1 點 4 餘 0 點 1'],
              answer: 0,
              explanation: '85 除以 6 商 14 餘 1，餘數還原成 0 點 1。' +
                '檢查：0 點 6 乘 14 等於 8 點 4，加 0 點 1 等於 8 點 5。' },
            { question: '為什麼兩邊同時放大相同倍數，商不會變？',
              options: ['因為除法問的是倍數關係，兩邊一起放大倍數關係不變',
                '因為老師說可以', '因為小數點可以隨便移'],
              answer: 0,
              explanation: '這跟分數擴分是同一件事 —— 分數本來就是除法的另一種寫法。' },
          ] });
        } },
      ]},
    ],
  };

  /* ══════════════ 6　長方體與正方體的體積 ══════════════ */
  var volBox = {
    id: 'k5b-math-vol-box', grade: 5, semester: 2, order: 6,
    title: '長方體與正方體的體積',
    subtitle: '公式不用背，數積木就推得出來',
    icon: '🧊', estimatedMinutes: 30,
    objectives: [
      '說出體積就是「裝得下幾個邊長 1 公分的小正方體」',
      '自己從堆積木推出長乘寬乘高',
      '用底面積乘高解釋為什麼正方體是特例',
      '會把複合形體切開或補滿再算',
    ],
    wrapUp: '長乘寬乘高不是三個數字隨便乘。' +
      '長乘寬是「一層鋪幾個」，再乘高是「疊幾層」。' +
      '這樣想，就算忘了公式也推得回來，而且底面積乘高自然就懂了。',
    sections: [

      { heading: '體積在量什麼', blocks: [
        { type: 'text', text: '長度用公分量，面積用平方公分量，體積用「立方公分」量。' },
        { type: 'text', text: '一個立方公分，就是邊長 1 公分的小正方體。' +
          '一個東西的體積是 36 立方公分，意思就是它裝得下 36 個這種小正方體。' },
        { type: 'callout', title: '為什麼叫「立方」', text:
          '一維是長度，二維是平方（面），三維是立方（體）。\n' +
          '名字本身就在說它是幾個方向疊出來的。' },
      ]},

      { heading: '自己數一次', blocks: [
        { type: 'text', text: '下面這個工具可以一層一層堆。先別看公式，自己數數看總共幾個。' },
        { type: 'component', build: function () {
          return new VolumeStack({ L: 4, W: 3, H: 3, max: 5 });
        } },
        { type: 'text', text: '數出來是 36 個。你是怎麼數的？' +
          '大部分人不會一個一個數 —— 會先數一層有幾個，再乘層數。' },
      ]},

      { heading: '公式就是你剛剛的數法', blocks: [
        { type: 'component', build: function () {
          return new LabeledDiagram({
            parts: [
              { icon: '📏', name: '長乘寬 = 一層鋪幾個',
                description: '底面排成 4 乘 3 的方陣，一層就是 12 個。這其實就是底面積。' },
              { icon: '🧱', name: '再乘高 = 疊幾層',
                description: '疊了 3 層，所以 12 乘 3 等於 36 個。' },
              { icon: '🧊', name: '所以體積 = 長乘寬乘高',
                description: '三個數字相乘不是規定，是「一層幾個」再「幾層」的簡寫。' },
            ],
            caption: '公式是把你剛剛數積木的動作寫成算式而已。',
          });
        } },
        { type: 'callout', title: '更通用的說法', text:
          '體積 = 底面積 乘 高。\n' +
          '長方體的底面是長方形，底面積就是長乘寬，所以才寫成長乘寬乘高。\n' +
          '換成別的柱體（底面是三角形、圓形），公式還是底面積乘高 —— 這個版本以後一直用得到。' },
      ]},

      { heading: '正方體是特例', blocks: [
        { type: 'text', text: '正方體的長、寬、高都一樣，所以體積就是邊長乘邊長乘邊長。' },
        { type: 'component', build: function () {
          return new VolumeStack({ L: 3, W: 3, H: 3, max: 5 });
        } },
        { type: 'text', text: '邊長 3 公分的正方體，體積是 3 乘 3 乘 3 等於 27 立方公分。' },
        { type: 'component', build: function () {
          return new ChoiceQuiz({ questions: [
            { question: '邊長 4 公分的正方體，體積是多少？',
              options: ['64 立方公分', '16 立方公分', '12 立方公分'],
              answer: 0,
              explanation: '4 乘 4 乘 4 等於 64。注意是三個 4 相乘，不是兩個。' },
            { question: '正方體的邊長變成 2 倍，體積變成幾倍？',
              options: ['8 倍', '2 倍', '4 倍'],
              answer: 0,
              explanation: '長寬高都變 2 倍，2 乘 2 乘 2 等於 8 倍。' +
                '這就是為什麼大一點點的箱子，裝得下的東西多很多。' },
          ] });
        } },
      ]},

      { heading: '複合形體：切開或補滿', blocks: [
        { type: 'text', text: '考卷上常常出現像階梯、像凹字形的立體。方法只有兩種。' },
        { type: 'component', build: function () {
          return new CompareToggle({ options: [
            { label: '切開法', note: '把它切成兩個長方體，各算各的體積再相加。' +
              '畫一條線把圖切開，標出每一塊的長寬高，比較不容易算錯。' },
            { label: '補滿法', note: '把缺角補成一個完整的大長方體，' +
              '算出大的體積，再減掉補上去那一塊。缺一個角的時候這招比較快。' },
          ] });
        } },
        { type: 'callout', title: '怎麼選', text:
          '缺一小塊 → 補滿法比較快。\n' +
          '形狀像兩塊黏在一起 → 切開法比較直覺。\n' +
          '兩種都對，挑你比較不會算錯的那一種。' },
      ]},

      { heading: '小測驗', blocks: [
        { type: 'component', build: function () {
          return new ChoiceQuiz({ questions: [
            { question: '長 5 公分、寬 4 公分、高 2 公分的長方體，體積是多少？',
              options: ['40 立方公分', '11 立方公分', '20 立方公分'],
              answer: 0,
              explanation: '一層 5 乘 4 等於 20 個，疊 2 層，共 40 個。' },
            { question: '一個長方體體積 60 立方公分，底面積 12 平方公分，高是多少？',
              options: ['5 公分', '72 公分', '48 公分'],
              answer: 0,
              explanation: '體積等於底面積乘高，所以高等於 60 除以 12 等於 5。' },
            { question: '體積的單位為什麼是「立方」公分？',
              options: ['因為它是用邊長 1 公分的小正方體堆出來的', '因為要乘三次', '因為是立體的'],
              answer: 0,
              explanation: '單位說的是「用什麼東西去量」。體積用小正方體去量，所以叫立方公分。' },
            { question: '邊長 10 公分的正方體，體積是多少？',
              options: ['1000 立方公分', '100 立方公分', '30 立方公分'],
              answer: 0,
              explanation: '10 乘 10 乘 10 等於 1000。這個數字很重要，下一課會用到。' },
            { question: '算複合形體的體積，有哪兩種做法？',
              options: ['切成幾塊分別算再相加，或補成大長方體再減掉',
                '只能切開算', '只能用公式'],
              answer: 0,
              explanation: '切開和補滿都對，看哪一種比較好算。' },
          ] });
        } },
      ]},
    ],
  };

  /* ══════════════ 7　體積與容積的單位換算 ══════════════ */
  var volUnit = {
    id: 'k5b-math-vol-unit', grade: 5, semester: 2, order: 7,
    title: '體積與容積的單位換算',
    subtitle: '1 立方公分為什麼剛好是 1 毫升',
    icon: '🥤', estimatedMinutes: 26,
    objectives: [
      '說出體積和容積的差別',
      '記得並解釋 1 立方公分等於 1 毫升',
      '說出為什麼長度放大 10 倍，體積會放大 1000 倍',
      '會在立方公分、毫升、公升、立方公尺之間換算',
    ],
    wrapUp: '這一課的換算數字看起來很多，其實只有一句話：' +
      '長度差 10 倍，體積就差 1000 倍。知道這句，其他全部推得出來。',
    sections: [

      { heading: '體積和容積差在哪', blocks: [
        { type: 'component', build: function () {
          return new CompareToggle({ options: [
            { label: '體積', note: '這個東西本身佔掉多少空間 —— 從外面量。' +
              '一個實心鐵塊也有體積。' },
            { label: '容積', note: '這個容器裡面裝得下多少 —— 從裡面量。' +
              '只有空心的容器才有容積。' },
          ] });
        } },
        { type: 'callout', title: '所以同一個杯子有兩個數字', text:
          '一個玻璃杯，外面量出來的體積比裡面量出來的容積大 ——\n' +
          '差的就是杯壁和杯底的厚度。\n' +
          '題目說「這個盒子可以裝多少」是容積，要用內側的長寬高算。' },
      ]},

      { heading: '1 立方公分 = 1 毫升', blocks: [
        { type: 'text', text: '這不是巧合，是當初定單位的時候就這樣訂的。' +
          '邊長 1 公分的小正方體，裝滿水剛好是 1 毫升。' },
        { type: 'component', build: function () {
          return new LabeledDiagram({
            parts: [
              { icon: '🧊', name: '1 立方公分',
                description: '邊長 1 公分的小正方體所佔的空間。用來說「多大」。' },
              { icon: '💧', name: '1 毫升',
                description: '那個小正方體裝得下的水量。用來說「裝多少」。' },
              { icon: '🫙', name: '1000 毫升 = 1 公升',
                description: '邊長 10 公分的正方體，體積 1000 立方公分，剛好裝 1 公升。' },
            ],
            caption: '同一個空間，看你在問「多大」還是「裝多少」，換一個單位講而已。',
          });
        } },
      ]},

      { heading: '為什麼長度 10 倍，體積 1000 倍', blocks: [
        { type: 'text', text: '1 公尺等於 100 公分。那 1 立方公尺等於幾立方公分？' +
          '很多人直覺回答 100，那是錯的。' },
        { type: 'text', text: '1 立方公尺是邊長 1 公尺的正方體，也就是邊長 100 公分。' +
          '體積是 100 乘 100 乘 100 等於 1000000 立方公分。' },
        { type: 'callout', title: '因為三個方向都放大了', text:
          '長度只放大一個方向，面積放大兩個方向，體積放大三個方向。\n' +
          '長度 10 倍 → 面積 100 倍 → 體積 1000 倍。\n' +
          '這是體積換算唯一要記的事，其他都從這裡推。' },
        { type: 'component', build: function () {
          return new ChoiceQuiz({ questions: [
            { question: '1 立方公尺等於多少立方公分？',
              options: ['1000000', '100', '10000'],
              answer: 0,
              explanation: '100 乘 100 乘 100。三個方向都要乘。' },
            { question: '1 立方公尺等於多少公升？',
              options: ['1000 公升', '100 公升', '1 公升'],
              answer: 0,
              explanation: '1000000 立方公分等於 1000000 毫升，除以 1000 等於 1000 公升。' },
          ] });
        } },
      ]},

      { heading: '換算練習', blocks: [
        { type: 'component', build: function () {
          return new TapPairing({
            left: [
              { id: 'a', text: '1 公升' },
              { id: 'b', text: '1 立方公尺' },
              { id: 'c', text: '500 毫升' },
              { id: 'd', text: '2500 立方公分' },
            ],
            right: [
              { id: 'r1', text: '1000 立方公分' },
              { id: 'r2', text: '1000 公升' },
              { id: 'r3', text: '500 立方公分' },
              { id: 'r4', text: '2 點 5 公升' },
            ],
            pairs: { a: 'r1', b: 'r2', c: 'r3', d: 'r4' },
          });
        } },
      ]},

      { heading: '算容積的時候要量內側', blocks: [
        { type: 'text', text: '一個木盒，外側長 22 公分、寬 12 公分、高 12 公分，木板厚 1 公分。' +
          '它裝得下多少水？' },
        { type: 'text', text: '左右各厚 1 公分，所以內側長是 22 減 2 等於 20 公分，' +
          '寬是 12 減 2 等於 10 公分。' },
        { type: 'text', text: '高要小心：只有底部有板子，上面是開口，所以內側高是 12 減 1 等於 11 公分。' },
        { type: 'text', text: '容積是 20 乘 10 乘 11 等於 2200 立方公分，也就是 2 點 2 公升。' },
        { type: 'callout', title: '最容易錯的一步', text:
          '長和寬要減兩次厚度（兩邊都有板子），高只減一次（底部有、開口沒有）。\n' +
          '題目如果說是「有蓋子的盒子」，高就要減兩次。看清楚再算。' },
      ]},

      { heading: '小測驗', blocks: [
        { type: 'component', build: function () {
          return new ChoiceQuiz({ questions: [
            { question: '3500 毫升等於多少公升？',
              options: ['3 點 5 公升', '35 公升', '0 點 35 公升'],
              answer: 0,
              explanation: '1000 毫升等於 1 公升，所以除以 1000。' },
            { question: '一個水族箱內側長 50 公分、寬 30 公分、水深 20 公分，裝了多少公升的水？',
              options: ['30 公升', '3 公升', '300 公升'],
              answer: 0,
              explanation: '50 乘 30 乘 20 等於 30000 立方公分，等於 30000 毫升，等於 30 公升。' },
            { question: '體積和容積的差別是什麼？',
              options: ['體積從外面量，容積量裡面裝得下多少', '完全一樣', '體積比較大'],
              answer: 0,
              explanation: '實心的東西只有體積，沒有容積。' },
            { question: '為什麼 1 立方公尺是 1000000 立方公分，而不是 100？',
              options: ['因為長寬高三個方向各放大 100 倍', '因為算錯了', '因為公尺比較大'],
              answer: 0,
              explanation: '100 乘 100 乘 100。長度 100 倍，體積就是 100 的三次方倍。' },
            { question: '一個沒有蓋子的盒子，外側高 10 公分，板子厚 1 公分，內側高多少？',
              options: ['9 公分', '8 公分', '10 公分'],
              answer: 0,
              explanation: '只有底部有板子，所以只減一次。有蓋子才減兩次。' },
          ] });
        } },
      ]},
    ],
  };

  /* ══════════════ 8　生活中的大單位 ══════════════ */
  var bigUnit = {
    id: 'k5b-math-bigunit', grade: 5, semester: 2, order: 8,
    title: '生活中的大單位',
    subtitle: '萬、億、兆，還有公頃到底多大',
    icon: '🌏', estimatedMinutes: 26,
    objectives: [
      '用四位一節讀出很大的數',
      '說出萬、億、兆之間差幾倍',
      '知道公畝、公頃、平方公里的關係',
      '用操場、教室當參考，估計一公頃大概多大',
    ],
    wrapUp: '大單位不是拿來背的，是拿來「想像」的。' +
      '看到新聞說某個開發案占地 50 公頃，你腦中要浮出大概幾個操場，那才算真的懂。',
    sections: [

      { heading: '為什麼需要大單位', blocks: [
        { type: 'text', text: '臺灣的面積寫成 36197000000 平方公尺，' +
          '你要數好幾次才知道有幾位數。' },
        { type: 'text', text: '換成 36197 平方公里，一眼就讀得出來。' +
          '大單位存在的理由就這一個：讓數字回到人看得懂的大小。' },
      ]},

      { heading: '四位一節：萬、億、兆', blocks: [
        { type: 'text', text: '中文的大數是「四位一節」。每往上跳一節，就是乘 10000。' },
        { type: 'component', build: function () {
          return new LabeledDiagram({
            parts: [
              { icon: '🔢', name: '一　十　百　千',
                description: '第一節，從 1 到 9999。' },
              { icon: '🔟', name: '萬',
                description: '1 萬等於 10000。第二節是萬、十萬、百萬、千萬。' },
              { icon: '💠', name: '億',
                description: '1 億等於 1 萬個萬，也就是 100000000（八個 0）。' },
              { icon: '🌐', name: '兆',
                description: '1 兆等於 1 萬個億，也就是 1 後面十二個 0。' },
            ],
            caption: '每一節四位，節跟節之間差 10000 倍。讀數字的時候從右邊每四位畫一條線就好。',
          });
        } },
        { type: 'callout', title: '為什麼容易搞混', text:
          '因為阿拉伯數字是三位一撇（千分位逗號），中文卻是四位一節。\n' +
          '兩套切法不一樣，所以看到有逗號的數字要自己重新數四位，不能照著逗號唸。' },
        { type: 'component', build: function () {
          return new ChoiceQuiz({ questions: [
            { question: '1 億等於多少萬？',
              options: ['1 萬萬', '100 萬', '1000 萬'],
              answer: 0,
              explanation: '億是萬的上一節，差 10000 倍，所以 1 億等於 10000 萬。' },
            { question: '35000000 讀作多少？',
              options: ['三千五百萬', '三百五十萬', '三億五千萬'],
              answer: 0,
              explanation: '從右邊數四位畫線：3500 萬。所以是三千五百萬。' },
          ] });
        } },
      ]},

      { heading: '面積的大單位', blocks: [
        { type: 'text', text: '量土地不用平方公尺，太小了。常用的是公畝、公頃、平方公里。' },
        { type: 'component', build: function () {
          return new TapPairing({
            left: [
              { id: 'a', text: '1 公畝' },
              { id: 'b', text: '1 公頃' },
              { id: 'c', text: '1 平方公里' },
              { id: 'd', text: '1 公頃等於幾公畝' },
            ],
            right: [
              { id: 'r1', text: '100 平方公尺（邊長 10 公尺的正方形）' },
              { id: 'r2', text: '10000 平方公尺（邊長 100 公尺的正方形）' },
              { id: 'r3', text: '100 公頃' },
              { id: 'r4', text: '100 公畝' },
            ],
            pairs: { a: 'r1', b: 'r2', c: 'r3', d: 'r4' },
          });
        } },
        { type: 'callout', title: '規律很好記', text:
          '公畝 → 公頃 → 平方公里，每一階都是 100 倍。\n' +
          '因為邊長每次放大 10 倍，面積就放大 100 倍。\n' +
          '跟上一課的體積一樣，都是「邊長放大幾倍，就自乘幾次」。' },
      ]},

      { heading: '一公頃到底多大', blocks: [
        { type: 'text', text: '數字講完了，但是你心裡還是沒有畫面。用學校來想。' },
        { type: 'component', build: function () {
          return new CompareToggle({ options: [
            { label: '一間教室', note: '大約 9 公尺乘 8 公尺，等於 72 平方公尺。' +
              '一公頃大約是 139 間教室。' },
            { label: '一個操場', note: '標準 200 公尺跑道的操場大約 0 點 5 公頃。' +
              '所以一公頃大約是兩個操場。' },
            { label: '一座大安森林公園', note: '大約 26 公頃，也就是五十幾個操場。' },
          ] });
        } },
        { type: 'callout', title: '養成一個習慣', text:
          '看到大數字，先換成你認識的東西。\n' +
          '「這個案子 50 公頃」= 大約 100 個操場。\n' +
          '能換得出來，才表示你真的讀懂那則新聞。' },
      ]},

      { heading: '讀懂新聞裡的大數字', blocks: [
        { type: 'text', text: '新聞常寫「某公司年營收 1 點 2 兆元」。那是多少？' },
        { type: 'text', text: '1 兆是 1 後面十二個 0。1 點 2 兆就是 1200000000000 元。' +
          '如果臺灣有 2300 萬人，平均每個人要花 5 萬多元在這家公司。' },
        { type: 'callout', title: '這才是大單位的用處', text:
          '不是為了寫得比較短，是為了讓你能跟別的東西比。\n' +
          '算不出「平均每人多少」，那個兆對你來說只是一個很長的數字而已。' },
      ]},

      { heading: '小測驗', blocks: [
        { type: 'component', build: function () {
          return new ChoiceQuiz({ questions: [
            { question: '1 公頃等於多少平方公尺？',
              options: ['10000', '100', '1000'],
              answer: 0,
              explanation: '邊長 100 公尺的正方形，100 乘 100 等於 10000 平方公尺。' },
            { question: '1 平方公里等於多少公頃？',
              options: ['100 公頃', '1000 公頃', '10 公頃'],
              answer: 0,
              explanation: '邊長 1000 公尺，面積 1000000 平方公尺，除以 10000 等於 100 公頃。' },
            { question: '4 億寫成數字，1 後面接幾個 0 的形式是什麼？',
              options: ['400000000', '40000000', '4000000000'],
              answer: 0,
              explanation: '1 億是 100000000（八個 0），4 億就是 4 後面八個 0。' },
            { question: '一塊地 3 公頃，大約等於幾個 200 公尺跑道的操場？',
              options: ['大約 6 個', '大約 3 個', '大約 30 個'],
              answer: 0,
              explanation: '一個操場大約 0 點 5 公頃，3 除以 0 點 5 等於 6。' },
            { question: '中文大數為什麼容易讀錯？',
              options: ['因為中文四位一節，但數字的逗號是三位一撇，兩套切法不同',
                '因為 0 太多', '因為沒有規律'],
              answer: 0,
              explanation: '看到逗號不要照著唸，要自己從右邊重新數四位。' },
          ] });
        } },
      ]},
    ],
  };

  /* ══════════════ 9　比率 ══════════════ */
  var ratio = {
    id: 'k5b-math-ratio', grade: 5, semester: 2, order: 9,
    title: '比率',
    subtitle: '誰是基準量，決定了整題的答案',
    icon: '⚖️', estimatedMinutes: 26,
    objectives: [
      '說出比率是比較量除以基準量',
      '在題目裡正確找出基準量',
      '說明比率為什麼沒有單位',
      '知道比率可以大於 1，也可以等於 1',
    ],
    wrapUp: '比率只有一個公式：比較量除以基準量。' +
      '會算的人很多，會找基準量的人比較少 —— 這一課真正要練的是後面那件事。',
    sections: [

      { heading: '比率在回答什麼問題', blocks: [
        { type: 'text', text: '「是幾倍」或者「佔幾分之幾」—— 這兩個問題的答案都是比率。' },
        { type: 'text', text: '全班 30 人，女生 12 人。女生佔全班的比率是 12 除以 30 等於 0 點 4。' },
        { type: 'component', build: function () {
          return new LabeledDiagram({
            parts: [
              { icon: '📐', name: '基準量',
                description: '拿來當成「1」的那個量。上面的例子是全班 30 人。' },
              { icon: '🔎', name: '比較量',
                description: '拿來跟基準量比的那個量。上面的例子是女生 12 人。' },
              { icon: '🟰', name: '比率 = 比較量 ÷ 基準量',
                description: '12 除以 30 等於 0 點 4。可以寫成小數、分數，或是百分率。' },
            ],
            caption: '三個量知道其中兩個就能求第三個，跟分數應用題是同一個骨架。',
          });
        } },
      ]},

      { heading: '基準量是誰：最常錯的一步', blocks: [
        { type: 'text', text: '中文有幾個固定說法在指出基準量，認得它們就不會錯。' },
        { type: 'callout', title: '找基準量的三個信號', text:
          '「佔……的」 → 「的」前面是基準量。女生佔全班的 → 基準量是全班。\n' +
          '「是……的幾倍」 → 「的」前面是基準量。甲是乙的 3 倍 → 基準量是乙。\n' +
          '「對……而言」「以……為基準」 → 後面那個就是基準量。' },
        { type: 'component', build: function () {
          return new SortBuckets({
            buckets: [
              { id: 'all', label: '基準量是「全部」' },
              { id: 'part', label: '基準量是「其中一部分」' },
            ],
            items: [
              { text: '男生佔全班的比率', bucket: 'all',
                why: '「全班的」—— 基準量是全班人數。' },
              { text: '男生人數是女生的幾倍', bucket: 'part',
                why: '「女生的」—— 基準量是女生，不是全班。' },
              { text: '及格人數佔應考人數的比率', bucket: 'all',
                why: '「應考人數的」—— 基準量是全部應考的人。' },
              { text: '今年營收是去年的幾倍', bucket: 'part',
                why: '「去年的」—— 基準量是去年，去年不是「全部」。' },
              { text: '已讀頁數佔全書的比率', bucket: 'all',
                why: '「全書的」—— 基準量是整本書。' },
            ],
            wide: true,
          });
        } },
      ]},

      { heading: '比率沒有單位', blocks: [
        { type: 'text', text: '12 人 除以 30 人，單位「人」上下約掉了，所以答案是 0 點 4，' +
          '不是 0 點 4 人。' },
        { type: 'callout', title: '所以比率可以跨領域比較', text:
          '甲班 30 人中 12 人近視，乙班 45 人中 18 人近視。\n' +
          '人數不一樣，沒辦法直接比。但是比率都是 0 點 4，一樣。\n' +
          '這就是比率的用處 —— 把大小不同的東西放到同一個尺上比。' },
        { type: 'component', build: function () {
          return new ChoiceQuiz({ questions: [
            { question: '甲班 25 人有 15 人參加社團，乙班 40 人有 22 人參加。哪一班的參加比率高？',
              options: ['甲班', '乙班', '一樣'],
              answer: 0,
              explanation: '甲班 15 除以 25 等於 0 點 6，乙班 22 除以 40 等於 0 點 55。甲班比較高。' +
                '人數多的那一班比率不一定高。' },
            { question: '比率為什麼沒有單位？',
              options: ['因為兩個量的單位相同，相除時約掉了', '因為規定不能寫', '因為是小數'],
              answer: 0,
              explanation: '人除以人、公斤除以公斤，單位都會消掉。' },
          ] });
        } },
      ]},

      { heading: '比率可以大於 1', blocks: [
        { type: 'text', text: '很多人以為比率一定介於 0 和 1 之間。那只在「比較量是基準量的一部分」' +
          '的時候才成立。' },
        { type: 'component', build: function () {
          return new CompareToggle({ options: [
            { label: '比率小於 1', note: '比較量比基準量小。女生 12 人佔全班 30 人，' +
              '比率 0 點 4。' },
            { label: '比率等於 1', note: '兩個量一樣大。今年和去年人數相同，比率 1，' +
              '也就是沒有變。' },
            { label: '比率大於 1', note: '比較量比基準量大。今年 36 人，去年 30 人，' +
              '今年是去年的 1 點 2 倍。' },
          ] });
        } },
      ]},

      { heading: '小測驗', blocks: [
        { type: 'component', build: function () {
          return new ChoiceQuiz({ questions: [
            { question: '一場比賽投籃 20 次進 13 次，命中率是多少？',
              options: ['0 點 65', '0 點 35', '1 點 54'],
              answer: 0,
              explanation: '13 除以 20 等於 0 點 65。基準量是投籃總次數。' },
            { question: '甲繩 150 公分，乙繩 120 公分。甲是乙的幾倍？',
              options: ['1 點 25 倍', '0 點 8 倍', '1 點 5 倍'],
              answer: 0,
              explanation: '「是乙的」所以基準量是乙。150 除以 120 等於 1 點 25。' },
            { question: '上一題，乙是甲的幾倍？',
              options: ['0 點 8 倍', '1 點 25 倍', '一樣'],
              answer: 0,
              explanation: '基準量換成甲了。120 除以 150 等於 0 點 8。' +
                '同樣兩條繩子，問法不同答案就不同 —— 這就是基準量的重要性。' },
            { question: '果汁 300 毫升中有 45 毫升是原汁，原汁的比率是多少？',
              options: ['0 點 15', '6 點 67', '0 點 85'],
              answer: 0,
              explanation: '45 除以 300 等於 0 點 15。' },
            { question: '解比率題目最關鍵的一步是什麼？',
              options: ['先確定誰是基準量', '先把數字相除', '先化成小數'],
              answer: 0,
              explanation: '基準量找錯，後面全錯。公式只有一行，難的是這一步。' },
          ] });
        } },
      ]},
    ],
  };

  /* ══════════════ 10　百分率 ══════════════ */
  var percent = {
    id: 'k5b-math-pct', grade: 5, semester: 2, order: 10,
    title: '百分率',
    subtitle: '把基準量當成 100 來看',
    icon: '💯', estimatedMinutes: 30,
    objectives: [
      '在比率、百分率、小數、分數四種寫法之間互換',
      '算出打折之後的價錢，並說出折數的基準量是誰',
      '分辨「增加百分之幾」和「是原來的百分之幾」',
      '看出只給百分率、不給基準量的數字為什麼可能誤導人',
    ],
    wrapUp: '百分率只是「基準量固定成 100」的比率，沒有新東西。' +
      '但是它在生活裡出現得最多，也最常被拿來唬人 —— 所以最後那一段才是這一課的重點。',
    sections: [

      { heading: '百分率就是分母 100 的比率', blocks: [
        { type: 'text', text: '比率 0 點 4，意思是「基準量當成 1 的話，比較量是 0 點 4」。' },
        { type: 'text', text: '百分率是把基準量當成 100：0 點 4 就是 40%，讀作百分之四十。' },
        { type: 'callout', title: '為什麼要多一種寫法', text:
          '因為 0 點 4 和 0 點 35 這種小數，比起來不直觀。\n' +
          '40% 和 35% 一看就知道差 5 個百分點。\n' +
          '百分率存在的理由是「好比較、好講」，不是「比較精確」。' },
      ]},

      { heading: '四種寫法互換', blocks: [
        { type: 'text', text: '同一件事有四種穿法：分數、小數、比率、百分率。' +
          '考試常常要你換來換去。' },
        { type: 'component', build: function () {
          return new TapPairing({
            left: [
              { id: 'a', text: '四分之一' },
              { id: 'b', text: '0 點 6' },
              { id: 'c', text: '五分之四' },
              { id: 'd', text: '1 點 5' },
            ],
            right: [
              { id: 'r1', text: '25%' },
              { id: 'r2', text: '60%' },
              { id: 'r3', text: '80%' },
              { id: 'r4', text: '150%' },
            ],
            pairs: { a: 'r1', b: 'r2', c: 'r3', d: 'r4' },
          });
        } },
        { type: 'callout', title: '換算方法', text:
          '小數換百分率：乘 100，加上百分號。0 點 6 → 60%。\n' +
          '百分率換小數：去掉百分號，除以 100。35% → 0 點 35。\n' +
          '分數換百分率：先除成小數，再乘 100。五分之四 → 0 點 8 → 80%。' },
      ]},

      { heading: '打折：折數的基準量是原價', blocks: [
        { type: 'text', text: '臺灣說的「打八折」，是指賣原價的 80%，不是減掉 80%。' },
        { type: 'text', text: '原價 500 元打八折：500 乘 0 點 8 等於 400 元。' },
        { type: 'component', build: function () {
          return new CompareToggle({ options: [
            { label: '打八折', note: '付原價的 80%。500 元變 400 元，便宜 100 元。' },
            { label: '打七五折', note: '付原價的 75%。500 元變 375 元。' +
              '「七五折」不是 7 點 5 成，是 75%。' },
            { label: '折價 80%', note: '這個說法是減掉 80%，只付 20%。' +
              '500 元變 100 元 —— 跟打八折差很多，看廣告要看清楚寫法。' },
          ] });
        } },
        { type: 'component', build: function () {
          return new ChoiceQuiz({ questions: [
            { question: '一件 1200 元的外套打七折，要付多少？',
              options: ['840 元', '360 元', '1200 元'],
              answer: 0,
              explanation: '1200 乘 0 點 7 等於 840。打七折是付原價的 70%。' },
            { question: '打八折之後是 400 元，原價多少？',
              options: ['500 元', '480 元', '320 元'],
              answer: 0,
              explanation: '已知部分求整份，用除。400 除以 0 點 8 等於 500。' },
          ] });
        } },
      ]},

      { heading: '增加百分之幾，基準量是「原來」', blocks: [
        { type: 'text', text: '從 200 增加到 250，增加了百分之幾？' },
        { type: 'text', text: '增加的量是 50，基準量是「原來的」200。' +
          '50 除以 200 等於 0 點 25，也就是增加了 25%。' },
        { type: 'callout', title: '兩個很像但不一樣的問法', text:
          '「增加了百分之幾」→ 增加量 ÷ 原來 = 50 ÷ 200 = 25%。\n' +
          '「是原來的百分之幾」→ 現在 ÷ 原來 = 250 ÷ 200 = 125%。\n' +
          '一個 25%，一個 125%，差在分子是「增加的部分」還是「全部」。' },
        { type: 'component', build: function () {
          return new ChoiceQuiz({ questions: [
            { question: '價格從 80 元漲到 100 元，漲了百分之幾？',
              options: ['25%', '20%', '125%'],
              answer: 0,
              explanation: '漲了 20 元，基準量是原價 80。20 除以 80 等於 0 點 25。' },
            { question: '價格從 100 元跌到 80 元，跌了百分之幾？',
              options: ['20%', '25%', '80%'],
              answer: 0,
              explanation: '跌了 20 元，基準量變成原價 100。20 除以 100 等於 0 點 2。' +
                '同樣差 20 元，漲和跌的百分比不一樣，因為基準量換了。' },
          ] });
        } },
      ]},

      { heading: '漲 20% 再跌 20% 回不到原點', blocks: [
        { type: 'text', text: '100 元漲 20% 變 120 元。再跌 20% 呢？' },
        { type: 'text', text: '第二次的基準量是 120，不是 100。' +
          '120 的 20% 是 24，所以跌到 96 元 —— 比原來少了 4 元。' },
        { type: 'callout', title: '為什麼', text:
          '漲的時候基準量是 100，跌的時候基準量已經變成 120 了。\n' +
          '同樣是 20%，基準量比較大，減掉的金額就比較多。\n' +
          '這是百分率最容易被誤用的地方，也是很多廣告的手法。' },
      ]},

      { heading: '只給百分率不給基準量，要小心', blocks: [
        { type: 'text', text: '「本店回購率成長 200%」聽起來很厲害。' +
          '但是如果原本只有 2 個人回購，成長 200% 也不過是 6 個人。' },
        { type: 'text', text: '「九成的使用者推薦」—— 問題是總共問了幾個人？' +
          '問 10 個人有 9 個推薦，跟問 10000 個人有 9000 個推薦，說服力差很多。' },
        { type: 'callout', title: '看到百分率要追問一句', text:
          '「基準量是多少？」\n' +
          '百分率本身沒有錯，問題在於只給百分率、把基準量藏起來。\n' +
          '這是數學課裡最實用的一招：知道該追問什麼。' },
        { type: 'component', build: function () {
          return new ChoiceQuiz({ questions: [
            { question: '「成長 200%」代表什麼？',
              options: ['變成原來的 3 倍', '變成原來的 2 倍', '變成原來的 200 倍'],
              answer: 0,
              explanation: '成長 200% 是「增加了原來的 200%」，所以是原來加上兩倍，共 3 倍。' +
                '「是原來的 200%」才是 2 倍 —— 兩種說法要分清楚。' },
            { question: '為什麼只看百分率可能被誤導？',
              options: ['因為看不到基準量有多大', '因為百分率不準確', '因為百分率很難算'],
              answer: 0,
              explanation: '從 2 變 6 和從 2000 變 6000，成長率一樣，意義差很多。' },
          ] });
        } },
      ]},

      { heading: '小測驗', blocks: [
        { type: 'component', build: function () {
          return new ChoiceQuiz({ questions: [
            { question: '0 點 375 換成百分率是多少？',
              options: ['37 點 5%', '3 點 75%', '375%'],
              answer: 0,
              explanation: '小數乘 100 加百分號。' },
            { question: '全班 40 人，有 14 人戴眼鏡，戴眼鏡的百分率是多少？',
              options: ['35%', '14%', '28%'],
              answer: 0,
              explanation: '14 除以 40 等於 0 點 35，也就是 35%。' },
            { question: '一本書原價 320 元，打七五折，要付多少？',
              options: ['240 元', '80 元', '245 元'],
              answer: 0,
              explanation: '320 乘 0 點 75 等於 240。' },
            { question: '某商品 500 元漲價 10% 之後，又降價 10%，現在多少錢？',
              options: ['495 元', '500 元', '505 元'],
              answer: 0,
              explanation: '漲到 550，再降 550 的 10% 也就是 55，變成 495。' +
                '回不到 500，因為第二次的基準量變大了。' },
            { question: '看到「使用者滿意度 95%」，最該追問什麼？',
              options: ['總共問了多少人（基準量）', '是哪一天問的', '誰算的'],
              answer: 0,
              explanation: '沒有基準量的百分率，說服力是不確定的。' },
          ] });
        } },
      ]},
    ],
  };

  /* ── 註冊 ──
     順序跟闖關站五下數學題庫的十課一一對應：
       單元 1 分數的乘法與除法 → 1、2、3
       單元 2 小數的除法       → 4、5
       單元 3 體積與大單位     → 6、7、8
       單元 4 比率與百分率     → 9、10            */
  window.LESSON_PACKS = window.LESSON_PACKS || [];
  window.LESSON_PACKS.push({
    key: 'math', subject: '數學', icon: '🚀',
    grade: 5, term: '下', version: 'kang', versionName: '康軒版',
    note: '十個單元，對齊闖關站五下數學的十課，一課一個單元。' +
      '大單元怎麼分、第幾課，要等康軒課本目錄到了才能確定；每一課教的內容不受影響。',
    units: [fracMul, fracDiv, fracApp, decInt, decDec,
            volBox, volUnit, bigUnit, ratio, percent],
  });
})();
