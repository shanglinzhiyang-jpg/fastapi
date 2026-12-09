#!/usr/bin/env python3
# CI4 本体B-2a-7 の直し（計画 CI4_BODY_B2a7_PLAN.md §2 G1）。mods のフォルダの zzci4b の strict の説明の文だけを置きかえる。ちょうど1回当たることを確かめる。
# python3 -I patch_b2a7.py <mods dir>
import sys, os
M = sys.argv[1]
p = os.path.join(M, 'tm_O53_99_zzci4b.js'); s = open(p, encoding='utf-8').read()
a = "strict: '新しいゲームの初期値。ど真ん中（中央）を自動で要求・合意しない。監督の配球サインの中央は投げる。失投の中央は起こる。legacy とくらべて試合の結果が変わる'"
b = "strict: '新しいゲームの初期値。ど真ん中（中央）を自動では要求・合意しない。監督の配球サインの中央と失投の中央は起こる。試合の結果は legacy と変わる'"
n = s.count(a)
if n != 1: sys.exit(f'STOP 当たりが {n} 回')
open(p, 'w', encoding='utf-8').write(s.replace(a, b)); print('patched tm_O53_99_zzci4b.js 1')
