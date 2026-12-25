# -*- coding: utf-8 -*-
"""翰林五上數學題庫，照實體課本目錄重建（2026-12-26）

為什麼要重建，而不是改一改：

12-25 那一版（commit 2ca631c）有一個嚴重的錯 —— 課名和題目對不起來。
原因在 tools/build-math-quest-hanlin-20261225.py 的這兩行：

    pool = load_lessons(SRC_5A)
    pool.update(load_lessons(SRC_5B))

兩份康軒題庫的課程 id 都叫 m1l1、m1l2……，update 之後五下蓋掉五上。
於是「認識倍數與因數」裡面裝的是分數乘法、「平行四邊形與三角形的面積」
裝的是百分率。當時的檢查只驗「有沒有東西掉」，沒驗「搬過來的是不是
我要的那一課」—— 所以它一路通過。

這一支只從五上那一份取題，而且每一課都要通過 EXPECT 關鍵字比對，
對不上就中止。同樣的錯誤不會再悄悄過關。

另一個改動：這次是照使用者提供的實體課本目錄排，不是均一網站的頁面。
翰林五上有 33 個小節，之前排成 29 課 —— 有幾節被我併在一起，
有幾節根本沒有。對照如下（搬＝從康軒五上取，新＝自己寫）：

    1-1 生活中的統計圖      新（已有）    6-1 三步驟的併式與逐步求解  搬 m3l1
    1-2 製作折線圖          新（已有）    6-2 分配律               新（已有）
    2-1 認識倍數            搬+新 ★      6-3 連除的計算            新（已有）
    2-2 認識因數            搬+新 ★      6-4 平均問題              新（已有）
    2-3 倍數與因數的關係和應用 新（已有）    7-1 擴分與約分            搬 m2l1
    3-1 三角形的邊長關係     新（已有）    7-2 通分與分數大小比較     搬 m2l2
    3-2 三角形的內角和       新（已有）    7-3 異分母分數的加減       搬 m2l3
    3-3 四邊形的性質         新（已有）    8-1 平行四邊形的面積       搬+新 ★
    3-4 認識多邊形           搬 m4l1      8-2 三角形的面積          搬+新 ★
    4-1 公倍數與最小公倍數    搬 m1l4      8-3 梯形的面積            搬 m4l3
    4-2 公因數與最大公因數    搬 m1l3      8-4 面積的變化與應用       新（已有）
    4-3 解題與應用           新（已有）    9-1 分數表示整數相除的結果  新（已有）
    5-1 面的垂直與平行       新（已有）    9-2 整數乘以幾分之一       新（已有）
    5-2 角柱與圓柱           新（已有）    9-3 乘以二分之一與除以 2    新 ★
    5-3 角錐與圓錐           拆+新 ★      10-1 認識扇形             拆+新 ★
    5-4 認識球               新 ★         10-2 認識圓心角           拆+新 ★
                                        10-3 幾分之幾圓            搬（原 10-2）

★ = 這次新增或重新分配的，共 9 課。

段考範圍這次不是猜的：課本目錄裡「學習加油讚（一）」排在單元 5 之後
（第 82 頁）、「（二）」排在單元 10 之後（第 160 頁），
課本自己就把十個單元分成這兩半。
"""

import io
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SCRATCH = sys.argv[1] if len(sys.argv) > 1 else '.'
sys.path.insert(0, SCRATCH)

from newq_5a import NEW                                    # noqa: E402

POOL = json.load(io.open(os.path.join(SCRATCH, '5a-pool.json'), encoding='utf-8'))
KANG = 'math-5a-kang/'       # 康軒五上，唯一准許取題的舊題庫
HAN = 'math-5a-han/'         # 12-25 那一版，只取我自己寫的 g* 課（那些是對的）

