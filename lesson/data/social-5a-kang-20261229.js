/**
 * 五上社會（康軒）· 引導式教學
 * 2026-12-28
 *
 * 取代 social-5a-kang-20261224.js，照康軒課本目錄對齊，
 * 和題庫 quest/data/social-5a-kang-20261224.js 同一套結構。
 *
 * 跟上一版比動了三個地方：
 *   「臺灣的地形」從單元 1 搬到單元 2 —— 課本裡它是單元 2 第 1 課。
 *   單元 1 補上「規矩是誰訂的？」和「法律為什麼跟你有關」兩段。
 *     上一版完全沒有公民這一塊，而那是課本單元 1 的三分之二。
 *   單元 4 的「清朝來了之後」換成「大航海時代留下了什麼」。
 *     課本第 1 頁的時間軸寫明清帝國時期在五下，那一段放錯學期了；
 *     「留下了什麼」則是課本單元 4 的第 3 課，上一版缺。
 *
 * 社會科最容易變成「背一堆專有名詞和年份」。這裡刻意反過來做：
 * 每個單元都先問一個「為什麼」，名詞是回答那個為什麼的時候順便出現的。
 * 歷史的部分用排時間軸，因為小孩真正要會的是先後順序，不是默寫西元幾年。
 *
 * ── 2026-12-28 這一版加了什麼 ──
 * 上一版二十七個互動裡有十一個是「丟籃子」，而丟籃子測不到社會科最難的
 * 三件事：兩條線同時在走、一件事有好幾個原因、三個東西容易混在一起。
 * 所以每個單元補一段，用 g5-widgets-history-20261228.js 的三個新元件：
 *
 *   單元 1　CompareGrid　風俗習慣／道德／法律，同三個問題問一遍
 *           —— 光看定義分不出來，並排填完就看得到「只有法律會被國家罰」。
 *   單元 2　CompareGrid　山地／平原／盆地／海邊，地形怎麼決定生活
 *           —— 把第 1 段的地形和第 5 段的「人怎麼適應」接起來。
 *   單元 3　CompareGrid　四個史前文化的發現地、工具、代表物
 *           —— 原本的時間軸只排先後，這張表治「四個一直搞混」。
 *   單元 4　WhyBoard　　 鄭成功為什麼來臺灣（三個真原因、三個像原因的）
 *           DualTimeline 臺灣和中國兩條軌道並排，轉折點放 1644
 *           —— 孩子背得出 1662，卻答不出他為什麼反清，因為課本沒把
 *              明朝滅亡放在旁邊。單軌年表排再熟也看不到，要兩條才看得到。
 *              （原本的單軌「把順序排對」就由這個取代，五件事一件沒少。）
 *           CompareGrid　荷蘭／西班牙／鄭氏，各問「為什麼來、怎麼經營、
 *           留下什麼」—— 三個政權混在一起背就會互相蓋掉。
 *   單元 5　CompareGrid　四種史料能告訴我們什麼、要小心什麼
 *           —— 這個單元原本四段全是丟籃子。
 */

'use strict';

