# 主張の表の下書き（prg2_claims.py）に、審査役の答え（r_既存.tsv・r_新しい.tsv）を入れる。追記 4・5 の表示の層の除外で直った行は、除外と元の支える物を書く（審査 2 回目で確かめる）
import sys, collections
draft, rE, rN, out = sys.argv[1:5]
def tsv(f):
    L = open(f, encoding='utf-8').read().rstrip('\n').split('\n'); h = L[0].split('\t'); return h, [dict(zip(h, l.split('\t'))) for l in L[1:]]
h, C = tsv(draft); _, E = tsv(rE); _, N = tsv(rN)
rv = {}
for src, rows in (('r_既存', E), ('r_新しい', N)):
    for r in rows: rv[r['文面']] = (src, r)
cSup = '支える物（審査役が書く）'; cWhy = '照らせない理由（審査役が書く）'
H = h + ['審査役の判定', '審査の出典', '直し（追記 4・5）']
GUARD5 = {'S.tan_cycle/1', 'S.tan_cycle/2', 'S.tan_cycle/3', 'S.tan_deceive/3'}
st = collections.Counter(); rowsOut = []
for r in C:
    v = r['文面']; line = bool(r['線のある種類'].strip()); fb = r['表示の層の除外'].strip()
    g = rv.get(v); verdict = g[1]['判定'] if g else ''; src = g[0] if g else ''; fix = ''
    sup = why = ''
    if g:
        gs, gw = g[1].get('支える物', ''), g[1].get('照らせない理由', '')
        if verdict == '支えあり': sup, why = gs, gw
        elif verdict == '支えなし' and fb and (gw.startswith('穴（指定の球のあと）') or v.startswith('COMMAND-02-')):
            fix = '追記 4：' + fb
            sup = f'（追記 4 の表示の層の除外 {fb} で、1035 が読んだ行と表示の行が同じ行だけ出す。審査役の答えは除外の前の「支えなし」）それ以外の行：{gs}'; why = gw
        elif verdict == '支えなし' and v in GUARD5:
            fix = '追記 3：cycle・repeated を前の球を読む条件に足した（lastDep・pF）／追記 5：lastForced2（pF2・pFany）'
            sup = f'（追記 3・5 の表示の層の守りで、前の行・前の前の行・この打席の前の行が指定の球の行は出さない。審査役のメモ「指定の球でない前の行では支えあり」）{gs}'; why = gw
        elif verdict == '支えなし': sup, why = 'なし（審査役：' + gw + '）', gw
        else: sup, why = '未確認（審査役：' + gw + '）', gw
    r2 = dict(r); r2[cSup] = sup.replace('\t', ' '); r2[cWhy] = why.replace('\t', ' '); r2['審査役の判定'] = verdict; r2['審査の出典'] = src; r2['直し（追記 4・5）'] = fix
    rowsOut.append(r2)
    noSup = (not sup) or sup.startswith(('なし', '未確認'))
    st[(r['区分'], '線' if line else '-', verdict or '未審査', '支えなし扱い' if noSup else '支えあり扱い')] += 1
with open(out, 'w', encoding='utf-8') as f:
    f.write('\t'.join(H) + '\n')
    for r in rowsOut: f.write('\t'.join(r.get(k, '') for k in H) + '\n')
for k, c in sorted(st.items(), key=str): print(k, c)
print('rows', len(rowsOut))
