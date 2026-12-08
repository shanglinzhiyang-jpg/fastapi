# B12-T11 審査：渡されたモジュール（mods_O57zg3/tm_O53_99_zzci4b.js）が、組み立てた HTML と headless160 の engine.js にそのまま1回入っているか。読むだけ。
# python3 -I module_in_build.py <scratchpad>
import sys, hashlib
S = sys.argv[1]
m = open(S + '/work/ci4b12/mods_O57zg3/tm_O53_99_zzci4b.js', encoding='utf-8').read().strip('\n')
h = open(S + '/out/dot-npb.O57zg3.html', encoding='utf-8').read(); e = open(S + '/headless160/engine.js', encoding='utf-8').read()
print('html sha', hashlib.sha256(open(S + '/out/dot-npb.O57zg3.html', 'rb').read()).hexdigest()[:16])
print('module in html', m in h, 'count', h.count(m)); print('module in engine', m in e, 'count', e.count(m))