(function () {
  var G5 = window.G5;
  var ChoiceQuiz = G5.ChoiceQuiz, SortBuckets = G5.SortBuckets,
      TapPairing = G5.TapPairing, LabeledDiagram = G5.LabeledDiagram,
      CompareToggle = G5.CompareToggle, Timeline = G5.Timeline, El = G5.El,
      DualTimeline = G5.DualTimeline, WhyBoard = G5.WhyBoard,
      CompareGrid = G5.CompareGrid, TimeOrder = G5.TimeOrder;

  /* ══════════════════════════════════════════════
     單元 1：臺灣我的家
     ══════════════════════════════════════════════ */
  var home = {
    id: 'k5a-soc-home',
    grade: 5, semester: '上', order: 1,
    title: '單元 1　臺灣我的家',
    subtitle: '先知道自己站在哪裡，也知道這裡的規矩',
    icon: '🏝️',
    estimatedMinutes: 40,
    objectives: [
      '說得出臺灣的相對位置和範圍',
      '看得懂地圖上的方位、比例尺和圖例',
      '知道經緯線是用來做什麼的',
      '知道北回歸線通過臺灣造成的影響',
      '說得出位置怎麼讓臺灣成為多元文化的地方',
      '分得出風俗習慣、道德和法律的差別',
      '舉得出法律在生活中保護我們的例子',
    ],
    wrapUp: '這個單元有兩條線：一條是「我們住在哪裡」，一條是「這裡的規矩怎麼來的」。' +
      '位置會回到後面的氣候和歷史，規範則會一路用到公民的部分。' +
      '兩條線的共同問題都是：為什麼會變成這樣？',

    sections: [
      {
        heading: '臺灣在哪裡？',
        blocks: [
          {
            type: 'text',
            text: '臺灣位於亞洲大陸的東南方、太平洋的西邊，是一座海島。' +
              '西邊隔著臺灣海峽和中國大陸相望，東邊面對廣闊的太平洋。',
          },
          {
            type: 'text',
            text: '這個位置很關鍵：它剛好卡在東亞的海上交通要道上。' +
              '後面講大航海時代為什麼大家都想要臺灣，答案就在這裡。',
          },
          {
            type: 'component',
            build: function () {
              return new LabeledDiagram({
                caption: '點點看臺灣四周的海域和鄰居',
                parts: [
                  {
                    name: '東邊：太平洋', icon: '🌊',
                    description: '世界最大的海洋。臺灣東部海岸很快就深達數千公尺，' +
                      '所以東部的海看起來特別藍。',
                  },
                  {
                    name: '西邊：臺灣海峽', icon: '⛴️',
                    description: '隔開臺灣和中國大陸，最窄的地方大約 130 公里。' +
                      '海峽較淺，是重要的漁場。',
                  },
                  {
                    name: '北邊：東海', icon: '🧭',
                    description: '往北接著日本的琉球群島。',
                  },
                  {
                    name: '南邊：巴士海峽', icon: '🏝️',
                    description: '隔開臺灣和菲律賓。這裡是颱風常走的路線之一。',
                  },
                ],
              });
            },
          },
        ],
      },

      {
        heading: '地圖上的四樣工具',
        blocks: [
          {
            type: 'text',
            text: '看地圖不是看圖畫，是讀資料。有三樣東西一定要先找到：' +
              '方位、比例尺、圖例。',
          },
          {
            type: 'component',
            build: function () {
              return new LabeledDiagram({
                caption: '點點看每一樣工具',
                parts: [
                  {
                    name: '方位', icon: '🧭',
                    description: '地圖上通常「上北下南、左西右東」。' +
                      '如果有指北針符號，就要以它為準，不能只看習慣。',
                  },
                  {
                    name: '比例尺', icon: '📏',
                    description: '圖上的距離和實際距離的比。' +
                      '例如 1:100000 表示圖上 1 公分等於實際 100000 公分，也就是 1 公里。',
                  },
                  {
                    name: '圖例', icon: '🔣',
                    description: '說明地圖上每個符號、每個顏色代表什麼。' +
                      '不看圖例就看地圖，等於不看說明書就組模型。',
                  },
                  {
                    name: '經線與緯線', icon: '🌐',
                    description: '經線（南北向）定東西位置，緯線（東西向）定南北位置。' +
                      '兩條一交叉，就能說出地球上任何一個精確的點。',
                  },
                ],
              });
            },
          },
          {
            type: 'component',
            build: function () {
              return new ChoiceQuiz({
                questions: [
                  {
                    question: '地圖上比例尺 1:50000，圖上量到 2 公分，實際是多遠？',
                    hint: '2 × 50000 = 100000 公分，再換成公里。',
                    options: ['100 公尺', '1 公里', '10 公里', '100 公里'],
                    answer: 1,
                    explanation: '2 × 50000 = 100000 公分 = 1000 公尺 = 1 公里。',
                  },
                  {
                    question: '要知道地圖上的綠色代表什麼，應該看哪裡？',
                    options: ['比例尺', '圖例', '指北針', '經緯線'],
                    answer: 1,
                    explanation: '圖例就是符號和顏色的說明表。',
                  },
                  {
                    question: '緯線是用來定什麼的？',
                    options: ['東西位置', '南北位置', '海拔高度', '時間'],
                    answer: 1,
                    explanation: '緯線是東西向的線，用來表示南北位置（離赤道多遠）。經線才是定東西位置。',
                  },
                ],
              });
            },
          },
        ],
      },

      {
        heading: '北回歸線穿過臺灣',
        blocks: [
          {
            type: 'text',
            text: '北回歸線大約在北緯 23.5 度，剛好從嘉義、花蓮一帶穿過臺灣。' +
              '這條線把臺灣分成兩半，兩邊的氣候就不太一樣。',
          },
          {
            type: 'text',
            text: '北回歸線以南屬於熱帶，以北屬於副熱帶。' +
              '所以南部全年溫暖、北部冬天會比較涼，這不是巧合。',
          },
          {
            type: 'callout', icon: '☀️', title: '北回歸線是什麼',
            text: '它是太陽直射能到達的最北界線。夏至那天，太陽會直射北回歸線 —— ' +
              '那天中午站在線上，影子會短到幾乎不見。',
          },
          {
            type: 'component',
            build: function () {
              return new ChoiceQuiz({
                questions: [
                  {
                    question: '北回歸線大約在北緯幾度？',
                    options: ['0 度', '23.5 度', '45 度', '66.5 度'],
                    answer: 1,
                    explanation: '北緯 23.5 度。0 度是赤道，66.5 度是北極圈。',
                  },
                  {
                    question: '北回歸線以南的臺灣屬於什麼氣候帶？',
                    options: ['寒帶', '溫帶', '副熱帶', '熱帶'],
                    answer: 3,
                    explanation: '北回歸線以南是熱帶，以北是副熱帶。',
                  },
                ],
              });
            },
          },
        ],
      },


      {
        heading: '規矩是誰訂的？',
        blocks: [
          {
            type: 'text',
            text: '一群人要住在一起，就會長出規矩。過年要吃年夜飯、上課要舉手發言、' +
              '排隊不能插隊 —— 這些都是規矩，但它們不是同一種東西。',
          },
          {
            type: 'text',
            text: '社會規範大致可以分成三種：風俗習慣、道德和法律。' +
              '差別不在「重不重要」，而在「違反了會怎樣」。',
          },
          {
            type: 'component',
            build: function () {
              return new LabeledDiagram({
                caption: '點點看幾種規範的差別',
                parts: [
                  {
                    name: '風俗習慣', icon: '🏮',
                    description: '長期累積下來、大家自然這樣做的事，像過年貼春聯、' +
                      '中秋吃月餅。沒有人規定一定要做，不做也只是覺得怪怪的。',
                  },
                  {
                    name: '道德', icon: '💗',
                    description: '關於「應該怎麼做人」的共同想法，像誠實、守信、幫助別人。' +
                      '違反了會良心不安、也會被別人指責，但不會被國家處罰。',
                  },
                  {
                    name: '法律', icon: '⚖️',
                    description: '由國家制定、對全國人都有效。違反了會受到國家的處罰 —— ' +
                      '這是法律和前面兩種最根本的差別。',
                  },
                  {
                    name: '團體規範', icon: '🏫',
                    description: '班規、校規、隊規這一類，只在那個團體裡有效。' +
                      '通常由成員一起討論訂出來，也可以一起討論修改。',
                  },
                ],
              });
            },
          },
          {
            type: 'component',
            build: function () {
              return new SortBuckets({
                wide: true,
                buckets: [
                  { id: 'c', label: '風俗習慣' },
                  { id: 'm', label: '道德' },
                  { id: 'l', label: '法律' },
                ],
                items: [
                  { text: '過年發紅包', bucket: 'c', why: '長期流傳下來的做法，不做也不會怎樣。' },
                  { text: '看到長輩要問好', bucket: 'm', why: '是做人的道理，沒做會被覺得沒禮貌，但不會被處罰。' },
                  { text: '騎機車要戴安全帽', bucket: 'l', why: '法律規定，沒戴會被開罰單。' },
                  { text: '撿到東西要還給失主', bucket: 'l', why: '這同時是道德也是法律 —— 侵占遺失物是違法的。' },
                  { text: '端午節掛菖蒲', bucket: 'c', why: '節慶習俗，各地做法還不太一樣。' },
                  { text: '答應別人的事要做到', bucket: 'm', why: '守信是道德；除非簽了契約，否則國家不會介入。' },
                ],
              });
            },
          },
          {
            type: 'callout', icon: '🔄', title: '規範是會變的',
            text: '以前覺得理所當然的規矩，現在可能已經改了 —— ' +
              '像以前有些工作被認為「只能男生做」，現在不會這樣想。' +
              '覺得規矩不合理可以提出來討論；但在改掉之前，它還是有效的。' +
              '這就是為什麼校規要透過班會提，而不是自己先不遵守。',
          },
        ],
      },

      {
        heading: '法律為什麼跟你有關',
        blocks: [
          {
            type: 'text',
            text: '很多人覺得法律是大人的事。但你每天都在用它：' +
              '能上學、買到壞掉的東西能退換、照片不能被亂用，背後都是法律。',
          },
          {
            type: 'component',
            build: function () {
              return new LabeledDiagram({
                caption: '點點看法律每天怎麼保護你',
                parts: [
                  {
                    name: '受教育的權利', icon: '🎒',
                    description: '國家有責任讓每個孩子都能上學。這既是權利也是義務。',
                  },
                  {
                    name: '不被欺負的權利', icon: '🛡️',
                    description: '校園霸凌、在網路上散布別人的照片取笑，' +
                      '都可能侵害名譽權和肖像權 —— 網路不是法外之地。',
                  },
                  {
                    name: '買東西的保障', icon: '🧾',
                    description: '買到有瑕疵的商品可以要求退換；' +
                      '網路購物還有七天可以反悔的猶豫期。',
                  },
                  {
                    name: '年齡的保護', icon: '🔞',
                    description: '未滿十八歲不能買菸酒、不能進某些場所。' +
                      '這些限制是為了保護還在成長的人，不是在處罰。',
                  },
                ],
              });
            },
          },
          {
            type: 'text',
            text: '「分級」就是年齡保護最常見的例子。電視、電影和遊戲都要依內容標示分級，' +
              '這不是業者自己高興，是法律規定的，沒照做會被處罰。',
          },
          {
            type: 'callout', icon: '📺', title: '電視節目分成五級',
            text: '普遍級（誰都可以看）、保護級（六歲以上）、輔導十二歲級、輔導十五歲級、' +
              '限制級（滿十八歲）。中間那三級常常被合起來叫「保護輔導級」，' +
              '但它們其實是不同的級別，年齡也不一樣。',
          },
          {
            type: 'component',
            build: function () {
              return new SortBuckets({
                wide: true,
                buckets: [
                  { id: 'g', label: '普遍級' },
                  { id: 'p', label: '保護級' },
                  { id: 'c', label: '輔導級' },
                  { id: 'r', label: '限制級' },
                ],
                items: [
                  { text: '闔家觀賞的卡通', bucket: 'g', why: '普遍級：任何年齡都可以看。' },
                  { text: '標示「輔 12 級」的節目', bucket: 'c', why: '未滿十二歲不宜觀賞，是輔導級的其中一級。' },
                  { text: '標示「輔 15 級」的節目', bucket: 'c', why: '未滿十五歲不宜觀賞，是輔導級的另一級。' },
                  { text: '有打鬥情節的冒險片', bucket: 'p', why: '保護級：未滿六歲不可以看，六到十二歲要家長陪。和輔導級不是同一級。' },
                  { text: '滿十八歲才能看的內容', bucket: 'r', why: '限制級：未滿十八歲不得觀賞。' },
                ],
              });
            },
          },
          {
            type: 'callout', icon: '⚖️', title: '法律也可以改',
            text: '憲法是位階最高的法律，其他法律都不能和它牴觸。' +
              '如果覺得某條法律不合理，在民主國家可以向民意代表反映、參與公共討論，' +
              '循程序推動修法 —— 和改校規是同一個道理，只是規模大很多。',
          },
        ],
      },

      {
        heading: '三種規矩，放在一起比',
        blocks: [
          {
            type: 'text',
            text: '風俗習慣、道德、法律，三個都在說「應該怎麼做」，' +
              '光看定義很難分。把同樣三個問題拿去問它們三個，差別自己就跑出來了。',
          },
          {
            type: 'component',
            build: function () {
              return new CompareGrid({
                rows: [
                  { id: 'custom', label: '風俗習慣', icon: '🏮' },
                  { id: 'moral', label: '道德', icon: '💗' },
                  { id: 'law', label: '法律', icon: '⚖️' },
                ],
                cols: [
                  { id: 'who', label: '誰定的？' },
                  { id: 'break', label: '不遵守會怎樣？' },
                  { id: 'eg', label: '例子' },
                ],
                cells: [
                  {
                    row: 'custom', col: 'who', text: '長久下來大家慢慢形成的',
                    why: '沒有人「公布」過它，它是一代一代累積出來的。',
                  },
                  {
                    row: 'custom', col: 'break', text: '可能被覺得奇怪，但不會被罰',
                    why: '不跟著做頂多被說幾句，沒有任何強制力。',
                  },
                  {
                    row: 'custom', col: 'eg', text: '過年吃年夜飯、中秋節賞月',
                    why: '沒有哪一條規定寫著一定要，但大家都這樣做。',
                  },
                  {
                    row: 'moral', col: 'who', text: '社會上大家共同認為應該這樣',
                    why: '也沒有人公布，但它比風俗習慣更有「應該」的意味。',
                  },
                  {
                    row: 'moral', col: 'break', text: '會被責備，自己心裡也會過意不去',
                    why: '靠的是良心和別人的眼光，不是處罰。',
                  },
                  {
                    row: 'moral', col: 'eg', text: '讓座給需要的人、答應別人的事要做到',
                    why: '不讓座不會被罰，但大家會覺得你不應該。',
                  },
                  {
                    row: 'law', col: 'who', text: '由國家經過一定的程序制定',
                    why: '法律是「訂出來的」，而且訂的過程有規矩要走。',
                  },
                  {
                    row: 'law', col: 'break', text: '會受到國家的處罰',
                    why: '這一格就是法律和另外兩種最大的差別。',
                  },
                  {
                    row: 'law', col: 'eg', text: '騎機車要戴安全帽、不可以偷東西',
                    why: '違反了會被開罰單，甚至被判刑。',
                  },
                ],
                wrongRowHint: '這句話本身沒有錯，但它講的不是這一種規矩。',
                doneText: '填完了。看中間那一欄 ——' +
                  '只有法律那一格寫著「國家的處罰」。' +
                  '三種都在說應該怎麼做，差別就在這裡。',
              });
            },
          },
          {
            type: 'callout', icon: '⚖️', title: '一句話記住差別',
            text: '三種規矩都在說「應該怎麼做」，' +
              '但只有法律違反了會被國家處罰 —— 其他兩種靠的是別人的眼光和自己的良心。',
          },
        ],
      },

      {
        heading: '最後檢查一次',
        blocks: [
          {
            type: 'component',
            build: function () {
              return new ChoiceQuiz({
                questions: [
                  {
                    question: '臺灣西邊隔著什麼和中國大陸相望？',
                    options: ['巴士海峽', '臺灣海峽', '東海', '太平洋'],
                    answer: 1,
                    explanation: '臺灣海峽在西邊。巴士海峽在南邊、東海在北邊、太平洋在東邊。',
                  },
                  {
                    question: '風俗習慣、道德和法律，最主要的差別在哪裡？',
                    options: [
                      '內容完全一樣，只是叫法不同',
                      '違反之後的結果不同，只有法律由國家強制處罰',
                      '只有法律需要遵守',
                      '只有風俗習慣會隨時間改變',
                    ],
                    answer: 1,
                    explanation: '違反風俗會被覺得奇怪、違反道德會被指責，但只有違反法律會受到國家的處罰。',
                  },
                  {
                    question: '電視節目要分級，最主要的目的是什麼？',
                    options: [
                      '讓電視臺多賺一點錢',
                      '依年齡保護兒童和少年，避免接觸不適合的內容',
                      '讓節目看起來比較專業',
                      '方便觀眾搜尋節目',
                    ],
                    answer: 1,
                    explanation: '分級不是禁止，而是提醒：什麼年齡適合看什麼。這是法律規定的保護措施。',
                  },
                  {
                    question: '地圖上沒有特別標示方向時，一般是怎麼定的？',
                    options: ['上東下西', '上北下南', '上南下北', '沒有規則'],
                    answer: 1,
                    explanation: '慣例是上北下南、左西右東。但如果圖上有指北針，一定要以指北針為準。',
                  },
                ],
              });
            },
          },
        ],
      },
    ],
  };

  /* ══════════════════════════════════════════════
     單元 2：臺灣的自然環境與生活
     ══════════════════════════════════════════════ */
  var environment = {
    id: 'k5a-soc-environment',
    grade: 5, semester: '上', order: 2,
    title: '單元 2　臺灣的自然環境與生活',
    subtitle: '氣候和地形怎麼決定了我們的生活',
    icon: '🌦️',
    estimatedMinutes: 35,
    objectives: [
      '認得臺灣的主要地形分布，並說出地形怎麼影響人住在哪裡',
      '說得出臺灣氣候的三個特色',
      '知道季風怎麼造成南北雨量的差異',
      '了解颱風帶來的災害和好處',
      '知道臺灣的河川短、急、水量變化大',
      '舉得出人們怎麼適應和改造自然環境',
    ],
    wrapUp: '自然環境不是背景板，它一直在決定人的選擇 —— ' +
      '種什麼、住哪裡、怎麼蓋房子。每次看到一個生活現象，都可以回頭問：' +
      '是什麼自然條件造成的？',

    sections: [
      {
        heading: '臺灣的地形：山很多',
        blocks: [
          {
            type: 'text',
            text: '臺灣有將近三分之二是山地和丘陵，平原主要集中在西部。' +
              '中央山脈像一道脊梁，從北到南把島分成東西兩半。',
          },
          {
            type: 'component',
            build: function () {
              return new SortBuckets({
                wide: true,
                buckets: [
                  { id: 'm', label: '山地／丘陵' },
                  { id: 'p', label: '平原／盆地' },
                  { id: 't', label: '臺地' },
                ],
                items: [
                  { text: '中央山脈', bucket: 'm', why: '臺灣最長的山脈，南北縱貫。' },
                  { text: '嘉南平原', bucket: 'p', why: '臺灣最大的平原，在西南部，是重要的農業區。' },
                  { text: '臺北盆地', bucket: 'p', why: '四周有山圍著、中間低平，所以叫盆地。' },
                  { text: '林口臺地', bucket: 't', why: '比平原高、頂部平坦的地形。' },
                  { text: '玉山', bucket: 'm', why: '臺灣最高峰，海拔 3952 公尺。' },
                  { text: '宜蘭平原', bucket: 'p', why: '東北部的三角形平原，由蘭陽溪沖積而成。' },
                ],
              });
            },
          },
          {
            type: 'callout', icon: '⛰️', title: '為什麼人都住西部',
            text: '因為西部有大片平原，地勢平坦好蓋房子、好種田、好修路。' +
              '東部被中央山脈擋著，平地少、交通難，人口就少很多。' +
              '地形決定了人往哪裡去 —— 這是社會科最常出現的因果關係。',
          },
        ],
      },

      {
        heading: '臺灣的氣候有三個特色',
        blocks: [
          {
            type: 'text',
            text: '一、高溫：全年平均氣溫都偏高，南部更明顯。' +
              '二、多雨：年雨量大約 2500 毫米，是世界平均的兩倍多。' +
              '三、季風明顯：冬天吹東北季風，夏天吹西南季風。',
          },
          {
            type: 'callout', icon: '🌏', title: '為什麼',
            text: '高溫是因為緯度低（靠近北回歸線）。多雨和季風是因為臺灣是海島，' +
              '又剛好在亞洲大陸和太平洋之間 —— 海陸的溫度差造成季風。',
          },
          {
            type: 'component',
            build: function () {
              return new CompareToggle({
                options: [
                  {
                    label: '冬天：東北季風',
                    note: '風從東北方的海面吹來，先碰到臺灣北部和東北部的山，' +
                      '雨就下在那裡。所以基隆、宜蘭冬天特別濕冷。',
                    render: function (body) {
                      body.append(El('p', { class: 'lesson-text' },
                        '風向：東北 → 西南'),
                        El('p', { class: 'lesson-text' },
                          '多雨：北部、東北部　　少雨：南部'));
                    },
                  },
                  {
                    label: '夏天：西南季風',
                    note: '風從西南方的海面吹來，南部先迎到風，' +
                      '加上颱風和午後雷陣雨，夏天南部雨量很大。',
                    render: function (body) {
                      body.append(El('p', { class: 'lesson-text' },
                        '風向：西南 → 東北'),
                        El('p', { class: 'lesson-text' },
                          '多雨：南部、西南部　　此時全臺大多溫熱'));
                    },
                  },
                ],
              });
            },
          },
          {
            type: 'callout', icon: '☔', title: '基隆為什麼叫雨港',
            text: '因為它在東北角，冬天東北季風一來就直接迎上，' +
              '又有山擋著讓空氣抬升成雲下雨。一年可以下超過兩百天。',
          },
        ],
      },

      {
        heading: '颱風：又怕又需要',
        blocks: [
          {
            type: 'text',
            text: '颱風通常在夏秋兩季形成於太平洋，往西北方向移動，' +
              '常常經過或侵襲臺灣。',
          },
          {
            type: 'text',
            text: '颱風當然會造成災害，但它同時也是臺灣重要的水源 —— ' +
              '沒有颱風的那一年，常常接著就是缺水。',
          },
          {
            type: 'component',
            build: function () {
              return new SortBuckets({
                wide: true,
                buckets: [
                  { id: 'b', label: '颱風帶來的災害' },
                  { id: 'g', label: '颱風帶來的好處' },
                ],
                items: [
                  { text: '強風吹倒路樹、招牌', bucket: 'b', why: '風災是最直接的破壞。' },
                  { text: '豪雨造成淹水、土石流', bucket: 'b', why: '短時間大量降雨，排不掉就淹。' },
                  { text: '補充水庫的水量', bucket: 'g', why: '臺灣的水庫很依賴颱風帶來的雨。' },
                  { text: '農作物受損、菜價上漲', bucket: 'b', why: '這是颱風後最常見的新聞。' },
                  { text: '緩解夏季的乾旱和高溫', bucket: 'g', why: '帶來降雨也帶走熱氣。' },
                  { text: '海上船隻無法出港作業', bucket: 'b', why: '漁業和航運都會停擺。' },
                ],
              });
            },
          },
        ],
      },

      {
        heading: '臺灣的河川：短、急、不穩定',
        blocks: [
          {
            type: 'text',
            text: '臺灣的島不大，但山很高。河川從三千公尺的山上流到海邊，' +
              '距離卻只有幾十公里 —— 所以又短又急。',
          },
          {
            type: 'text',
            text: '而且雨量集中在夏季。夏天河水暴漲、冬天幾乎乾掉，' +
              '這叫「水量變化大」。水留不住，是臺灣缺水的主因之一。',
          },
          {
            type: 'component',
            build: function () {
              return new TapPairing({
                left: [
                  { id: 'a', text: '濁水溪' },
                  { id: 'b', text: '淡水河' },
                  { id: 'c', text: '高屏溪' },
                  { id: 'd', text: '蘭陽溪' },
                ],
                right: [
                  { id: '1', text: '臺灣最長的河，流經中部' },
                  { id: '2', text: '流經臺北盆地，北部最重要' },
                  { id: '3', text: '流域面積最大，在南部' },
                  { id: '4', text: '沖積出宜蘭平原' },
                ],
                pairs: { a: '1', b: '2', c: '3', d: '4' },
              });
            },
          },
          {
            type: 'callout', icon: '💧', title: '所以才要蓋水庫',
            text: '水庫的工作就是「把夏天多出來的水存起來，留到冬天用」。' +
              '臺灣河川留不住水，水庫就變得特別重要。',
          },
        ],
      },

      {
        heading: '人怎麼適應環境',
        blocks: [
          {
            type: 'text',
            text: '面對自然條件，人有兩種做法：適應它，或者改造它。' +
              '兩種在臺灣都看得到。',
          },
          {
            type: 'component',
            build: function () {
              return new SortBuckets({
                wide: true,
                buckets: [
                  { id: 'a', label: '順著環境調整（適應）' },
                  { id: 'c', label: '動手改變環境（改造）' },
                ],
                items: [
                  { text: '南部曬鹽，因為日照強、雨少', bucket: 'a', why: '利用當地的氣候條件。' },
                  { text: '在山坡地開闢梯田', bucket: 'c', why: '把坡地改成一層層的平地來耕作。' },
                  { text: '蘭嶼的半地下屋，可以擋強風', bucket: 'a', why: '順應多颱風的環境設計房子。' },
                  { text: '興建石門水庫調節水量', bucket: 'c', why: '改變河川原本的流動方式。' },
                  { text: '高山地區種茶、種高冷蔬菜', bucket: 'a', why: '利用高海拔的低溫。' },
                  { text: '西部填海造陸蓋工業區', bucket: 'c', why: '直接把海變成陸地。' },
                ],
              });
            },
          },
          {
            type: 'callout', icon: '⚖️', title: '改造要付代價',
            text: '改造環境常常有副作用：山坡地過度開發會土石流、' +
              '填海造陸會破壞海岸生態。所以現在講的是「永續」—— ' +
              '用的同時也要讓它能繼續用下去。',
          },
        ],
      },

      {
        heading: '地形決定了人怎麼過日子',
        blocks: [
          {
            type: 'text',
            text: '前面看過臺灣的地形，也看過人怎麼適應環境。' +
              '這兩件事其實是同一件事：住在哪一種地形上，生活方式就被決定了一大半。',
          },
          {
            type: 'component',
            build: function () {
              return new CompareGrid({
                rows: [
                  { id: 'mt', label: '山地', icon: '⛰️' },
                  { id: 'plain', label: '平原', icon: '🌾' },
                  { id: 'basin', label: '盆地', icon: '🏙️' },
                  { id: 'coast', label: '海邊', icon: '🌊' },
                ],
                cols: [
                  { id: 'what', label: '這裡長什麼樣' },
                  { id: 'life', label: '人在這裡做什麼' },
                  { id: 'eg', label: '臺灣的例子' },
                ],
                cells: [
                  {
                    row: 'mt', col: 'what', text: '坡度陡、氣溫比平地低',
                    why: '每往上一百公尺，氣溫大約降攝氏零點六度。',
                  },
                  {
                    row: 'mt', col: 'life', text: '開梯田，種茶和高冷蔬菜',
                    why: '坡太陡沒辦法直接種，所以把山坡切成一階一階的。' +
                      '氣溫低反而適合茶和高麗菜。',
                  },
                  {
                    row: 'mt', col: 'eg', text: '阿里山、中央山脈沿線',
                    why: '臺灣將近三分之二是山地和丘陵。',
                  },
                  {
                    row: 'plain', col: 'what', text: '地勢平坦、土壤肥沃',
                    why: '河川從山上帶下來的泥沙堆積成的。',
                  },
                  {
                    row: 'plain', col: 'life', text: '種稻、蓋房子、修道路',
                    why: '好種田、好蓋房子、好修路 —— 所以人最多。',
                  },
                  {
                    row: 'plain', col: 'eg', text: '嘉南平原、宜蘭平原',
                    why: '平原主要集中在西部，這就是西部人口密集的原因。',
                  },
                  {
                    row: 'basin', col: 'what', text: '四周高、中間低，像一個碗',
                    why: '風不容易吹進來，夏天會比周圍更熱。',
                  },
                  {
                    row: 'basin', col: 'life', text: '發展成人口密集的大城市',
                    why: '中間是平的可以蓋房子，四周的山又擋住了風。',
                  },
                  {
                    row: 'basin', col: 'eg', text: '臺北盆地',
                    why: '淡水河流經臺北盆地，是北部最重要的河。',
                  },
                  {
                    row: 'coast', col: 'what', text: '地勢低平、日照強',
                    why: '尤其南部，日照強而且雨少。',
                  },
                  {
                    row: 'coast', col: 'life', text: '曬鹽、養殖漁業、設漁港',
                    why: '曬鹽需要的就是日照強、雨少這兩個條件。',
                  },
                  {
                    row: 'coast', col: 'eg', text: '南部沿海的鹽田和魚塭',
                    why: '這是「適應環境」最典型的例子：不改變環境，順著它用。',
                  },
                ],
                wrongRowHint: '這句話是對的，但講的不是這一種地形。',
                doneText: '整張表填完了。橫著讀一列試試看 ——' +
                  '「這裡長什麼樣」直接決定了「人在這裡做什麼」。' +
                  '地理不是在背地名，是在講這件事。',
              });
            },
          },
        ],
      },

      {
        heading: '最後檢查一次',
        blocks: [
          {
            type: 'component',
            build: function () {
              return new ChoiceQuiz({
                questions: [
                  {
                    question: '臺灣最高的山是哪一座？',
                    options: ['雪山', '玉山', '大霸尖山', '阿里山'],
                    answer: 1,
                    explanation: '玉山，海拔 3952 公尺，也是東亞最高峰之一。',
                  },
                  {
                    question: '為什麼臺灣人口大多集中在西部？',
                    options: [
                      '因為西部比較涼快',
                      '因為西部有大片平原，適合居住和耕作',
                      '因為東部沒有水',
                      '因為西部離海比較遠',
                    ],
                    answer: 1,
                    explanation: '地形是主要原因。西部平原廣闊，東部被中央山脈阻隔、可用平地少。',
                  },
                  {
                    question: '臺灣冬天吹什麼季風？',
                    options: ['東北季風', '西南季風', '東南季風', '西北季風'],
                    answer: 0,
                    explanation: '冬季吹東北季風，夏季吹西南季風。',
                  },
                  {
                    question: '基隆冬天為什麼特別多雨？',
                    options: [
                      '因為離海最近',
                      '因為位在東北角，直接迎上東北季風又有山地抬升',
                      '因為颱風最多',
                      '因為緯度最高',
                    ],
                    answer: 1,
                    explanation: '迎風面加上地形抬升，水氣被逼著上升凝結成雨。',
                  },
                  {
                    question: '臺灣的河川有什麼特色？',
                    options: [
                      '又長又平緩，水量穩定',
                      '又短又急，水量變化很大',
                      '全年水量都很豐沛',
                      '大多往東流入太平洋',
                    ],
                    answer: 1,
                    explanation: '島小山高所以短而急；雨量集中夏季所以水量變化大。',
                  },
                  {
                    question: '颱風對臺灣只有壞處嗎？',
                    options: [
                      '是，完全沒有好處',
                      '不是，它也是重要的水源',
                      '是，因為它只帶來災害',
                      '不一定，要看風速',
                    ],
                    answer: 1,
                    explanation: '颱風帶來的雨補充水庫。沒有颱風的年份，臺灣常常接著就限水。',
                  },
                ],
              });
            },
          },
        ],
      },
    ],
  };

  /* ══════════════════════════════════════════════
     單元 3：尋根探源話臺灣
     ══════════════════════════════════════════════ */
  var roots = {
    id: 'k5a-soc-roots',
    grade: 5, semester: '上', order: 3,
    title: '單元 3　尋根探源話臺灣',
    subtitle: '最早的臺灣人是誰',
    icon: '🏺',
    estimatedMinutes: 30,
    objectives: [
      '知道考古學家怎麼從遺址推論古代生活',
      '說得出幾個重要的臺灣史前文化',
      '知道臺灣原住民族的分布和文化特色',
      '了解原住民族和自然環境的關係',
      '知道「南島語族」和臺灣的關聯',
    ],
    wrapUp: '歷史不是只有文字記載的那一段。臺灣有文字記錄才四百年，' +
      '但人在這裡住了幾千年 —— 那幾千年是靠石器、陶片、遺址拼出來的。',

    sections: [
      {
        heading: '沒有文字的時代，怎麼知道發生過什麼？',
        blocks: [
          {
            type: 'text',
            text: '文字出現之前的時代叫「史前時代」。沒有人寫下來，' +
              '我們怎麼知道當時的人怎麼生活？',
          },
          {
            type: 'text',
            text: '靠考古。挖出來的石器、陶器、骨頭、房屋的柱洞，' +
              '每一樣都在透露訊息 —— 他們吃什麼、用什麼工具、怎麼埋葬死者。',
          },
          {
            type: 'component',
            build: function () {
              return new TapPairing({
                left: [
                  { id: 'a', text: '挖到大量魚骨和貝殼' },
                  { id: 'b', text: '挖到磨製的石斧和石鋤' },
                  { id: 'c', text: '挖到陶罐' },
                  { id: 'd', text: '挖到玉製的裝飾品' },
                ],
                right: [
                  { id: '1', text: '靠海維生，吃海產' },
                  { id: '2', text: '已經會農耕' },
                  { id: '3', text: '會儲存食物和煮食' },
                  { id: '4', text: '有審美觀，可能也有交易' },
                ],
                pairs: { a: '1', b: '2', c: '3', d: '4' },
              });
            },
          },
          {
            type: 'callout', icon: '🔍', title: '考古學家在做什麼',
            text: '他們不是在找寶藏，是在找證據。一片破陶片本身不值錢，' +
              '但它可以告訴你那裡住過人、他們的技術到什麼程度、和誰有往來。',
          },
        ],
      },

      {
        heading: '臺灣的史前文化',
        blocks: [
          {
            type: 'text',
            text: '臺灣發現過很多史前遺址，分布在全島各地。' +
              '下面這幾個是課本一定會提到的。',
          },
          {
            type: 'component',
            build: function () {
              return new LabeledDiagram({
                caption: '點點看每一個文化',
                parts: [
                  {
                    name: '長濱文化', icon: '🪨',
                    description: '在臺東長濱的八仙洞發現，是目前臺灣已知最早的史前文化，' +
                      '大約在舊石器時代晚期。用打製石器，靠採集和漁獵維生，還不會農耕。',
                  },
                  {
                    name: '大坌坑文化', icon: '🏺',
                    description: '在新北八里發現，屬於新石器時代早期。' +
                      '開始使用磨製石器和陶器，已經懂得簡單的農耕。',
                  },
                  {
                    name: '卑南文化', icon: '💎',
                    description: '在臺東發現，新石器時代晚期。' +
                      '遺址規模很大，出土大量玉器和石板棺，顯示當時社會已經相當複雜。',
                  },
                  {
                    name: '十三行文化', icon: '⚒️',
                    description: '在新北八里發現，已經進入鐵器時代。' +
                      '會煉鐵，也找到來自中國和東南亞的物品，表示當時已經有對外貿易。',
                  },
                ],
              });
            },
          },
          {
            type: 'component',
            build: function () {
              return new Timeline({
                slots: [
                  {
                    when: '最早・舊石器',
                    answer: '長濱文化：打製石器、漁獵採集',
                    why: '還不會農耕，也還沒有陶器，是目前找到最早的。',
                  },
                  {
                    when: '接著・新石器早期',
                    answer: '大坌坑文化：磨製石器、開始有陶器',
                    why: '會磨石器、會做陶，代表定居生活開始了。',
                  },
                  {
                    when: '再來・新石器晚期',
                    answer: '卑南文化：大量玉器、石板棺',
                    why: '有餘力製作裝飾品和複雜的墓葬，社會已經分工。',
                  },
                  {
                    when: '最晚・鐵器時代',
                    answer: '十三行文化：會煉鐵、有對外貿易',
                    why: '煉鐵技術和外來物品，表示已經和外面的世界連上了。',
                  },
                ],
              });
            },
          },
          {
            type: 'callout', icon: '🧭', title: '記順序的線索',
            text: '看工具就知道先後：打製石器 → 磨製石器 → 陶器 → 鐵器。' +
              '技術只會越來越進步，不會倒退回去。',
          },
        ],
      },

      {
        heading: '四個史前文化，並排看就不會混',
        blocks: [
          {
            type: 'text',
            text: '剛剛排過它們的先後。但光記得順序還不夠 ——' +
              '考試最常錯的是「哪一個在哪裡發現、哪一個有玉器」。' +
              '四個放在同一張表上填一次，就分得開了。',
          },
          {
            type: 'component',
            build: function () {
              return new CompareGrid({
                rows: [
                  { id: 'cp', label: '長濱文化', icon: '🪨',
                    img: '/assets/social-5a-20261228/cp-20261228.webp' },
                  { id: 'tpk', label: '大坌坑文化', icon: '🏺',
                    img: '/assets/social-5a-20261228/tpk-20261228.webp' },
                  { id: 'pn', label: '卑南文化', icon: '💎',
                    img: '/assets/social-5a-20261228/pn-20261228.webp' },
                  { id: 'sh', label: '十三行文化', icon: '⚒️',
                    img: '/assets/social-5a-20261228/sh-20261228.webp' },
                ],
                cols: [
                  { id: 'where', label: '在哪裡發現' },
                  { id: 'tool', label: '用什麼工具' },
                  { id: 'mark', label: '最特別的是' },
                ],
                cells: [
                  {
                    row: 'cp', col: 'where', text: '臺東長濱的八仙洞',
                    why: '住在海邊的洞穴裡，所以挖到大量魚骨和貝殼。',
                  },
                  {
                    row: 'cp', col: 'tool', text: '打製石器',
                    why: '把石頭敲出刃口就用，還不會磨。這是舊石器時代的標記。',
                  },
                  {
                    row: 'cp', col: 'mark', text: '目前已知臺灣最早的文化',
                    why: '還不會農耕也還沒有陶器，靠漁獵採集過活。',
                  },
                  {
                    row: 'tpk', col: 'where', text: '新北八里，淡水河口的山坡',
                    why: '記住「八里」這兩個字，等一下十三行文化還會再出現一次。',
                  },
                  {
                    row: 'tpk', col: 'tool', text: '磨製石器，開始有陶器',
                    why: '會磨石器、會做陶，代表已經定居下來了。',
                  },
                  {
                    row: 'tpk', col: 'mark', text: '陶器上有粗繩子壓出來的紋路',
                    why: '有陶器才能儲存食物和煮東西，生活方式整個改變。',
                  },
                  {
                    row: 'pn', col: 'where', text: '臺東，卑南山腳下',
                    why: '不在海邊 —— 這一點和長濱文化剛好相反。' +
                      '它是臺灣目前發現規模最大的史前聚落遺址之一。',
                  },
                  {
                    row: 'pn', col: 'tool', text: '磨製石器，還會做玉器',
                    why: '玉比石頭難加工很多，要有專門的人才做得出來。',
                  },
                  {
                    row: 'pn', col: 'mark', text: '大量玉製裝飾品和石板棺',
                    why: '有餘力做裝飾品、有講究的墓葬，表示社會已經分工了。',
                  },
                  {
                    row: 'sh', col: 'where', text: '新北八里，淡水河口的沙丘',
                    why: '又是八里。大坌坑在山坡、十三行在沙丘，' +
                      '中間差了好幾千年 —— 同一塊地住過很多代人。',
                  },
                  {
                    row: 'sh', col: 'tool', text: '會煉鐵',
                    why: '煉鐵要高溫，技術難度比磨石頭高太多了。',
                  },
                  {
                    row: 'sh', col: 'mark', text: '人面陶罐，而且和外地有貿易',
                    why: '遺址裡挖到外來的物品，表示已經和外面的世界連上線。',
                  },
                ],
                wrongRowHint: '這件事是真的，但不是這個文化的。再看一次是哪一個。',
                doneText: '四個分開了。直著讀「用什麼工具」那一欄：' +
                  '打製石器 → 磨製石器加陶器 → 玉器 → 鐵器。' +
                  '工具越做越難，就是時間的順序。',
              });
            },
          },
        ],
      },      {
        heading: '原住民族：臺灣最早的主人',
        blocks: [
          {
            type: 'text',
            text: '臺灣原住民族在漢人大量移入之前就已經住在這裡幾千年。' +
              '目前政府認定的有十六族，各自有自己的語言和文化。',
          },
          {
            type: 'text',
            text: '住的地方不同，生活方式就不同 —— 這又是「環境影響生活」的例子。',
          },
          {
            type: 'component',
            build: function () {
              return new TapPairing({
                left: [
                  { id: 'a', text: '阿美族' },
                  { id: 'b', text: '達悟族（雅美族）' },
                  { id: 'c', text: '布農族' },
                  { id: 'd', text: '排灣族' },
                ],
                right: [
                  { id: '1', text: '人口最多，豐年祭很有名' },
                  { id: '2', text: '住蘭嶼，造拼板舟、飛魚祭' },
                  { id: '3', text: '住高山，八部合音聞名' },
                  { id: '4', text: '有貴族制度，木雕和琉璃珠很精美' },
                ],
                pairs: { a: '1', b: '2', c: '3', d: '4' },
              });
            },
          },
          {
            type: 'callout', icon: '🌊', title: '南島語族',
            text: '臺灣原住民族屬於「南島語族」—— 這個語族分布從太平洋到印度洋，' +
              '範圍橫跨半個地球。很多學者認為臺灣是南島語族擴散的起點之一，' +
              '所以臺灣在世界語言史上很重要。',
          },
        ],
      },

      {
        heading: '文化和環境是連在一起的',
        blocks: [
          {
            type: 'text',
            text: '原住民族的祭典、建築、食物，幾乎都能回推到他們住的環境。' +
              '看懂這層關係，就不用死背哪一族有什麼祭典。',
          },
          {
            type: 'component',
            build: function () {
              return new SortBuckets({
                wide: true,
                buckets: [
                  { id: 's', label: '跟海洋有關' },
                  { id: 'm', label: '跟山林有關' },
                  { id: 'f', label: '跟農作有關' },
                ],
                items: [
                  { text: '達悟族的飛魚祭', bucket: 's', why: '蘭嶼四面環海，飛魚是主要的食物來源。' },
                  { text: '布農族的打耳祭', bucket: 'm', why: '高山狩獵文化，訓練和祝福獵人。' },
                  { text: '阿美族的豐年祭', bucket: 'f', why: '慶祝小米、稻作的收成。' },
                  { text: '達悟族的拼板舟', bucket: 's', why: '用來出海捕飛魚的傳統船。' },
                  { text: '泰雅族的狩獵文化', bucket: 'm', why: '在山林裡打獵，獵場、季節和禁忌都有嚴格的規矩。' },
                  { text: '各族的小米祭', bucket: 'f', why: '小米是許多族群最重要的傳統作物。' },
                ],
              });
            },
          },
        ],
      },


      {
        heading: '把名字蓋起來，你還排得出來嗎',
        blocks: [
          {
            type: 'text',
            text: '考古學家挖到東西的時候，上面不會寫年代，也不會寫文化的名字。' +
              '名字是後來的人取的。他們真正拿來判斷先後的，是「挖到了什麼」。',
          },
          {
            type: 'text',
            text: '下面四堆是遺址裡真的挖出來的東西，名字先蓋起來。' +
              '照考古學家的方法排排看 —— 排對了，名字和年代才會翻出來。',
          },
          {
            type: 'component',
            build: function () {
              return new TimeOrder({
                intro: '這四堆東西，哪一堆的人最早住在這座島上？',
                askNext: '接下來是哪一堆？',
                startLabel: '最早',
                endLabel: '離現在最近',
                doneText: '四堆全部排對了！你是看工具排出來的，不是背出來的 —— ' +
                  '這就是考古學家在做的事。',
                againText: '再挖一次 ⛏',
                events: [
                  {
                    text: '山洞裡找到打碎的石器，還有魚骨和貝殼。沒有陶器，也沒有種田的痕跡。',
                    when: '長濱文化・舊石器時代晚期',
                    note: '打製石器就是把石頭敲碎、挑有刃的來用。還不會種田，' +
                      '靠採集和漁獵過日子，所以住在海邊的山洞裡。',
                    ask: {
                      q: '考古學家判斷先後，看的是工具。這四堆裡，哪一種工具最簡單、' +
                        '最不需要技術？那一堆就是最早的。',
                      options: [
                        { text: '把石頭敲碎就能用的那一堆', ok: true },
                        { text: '會煉鐵的那一堆，因為鐵最硬最厲害', ok: false },
                      ],
                      yes: '對。敲碎一塊石頭幾分鐘就好，磨一把石器要好幾天，煉鐵還要控制高溫。' +
                        '人一定是先學會最簡單的那個。',
                      no: '鐵最硬是真的 —— 但越厲害的東西越難做。再想一次：' +
                        '人是先學會最難的，還是先學會最簡單的？',
                    },
                  },
                  {
                    text: '找到磨得很平的石器，還有表面壓著繩子紋路的陶罐，以及種過作物的痕跡。',
                    when: '大坌坑文化・新石器時代早期',
                    note: '會磨石器、會做陶罐、會種東西，代表人不再到處跑了 —— ' +
                      '定居生活開始了。陶罐很重，搬家的人不會做陶罐。',
                    ask: {
                      q: '磨過的石器和敲碎的石器，哪一個是人比較早想得出來的辦法？',
                      options: [
                        { text: '先會敲，後來才學會磨', ok: true },
                        { text: '先會磨，敲碎是後來偷懶的做法', ok: false },
                      ],
                      yes: '對。技術只會往上疊，不會倒退 —— 學會磨之後，' +
                        '沒有人會再退回去只會敲。而且陶罐也是這個時候才出現的。',
                      no: '再想一次：磨一把石器要花好幾天，敲一塊石頭幾分鐘就好。' +
                        '哪一個是不用人教就想得到的？',
                    },
                  },
                  {
                    text: '找到大量玉做的裝飾品，還有用石板砌成的棺材，排列得整整齊齊。',
                    when: '卑南文化・新石器時代晚期',
                    note: '玉器不能吃也不能拿來打獵，是拿來戴的。' +
                      '要先吃得飽、有多餘的人力，才有人去做這種東西。' +
                      '墓排得這麼整齊，表示那時候已經有規矩、有分工了。',
                    ask: {
                      q: '玉做的裝飾品和裝飯吃的陶罐，哪一種需要「比較有餘力」的社會才做得出來？',
                      options: [
                        { text: '玉器 —— 它不能吃，是有多的人力才做得出來的東西', ok: true },
                        { text: '陶罐 —— 因為陶罐比較大', ok: false },
                      ],
                      yes: '對。先要有人吃得飽，才會有人空出手來做不能吃的東西。' +
                        '所以這一堆比只會做陶罐的那一堆晚。',
                      no: '大小跟難不難沒有關係。再想一次：哪一樣東西不是拿來活下去的，' +
                        '而是拿來戴好看的？要做那種東西，得先有什麼？',
                    },
                  },
                  {
                    text: '找到煉鐵用的爐子，還有從中國和東南亞運來的東西。',
                    when: '十三行文化・鐵器時代',
                    note: '煉鐵要把爐子燒到很高的溫度，是這四堆裡最難的技術。' +
                      '而且還挖到外國來的東西 —— 表示那時候的人已經和島外的世界連上了，' +
                      '離現在最近。',
                    ask: {
                      q: '剩下這一堆為什麼排在最後？',
                      options: [
                        { text: '因為煉鐵要控制很高的溫度，是最難的技術', ok: true },
                        { text: '因為鐵會生鏽，留下來的比較少', ok: false },
                      ],
                      yes: '對。而且那裡還挖到中國和東南亞來的東西，' +
                        '表示已經和外面的世界有來往了，這是四堆裡離現在最近的。',
                      no: '鐵會生鏽是真的，但東西剩多少不能用來判斷年代。' +
                        '再想一次：敲石頭、磨石頭、燒陶、煉鐵，哪一個最難？',
                    },
                  },
                ],
              });
            },
          },
          {
            type: 'callout', icon: '⛏', title: '考古學家的判斷方法',
            text: '沒有文字的時代，年代不是查出來的，是推出來的。' +
              '推的依據是技術：技術只會往上疊，不會倒退。' +
              '所以看到鐵器就知道比較晚，看到只有打製石器就知道很早。',
          },
        ],
      },


      {
        heading: '最後檢查一次',
        blocks: [
          {
            type: 'component',
            build: function () {
              return new ChoiceQuiz({
                questions: [
                  {
                    question: '目前臺灣已知最早的史前文化是哪一個？',
                    options: ['大坌坑文化', '長濱文化', '卑南文化', '十三行文化'],
                    answer: 1,
                    explanation: '長濱文化在臺東八仙洞，屬於舊石器時代晚期，是目前找到最早的。',
                  },
                  {
                    question: '十三行文化最大的特色是什麼？',
                    options: ['使用打製石器', '大量玉器', '會煉鐵、有對外貿易', '還不會農耕'],
                    answer: 2,
                    explanation: '十三行已經進入鐵器時代，遺址裡找到煉鐵的證據和外來物品。',
                  },
                  {
                    question: '達悟族的飛魚祭反映了什麼？',
                    options: [
                      '他們住在高山上',
                      '他們以農耕為主',
                      '他們生活和海洋密切相關',
                      '他們擅長狩獵',
                    ],
                    answer: 2,
                    explanation: '達悟族住蘭嶼，四面環海，飛魚是重要食物，整個文化都圍繞著海。',
                  },
                  {
                    question: '臺灣原住民族屬於哪一個語族？',
                    options: ['漢藏語族', '南島語族', '印歐語族', '阿爾泰語族'],
                    answer: 1,
                    explanation: '南島語族，分布範圍從太平洋一路到印度洋，臺灣被認為是擴散起點之一。',
                  },
                ],
              });
            },
          },
        ],
      },
    ],
  };

  /* ══════════════════════════════════════════════
     單元 4：大航海時代的臺灣
     ══════════════════════════════════════════════ */
  var ageOfSail = {
    id: 'k5a-soc-sail',
    grade: 5, semester: '上', order: 4,
    title: '單元 4　大航海時代的臺灣',
    subtitle: '位置太好，所有人都想要',
    icon: '⛵',
    estimatedMinutes: 40,
    objectives: [
      '知道大航海時代歐洲人為什麼要來東亞',
      '說得出荷蘭、西班牙在臺灣的經營重點',
      '知道鄭成功來臺的經過和影響',
      '說得出大航海時代為臺灣留下了什麼',
      '把這幾個時期的先後順序排對',
    ],
    wrapUp: '這個單元的每一個政權，來臺灣的理由其實都一樣 —— 位置。' +
      '把「誰、什麼時候、為了什麼來、留下了什麼」這四格填滿，整個單元就清楚了。',

    sections: [
      {
        heading: '歐洲人為什麼要出海？',
        blocks: [
          {
            type: 'text',
            text: '十五、十六世紀，歐洲人開始大規模航海，找通往亞洲的新路線。' +
              '原因很實際：他們要香料、絲綢、瓷器，而陸路被阻斷又昂貴。',
          },
          {
            type: 'text',
            text: '造船和航海技術進步之後，葡萄牙、西班牙、荷蘭陸續來到東亞。' +
              '而臺灣剛好卡在中國、日本、南洋之間的航線上。',
          },
          {
            type: 'callout', icon: '🧭', title: '一切都是位置',
            text: '臺灣本身當時沒有歐洲人想要的特產，' +
              '但它是最好的中繼站和貿易轉運點 —— 這就是所有人都想要它的原因。',
          },
        ],
      },

      {
        heading: '荷蘭人和西班牙人',
        blocks: [
          {
            type: 'text',
            text: '一六二〇年代，荷蘭人占領臺灣南部，西班牙人占領北部，' +
              '兩邊同時在臺灣。後來荷蘭人把西班牙人趕走，統治了整個西部。',
          },
          {
            type: 'component',
            build: function () {
              return new CompareToggle({
                options: [
                  {
                    label: '荷蘭人（南部）',
                    note: '1624 年進入大員（今臺南安平），建熱蘭遮城。' +
                      '統治約 38 年，是這個時期影響最大的政權。',
                    render: function (body) {
                      body.append(
                        El('p', { class: 'lesson-text' }, '根據地：熱蘭遮城、普羅民遮城（今臺南）'),
                        El('p', { class: 'lesson-text' }, '重點：轉口貿易、鼓勵漢人來種稻米和甘蔗、傳教、向原住民徵稅'));
                    },
                  },
                  {
                    label: '西班牙人（北部）',
                    note: '1626 年先進入雞籠（今基隆），1628 年再到滬尾（今淡水）建城。' +
                      '經營不順，1642 年被荷蘭人趕走，只待了 16 年。',
                    render: function (body) {
                      body.append(
                        El('p', { class: 'lesson-text' }, '根據地：聖薩爾瓦多城（基隆）、聖多明哥城（淡水）'),
                        El('p', { class: 'lesson-text' }, '重點：想和中國、日本貿易，也傳天主教，但收益不如預期'));
                    },
                  },
                ],
              });
            },
          },
          {
            type: 'callout', icon: '🏰', title: '紅毛城的由來',
            text: '淡水的紅毛城原本是西班牙人蓋的聖多明哥城，' +
              '荷蘭人趕走西班牙人後重建。當時的人叫荷蘭人「紅毛」，城就跟著叫紅毛城。',
          },
        ],
      },

      {
        heading: '鄭成功來了',
        blocks: [
          {
            type: 'text',
            text: '一六六一年，鄭成功率軍從金門出發，攻打荷蘭人。' +
              '圍城將近九個月後，荷蘭人在一六六二年投降離開。',
          },
          {
            type: 'text',
            text: '鄭成功來臺灣的目的不是殖民，是要找一個基地「反清復明」。' +
              '所以他來了之後做的事，都和養兵、屯田有關。',
          },
          {
            type: 'component',
            build: function () {
              return new SortBuckets({
                wide: true,
                buckets: [
                  { id: 'y', label: '鄭氏時期做的事' },
                  { id: 'n', label: '不是鄭氏時期做的' },
                ],
                items: [
                  { text: '實施屯田制，讓軍隊自己種田養活自己', bucket: 'y', why: '要長期抗清就得先能自給自足。' },
                  { text: '設立承天府，建立行政制度', bucket: 'y', why: '鄭氏開始在臺灣建立正式的管理機構。' },
                  { text: '興建孔廟、推行科舉教育', bucket: 'y', why: '陳永華建議設孔廟、辦學校，漢人教育從此扎根。' },
                  { text: '建造熱蘭遮城', bucket: 'n', why: '那是荷蘭人蓋的，鄭成功是去打下它。' },
                  { text: '頒布渡臺禁令限制移民', bucket: 'n', why: '那是後來清朝的政策。' },
                  { text: '開墾土地、招募漢人移民來臺', bucket: 'y', why: '要有人耕作才養得起軍隊。' },
                ],
              });
            },
          },
        ],
      },

      {
        heading: '鄭成功到底為什麼要來？',
        blocks: [
          {
            type: 'text',
            text: '一件事很少只有一個原因。下面六個說法，' +
              '有的是真的原因，有的聽起來很合理但其實不是。全部點點看。',
          },
          {
            type: 'component',
            build: function () {
              return new WhyBoard({
                question: '鄭成功為什麼要來臺灣？',
                cards: [
                  {
                    is: true, icon: '🏯', img: '/assets/social-5a-20261228/why-base-20261228.webp',
                    text: '要一個能長期對抗清朝的基地',
                    why: '這是最主要的原因。他要的是「反清復明」的根據地，' +
                      '不是來開殖民地的。',
                  },
                  {
                    is: true, icon: '🌾', img: '/assets/social-5a-20261228/why-farm-20261228.webp',
                    text: '軍隊人太多，糧食不夠，需要土地屯田',
                    why: '幾萬人的軍隊每天都要吃飯。他來了之後第一件大事就是屯田，' +
                      '就是為了這個。',
                  },
                  {
                    is: true, icon: '⛵', img: '/assets/social-5a-20261228/why-trade-20261228.webp',
                    text: '鄭家本來就靠海上貿易，臺灣是現成的據點',
                    why: '他父親鄭芝龍就是海上的大勢力。臺灣卡在航線中間，' +
                      '拿下來就能繼續做生意養軍隊。',
                  },
                  {
                    is: false, icon: '💰', img: '/assets/social-5a-20261228/why-gold-20261228.webp',
                    text: '臺灣有金礦，他想來挖金子',
                    why: '不是。臺灣當時沒有歐洲人或鄭成功想要的特產 ——' +
                      '大家要的是「位置」，不是礦。',
                  },
                  {
                    is: false, icon: '👑', img: '/assets/social-5a-20261228/why-crown-20261228.webp',
                    text: '他想在臺灣自立為王，建立自己的國家',
                    why: '不是。他到死都用明朝的年號、奉明朝為正統。' +
                      '他要的是「復明」，不是自己當皇帝。',
                  },
                  {
                    is: false, icon: '✝️', img: '/assets/social-5a-20261228/why-church-20261228.webp',
                    text: '他想來臺灣傳教',
                    why: '傳教的是荷蘭人和西班牙人。鄭氏重視的是建孔廟、辦教育。',
                  },
                ],
                askMore: '找到一個了。一件事可以有好幾個原因，再找找看。',
                doneText: '三個真的原因都找到了：反清復明要基地、軍隊要吃飯、' +
                  '貿易要據點。三個加起來才是完整的答案 ——' +
                  '只答「反清復明」就漏掉另外兩個為什麼他「非臺灣不可」。',
              });
            },
          },
        ],
      },      {
        heading: '大航海時代留下了什麼',
        blocks: [
          {
            type: 'text',
            text: '這些政權來來去去，但他們留下的東西沒有跟著走。' +
              '今天的臺灣還看得到大航海時代的痕跡 —— 在地名裡、在餐桌上、在古蹟裡。',
          },
          {
            type: 'component',
            build: function () {
              return new LabeledDiagram({
                caption: '點點看留下了什麼',
                parts: [
                  {
                    name: '接上世界貿易網', icon: '🌏',
                    description: '臺灣的糖和鹿皮被賣到日本、東南亞甚至歐洲。' +
                      '在這之前臺灣大多自給自足，在這之後它和世界連上了線。',
                  },
                  {
                    name: '牛和新作物', icon: '🐂',
                    description: '荷蘭人引進黃牛幫忙拉犁，開墾速度大增。' +
                      '豌豆也是那時引進的 —— 所以到現在還叫「荷蘭豆」。',
                  },
                  {
                    name: '族群組成改變', icon: '👥',
                    description: '荷蘭人招募漢人來開墾並課稅，鄭氏又帶來大批軍民。' +
                      '漢人大量增加，和原住民族之間既有往來，也有土地上的競爭。',
                  },
                  {
                    name: '文字與教育', icon: '📜',
                    description: '荷蘭人用羅馬字拼寫原住民語，留下「新港文書」；' +
                      '鄭氏時期陳永華建議設學校，臺南孔廟因此被稱為「全臺首學」。',
                  },
                  {
                    name: '地名', icon: '🗺️',
                    description: '臺南的「左鎮」「林鳳營」來自鄭氏時期的屯田營鎮；' +
                      '安平古堡和赤崁樓則是荷蘭人城堡留下的遺跡。',
                  },
                ],
              });
            },
          },
          {
            type: 'callout', icon: '🏰', title: '小小探究家：城堡的祕密',
            text: '荷蘭人在臺南建熱蘭遮城（今安平古堡）和普羅民遮城（今赤崁樓），' +
              '西班牙人在基隆建聖薩爾瓦多城、在淡水建聖多明哥城（後來的紅毛城）。' +
              '它們有個共同點：都緊鄰港口，牆又厚又高。' +
              '因為這些城堡不是蓋來住的，是蓋來守住貿易據點的。',
          },
          {
            type: 'component',
            build: function () {
              return new ChoiceQuiz({
                questions: [
                  {
                    question: '「荷蘭豆」這個名字告訴我們什麼？',
                    options: [
                      '這種豆子只有荷蘭才有',
                      '它是荷蘭人在臺灣時引進的作物',
                      '荷蘭人最喜歡吃這種豆子',
                      '這是荷蘭文直接翻譯過來的',
                    ],
                    answer: 1,
                    explanation: '很多作物的名字會透露它是什麼時候、從哪裡來的 —— 名字本身就是歷史線索。',
                  },
                  {
                    question: '荷蘭時期臺灣最重要的外銷品之一是什麼？',
                    options: ['茶葉', '鹿皮', '樟腦', '稻米'],
                    answer: 1,
                    explanation: '鹿皮大量銷往日本。生意做得太好，臺灣的梅花鹿也因此迅速減少。',
                  },
                  {
                    question: '整體來說，大航海時代對臺灣最深遠的影響是什麼？',
                    options: [
                      '臺灣的地形因此改變',
                      '臺灣從此與外界隔絕',
                      '臺灣第一次被納入世界貿易網，社會組成也跟著改變',
                      '臺灣的氣候變得比較涼',
                    ],
                    answer: 2,
                    explanation: '在這之前臺灣是東亞邊緣的島；在這之後，它成為各方勢力都想掌握的地方。',
                  },
                ],
              });
            },
          },
        ],
      },

      {
        heading: '誰先來，誰先走',
        blocks: [
          {
            type: 'text',
            text: '荷蘭人、西班牙人、鄭成功、清朝，這幾股力量在臺灣輪流上場。' +
              '要記住順序，不必背年代 —— 因為這些事是一件扣著一件的。',
          },
          {
            type: 'text',
            text: '下面七件事的年代先蓋起來了。想想看「這件事要能發生，' +
              '前面一定要先有什麼」，一件一件排回去。排對了年代才會翻出來。',
          },
          {
            type: 'component',
            build: function () {
              return new TimeOrder({
                intro: '七件事，先找出最早的那一件。',
                askNext: '接下來發生的是哪一件？',
                startLabel: '最早',
                endLabel: '最晚',
                doneText: '七件事全部排對了！注意看你是怎麼排出來的 —— ' +
                  '每一件都是「前面那件先發生，這件才可能發生」。' +
                  '想通這條線，年代忘了也排得回來。',
                againText: '再排一次 ⛵',
                hintText: '這一格連著錯兩次了。會跳動的那一張就是答案，' +
                  '但先想一想它為什麼排在這裡，再放下去。',
                events: [
                  {
                    text: '荷蘭人在南部蓋了熱蘭遮城',
                    when: '1624 年',
                    note: '荷蘭人先到，而且占的是南部。後面所有的事，' +
                      '都是從「這座島上開始有外來政權」這件事長出來的。',
                    ask: {
                      q: '先找出最早的那一件。想想看：後來鄭成功要趕走的是誰？' +
                        '被趕走的那個人，一定比鄭成功更早到。',
                      options: [
                        { text: '荷蘭人在南部蓋城，這件事最早', ok: true },
                        { text: '明朝滅亡最早，因為那是中國的事', ok: false },
                      ],
                      yes: '對。荷蘭人要先在這裡住下來，後面才有「被趕走」這回事。',
                      no: '中國的事不一定比臺灣的事早 —— 明朝滅亡其實比荷蘭人來臺灣' +
                        '晚了二十年。再想一次：鄭成功要趕走的那個人，是不是得先到？',
                    },
                  },
                  {
                    text: '西班牙人進入北部的雞籠',
                    when: '1626 年',
                    note: '雞籠就是今天的基隆。兩年後（1628）西班牙人才又往南到滬尾' +
                      '（今天的淡水）建城。他們只拿得到北部，因為南部已經有人了。',
                    ask: {
                      q: '西班牙人來的時候，為什麼只占北部，不去南部？',
                      options: [
                        { text: '因為南部已經被荷蘭人占走了', ok: true },
                        { text: '因為北部離西班牙比較近', ok: false },
                      ],
                      yes: '對。晚到的人只能挑剩下的地方 —— ' +
                        '所以西班牙人一定排在荷蘭人後面。',
                      no: '西班牙人是從菲律賓北上的，北部確實比較近。' +
                        '但再想一次：他們要是也想要南部，有什麼東西擋著他們？',
                    },
                  },
                  {
                    text: '荷蘭人把西班牙人趕走，整座島只剩一個外來政權',
                    when: '1642 年',
                    note: '西班牙人在臺灣只待了十六年，經營得並不順利。' +
                      '被趕走之後，荷蘭人統治了全島。',
                    ask: {
                      q: '荷蘭人要能「把西班牙人趕走」，有件事一定要先發生。是哪一件？',
                      options: [
                        { text: '西班牙人要先來到這座島上', ok: true },
                        { text: '明朝要先滅亡', ok: false },
                      ],
                      yes: '對。人要先在場，才有得趕。這條規則整張時間軸都用得上：' +
                        '「被怎麼樣」的事，一定排在「出現」的後面。',
                      no: '明朝滅亡是另外一條線上的事，跟荷蘭、西班牙在島上打架沒有關係。' +
                        '再想一次：要被趕走的人，是不是得先在場？',
                    },
                  },
                  {
                    text: '明朝滅亡',
                    when: '1644 年',
                    note: '這件事發生在海的另一邊，島上什麼都沒發生。' +
                      '但它是整條時間軸的轉折點 —— 沒有這一年，就沒有後面的鄭成功。',
                    ask: {
                      q: '這件事發生在海的另一邊，臺灣島上什麼都沒發生。' +
                        '它為什麼要排進臺灣的時間軸？',
                      options: [
                        { text: '因為它是鄭成功後來要渡海過來的原因', ok: true },
                        { text: '因為明朝亡了，荷蘭人才敢來臺灣', ok: false },
                      ],
                      yes: '對。明朝亡了，鄭成功才要「反清復明」，才需要一個基地。' +
                        '所以它一定排在鄭成功出發的前面 —— 先有亡國，才有復國。',
                      no: '順序剛好相反：荷蘭人 1624 年就來了，那時候明朝還在。' +
                        '再想一次 —— 明朝亡了，是誰的人生被改變了？',
                    },
                  },
                  {
                    text: '鄭成功從金門出發，帶著軍隊渡海過來',
                    when: '1661 年',
                    note: '同一年，清朝頒了遷界令，強迫沿海居民內遷，' +
                      '想切斷鄭家的補給。鄭成功需要一塊養得起軍隊的地方。',
                    ask: {
                      q: '鄭成功為什麼要渡海過來？',
                      options: [
                        { text: '他需要一塊地方當基地，繼續反清復明', ok: true },
                        { text: '他是被荷蘭人請來幫忙的', ok: false },
                      ],
                      yes: '對。所以明朝滅亡一定排在他出發的前面。' +
                        '他到死都還在用明朝的年號 —— 他一直認為自己是明朝的人。',
                      no: '不是。荷蘭人是他要趕走的對象，不是請他來的人。' +
                        '再想一次：他出發的時候，海的另一邊剛發生了什麼事？',
                    },
                  },
                  {
                    text: '圍城九個月之後，荷蘭人投降離開',
                    when: '1662 年',
                    note: '熱蘭遮城很難攻，圍了九個月才拿下來。' +
                      '荷蘭人從 1624 年算起，在臺灣待了三十八年。',
                    ask: {
                      q: '荷蘭人要能「投降」，有件事一定要先發生。是哪一件？',
                      options: [
                        { text: '鄭成功的軍隊要先渡海過來', ok: true },
                        { text: '清朝要先打敗鄭家', ok: false },
                      ],
                      yes: '對。要先有人來打，才有人投降。' +
                        '清朝打敗鄭家是更後面的事，先別急著把它放進來。',
                      no: '再想一次：是誰讓荷蘭人撐不下去的？那個人要先到，' +
                        '荷蘭人才會投降。',
                    },
                  },
                  {
                    text: '清朝打敗鄭家，開始統治臺灣',
                    when: '1683 年',
                    note: '鄭家在臺灣經營了二十二年。從明朝滅亡（1644）算起，' +
                      '已經過了三十九年，明朝才真的徹底結束。',
                    ask: {
                      q: '清朝要能統治臺灣，前面一定要先發生一件事。是哪一件？',
                      options: [
                        { text: '清朝要先打敗在臺灣的鄭家', ok: true },
                        { text: '荷蘭人要先回來', ok: false },
                      ],
                      yes: '對。鄭家在臺灣撐了二十二年才被清朝打敗，' +
                        '所以這件事排在最後。',
                      no: '荷蘭人投降之後就沒有再回來了。' +
                        '再想一次：清朝來的時候，臺灣是誰在管？那個人要先被打敗。',
                    },
                  },
                ],
              });
            },
          },
          {
            type: 'callout', icon: '🔗', title: '為什麼不用背年代',
            text: '上面七件事，你是靠「這件事要能發生，前面得先有什麼」排出來的，' +
              '一個年代都沒用到。歷史不是一串數字，是一條扣起來的鏈子 —— ' +
              '鏈子記住了，數字忘了也接得回來。',
          },
        ],
      },

      {
        heading: '兩邊一起看',
        blocks: [
          {
            type: 'text',
            text: '這個單元考試最常考先後順序。但光排臺灣這一邊，有一件事永遠想不通：' +
              '鄭成功為什麼要「反清復明」？把中國那一邊也排進來就看得到了。',
          },
          {
            type: 'component',
            build: function () {
              return new DualTimeline({
                tracks: [
                  { id: 'tw', label: '臺灣', icon: '🏝️' },
                  { id: 'cn', label: '中國', icon: '🀄' },
                ],
                years: ['1624', '1626', '1642', '1644', '1661', '1662', '1683'],
                events: [
                  {
                    track: 'cn', year: '1624', given: true,
                    text: '明帝國統治中國',
                  },
                  {
                    track: 'tw', year: '1624',
                    text: '荷蘭人進入大員，建熱蘭遮城',
                    why: '荷蘭人先到南部，臺灣從這裡開始有文字記載。',
                  },
                  {
                    track: 'tw', year: '1626',
                    text: '西班牙人進入北部的雞籠',
                    why: '比荷蘭人晚兩年，而且選的是北部。兩年後（1628）才再往南到滬尾建城。',
                  },
                  {
                    track: 'tw', year: '1642',
                    text: '荷蘭人趕走西班牙人',
                    why: '西班牙人只待了十六年。從這一年起整個西部都是荷蘭人的。',
                  },
                  {
                    track: 'cn', year: '1644',
                    text: '明朝滅亡，清軍入關',
                    why: '這一格就是整個單元的關鍵。把它放對位置之後，' +
                      '看一下它的上面和下面。',
                  },
                  {
                    track: 'tw', year: '1661',
                    text: '鄭成功率軍從金門出發，攻打荷蘭人',
                    why: '這一年他還沒拿下臺灣，是出發的那一年。',
                  },
                  {
                    track: 'cn', year: '1661',
                    text: '清朝強迫沿海居民往內陸搬',
                    why: '同一年，海峽的另一邊在做這件事 —— ' +
                      '目的是不讓沿海的人把糧食賣給鄭成功。' +
                      '（這個不用背，但它解釋了鄭成功為什麼急著要一塊能種田的地。）',
                  },
                  {
                    track: 'tw', year: '1662',
                    text: '荷蘭人投降，開始鄭氏治臺',
                    why: '圍城九個月後荷蘭人才投降。注意這一年在 1644 的下面。',
                  },
                  {
                    track: 'tw', year: '1683',
                    text: '清朝打敗鄭氏，臺灣納入清朝版圖',
                    why: '鄭氏三代在臺灣約二十二年，之後進入清領時期。',
                  },
                  {
                    track: 'cn', year: '1683', given: true,
                    text: '清帝國已經穩固',
                  },
                ],
                pivot: {
                  year: '1644',
                  label: '1644 年 —— 整個單元的轉折點',
                  why: '鄭成功要「反清復明」，復的就是這一年亡掉的明朝。' +
                    '明朝亡了十八年之後，他才打下臺灣當基地 —— ' +
                    '他不是來開拓的，他是沒有地方去了。',
                },
                wrongTrackHint: '年代對了，但是放錯邊。這件事發生在海峽的另一邊。',
                doneText: '兩條都排好了。現在從上往下看一次：' +
                  '荷蘭人來做生意 → 西班牙人來搶一塊 → 荷蘭人把他趕走 → ' +
                  '明朝亡了 → 鄭成功沒地方去，而且清朝正在斷他的糧 → ' +
                  '所以他來臺灣 → 清朝打敗鄭氏接手。' +
                  '每一次換手都有原因，沒有一次是隨機發生的。',
              });
            },
          },
          {
            type: 'callout', icon: '📌', title: '為什麼要兩條軌道',
            text: '臺灣的歷史很少是臺灣自己決定的。' +
              '這個單元每一次統治者換人，原因都來自海的另一邊 —— ' +
              '荷蘭人為了中國的貨來，鄭成功為了明朝亡了來，清朝為了收拾鄭氏來。',
          },
        ],
      },

      {
        heading: '三個政權，同樣三個問題',
        blocks: [
          {
            type: 'text',
            text: '荷蘭人、西班牙人、鄭氏，三個政權前後住過同一座島。' +
              '混在一起背就會互相蓋掉。把同樣三個問題各問一次，就分開了。',
          },
          {
            type: 'component',
            build: function () {
              return new CompareGrid({
                rows: [
                  { id: 'nl', label: '荷蘭人', icon: '🏰',
                    img: '/assets/social-5a-20261228/nl-20261228.webp' },
                  { id: 'es', label: '西班牙人', icon: '⛪',
                    img: '/assets/social-5a-20261228/es-20261228.webp' },
                  { id: 'zheng', label: '鄭氏', icon: '🏯',
                    img: '/assets/social-5a-20261228/zheng-20261228.webp' },
                ],
                cols: [
                  { id: 'why', label: '為什麼來' },
                  { id: 'how', label: '怎麼經營' },
                  { id: 'left', label: '留下什麼' },
                ],
                cells: [
                  {
                    row: 'nl', col: 'why', text: '要一個做轉口貿易的據點',
                    why: '他們要的是中國的絲和瓷器、日本的銀，臺灣是中間的轉運站。',
                  },
                  {
                    row: 'nl', col: 'how', text: '招漢人來種稻米甘蔗，向原住民徵稅，傳基督教',
                    why: '統治了約三十八年，是這個時期影響最大的政權。',
                  },
                  {
                    row: 'nl', col: 'left', text: '熱蘭遮城、赤崁樓、新港文書、黃牛',
                    why: '安平古堡和赤崁樓就是當年的城。黃牛和荷蘭豆也是那時引進的。',
                  },
                  {
                    row: 'es', col: 'why', text: '想分一塊和中國、日本貿易的生意',
                    why: '看到荷蘭人占了南部，兩年後他們來占北部。',
                  },
                  {
                    row: 'es', col: 'how', text: '只守住北部兩個港口，傳天主教，收益不如預期',
                    why: '經營不順，只待了十六年就被荷蘭人趕走。',
                  },
                  {
                    row: 'es', col: 'left', text: '淡水紅毛城的前身聖多明哥城',
                    why: '荷蘭人趕走他們之後重建，當時的人叫荷蘭人「紅毛」，' +
                      '城就跟著叫紅毛城。',
                  },
                  {
                    row: 'zheng', col: 'why', text: '要一個反清復明的基地',
                    why: '明朝在一六四四年亡了。他不是來開拓的，是沒有地方去了。',
                  },
                  {
                    row: 'zheng', col: 'how', text: '屯田養兵、設承天府、建孔廟辦教育',
                    why: '要長期抗清就得先自給自足，還要有人才，所以陳永華建議設學校。',
                  },
                  {
                    row: 'zheng', col: 'left', text: '臺南孔廟、林鳳營等屯田地名',
                    why: '臺南孔廟被稱為「全臺首學」。左鎮、林鳳營這些地名' +
                      '都是當年屯田的營鎮留下來的。',
                  },
                ],
                wrongRowHint: '這件事是真的，但做的不是這個政權。再看一次是哪一列。',
                doneText: '三個分開了。直著讀「為什麼來」那一欄：' +
                  '荷蘭人為了貿易、西班牙人為了分一杯羹、鄭氏為了有地方去。' +
                  '三個理由都不一樣，但指向同一件事 —— 臺灣的位置。',
              });
            },
          },
        ],
      },

      {
        heading: '最後檢查一次',
        blocks: [
          {
            type: 'component',
            build: function () {
              return new ChoiceQuiz({
                questions: [
                  {
                    question: '荷蘭人在臺灣的主要根據地在哪裡？',
                    options: ['基隆', '淡水', '臺南', '高雄'],
                    answer: 2,
                    explanation: '荷蘭人在大員（今臺南安平）建熱蘭遮城，那是他們的統治中心。',
                  },
                  {
                    question: '鄭成功來臺灣的主要目的是什麼？',
                    options: [
                      '為了做生意賺錢',
                      '為了傳教',
                      '為了建立反清復明的基地',
                      '為了躲避天災',
                    ],
                    answer: 2,
                    explanation: '他要一個能長期抗清的根據地，所以來了之後重點都在屯田養兵。',
                  },
                  {
                    question: '下面哪一個順序是對的？',
                    hint: '想一想誰趕走誰。',
                    options: [
                      '鄭成功 → 荷蘭人 → 清朝',
                      '荷蘭人 → 鄭成功 → 清朝',
                      '清朝 → 荷蘭人 → 鄭成功',
                      '荷蘭人 → 清朝 → 鄭成功',
                    ],
                    answer: 1,
                    explanation: '荷蘭人 1624 來，鄭成功 1662 趕走荷蘭人，清朝 1683 打敗鄭氏。',
                  },
                  {
                    question: '為什麼這麼多國家都想要臺灣？',
                    options: [
                      '因為臺灣有很多黃金',
                      '因為臺灣的位置在東亞航線的中間，適合當貿易轉運站',
                      '因為臺灣土地最肥沃',
                      '因為臺灣人口最多',
                    ],
                    answer: 1,
                    explanation: '位置。臺灣卡在中國、日本、南洋的航線交會處，是最好的中繼站。',
                  },
                ],
              });
            },
          },
        ],
      },
    ],
  };

  /* ══════════════════════════════════════════════
     單元 5：主題探究與實作：守護臺灣最美的風景
     ══════════════════════════════════════════════ */
  var inquiry = {
    id: 'k5a-soc-inquiry',
    grade: 5, semester: '上', order: 5,
    title: '單元 5　守護臺灣最美的風景',
    subtitle: '自己提問、自己找答案、自己做做看',
    icon: '🔎',
    estimatedMinutes: 30,
    objectives: [
      '知道探究要從一個好問題開始',
      '會分辨可靠和不可靠的資料來源',
      '知道怎麼把蒐集到的資料整理成結論',
      '了解文化資產保存的意義和方法',
      '說得出自己可以做的具體行動',
    ],
    wrapUp: '這個單元沒有標準答案，但有標準方法：提問 → 找資料 → 判斷可信度 → ' +
      '整理 → 提出看法 → 行動。這套方法以後不管做什麼報告都用得到。',

    sections: [
      {
        heading: '探究從一個好問題開始',
        blocks: [
          {
            type: 'text',
            text: '「臺灣有哪些古蹟？」這不是好問題 —— 查一下就有答案，不用探究。' +
              '「為什麼有些古蹟保存得很好，有些卻被拆掉？」這才是好問題。',
          },
          {
            type: 'text',
            text: '好問題的特徵：不能一句話回答、需要找資料、答案可能不只一個。',
          },
          {
            type: 'component',
            build: function () {
              return new SortBuckets({
                wide: true,
                buckets: [
                  { id: 'g', label: '適合探究的問題' },
                  { id: 'b', label: '查一下就有答案' },
                ],
                items: [
                  { text: '臺灣最高的山是哪一座？', bucket: 'b', why: '查一下就知道是玉山，沒有探究空間。' },
                  { text: '為什麼年輕人越來越少回鄉參加傳統祭典？', bucket: 'g', why: '原因很多，要訪談、要比較，答案也不只一個。' },
                  { text: '老街改建成商店街，對當地是好是壞？', bucket: 'g', why: '有不同立場，需要蒐集多方意見。' },
                  { text: '臺南孔廟建於哪一年？', bucket: 'b', why: '這是單一事實，查資料就有。' },
                  { text: '我們社區可以怎麼減少垃圾？', bucket: 'g', why: '要調查現況、比較方法、提出可行做法。' },
                  { text: '臺灣有幾個國家公園？', bucket: 'b', why: '單一數字，查得到。' },
                ],
              });
            },
          },
        ],
      },

      {
        heading: '資料可不可信？',
        blocks: [
          {
            type: 'text',
            text: '網路上什麼都查得到，但不是什麼都能信。' +
              '判斷資料可靠不可靠，有幾個可以檢查的點。',
          },
          {
            type: 'component',
            build: function () {
              return new LabeledDiagram({
                caption: '點點看每一個檢查點',
                parts: [
                  {
                    name: '誰寫的？', icon: '✍️',
                    description: '政府機關、學校、研究單位寫的通常比較可靠。' +
                      '匿名的、看不出來源的，就要小心。',
                  },
                  {
                    name: '什麼時候寫的？', icon: '📅',
                    description: '資料會過時。十年前的人口統計拿來講現在的情況，就不準了。',
                  },
                  {
                    name: '有沒有其他來源說一樣的事？', icon: '🔁',
                    description: '只有一個地方這樣說，要存疑。' +
                      '查第二個、第三個來源，說法一致才比較可信。',
                  },
                  {
                    name: '是事實還是意見？', icon: '⚖️',
                    description: '「臺南孔廟建於 1665 年」是事實，可以查證。' +
                      '「臺南孔廟是全臺最美的古蹟」是意見，沒有對錯。兩種都有用，但不能混在一起。',
                  },
                ],
              });
            },
          },
          {
            type: 'component',
            build: function () {
              return new SortBuckets({
                wide: true,
                buckets: [
                  { id: 'f', label: '事實（可以查證）' },
                  { id: 'o', label: '意見（個人看法）' },
                ],
                items: [
                  { text: '臺灣的面積大約是 36000 平方公里', bucket: 'f', why: '有官方數據可以查。' },
                  { text: '臺灣的夜市是全世界最好吃的', bucket: 'o', why: '「最好吃」是感受，每個人不一樣。' },
                  { text: '阿里山森林鐵路在 1912 年全線通車', bucket: 'f', why: '有歷史紀錄。' },
                  { text: '古蹟應該保留下來，不應該拆掉', bucket: 'o', why: '這是立場，不同人會有不同主張。' },
                  { text: '臺灣原住民族目前有 16 族被政府認定', bucket: 'f', why: '有官方公告的數字。' },
                  { text: '搭火車比搭客運舒服', bucket: 'o', why: '舒不舒服因人而異。' },
                ],
              });
            },
          },
        ],
      },

      {
        heading: '四種資料，各有各的盲點',
        blocks: [
          {
            type: 'text',
            text: '探究的時候會用到好幾種資料。' +
              '沒有哪一種是完美的 —— 每一種都能告訴我們一些事，也都有看不到的地方。' +
              '知道它的盲點在哪，才有辦法交叉比對。',
          },
          {
            type: 'component',
            build: function () {
              return new CompareGrid({
                rows: [
                  { id: 'photo', label: '老照片', icon: '📷' },
                  { id: 'oral', label: '口述訪問', icon: '🗣️' },
                  { id: 'doc', label: '文獻紀錄', icon: '📜' },
                  { id: 'relic', label: '古蹟實物', icon: '🏛️' },
                ],
                cols: [
                  { id: 'can', label: '能告訴我們什麼' },
                  { id: 'care', label: '要小心什麼' },
                ],
                cells: [
                  {
                    row: 'photo', col: 'can', text: '當時真實的樣子：建築、服裝、街景',
                    why: '一張照片抵一千個字，很多細節文字根本寫不出來。',
                  },
                  {
                    row: 'photo', col: 'care', text: '只拍到鏡頭對著的那一面',
                    why: '拍照的人選了要拍什麼、不拍什麼。鏡頭外面的事它說不出來。',
                  },
                  {
                    row: 'oral', col: 'can', text: '書上不會寫的生活細節和感受',
                    why: '當時的人怎麼想、怕什麼、高興什麼 —— 只有問才問得到。',
                  },
                  {
                    row: 'oral', col: 'care', text: '記憶會模糊，年代也可能記錯',
                    why: '不是說謊，是人本來就會記錯。最好再找別的資料對一次。',
                  },
                  {
                    row: 'doc', col: 'can', text: '明確的時間、數字和當時的規定',
                    why: '要查「哪一年」「有多少人」，文獻最可靠。',
                  },
                  {
                    row: 'doc', col: 'care', text: '寫的人站在哪一邊，會影響他怎麼寫',
                    why: '同一場衝突，兩邊寫出來的紀錄常常不一樣。',
                  },
                  {
                    row: 'relic', col: 'can', text: '直接證明那樣東西真的存在過',
                    why: '東西擺在眼前，沒辦法造假 —— 這是最硬的證據。',
                  },
                  {
                    row: 'relic', col: 'care', text: '東西不會說話，為什麼這樣做只能推測',
                    why: '挖到一個玉器，它是裝飾、是陪葬還是交易品？要靠推理。',
                  },
                ],
                wrongRowHint: '這句話是對的，但講的不是這一種資料。',
                doneText: '填完了。看右邊那一欄 ——' +
                  '四種資料都有盲點，而且盲點都不一樣。' +
                  '所以前面才說「有沒有其他來源說一樣的事」：' +
                  '用一種資料補另一種的盲點，這就是交叉比對。',
              });
            },
          },
        ],
      },      {
        heading: '文化資產為什麼要保存',
        blocks: [
          {
            type: 'text',
            text: '一棟舊房子拆掉蓋大樓，可以多住很多人、可以賺錢。' +
              '那為什麼還要保存古蹟？',
          },
          {
            type: 'text',
            text: '因為那些東西一旦消失就回不來了。它們承載的是「我們是從哪裡來的」 —— ' +
              '新大樓隨時可以蓋，三百年的建築蓋不出來。',
          },
          {
            type: 'component',
            build: function () {
              return new SortBuckets({
                wide: true,
                buckets: [
                  { id: 'y', label: '有形文化資產' },
                  { id: 'n', label: '無形文化資產' },
                ],
                items: [
                  { text: '臺南赤崁樓', bucket: 'y', why: '看得到摸得到的建築。' },
                  { text: '布袋戲的表演技藝', bucket: 'n', why: '是技術和表演，靠人傳承下去。' },
                  { text: '淡水紅毛城', bucket: 'y', why: '實體的古蹟建築。' },
                  { text: '原住民族的口傳神話', bucket: 'n', why: '沒有實體，靠講述保存。' },
                  { text: '阿里山森林鐵路', bucket: 'y', why: '鐵道和車輛都是實體。' },
                  { text: '傳統的製茶工法', bucket: 'n', why: '是技藝，需要師傅傳給徒弟。' },
                ],
              });
            },
          },
          {
            type: 'callout', icon: '🏛️', title: '保存不等於不能用',
            text: '現在的做法多半是「活化再利用」—— 老建築整修後變成書店、咖啡館、文創園區。' +
              '讓它繼續有人進出，比把它鎖起來更能保存下去。',
          },
        ],
      },

      {
        heading: '從看法到行動',
        blocks: [
          {
            type: 'text',
            text: '探究的最後一步是：你打算怎麼做？' +
              '而且要提得出具體可行的事，不能只喊口號。',
          },
          {
            type: 'component',
            build: function () {
              return new SortBuckets({
                wide: true,
                buckets: [
                  { id: 'g', label: '具體可行' },
                  { id: 'v', label: '太空泛，做不出來' },
                ],
                items: [
                  { text: '我們要愛護古蹟', bucket: 'v', why: '聽起來對，但不知道要做什麼。' },
                  { text: '參觀古蹟時不觸摸、不塗鴉、不攀爬', bucket: 'g', why: '三個動作都很明確。' },
                  { text: '大家一起保護文化', bucket: 'v', why: '沒說要保護什麼、怎麼做。' },
                  { text: '訪問阿公阿嬤，把家族故事記錄下來', bucket: 'g', why: '有對象、有動作、有產出。' },
                  { text: '做一份社區老建築地圖分享給同學', bucket: 'g', why: '可以真的動手完成。' },
                  { text: '提升大家的文化意識', bucket: 'v', why: '說不出第一步要做什麼。' },
                ],
              });
            },
          },
          {
            type: 'callout', icon: '✅', title: '好行動的三個條件',
            text: '一、你自己做得到（不是要別人做）。二、說得出第一步。' +
              '三、做完看得出結果。三個都成立，才是真的行動方案。',
          },
        ],
      },


      {
        heading: '最後檢查一次',
        blocks: [
          {
            type: 'component',
            build: function () {
              return new ChoiceQuiz({
                questions: [
                  {
                    question: '下面哪一個比較適合當成探究的問題？',
                    options: [
                      '臺灣有幾座國家公園？',
                      '為什麼有些傳統市場生意越來越差？',
                      '玉山有多高？',
                      '臺南孔廟在哪一條路上？',
                    ],
                    answer: 1,
                    explanation: '另外三個查一下就有答案，只有第二個需要蒐集資料、比較分析。',
                  },
                  {
                    question: '「臺灣的夜市是全世界最好吃的」這句話是？',
                    options: ['事實', '意見', '數據', '定義'],
                    answer: 1,
                    explanation: '「最好吃」沒辦法查證，是個人感受，屬於意見。',
                  },
                  {
                    question: '判斷網路資料可不可信，下面哪一個「最沒有幫助」？',
                    options: [
                      '看是誰寫的',
                      '看什麼時候寫的',
                      '看網頁設計好不好看',
                      '查查看其他來源怎麼說',
                    ],
                    answer: 2,
                    explanation: '網頁漂不漂亮和內容正不正確完全沒關係。',
                  },
                  {
                    question: '布袋戲的表演技藝屬於哪一種文化資產？',
                    options: ['有形文化資產', '無形文化資產', '自然資產', '都不是'],
                    answer: 1,
                    explanation: '技藝沒有實體，靠人傳承，屬於無形文化資產。',
                  },
                ],
              });
            },
          },
        ],
      },
    ],
  };

  /* ── 註冊 ── */
  window.LESSON_PACKS = window.LESSON_PACKS || [];
  window.LESSON_PACKS.push({
    key: 'social', subject: '社會', icon: '🌏',
    grade: 5, term: '上', version: 'kang', versionName: '康軒版',
    note: '五個單元、課名都照康軒課本目錄，和闖關站的十二課一一對應。' +
      '歷史的部分用兩條軌道的年表，把臺灣和中國並排 —— ' +
      '每個單元還有一張要自己填完的對照表。',
    units: [home, environment, roots, ageOfSail, inquiry],
  });
})();
