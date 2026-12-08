# CI4 本体B-1 B1-T1 の乱数の関数の数：もとの版（修正51-2 の mods）と B-1 の mods で、モジュールごとに、コメントを除いた乱数の関数の数を数えて比べる。
# 数え方は本体A-3 の fix_a3.py と同じ（/* */ と // を除く。同じ名前の一覧）。読むだけ。書いた時刻はファイルの保存の時刻を見ること。
# python3 -I b1t1_rng.py <もとの mods> <新しい mods>
import sys, os, re
a, b = sys.argv[1], sys.argv[2]
def strip(t):
    t = re.sub(r'/\*.*?\*/', '', t, flags=re.S); return re.sub(r'(^|[^:])//[^\n]*', r'\1', t)
NAMES = ['Math.random', 'RND(', 'gauss(', 'chance(', 'sRand(', 'duelRandom', 'pick(', 'ri(']
fa, fb = sorted(os.listdir(a)), sorted(os.listdir(b))
print('もとだけにあるファイル', [f for f in fa if f not in fb]); print('新しい版だけにあるファイル', [f for f in fb if f not in fa])
bad = 0
for f in sorted(set(fa) | set(fb)):
    if not f.endswith('.js'): continue
    ta = strip(open(os.path.join(a, f), encoding='utf-8').read()) if f in fa else ''
    tb = strip(open(os.path.join(b, f), encoding='utf-8').read()) if f in fb else ''
    for n in NAMES:
        ca, cb = ta.count(n), tb.count(n)
        if ca != cb: bad += 1; print('ちがう', f, n, ca, cb)
print('乱数の関数の数がちがう所', bad)
print('B1-T1(乱数)', 'PASS' if bad == 0 else 'FAIL')
