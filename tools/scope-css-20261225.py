#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""把舊畫面的 CSS 加上畫面範圍，產生 app/view-<名字>-20261225.css。

為什麼要這樣做（階段 4b）
========================
闖關站、引導式教學、心智圖、家長檢視這四個畫面是從舊的獨立網頁搬進殼裡的，
它們的 CSS 用的是 .card / .btn / .wrap / .quiz 這種通用類名，而且前面三支
還帶著整頁的 reset（* { margin:0 }）和 body 背景。全部無條件載進來會互相打架，
也會打到首頁。

原本的解法是 Shell.useStyles()：所有 CSS 先用 media="not all" 下載但不套用，
進到那個畫面再翻成 all。能動，但很脆 —— 只要哪個 view 忘了傳 styles，
畫面就會穿著上一個 view 的衣服。

本來想過把類名全部加前綴，但實際數過：461 個類名裡只有 18 個跨畫面撞名，
而那 18 個偏偏是 .card / .btn / .wrap / .quiz 這些到處都在用的。改名要動
非常多 JS，風險遠大於收益。

所以改成「加範圍」：每一條選擇器前面加上 [data-screen="<畫面>"]，
類名一個都不動，JS 一行都不用改。殼在 Shell.show() 的時候把 data-screen
設在 #view-host 上，CSS 自然就只在那個畫面裡生效。

轉換規則
========
  :root / html / body   →  [data-screen="x"]         （變數和背景掛在容器上）
  *                     →  [data-screen="x"], [data-screen="x"] *
                            （容器自己也要吃到 box-sizing）
  *::before             →  [data-screen="x"] *::before
  其他選擇器            →  [data-screen="x"] <原選擇器>
  @media                →  遞迴進去處理，外層原樣保留
  @keyframes            →  整塊原樣保留（裡面的 from/to/50% 不是選擇器）

