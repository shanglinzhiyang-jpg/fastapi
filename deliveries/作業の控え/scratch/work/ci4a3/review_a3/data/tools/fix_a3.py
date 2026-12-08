# CI4 本体A-3：本体A-2 のモジュール tm_O53_99_zzci4b.js に F1〜F4（計画 deliveries/CI4/本体A-3/CI4_BODY_A3_PLAN.md §1）を当てる。
# python3 -I fix_a3.py <src tm_O53_99_zzci4b.js> <dst>
# 置きかえる文はそれぞれ1回だけ見つかること。コメントを除いた乱数の関数の数が同じこと。書いた時刻はファイルの保存の時刻を見ること。
import sys, re
src, dst = sys.argv[1], sys.argv[2]
s = open(src, encoding='utf-8').read(); o = s
def rep(a, b):
    global s
    n = s.count(a); assert n == 1, (n, a[:80]); s = s.replace(a, b)
# F4：頭の注（CI4SH_VER は変えない。configHash を同じにするため）
rep("// 本体A-2（直しの版。計画 deliveries/CI4/本体A-2/CI4_BODY_A2_PLAN.md）：独立した審査 A-T12 の指摘1〜6 と A-T9 のブラウザの直し（M1〜M9）。\n",
    "// 本体A-2（直しの版。計画 deliveries/CI4/本体A-2/CI4_BODY_A2_PLAN.md）：独立した審査 A-T12 の指摘1〜6 と A-T9 のブラウザの直し（M1〜M9）。\n"
    "// 本体A-3（直しの版。計画 deliveries/CI4/本体A-3/CI4_BODY_A3_PLAN.md）：審査 A2-T14 の N1（試合の鍵に試合ID を足す。紅白戦は年/種類/日/回/本拠/相手の鍵が\n"
    "//   その年の全試合で同じになり、前の試合を作りなおしとみなして消していた）・1球の鍵にも試合ID・N2（reset の回の番号 gen で、印のあとに reset が入った巻きもどしは記録を消す）。\n")
# F3：reset の回の番号
rep("owner: new WeakMap(), tok: null, curMode: 'legacy', gseq: 0, inst: null };",
    "owner: new WeakMap(), tok: null, curMode: 'legacy', gseq: 0, inst: null, gen: 0 };")
rep("const reset = () => { ST.ring = [];",
    "const reset = () => { ST.gen++; ST.ring = [];")   # 本体A-3 F3：reset のたびに gen を進める
rep("const mark = () => ({ ci4m: 1, inst: instOf(), clock: ST.clock,",
    "const mark = () => ({ ci4m: 1, inst: instOf(), gen: ST.gen, clock: ST.clock,")
rep("if (!m || m.ci4m !== 1 || m.inst !== ST.inst || !(m.clock <= ST.clock)) { reset(); bindTo(N); return { ok: true, restored: false }; }",
    "// 本体A-3 F3：印のあとで reset が入った（gen がちがう）ときも使わない（要約だけもどって記録が 0、とならないように）\n"
    "    if (!m || m.ci4m !== 1 || m.inst !== ST.inst || m.gen !== ST.gen || !(m.clock <= ST.clock)) { reset(); bindTo(N); return { ok: true, restored: false }; }")
# F1：試合の鍵に試合ID
rep("const gk = fin && fin.key != null && fin.key !== '' ? 'k:' + String(fin.key) : cur && cur.gid ? 'g:' + String(cur.gid) : 's:' + (++ST.gseq);",
    "// 本体A-3 F1：1035 の試合の鍵（年/種類/日/回/本拠/相手）は紅白戦などで別の試合でも同じになるので、試合ID（TM_CUR.gid）を足す。作りなおしは gid も鍵も同じ\n"
    "      const fk = fin && fin.key != null && fin.key !== '' ? 'k:' + String(fin.key) : '', gd = cur && cur.gid ? String(cur.gid) : '';\n"
    "      const gk = fk || gd ? fk + (gd ? '#' + gd : '') : 's:' + (++ST.gseq);")
# F2：1球の鍵に試合ID
rep("const key = d && d.audit && d.audit.id != null && d.audit.id !== '' ? 'a:' + String(d.audit.id) :",
    "const key = d && d.audit && d.audit.id != null && d.audit.id !== '' ? 'a:' + (G.gid ? G.gid + '|' : '') + String(d.audit.id) :")   # 本体A-3 F2
def strip(t):
    t = re.sub(r'/\*.*?\*/', '', t, flags=re.S); return re.sub(r'(^|[^:])//[^\n]*', r'\1', t)
for f in ['Math.random', 'RND(', 'gauss(', 'chance(', 'sRand(', 'duelRandom']:
    assert strip(o).count(f) == strip(s).count(f), f
assert s.count("CI4SH_VER = Object.freeze({ model: 'ci4s-v0', depth: 2, cap: 20000, plan: 'CI4_BODY_A_PLAN §6・CI4_BODY_A2_PLAN' });") == 1
open(dst, 'w', encoding='utf-8').write(s); print('OK', len(o), '->', len(s))
