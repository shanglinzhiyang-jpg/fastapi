#!/usr/bin/env python3
# 計画 §10 D46 の「主張の表」（P15 中 3 の直し）の下書きを作る。書いた時刻は commit を見ること。
#   表示しうる文面の全部（既存の文面のうち PRG2_SKIP_TPL でない物＋組み立てで登録された新しい文面）について、語の形で主張の種類を付け、
#   支える物の候補（1035 の条件・目的、新しい文面の requires・forbids、表示の層の条件つきの除外 PRG2_TPL_FB）を並べる。
#   「支える物」の欄は空のまま出す（作った本人でない審査役が 1 行ずつ書く）。道具は判断しない。
#   python3 -I prg2_claims.py <engine.js> <既存の文面.tsv> <組み立てた zzci4r.js> <out.tsv>
import json, os, re, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
import prg2_lib as L
eng, exist, zz, out = sys.argv[1:5]
R = {r[0]: r for r in L.load_final_rules(eng)}
z = open(zz, encoding='utf-8').read()
def jconst(name):
    m = re.search(r'const ' + name + r' = Object\.freeze\((\[.*?\])\);\n', z, re.S); return json.loads(m.group(1))
NV, NM = jconst('PRG2_NEW_VARIANTS'), jconst('PRG2_NEW_MEANINGS')
skip = set(re.findall(r"'([A-Z]+-[\w-]+)'", re.search(r'const PRG2_SKIP_TPL = new Set\(\[(.*?)\]\);', z, re.S).group(1)))   # D46 の追記 5：読みの直し（追記 4 で PRG2_SKIP_TPL が複数行になったので re.S）
fbtxt = re.search(r'const PRG2_TPL_FB = Object\.freeze\(\{(.*?)\}\);\n', z, re.S).group(1)
fb = {m.group(1): m.group(2) for m in re.finditer(r"'([A-Z]+-[\w-]+)': \{([^}]*)\}", fbtxt)}
KINDS = [  # （種類, 語）。線のある種類（D46）は先に
    ('前の球', r'前の球|前球|直前|1球前|一球前|ひとつ前|一つ前|見せたあと|見せた後|見せておい|見せたので|前に投げ|今の球|さっきの'),
    ('前の前の球・続いている', r'続いて|続け|続く|続き|続いた|続かな|連続|継続|重ね|二球|2球|2球続|もう一球|同じ球を'),   # D46 の追記 6（審査 2 回目の重 2）
    ('前の打席', r'前打席|前の打席|前回|以前の打席|配球記憶|前の対戦|過去の打席|前の打席で'),
    ('投手交代', r'交代|救援|継投|代わったばかり|マウンドに上が|新しい投手|リリーフ'),
    ('代打', r'代打'),
    ('観測（まだ分からない）', r'まだ観測|まだ見え|まだ分から|観測できていない|当日の状態|今日の状態|今日の反応|当日の反応|まだ少な|観測が少な|材料が少な'),
    ('カウント', r'カウント|ボール先行|ボールが先行|ストライク先行|追い込|ストライク|初球|フルカウント|平行|\{count\}|3ボール|2ボール|ボール球'),
    ('走者', r'走者|ランナー|塁|満塁|併殺|ゲッツー|\{runners\}|盗塁'),
    ('点差', r'点差|リード|同点|ビハインド|勝ち越|逆転|点を|失点|大量'),
    ('イニング・終盤', r'終盤|序盤|中盤|回の|\{inning\}|最終回|延長'),
    ('アウト', r'アウト|\{outs\}|無死|一死|二死|死'),
    ('打者の傾向', r'打者|振|狙い球|待|弱点|苦手|得意|反応|タイミング|泳|差し込'),
    ('投手の状態', r'制球|疲|調子|球威|スタミナ|荒れ|状態|球数'),
    ('球審', r'球審|審判|判定'),
]
LINE_KINDS = {'前の球', '前の前の球・続いている', '前の打席', '投手交代', '代打', '観測（まだ分からない）'}
rows = []
for ln in open(exist, encoding='utf-8').read().split('\n')[1:]:
    if not ln.strip(): continue
    c = ln.split('\t'); tid, mid, text = c[0], c[1], c[2]
    if tid in skip: continue
    code = mid[2:] if mid.startswith('R.') else mid; r = R.get(code)
    rows.append(('既存', tid, mid, code, text, ','.join(r[4]) if r else '', ','.join(r[5]) if r else '', '', '', fb.get(tid, '').strip()))
anc = {m['meaningId']: m for m in NM}
for v in NV:
    mid = v['meaningId']
    if mid.startswith('R.'): codes = [mid[2:]]; mreq = mfb = ''
    else: m = anc.get(mid, {}); codes = [a for a in str(m.get('anchor', '')).split(',') if a]; mreq, mfb = m.get('requires', ''), m.get('forbids', '')
    conds = ' | '.join(','.join(R[c][4]) for c in codes if c in R); purp = ' | '.join(','.join(R[c][5]) for c in codes if c in R)
    req = ','.join(a for a in [mreq, v.get('requires', '')] if a); fbd = ','.join(a for a in [mfb, v.get('forbids', '')] if a)
    rows.append(('新しい', v['variantId'], mid, ','.join(codes), v['text'], conds, purp, req, fbd, ''))
n_line = 0
with open(out, 'w', encoding='utf-8') as f:
    f.write('区分\t文面\t意味\t規則\t文\t1035の条件\t1035の目的\trequires\tforbids\t表示の層の除外\t主張の種類（道具の下書き）\t線のある種類\t支える物（審査役が書く）\t照らせない理由（審査役が書く）\n')
    for r in rows:
        ks = [k for k, rx in KINDS if re.search(rx, r[4])]; lk = [k for k in ks if k in LINE_KINDS]; n_line += bool(lk)
        f.write('\t'.join(list(r) + ['・'.join(ks) or 'そのほか', '・'.join(lk), '', '']) + '\n')
print('文面', len(rows), '（既存', sum(1 for r in rows if r[0] == '既存'), '・新しい', sum(1 for r in rows if r[0] == '新しい'), '）線のある種類の語を持つ文面', n_line)
