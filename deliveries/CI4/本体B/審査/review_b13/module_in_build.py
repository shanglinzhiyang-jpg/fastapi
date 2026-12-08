# B13-T11 審査：渡されたモジュール（mods_O57zg5/tm_O53_99_zzci4b.js）が、組み立てた HTML と headless164 の engine.js にそのまま1回入っているか。
# あわせて、CI4SH_K（係数）の行が O57zg3 のモジュールと同じか。読むだけ。
# nice -n 19 python3 -I module_in_build.py <scratchpad>
import sys, hashlib
S = sys.argv[1]
m = open(S + '/work/ci4b13/mods_O57zg5/tm_O53_99_zzci4b.js', encoding='utf-8').read().strip('\n')
m3 = open(S + '/work/ci4b12/mods_O57zg3/tm_O53_99_zzci4b.js', encoding='utf-8').read()
h = open(S + '/out/dot-npb.O57zg5.html', encoding='utf-8').read(); e = open(S + '/headless164/engine.js', encoding='utf-8').read()
print('html sha', hashlib.sha256(open(S + '/out/dot-npb.O57zg5.html', 'rb').read()).hexdigest()[:16])
print('module in html', m in h, 'count', h.count(m)); print('module in engine', m in e, 'count', e.count(m))
k5 = [l for l in m.splitlines() if l.startswith('const CI4SH_K = ')]; k3 = [l for l in m3.splitlines() if l.startswith('const CI4SH_K = ')]
print('CI4SH_K lines', len(k5), len(k3), 'same', k5 == k3)
k0_5 = [l for l in m.splitlines() if l.startswith('const CI4SH_K0 = ')]; k0_3 = [l for l in m3.splitlines() if l.startswith('const CI4SH_K0 = ')]
print('CI4SH_K0 same', k0_5 == k0_3)