# 每一課的來源要通過這個比對：來源第一題必須含有這個關鍵字。
# 這就是 12-25 那一版缺的那道關卡。
EXPECT = {
    KANG + 'm1l1': '因數', KANG + 'm1l2': '質數', KANG + 'm1l3': '公因數',
    KANG + 'm1l4': '公倍數', KANG + 'm2l1': '擴分', KANG + 'm2l2': '通分',
    KANG + 'm2l3': '1/2 + 1/3', KANG + 'm3l1': '3 + 4 × 5',
    KANG + 'm4l1': '內角和', KANG + 'm4l2': '平行四邊形', KANG + 'm4l3': '梯形',
    HAN + 'g1l1': '回收物', HAN + 'g1l2': '折線圖', HAN + 'g2l3': '56',
    HAN + 'g3l1': '三角形', HAN + 'g3l2': '內角和', HAN + 'g3l3': '四邊形',
    HAN + 'g4l3': '正方形', HAN + 'g5l1': '長方體', HAN + 'g5l2': '三角柱',
    HAN + 'g5l3': '三角錐', HAN + 'g6l2': '分配律', HAN + 'g6l3': '120',
    HAN + 'g6l4': '平均', HAN + 'g8l4': '正方形', HAN + 'g9l1': '3 ÷ 4',
    HAN + 'g9l2': '12 × 1/3', HAN + 'g10l1': '扇形', HAN + 'g10l2': '圓心角',
}

_used = set()


def take(key, pick=None):
    """從 pool 取題。pick 是題號（從 1 算起），不給就整課拿。"""
    assert key in POOL, '題庫裡沒有 ' + key
    src = POOL[key]
    kw = EXPECT.get(key)
    assert kw, '沒有替 ' + key + ' 設關鍵字，不准搬'
    assert kw in src['quiz'][0]['q'], (
        '來源對不上：' + key + ' 第一題是「' + src['quiz'][0]['q'][:30] +
        '」，預期含「' + kw + '」')
    _used.add(key)
    if pick is None:
        return [dict(q) for q in src['quiz']]
    out = []
    for n in pick:
        assert 1 <= n <= len(src['quiz']), key + ' 沒有第 ' + str(n) + ' 題'
        out.append(dict(src['quiz'][n - 1]))
    return out


def new(key):
    assert key in NEW, '沒有新題 ' + key
    return [dict(q) for q in NEW[key]]


def L(lid, icon, name, desc, quiz):
    assert len(quiz) == 10, name + ' 有 ' + str(len(quiz)) + ' 題，應該要 10 題'
    return {'id': lid, 'icon': icon, 'name': name, 'desc': desc, 'quiz': quiz}


