# S. の下書きに審査（review_S.tsv）の指摘を入れる：drop と f（ほぼ同じ文）は消す、a・d・e は書きなおすか消す、S1 の意味に同じ型どうしの mutex を足す。
# 消した行・書きなおした行は 辞書/下書き2/審査_S_適用.tsv に残す。
import sys, os, csv
P = '/home/user/fastapi/deliveries/CI4/PRG2/辞書/下書き2'
DROP = {'S.ish_low/3', 'S.ish_pinch/1', 'S.tan_setup/5',                       # 審査 drop
        'S.ish_low/2', 'S.abe_inside/5', 'S.abe_weak/4', 'S.abe_first/4', 'S.fur_shrink/6', 'S.fur_joint/3', 'S.joh_finish/4', 'S.joh_attack/3',
        'S.aik_tie/6', 'S.aik_runner/5', 'S.hos_recent/3', 'S.hid_basic/2', 'S.yan_twoout/3', 'S.nis_direct/4',   # f：同じ意味のほかの文面とほぼ同じ
        'S.nom_shape/3', 'S.nom_shape/4', 'S.nom_order/4', 'S.ito_guard/4'}      # a・d・e：書きなおすとほかの文面に近くなるので消す
NEW = {
    'S.ish_low/1': '{count}。投手の感覚を重んじるリードで、制球が安定しているいまは、低めで扱いやすい球を選ぶ。',
    'S.hid_young/2': '{count}。投手の立て直しを重んじるリード。経験の浅い投手なので、狙いどおり投げやすい球を要求する。',
    'S.hid_young/3': '走者{runners}の場面。投手の立て直しを重んじる捕手として、経験の少ない投手には実行しやすい球を求める。',
    'S.hid_pinch/3': '{outs}の場面。投手の立て直しを重んじるリードで、ピンチでも投手が投げ切れるかを第一に考え、実行の見込みが高い球を選ぶ。',
    'S.nom_memory/2': 'この打者への初球。次打席への布石を見すえ、次の対戦で組み立てを読まれないことも考えて{pitch}を選ぶ。',
    'S.ito_guard/5': '走者{runners}の場面。有効球の反復を考えるリードで、一球の成功に頼らず、これまでに投げてきた球の質も合わせて{pitch}を使う。',
    'S.ito_limit/3': '{outs}の場面。有効球の反復を重んじるリードでも、同じ球種を読まれる危険が増したので、ここは別の配球へ移る。',
    'S.sat_settle/1': '仮説の更新を重んじるリード。これ以上観察を続ける利点は小さいと判断し、{pitch}で決着を狙う。',
    'S.tsu_weapon/1': '決め球の活用を重んじるリード。{pitcher}ならではの決め球を中心に、この打者を攻める。',
}
EXTRA_MUTEX = {'S.aik_tie': ['G.close_call']}   # 同じ規則 aik_tie_preference にむすんだ PRG-1 の G.close_call と並べない（G.close_call の側は PRG-1 の辞書なので変えない）
log = []
def rd(p):   # 引用符の扱いをしないタブ区切り（文に " があってもそのまま）
    with open(p, encoding='utf-8') as f: return [ln.rstrip('\n').split('\t') for ln in f if ln.strip()]
def wr(p, rows):
    with open(p, 'w', encoding='utf-8') as f: f.write(''.join('\t'.join(r) + '\n' for r in rows))
for g in ('S1', 'S2'):
    vp = os.path.join(P, g, f'文面_{g}.tsv'); V = rd(vp); h = V[0]; ti = h.index('text'); out = [h]
    for r in V[1:]:
        if r[0] in DROP: log.append(['消した', r[0], r[ti]]); continue
        if r[0] in NEW: log.append(['書きなおした', r[0], r[ti] + ' → ' + NEW[r[0]]]); r[ti] = NEW[r[0]]
        out.append(r)
    wr(vp, out)
    mp = os.path.join(P, g, f'意味_{g}.tsv'); M = rd(mp); h = M[0]; mi = h.index('mutex'); ai = h.index('requires')
    byStyle = {}
    for r in M[1:]: byStyle.setdefault(r[ai], []).append(r[0])
    for r in M[1:]:
        cur = [x for x in r[mi].split(',') if x]
        add = [x for x in byStyle[r[ai]] if x != r[0] and x not in cur] + [x for x in EXTRA_MUTEX.get(r[0], []) if x not in cur]
        if add: log.append(['mutex を足した', r[0], ','.join(add)]); r[mi] = ','.join(cur + add)
    wr(mp, M)
for v in DROP | set(NEW):
    if not any(x[1] == v for x in log): sys.exit('当たらない行：' + v)
wr(os.path.join(P, '審査_S_適用.tsv'), [['した事', 'ID', '中身']] + log)
print('APPLY_S_OK', {k: sum(1 for x in log if x[0] == k) for k in ('消した', '書きなおした', 'mutex を足した')})
