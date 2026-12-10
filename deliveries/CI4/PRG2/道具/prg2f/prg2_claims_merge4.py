# D46 の追記 9（試験の前。書いた時刻は commit を見ること）：prg2_claims_merge3.py の写し（prg2_claims_merge3.py は変えない）。変えたのは次だけ：
#  ・3 回目より後の答えは、同じ文面について「答えの文が下書きの文と同じ物」のうち、いちばん後のファイルの答えを使う（merge3 はいちばん後のファイルの答えだけを見て、
#    その文が下書きとちがえば前のファイルの答えを見なかった）。答えの文の欄が空の答えは merge3 と同じく文が同じとみなす。
#  ・書きかえた文面に後の答えが無い時の注を「追記 6〜9 で書きかえた文。3 回目より後の答えが無い」にした。
#  python3 -I prg2_claims_merge4.py <下書き> <r_既存> <r_新しい> <r_2回目> <r_3回目[,r_4回目,…] か -> <書きかえた文面の一覧（1 行 1 文面） か -> <出力>
# --- 以下は prg2_claims_merge3.py の説明 ---
# D46 の追記 8（試験の前。書いた時刻は commit を見ること）：prg2_claims_merge2.py の写し（prg2_claims_merge2.py は変えない）。変えたのは次だけ：
#  ・5 つ目の引数に、3 回目より後の審査の答えを「,」でつないで渡せる（例 r_3回目.tsv,r_4回目.tsv,r_5回目.tsv）。同じ文面は後のファイルの答えが勝つ。
#    出典の欄は、使った答えのファイルの名（r_3回目・r_4回目・r_5回目）を書く（merge2 は全部を r_3回目 と書いていた）。答えの文が下書きの文とちがえば使わない（merge2 と同じ）。
#  ・書きかえた文面に後の答えが無い時の注を「追記 6〜8 で書きかえた文。3 回目より後の答えが無い」にした。
#  python3 -I prg2_claims_merge3.py <下書き> <r_既存> <r_新しい> <r_2回目> <r_3回目[,r_4回目,…] か -> <書きかえた文面の一覧（1 行 1 文面） か -> <出力>
# --- 以下は prg2_claims_merge2.py の説明 ---
# D46 の追記 6（試験の前。書いた時刻は commit を見ること）：主張の表の下書き（prg2_claims.py）に、審査役の答えを入れる。prg2_claims_merge.py の写しに、審査 2 回目（r_2回目.tsv）と
#  審査 3 回目（r_3回目.tsv。無ければ空）を足した（prg2_claims_merge.py は変えない）。答えの強さは 3 回目 ＞ 2 回目 ＞ 1 回目（r_既存・r_新しい）。
#  ・文が変わった文面（追記 6 で書きかえた文。下書きの文と答えの「文」の欄がちがう、または 2 回目の答えが書きかえの前の文の物）は、前の回の答えを使わない（3 回目の答えが無ければ未確認）。
#  ・2 回目の「支えなし」のうち、原因が旗の働く行で記録の文がもどること（重 1）の物は、追記 6 の断りの文で直ったとして、直しの欄と支える物の頭に書く（審査役の「支える物」の欄を後に付ける）。
#  ・直しの欄：追記 4・5 は prg2_claims_merge.py と同じ。加えて、表示の層の除外（旗）がある文面は欄が空なら旗を書く（審査 2 回目の軽 9）。PRG2_SKIP_TPL の文面は SKIP を書く。
#  python3 -I prg2_claims_merge2.py <下書き> <r_既存> <r_新しい> <r_2回目> <r_3回目 か -> <書きかえた文面の一覧（1 行 1 文面） か -> <出力>
import sys, collections, os
draft, rE, rN, r2, r3, rewF, out = sys.argv[1:8]
def tsv(f):
    L = open(f, encoding='utf-8').read().rstrip('\n').split('\n'); h = L[0].split('\t'); return h, [dict(zip(h, l.split('\t'))) for l in L[1:]]
h, C = tsv(draft); _, E = tsv(rE); _, N = tsv(rN); _, R2 = tsv(r2); R3L = [(os.path.splitext(os.path.basename(f))[0], tsv(f)[1]) for f in (r3.split(',') if r3 != '-' else []) if os.path.exists(f)]; R3 = [r for _, rows in R3L for r in rows]
if r3 != '-' and len(R3L) != len(r3.split(',')): raise SystemExit('STOP 後の審査の答えのファイルが無い：' + r3)
REW = set(l.strip() for l in open(rewF, encoding='utf-8')) - {''} if rewF != '-' else set()
rv1 = {}
for src, rows in (('r_既存', E), ('r_新しい', N)):
    for r in rows: rv1[r['文面']] = (src, r)