用法：python3 -I tools/scope-css-20261225.py
"""

import io
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)

# 每個畫面要合併哪幾支，順序就是原本 index.html 的載入順序（層疊順序有意義，不能換）
# 範圍一律包在 :where() 裡：:where() 的優先序是 0，所以加了範圍之後
# 每一條規則的優先序跟原本「完全一樣」。
#
# 不包的話會出事：原本 .topbar 是 (0,1,0)，輸給殼的 .shell-host .topbar (0,2,0)；
# 加上 [data-screen="quest"] 之後變成 (0,2,0)，跟殼同分又載在後面，就反過來贏了，
# 頂欄的高度和寬度都跑掉。包了 :where() 就不會動到任何一組相對關係。
def scope_sel(view):
    return ':where([data-screen="%s"])' % view


VIEWS = {
    'lesson': [
        'engine/g5-styles-20260807.css',
        'engine/g5-splat-theme-20261104.css',
        'engine/g5-teacher-20261106.css',
        'lesson/lesson-shell-20261109.css',
        'lesson/lesson-5b-20261109.css',
        'lesson/lesson-place-20261225.css',
        'lesson/lesson-history-20261228.css',
        'lesson/lesson-timeorder-20261229.css',
        'lesson/lesson-sim-20261229.css',
        'lesson/lesson-sim2-20261229.css',
    ],
    'quest': [
        'splat-apps-20261104.css',
        'quest/quest-20261223.css',
        'quest/teach-link-20261109.css',
    ],
    'mindmap': ['mindmap/mindmap-20261109.css'],
    'parent': ['parent-20261223.css'],
}

OUT = 'app/view-%s-20261225.css'


def split_top_level(s, sep=','):
    """照最外層的 sep 切開，括號和引號裡面的不算。"""
    out, buf, depth, quote = [], [], 0, None
    i = 0
    while i < len(s):
        c = s[i]
        if quote:
            buf.append(c)
            if c == '\\' and i + 1 < len(s):
                buf.append(s[i + 1]); i += 2; continue
            if c == quote:
                quote = None
        elif c in '"\'':
            quote = c; buf.append(c)
        elif c in '([':
            depth += 1; buf.append(c)
        elif c in ')]':
            depth -= 1; buf.append(c)
        elif c == sep and depth == 0:
            out.append(''.join(buf)); buf = []
        else:
            buf.append(c)
        i += 1
    out.append(''.join(buf))
    return out


def scope_one(sel, scope):
    sel = sel.strip()
    if not sel:
        return sel

    # 整頁層級的選擇器（:root / html / body）要留在原本的元素上，只是加條件。
    #
    # 第一版把它們直接換成容器本身，結果 body 的 padding:1.2rem 蓋掉了
    # .shell-host 自己的 padding-top:52px（那是讓開頂欄的空間），
    # 闖關站和心智圖的版面整個往上跑。原本 body 和 .shell-host 是兩個元素、
    # 各管各的 padding，collapse 成一個就打架了。
    #
    # 所以改用 :has()：規則還是下在 body 上，但只有那個畫面在場時才成立。
    # 語意跟原本一模一樣，兩邊的 padding 也各自保留。
    if sel == ':root':
        return 'html:where(:has(%s))' % scope
    m = re.match(r'^(html|body)\b(.*)$', sel)
    if m:
        tag, rest = m.group(1), m.group(2).strip()
        base = '%s:where(:has(%s))' % (tag, scope)
        if not rest:
            return base
        # body.foo → body.foo:has(...)　／　body .x → body:has(...) .x
        if rest[0] in ' >+~':
            return base + ' ' + rest.lstrip(' ')
        return '%s%s:has(%s)' % (tag, rest, scope)
    if sel == '*':
        # 只給後代，不含容器本身。
        #
        # 原本 * 的優先序是 (0,0,0)，所以 .shell-host 的 padding:52px（讓開頂欄
        # 的空間）贏得過它。加了範圍之後 [data-screen="x"] 變成 (0,1,0)，跟
        # .shell-host 同分、又載在後面，反而把那段 padding 歸零，整個版面上移。
        # 容器本身歸殼管，reset 只負責裡面。
        return scope + ' *'
    if sel.startswith('*'):
        return scope + ' ' + sel
    return scope + ' ' + sel


def find_brace(css, start, want):
    """從 start 找第一個 want 字元，跳過註解和字串。找不到回 -1。

    一定要跳註解：這些檔案的說明文字裡就寫著「裡面的 * { margin:0 } 是全域的」，
    那個 { 不是規則的開頭。第一版沒跳，結果把整段註解當成選擇器切開了。
    """
    i, n = start, len(css)
    while i < n:
        c = css[i]
        if c == '/' and i + 1 < n and css[i + 1] == '*':
            j = css.find('*/', i + 2)
            i = n if j < 0 else j + 2
            continue
        if c in '"\'':
            q = c; i += 1
            while i < n and css[i] != q:
                i += 2 if css[i] == '\\' else 1
            i += 1
            continue
        if c == want:
            return i
        i += 1
    return -1


def match_close(css, open_at):
    """open_at 是 '{' 的位置，回傳配對 '}' 的位置。註解和字串裡的不算。"""
    i, n, depth = open_at, len(css), 0
    while i < n:
        c = css[i]
        if c == '/' and i + 1 < n and css[i + 1] == '*':
            j = css.find('*/', i + 2)
            i = n if j < 0 else j + 2
            continue
        if c in '"\'':
            q = c; i += 1
            while i < n and css[i] != q:
                i += 2 if css[i] == '\\' else 1
            i += 1
            continue
        if c == '{':
            depth += 1
        elif c == '}':
            depth -= 1
            if depth == 0:
                return i
        i += 1
    return n - 1


def scope_block(css, scope):
    """處理一段 CSS（可能是整個檔案，也可能是 @media 的內容）。"""
    out = []
    i = 0
    n = len(css)
    while i < n:
        # 找到這一條規則的 '{'（跳過註解裡的）
        brace = find_brace(css, i, '{')
        if brace < 0:
            out.append(css[i:]); break
        head = css[i:brace]
        # head 裡的註解原樣留著，但不參與選擇器判斷
        bare = re.sub(r'/\*.*?\*/', '', head, flags=re.S).strip()

        k = match_close(css, brace)
        body = css[brace + 1:k]

        if bare.startswith('@'):
            at = bare.split()[0].lower()
            if at in ('@keyframes', '@-webkit-keyframes', '@font-face', '@counter-style',
                      '@property', '@page'):
                # 裡面不是選擇器，整塊照抄
                out.append(css[i:k + 1])
            else:
                # @media / @supports / @layer：遞迴進去
                out.append(head + '{' + scope_block(body, scope) + '}')
        else:
            sels = [scope_one(s, scope) for s in split_top_level(bare)]
            # head 前面可能掛著註解，原樣留下來，只換掉選擇器本身
            cs = list(re.finditer(r'/\*.*?\*/', head, flags=re.S))
            prefix = head[:cs[-1].end()] if cs else ''
            gap = head[len(prefix):]
            lead = gap[:len(gap) - len(gap.lstrip())]
            out.append(prefix + lead + ',\n'.join(sels) + ' {' + body + '}')
        i = k + 1
    return ''.join(out)


def main():
    total = 0
    for view, files in VIEWS.items():
        scope = scope_sel(view)
        parts = [
            '/* 自動產生，不要手改 —— 改來源檔再跑 tools/scope-css-20261225.py。\n'
            ' *\n'
            ' * 畫面：%s\n'
            ' * 來源：\n%s'
            ' *\n'
            ' * 每一條選擇器都加了 %s，所以這一份只會在那個畫面裡生效，\n'
            ' * 可以無條件載入，不需要 Shell.useStyles() 開關。\n'
            ' * :root / html / body 都收斂成那個容器本身。\n'
            ' */\n' % (view, ''.join(' *   %s\n' % f for f in files), scope)
        ]
        for f in files:
            src = io.open(os.path.join(ROOT, f), encoding='utf-8').read()
            parts.append('\n\n/* ══════ %s ══════ */\n' % f)
            parts.append(scope_block(src, scope))
        out = ''.join(parts)
        dest = os.path.join(ROOT, OUT % view)
        io.open(dest, 'w', encoding='utf-8').write(out)
        print('✓ %-34s %5d 行  ← %d 支' % (OUT % view, out.count('\n') + 1, len(files)))
        total += 1
    print('共 %d 份' % total)


if __name__ == '__main__':
    sys.exit(main())
