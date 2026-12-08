#!/usr/bin/env python3
# CI4 本体B-2a-2 T1 の足し：包む関数の一覧（全部の行）を、新しい版と土台の版のモジュールの両方で数える（読むだけ）。
# 組み立ての台本の wrapped は「足した行」だけを見るので、直しで包みの行を変えなかったときは空になる。計画 §2 T1「包む関数の一覧が B-2a と同じ」を確かめるための足し。
# python3 -I t1_wrap.py <新しい mods> <土台の mods> <out.json>   書いた時刻はファイルの保存の時刻を見ること。
import json, os, re, sys
NEW, BASE, OUT = sys.argv[1:4]
MODS = ['tm_O53_99_zzci4b.js', 'tm_O53_99_zzci4g.js', 'tm_O53_99_zzci4v.js']
PAT = re.compile(r'(?<![\w.])([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)?)\s*=\s*(?:async\s+)?function\b')
DECL = re.compile(r'\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s+)?function\b')
def wraps(d):
    w, decl = set(), set()
    for k in MODS:
        p = os.path.join(d, k)
        if not os.path.exists(p): continue
        src = open(p, encoding='utf-8').read()
        for ln in src.split('\n'):
            if ln.lstrip().startswith('//'): continue
            for m in PAT.finditer(ln):
                if m.group(1) not in ('const', 'let', 'var'): w.add(m.group(1))
        for m in DECL.finditer(src): decl.add(m.group(1))
    return sorted(w - decl)
o = {'new': NEW, 'base': BASE, 'mods': MODS, 'wrapNew': wraps(NEW), 'wrapBase': wraps(BASE)}
o['same'] = o['wrapNew'] == o['wrapBase']
json.dump(o, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('T1_WRAP', json.dumps({'same': o['same'], 'wrapNew': o['wrapNew']}, ensure_ascii=False))