# ══════════════════ 十個單元 ══════════════════
UNITS = [
    (1, '折線圖', '📈', 'mid', [
        L('g1l1', '📊', '生活中的統計圖', '先看懂別人畫的，再自己畫',
          take(HAN + 'g1l1')),
        L('g1l2', '✏️', '製作折線圖', '刻度怎麼選，決定別人怎麼看',
          take(HAN + 'g1l2')),
    ]),
    (2, '倍數與因數', '🔢', 'mid', [
        L('h2l1', '✖️', '認識倍數', '一直乘下去，倍數沒有最大的',
          take(KANG + 'm1l1', [3, 6, 8]) + new('u2l1')),
        L('h2l2', '➗', '認識因數', '除得盡才算，所以因數有限個',
          take(KANG + 'm1l1', [1, 2, 4, 5, 9]) +
          take(KANG + 'm1l2', [1, 2, 5, 10]) + new('u2l2')),
        L('g2l3', '🔗', '倍數與因數的關係和應用', '一個除式同時講了兩件事',
          take(HAN + 'g2l3')),
    ]),
    (3, '平面圖形', '📐', 'mid', [
        L('g3l1', '📏', '三角形的邊長關係', '兩短邊加起來要比長邊長',
          take(HAN + 'g3l1')),
        L('g3l2', '🔺', '三角形的內角和', '撕三個角拼拼看就知道為什麼',
          take(HAN + 'g3l2')),
        L('g3l3', '⬜', '四邊形的性質', '切成兩個三角形，什麼都好算',
          take(HAN + 'g3l3')),
        # 康軒那一課夾了兩題扇形（第 6、7 題，屬於單元 10），
        # 第 1 題又和 3-2 三角形的內角和完全重複。那三題不要。
        L('m4l1', '⬟', '認識多邊形', '幾個邊就能切成幾減二個三角形',
          take(KANG + 'm4l1', [2, 3, 4, 5, 8, 9, 10]) + new('u3l4')),
    ]),
    (4, '公倍數與公因數', '🧩', 'mid', [
        L('m1l4', '🔼', '公倍數與最小公倍數', '兩邊的倍數表第一次撞在一起',
          take(KANG + 'm1l4')),
        L('m1l3', '🔽', '公因數與最大公因數', '兩邊都除得盡的那些數',
          take(KANG + 'm1l3')),
        # 原本第 5 題「24 和 36 的最大公因數」和 4-2 完全重複。
        # 這一課是應用題，裸算題留在 4-2 就好。
        L('g4l3', '🧠', '解題與應用', '題目問「最多」還是「最少」，決定用哪個',
          take(HAN + 'g4l3', [1, 2, 3, 4, 6, 7, 8, 9, 10]) + new('u4l3')),
    ]),
    (5, '立體形體', '🧊', 'mid', [
        L('g5l1', '📦', '面的垂直與平行', '相對的面平行，相鄰的面垂直',
          take(HAN + 'g5l1')),
        L('g5l2', '🛢️', '角柱與圓柱', '上下兩個一樣的面，中間拉起來',
          take(HAN + 'g5l2')),
        L('h5l3', '🔻', '角錐與圓錐', '一個底面加一個尖端',
          take(HAN + 'g5l3', [1, 2, 3, 4, 5, 8, 9, 10]) + new('u5l3')),
        L('h5l4', '⚽', '認識球', '沒有邊也沒有頂點，怎麼切都是圓',
          take(HAN + 'g5l3', [6, 7]) + new('u5l4')[:8]),
    ]),
    (6, '整數四則運算', '🧮', 'final', [
        # 搬來的十題全是算順序的練習，沒有一題在教「併式」。
        # 留下四題（含 3 + 4 × 5 和 (3 + 4) × 5 這組刻意的對比），
        # 其餘換成真的在把一件事寫成一個算式。
        L('m3l1', '🔢', '三步驟的併式與逐步求解', '把一件事寫成一個算式，再一步一步算',
          take(KANG + 'm3l1', [1, 2, 4, 10]) + new('h6l1')),
        L('g6l2', '📤', '分配律', '括號拆開，每一項都要乘到',
          take(HAN + 'g6l2')),
        L('g6l3', '➗', '連除的計算', '連續除以兩個數，等於除以它們的積',
          take(HAN + 'g6l3')),
        L('g6l4', '⚖️', '平均問題', '總量不變，重新分得一樣多',
          take(HAN + 'g6l4')),
    ]),
    (7, '擴、約分與加減', '🍰', 'final', [
        L('m2l1', '🔍', '擴分與約分', '分子分母一起乘或除，大小不變',
          take(KANG + 'm2l1')),
        L('m2l2', '⚖️', '通分與分數大小比較', '切成一樣大的份，才能比',
          take(KANG + 'm2l2')),
        L('m2l3', '➕', '異分母分數的加減', '先通分，再加分子',
          take(KANG + 'm2l3')),
    ]),
    (8, '面積', '📏', 'final', [
        L('h8l1', '▱', '平行四邊形的面積', '切一塊移過去，就變成長方形',
          take(KANG + 'm4l2', [1, 3, 6, 8]) + new('u8l1')),
        L('h8l2', '🔺', '三角形的面積', '兩個一樣的三角形拼成平行四邊形',
          take(KANG + 'm4l2', [2, 4, 5, 7, 9, 10]) + new('u8l2')),
        L('m4l3', '🪜', '梯形的面積', '上底加下底乘以高再除以二',
          take(KANG + 'm4l3')),
        L('g8l4', '🔎', '面積的變化與應用', '邊長兩倍，面積四倍',
          take(HAN + 'g8l4')),
    ]),
    (9, '乘以幾分之一', '🍕', 'final', [
        L('g9l1', '➗', '分數表示整數相除的結果', '除不盡就用分數寫下來',
          take(HAN + 'g9l1')),
        L('g9l2', '✖️', '整數乘以幾分之一', '平分成幾份，取其中幾份',
          take(HAN + 'g9l2')),
        L('h9l3', '½', '乘以二分之一與除以 2', '取一半和平分成兩份是同一件事',
          new('u9l3')),
    ]),
    (10, '扇形', '🥧', 'final', [
        L('h10l1', '🍕', '認識扇形', '兩條半徑加一段弧圍起來',
          take(HAN + 'g10l1', [1, 5, 6, 10]) + new('u10l1')),
        L('h10l2', '📐', '認識圓心角', '頂點在圓心，決定扇形有多胖',
          take(HAN + 'g10l1', [2, 3, 4, 7, 8, 9]) + new('u10l2')),
        L('g10l2', '🥧', '幾分之幾圓', '圓心角除以 360，就是占整個圓的幾分之幾',
          take(HAN + 'g10l2')),
    ]),
]

