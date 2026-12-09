# CI4 PRG2 PRG-2：P8 の審査役に渡す物を作る（計画 §10 D35・D36）。O57zh4 の P8（2026-12-09 05:03〜05:05）で手で回した 3 つの手順を、そのまま道具にした。
#  python3 -I prg2_p8_parts.py <出力のフォルダ $H> <版のヘッドレスの engine.js>
#  作る物（$H/p8_parts/）：
#   ・規則の条件.tsv：415 規則の anchor の条件（ci4Facts）と、条件から決まる原子（prg2_build.COND2ATOM）・既存の文面 ID。
#   ・見本_A.md・見本_B.md・見本_C.md：judge --sample の p8_sample.md を、層の前半・層の後半・無作為と選ばれなかった文面に分ける。
#   ・審査の手引き.md：結果/prg2_review/P8_審査の手引き.md の写し（O57zh4 と同じ手引き。数え方・線は変えない）。
#  D44 の追記 2（618 行。O57zh4d の P15 の指摘 2・4）を PRG-2.3 の P8 の前に入れた：規則の条件.tsv に「目的」（1035 の FINAL_RULES の 6 つ目＝FINAL_VALUE の掛け算の名）と
#   「目的が決める物」（1035 の finalFeatureValues の式を読んで書いた。真偽の目的だけ）の 2 列を足し、手引きの写しの末尾に「理由が出る行では、選んだ球の目的の値が 0 より大きく、
#   比べた相手より大きい（finalEvidence：value>0&&delta>0。要求の段は要求の球、合意の段は合意の球）」ことと、既存の文面の指摘に subKind を必ず書くことを足す（数え方・線は変えない）。
#  書いた時刻はファイルの保存の時刻（git の commit）を見ること。
import os, re, shutil, sys
H, ENGINE = sys.argv[1], sys.argv[2]
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))   # prg2_lib・prg2_build は 道具/ にある（O57zh4 のときは 道具/ で回した）
import prg2_lib as L, prg2_build as B
P = os.path.join(H, 'p8_parts'); os.makedirs(P, exist_ok=True)
R = L.load_final_rules(ENGINE)
# 真偽の目的が決める物（1035 の finalFeatureValues の式。読んで書いた。連続の値〔0〜1〕の目的は書かない）
GOALDEF = {'weapon': '選んだ球種＝投手の主武器（f.weapon）', 'other': '選んだ球種が主武器でない', 'reserve': '選んだ球種が主武器でない',
           'setupShape': '主武器でなく、主武器と速さ（PT_M の 1 つ目）が 7 以上ちがう', 'tunnel': '主武器でなく、主武器と横の変化の差 0.40 以下・縦の変化の差 0.15 以上',
           'secondSetup': '主武器でなく、主武器の次の球種でもない', 'center': '区画 4（真ん中）', 'noncenter': '区画 4 でない', 'in': 'ゾーンの中（区画 0〜8）', 'outside': 'ゾーンの外',
           'edge': 'ゾーンの中で区画 4 でない', 'high': '高め', 'low': '低め', 'inner': '内角（打者の側から）', 'outer': '外角', 'above': '区画 9（高めの外）', 'below': '区画 10（低めの外）',
           'fast': 'ストレート', 'breaking': 'ストレートでない', 'drop': 'フォーク・スプリット・チェンジ', 'fork': 'フォーク', 'slider': 'スライダー', 'changeup': 'チェンジ',
           'same': '前の球と同じ球種', 'change': '前の球とちがう球種', 'newShape': '前の球とちがう球種', 'sameZone': '前の球と同じ区画', 'newZone': '前の球とちがう区画',
           'sameBand': '前の球と同じ高さの帯', 'newBand': '前の球とちがう高さの帯', 'sameSpeed': '前の球と速さの差 5 以下', 'newSide': '前の球と内外が反対',
           'oppositeBreak': '前の球と横の変化の向きが反対', 'jam': '内角のゾーンの中のストレート', 'fly': '高めでフォーク・スプリット・チェンジでない',
           'alt': '別の候補（altId）', 'retained': '捕手が残した候補（keptId）', 'wish': '投手の望む球種', 'priorChange': '前の打席の球と球種か区画がちがう', 'priorSame': '前の打席の球と同じ球種',
           'sideEdge': 'ゾーンの中で区画 4 でなく内か外', 'umpEdge': '球審の広い側の端'}