rv2 = {r['文面']: ('r_2回目', r) for r in R2}; rv3 = {}; rv3all = collections.defaultdict(list)
for lab, rows in R3L:
    for r in rows: rv3[r['文面']] = (lab, r); rv3all[r['文面']].append((lab, r))   # 後のファイルの答えが勝つ（追記 9：文の合う答えのうち後の物）
cSup = '支える物（審査役が書く）'; cWhy = '照らせない理由（審査役が書く）'
H = h + ['審査役の判定', '審査の出典', '直し（追記 4・5・6）']
GUARD5 = {'S.tan_cycle/1', 'S.tan_cycle/2', 'S.tan_cycle/3', 'S.tan_deceive/3'}
LEAK = '旗が働く形で規則の候補が 0 になり'
st = collections.Counter(); rowsOut = []; used3 = set()
for r in C:
    v = r['文面']; line = bool(r['線のある種類'].strip()); fb = r['表示の層の除外'].strip(); fix = ''; sup = why = ''; verdict = src = ''
    g = None
    for cand in reversed(rv3all.get(v, [])):   # 追記 9：後のファイルから見て、答えの文が下書きの文と同じ（か空の）最初の答え
        if not (cand[1].get('文', '').strip() and cand[1]['文'].strip() != r['文'].strip()): g = cand; break
    if g: used3.add(v)
    if not g and v not in REW: g = rv2.get(v) or rv1.get(v)
    if g:
        verdict, src = g[1]['判定'], g[0]; gs, gw = g[1].get('支える物', ''), g[1].get('照らせない理由', '')
        if verdict == '支えあり': sup, why = gs, gw
        elif verdict == '支えなし' and src == 'r_2回目' and gw.startswith(LEAK):
            fix = '追記 6：断りの文（候補が全部外れた行で記録の文を出さない）' + ('／旗 ' + fb if fb else '')
            sup = f'（追記 6 の断りの文で、旗が働いて候補が無い行では記録の文を出さない。審査 2 回目の答えは直しの前の「支えなし」。旗の働かない行の支え）{gs}'; why = gw
        elif verdict == '支えなし' and src != 'r_2回目' and fb and (gw.startswith('穴（指定の球のあと）') or v.startswith('COMMAND-02-')):
            fix = '追記 4：' + fb
            sup = f'（追記 4 の表示の層の除外 {fb} で、1035 が読んだ行と表示の行が同じ行だけ出す。審査役の答えは除外の前の「支えなし」）それ以外の行：{gs}'; why = gw
        elif verdict == '支えなし' and v in GUARD5:
            fix = '追記 3：cycle・repeated を前の球を読む条件に足した（lastDep・pF）／追記 5：lastForced2（pF2・pFany）'
            sup = f'（追記 3・5 の表示の層の守りで、前の行・前の前の行・この打席の前の行が指定の球の行は出さない。審査役のメモ「指定の球でない前の行では支えあり」）{gs}'; why = gw
        elif verdict == '支えなし': sup, why = 'なし（審査役：' + gw + '）', gw
        else: sup, why = '未確認（審査役：' + gw + '）', gw
    elif v in REW: sup, why, verdict = '未確認（追記 6〜9 で書きかえた文。3 回目より後の答えが無い）', '', '未審査（書きかえ）'
    if not fix and fb: fix = '表示の層の除外（旗）：' + fb
    r2_ = dict(r); r2_[cSup] = sup.replace('\t', ' '); r2_[cWhy] = why.replace('\t', ' '); r2_['審査役の判定'] = verdict; r2_['審査の出典'] = src; r2_['直し（追記 4・5・6）'] = fix
    rowsOut.append(r2_)
    noSup = (not sup) or sup.startswith(('なし', '未確認'))
    st[(r['区分'], '線' if line else '-', verdict or '未審査', '支えなし扱い' if noSup else '支えあり扱い')] += 1
with open(out, 'w', encoding='utf-8') as f:
    f.write('\t'.join(H) + '\n')
    for r in rowsOut: f.write('\t'.join(r.get(k, '') for k in H) + '\n')
for k, c in sorted(st.items(), key=str): print(k, c)
print('rows', len(rowsOut), 'r3', len(R3), 'r3used', len(used3), 'r3unused', sorted(set(rv3) - used3)[:20], 'rewritten', len(REW))
lineNo = [r['文面'] for r in rowsOut if r['線のある種類'].strip() and ((not r[cSup]) or r[cSup].startswith(('なし', '未確認')))]
print('LINE_NOSUP', len(lineNo), ','.join(lineNo[:60]))
