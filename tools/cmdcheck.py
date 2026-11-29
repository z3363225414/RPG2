#!/usr/bin/env python3
"""画面上的命令按游戏自己的命令树（misode/mcmeta 从 26.3 游戏文件生成）校验结构：子命令名、顺序、参数个数。
用法：curl -s https://raw.githubusercontent.com/misode/mcmeta/26.3-summary/commands/data.json -o /tmp/cmds.json && python3 tools/cmdcheck.py /tmp/cmds.json ep09-rpgcraft/commands.txt
参数内容（选择器、SNBT、显示位名称）不在这里查，靠 facts.md 的 Wiki 出处。"""
import json, sys
T = json.load(open(sys.argv[1]))
def tok(s):
    out, cur, depth, q = [], '', 0, None
    for ch in s:
        if q:
            cur += ch
            if ch == q: q = None
            continue
        if ch in '"\'': q = ch; cur += ch; continue
        if ch in '[{(': depth += 1
        if ch in ']})': depth -= 1
        if ch == ' ' and depth == 0:
            if cur: out.append(cur); cur = ''
            continue
        cur += ch
    if cur: out.append(cur)
    return out
WIDTH = {'minecraft:vec3': 3, 'minecraft:block_pos': 3, 'minecraft:vec2': 2, 'minecraft:rotation': 2, 'minecraft:column_pos': 2}
def walk(node, toks, path):
    if not toks:
        return node.get('executable', False), path
    kids = node.get('children', {})
    if not kids and 'redirect' in node:
        tgt = T
        for r in node['redirect']: tgt = tgt['children'][r]
        kids = tgt.get('children', {})
    if not kids and node.get('type') == 'literal' and path and path[-1] == 'run':
        return walk(T, toks, path)
    # literals first
    for name, ch in kids.items():
        if ch['type'] == 'literal' and toks[0] == name:
            r = walk(ch, toks[1:], path + [name])
            if r[0]: return r
    for name, ch in kids.items():
        if ch['type'] == 'argument':
            p = ch['parser']; w = WIDTH.get(p, 1)
            if p == 'brigadier:string' and ch.get('properties', {}).get('type') == 'greedy' or p in ('minecraft:message',):
                return ch.get('executable', False), path + [f'<{name}...>']
            if len(toks) >= w:
                r = walk(ch, toks[w:], path + [f'<{name}>'])
                if r[0]: return r
            if 'redirect' in ch and len(toks) >= w:
                tgt = T
                for rr in ch['redirect']: tgt = tgt['children'][rr]
                r = walk(tgt, toks[w:], path + [f'<{name}>'])
                if r[0]: return r
    return False, path
ok = True
for line in open(sys.argv[2], encoding='utf-8'):
    line = line.strip()
    if not line or line.startswith('#'): continue
    good, p = walk(T, tok(line), [])
    print('OK  ' if good else 'BAD ', line[:110], '' if good else '   path=' + ' '.join(p))
    ok &= good
sys.exit(0 if ok else 1)