with open(os.path.join(P, '規則の条件.tsv'), 'w', encoding='utf-8') as f:
    f.write('meaningId\t型(3つ目)\t段\t条件(ci4Facts)\t条件から決まる原子\t既存の文面ID\t目的(1035)\t目的が決める物(真偽の目的だけ)\n')
    for r in R:
        at = sorted({a for c in (r[4] or []) for a in B.COND2ATOM.get(c, [])})
        gd = '・'.join(f'{g}＝{GOALDEF[g]}' for g in (r[5] or []) if g in GOALDEF)
        f.write('\t'.join(['R.' + r[0], str(r[2]), str(r[3]), ','.join(r[4] or []), ','.join(at), ','.join(t[0] for t in r[6]), '×'.join(r[5] or []), gd]) + '\n')
s = open(os.path.join(H, 'p8_sample.md'), encoding='utf-8').read()
parts = re.split(r'(?m)^(?=## )', s); head = parts[0]; secs = parts[1:]
Ls = [x for x in secs if x.startswith('## 層-')]; Os = [x for x in secs if not x.startswith('## 層-')]
half = (len(Ls) + 1) // 2
cnt = {}
for nm, xs in (('A', Ls[:half]), ('B', Ls[half:]), ('C', Os)):
    open(os.path.join(P, f'見本_{nm}.md'), 'w', encoding='utf-8').write(head + ''.join(xs)); cnt[nm] = len(xs)
shutil.copyfile(os.path.join(HERE, '..', '..', '結果', 'prg2_review', 'P8_審査の手引き.md'), os.path.join(P, '審査の手引き.md'))
with open(os.path.join(P, '審査の手引き.md'), 'a', encoding='utf-8') as f:   # D44 の追記 2（PRG-2.3 の P8 から。数え方・線は変えない）。D45：PRG-2.4 の追記（existingCounted・requires の出どころ・前の球と軌道）
    f.write('''

## 追記（PRG-2.3 の P8 から。数え方・合格の線は上と同じ）
- 規則の条件.tsv に「目的(1035)」と「目的が決める物」の列を足した。1035 は、要求の段は要求の球、合意の段は合意の球について、その規則の目的の値が 0 より大きく、比べた相手の球より大きい時だけ、その規則の理由を出す（engine.js の finalEvidence：value>0&&delta>0）。だから目的が真偽の物（例 weapon＝選んだ球種が主武器）なら、その規則の理由が出ている行では、選んだ球でその条件が真。文がこれと食いちがう（例：目的 weapon の規則の文が、選んだ球とちがう球を「決め球」「主武器」と言う）なら事実の誤り。
- 1035 の差し込み {finishPitch} は「続きの計画の次の球、無ければ主武器」で、決め球（主武器）とはかぎらない。
- 既存の文面（1035 の文）の指摘（kind existing）には、subKind（factual・unnatural・dup のどれか）を必ず書く。

## 追記（PRG-2.4 の P8 から。計画 D45。数え方・合格の線は上と同じ）
- 事実の誤り・不自然の数（factualErrors・unnatural）には、既存の文面（1035 の文）の指摘もふくめる。返事に existingCounted（真偽）を必ず書き、ふくめたなら true と書く。
  例：新しい文面の事実の誤り 1 件と、既存の XSEQ-01-2 の事実の誤り 1 件を見つけたら、factualErrors は 2、existingCounted は true、items に kind new の 1 件と kind existing・subKind factual の 1 件を書く。
- 見本の「文面の requires」は組み立てたモジュールのコードから読んだ物（新しい意味の文は「意味の requires」も書いてある）。「実投球」は記録の行の実際の [球種, コース]。
- 前の球と軌道を比べる主張（「直前の球と似た軌道」など）は、1035 の規則の条件・目的に無い（目的 tunnel は主武器と比べる）。そう言う文を見つけたら、既存の文面でも事実の誤りに数える。
''')
print('P8_PARTS rules', len(R), 'parts', cnt, 'layerRange A 1-%d B %d-%d' % (half, half + 1, len(Ls)))