# 球那一課只用了 8 題新題，剩下 2 題補回去（保持每課 10 題）
_ball = UNITS[4][4][3]
if len(_ball['quiz']) < 10:
    _ball['quiz'] += new('u5l4')[8:10]
assert len(_ball['quiz']) == 10


def esc(s):
    return s.replace('\\', '\\\\').replace("'", "\\'")


def emit():
    out = []
    out.append("""/* 五年級上學期・數學題庫（翰林版）— 照實體課本目錄重建 2026-12-26
 *
 * 取代 math-5a-hanlin-20261225.js。那一份的課名和題目對不起來 ——
 * 建置程式把康軒五上和五下兩份題庫併成同一個 pool，課程 id 撞號，
 * 五下蓋掉五上。於是「認識倍數與因數」裡裝的是分數乘法、
 * 「平行四邊形與三角形的面積」裝的是百分率。
 *
 * 這一份是用 tools/build-math-quest-5a-hanlin-20261226.py 產生的，
 * 只從康軒五上取題，而且每一課都要通過來源關鍵字比對才搬得動。
 *
 * 單元和小節照使用者提供的翰林實體課本目錄（第九冊），
 * 十個單元、三十三個小節，和課本一對一。
 *
 * 段考範圍不是猜的：目錄裡「學習加油讚（一）」在單元 5 之後、
 * 「（二）」在單元 10 之後，課本自己就分成這兩半。
 *
 * 不要手改這一份，改建置程式再重跑。
 */
window.QUEST_BANKS = window.QUEST_BANKS || {};
window.QUEST_BANKS['math-5a-han'] = {
  subject: '數學', subjectKey: 'math', grade: 5, term: '上',
  version: 'han', versionName: '翰林版',
  icon: '🚀', title: '數學闖關・五上',
  note: '照翰林第九冊的十個單元、三十三個小節排，和課本一對一。',
  units: [""")
    for no, name, icon, exam, lessons in UNITS:
        out.append("    /* ══ 單元 %d %s ══ */" % (no, name))
        out.append("    {")
        out.append("      no: %d, name: '%s', icon: '%s', exam: '%s',"
                   % (no, esc(name), icon, exam))
        out.append("      lessons: [")
        for l in lessons:
            out.append("        {")
            out.append("          id: '%s', icon: '%s', name: '%s',"
                       % (l['id'], l['icon'], esc(l['name'])))
            out.append("          desc: '%s'," % esc(l['desc']))
            out.append("          quiz: [")
            for q in l['quiz']:
                out.append("            { q: '%s'," % esc(q['q']))
                out.append("              choices: [%s]," % ', '.join(
                    "'" + esc(c) + "'" for c in q['choices']))
                out.append("              correct: %d," % q['correct'])
                out.append("              explain: '%s' }," % esc(q['explain']))
            out.append("          ],")
            out.append("        },")
        out.append("      ],")
        out.append("    },")
    out.append("  ],")
    out.append("};")
    return '\n'.join(out) + '\n'


if __name__ == '__main__':
    nl = sum(len(u[4]) for u in UNITS)
    nq = sum(len(l['quiz']) for u in UNITS for l in u[4])
    ids = [l['id'] for u in UNITS for l in u[4]]
    assert len(ids) == len(set(ids)), '課程 id 重複'

    # 康軒五上十四課，應該全部有去處：十一課搬到這裡，三課交給五下
    to5b = {'m3l2', 'm5l1', 'm5l2'}
    kang_all = {k[len(KANG):] for k in POOL if k.startswith(KANG)}
    moved = {k[len(KANG):] for k in _used if k.startswith(KANG)}
    lost = kang_all - moved - to5b
    assert not lost, '康軒五上有課沒去處：' + str(sorted(lost))

    dst = os.path.join(ROOT, 'quest/data/math-5a-hanlin-20261226.js')
    io.open(dst, 'w', encoding='utf-8').write(emit())
    print('✓ %s' % dst)
    print('  %d 單元 / %d 課 / %d 題（原 29 課 290 題）' % (len(UNITS), nl, nq))
    print('  康軒五上 14 課：搬過來 %d、交給五下 3 ✓' % len(moved))
