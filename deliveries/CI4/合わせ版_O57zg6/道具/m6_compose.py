#!/usr/bin/env python3
# CI4 合わせ版 O57zg6 M-T1 の「合わせの確かめ」（計画 §2）。差（a→b）の中身が差（c→d）の中身と同じかを、取りのぞいた行・足した行の多重集合で比べる。
# 行番号は使わない。版の名前（O57zg数字）・16 けた以上の16進をふくむ行はのぞき、のぞいた数を書く。使い方：python3 -I m6_compose.py <名前> a b c d
import json, re, subprocess, sys
from collections import Counter
name, a, b, c, d = sys.argv[1:6]
SKIP = re.compile(r'O57zg[0-9]|[0-9a-f]{16,}')
def delta(x, y):
    # GNU diff の出力の「< 」「> 」の行だけを使う（行番号の行は使わない）
    out = subprocess.run(['diff', x, y], capture_output=True).stdout.decode('utf-8', 'surrogateescape').splitlines()
    rm, ad, sk = Counter(), Counter(), 0
    for l in out:
        if l.startswith('< ') or l.startswith('> '):
            t = l[2:]
            if SKIP.search(t): sk += 1
            elif l[0] == '<': rm[t] += 1
            else: ad[t] += 1
    return rm, ad, sk
r1, a1, s1 = delta(a, b); r2, a2, s2 = delta(c, d)
ok = r1 == r2 and a1 == a2 and (sum(r1.values()) + sum(a1.values())) > 0
print('COMPOSE', json.dumps({'name': name, 'same': ok, 'removed': [sum(r1.values()), sum(r2.values())], 'added': [sum(a1.values()), sum(a2.values())], 'skipped': [s1, s2],
      'onlyFirst': len(list((r1 - r2).elements())) + len(list((a1 - a2).elements())), 'onlySecond': len(list((r2 - r1).elements())) + len(list((a2 - a1).elements()))}, ensure_ascii=False))
