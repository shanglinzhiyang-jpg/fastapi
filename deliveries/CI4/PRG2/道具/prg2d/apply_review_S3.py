# S3 の下書きに審査（結果/prg2_review/審査_S3.tsv・審査_S3_意味.md）の指摘を入れる（計画 §10 D30）：fix 10 件を審査の直し方で書きなおす。
#   審査の「範囲の外の推奨」の mutex（同じ球に同じ入り方の文が2回並ばないように）も足す（厳しくする向き：並ぶ候補が減るだけ）。
#   書きなおした行・足した mutex は 辞書/下書き2/審査_S3_適用.tsv に残す。2回当てても同じ結果になる（もう直した行は変えない）。書いた時刻はファイルの保存の時刻を見ること。
import os
P = '/home/user/fastapi/deliveries/CI4/PRG2/辞書/下書き2'
NEW = {
    'S.abe_edge/1': '早めの勝負を重んじるリード。2ストライクを取った今のうちに、甘く入らない際を{pitch}で突き、打者を仕留めにいく。',
    'S.tan_deceive/1': '前の球はファウル。前球の伏線を重んじるリードで、ここは球種を切り替え、打者の球種の読みが一方に偏る可能性を崩す。',
    'S.tan_deceive/2': '{count}、前の球はボール球。前球の伏線型のリードとして、球種を切り替え、打者の読みが偏っている可能性を崩す。',
    'S.tan_deceive/4': '前の球は空振りでした。前球の伏線を重んじる捕手として、打者の球種の読みが偏っている可能性を突き、別の球種を使います。',
    'S.tan_reverse/2': '{count}、前の球はボール球。直球への反応が目立つ打者なので、前球の伏線型のリードで、狙いが偏っている可能性の逆を突く遅い球にする。',
    'S.joh_tail/1': '失投幅を見て勝負するリード。長打力のある打者には一球の失投が大きな傷になるので、平均の見込みだけでなく、甘く入ったときの大きな損失も比べて{pitch}を選ぶ。',
    'S.joh_tail/4': '{outs}の場面です。パワーのある打者なので、失投幅を見て勝負する捕手として、平均の見込みと甘く抜けた場合の大きな損失を候補ごとに比べ、{pitch}を選びます。',
    'S.joh_bias/3': '走者{runners}。失投幅を見て勝負するリードとして、投手の球の外れ方から、外れても危険が増えにくい側の{zone}を選ぶ。',
    'S.yan_soft/4': '{outs}の場面です。守備の活用を重んじる捕手として、ミートのうまい打者には、野手が処理しやすい弱い打球を誘う球を選びます。',
    'S.tsu_ready/2': '{count}。決め球を生かせるかは投げ切れるかどうかで決まる。決め球の活用型の捕手として、決め球の調子のよさを踏まえ、投げ切れる状態かを評価する。',
}
MUTEX = {   # 審査_S3_意味.md §3 の表
    'S.abe_edge': 'C.two_whiff,C.two_high,C.two_empty,C.two_no_waste,F.sample_two',
    'S.abe_nowaste': 'C.two_whiff,C.two_high,C.two_empty,C.c02_edge,C.c22,C.full,F.sample_two',
    'S.abe_full': 'C.two_whiff,C.two_high,C.two_empty,C.two_no_waste,C.behind_zone,F.sample_two',
    'S.nis_strikeout': 'C.c02_edge,C.two_whiff,C.two_high,C.two_empty,F.sample_two',
    'S.abe_threeball': 'C.full,C.behind_zone,C.behind_power',
    'S.abe_shortcut': 'C.ahead_push,F.sample_mid',
    'S.abe_firsttake': 'C.first_probe,F.sample_first', 'S.fur_first': 'C.first_probe,F.sample_first',
    'S.fur_uncertain': 'F.sample_first,F.sample_mid,F.sample_two',
    'S.tan_finish': 'C.two_whiff,C.two_high,C.two_empty,F.sample_two',
}
def rd(p):
    with open(p, encoding='utf-8') as f: return [ln.rstrip('\n').split('\t') for ln in f if ln.strip()]
def wr(p, rows):
    with open(p, 'w', encoding='utf-8') as f: f.write(''.join('\t'.join(r) + '\n' for r in rows))
log = []
vp = os.path.join(P, 'S3', '文面_S3.tsv'); V = rd(vp); ti = V[0].index('text'); hit = set()
for r in V[1:]:
    if r[0] in NEW:
        hit.add(r[0])
        if r[ti] != NEW[r[0]]: log.append(['書きなおした', r[0], r[ti] + ' → ' + NEW[r[0]]]); r[ti] = NEW[r[0]]
assert hit == set(NEW), ('見つからない文面', set(NEW) - hit)
wr(vp, V)
mp = os.path.join(P, 'S3', '意味_S3.tsv'); M = rd(mp); mi = M[0].index('mutex'); hitM = set()
for r in M[1:]:
    if r[0] in MUTEX:
        hitM.add(r[0]); cur = [x for x in r[mi].split(',') if x]; add = [x for x in MUTEX[r[0]].split(',') if x not in cur]
        if add: log.append(['mutex を足した', r[0], ','.join(add)]); r[mi] = ','.join(cur + add)
assert hitM == set(MUTEX), ('見つからない意味', set(MUTEX) - hitM)
wr(mp, M)
lp = os.path.join(P, '審査_S3_適用.tsv')
if log: wr(lp, ([['何を', 'ID', '中身']] if not os.path.exists(lp) else rd(lp)) + log)
print('適用', len(log), '件（書きなおし', sum(1 for l in log if l[0] == '書きなおした'), '・mutex', sum(1 for l in log if l[0] != '書きなおした'), '）')
