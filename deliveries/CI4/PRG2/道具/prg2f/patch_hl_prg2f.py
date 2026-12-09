# CI4 PRG2 PRG-2.5：ヘッドレス（headless172g を雛形にした headless172h）の README の PRG2 の節に、PRG-2.5 の直し（計画 §10 D46・D46 の追記 1・2。追記 7 で追記 6 の断りの文と hidden・hc の説明を足した。追記 8 で hc の付き方〔道ごと〕の書き方を直した）の説明を足す。
#  道具/prg2e/patch_hl_prg2e.py を元に書いた（patch_hl_prg2e.py は変えない）。数は手で書かず、組み立ての出力（結果/prg2f_build/build.json）から書く。
#  あわせて、雛形の README の命令の表の getReasonDictionary の数（headless172g の数）を、組み立ての出力の数に直す。命令は変えない。
#  python3 -I patch_hl_prg2f.py <headlessDir> <PRG2 のフォルダ>。当てる所がちょうど1つ無ければ止める。書いた時刻は commit を見ること。
import sys, os, json
D, P = sys.argv[1], sys.argv[2]
R = os.path.join(D, 'README.md')
t = open(R, encoding='utf-8').read()
HN = os.path.basename(os.path.normpath(D))
if 'PRG-2.5（headless172' in t:
    print('ALREADY'); sys.exit(0)
e = json.load(open(os.path.join(P, '結果', 'prg2f_build', 'build.json'), encoding='utf-8'))
g = json.load(open(os.path.join(P, '結果', 'prg2e_build', 'build.json'), encoding='utf-8'))
if e.get('dict') != 'prg2-d2.7' or g.get('dict') != 'prg2-d2.6': raise SystemExit('PATCH_FAIL build.json の辞書の版がちがう')
f = lambda n: f'{n:,}'
ex, ad, mc = e['existing'], e['added'], e['meaningCodes']
# 1) 命令の表の getReasonDictionary の数（雛形 headless172g の数＝結果/prg2e_build/build.json）
gx, ga = g['existing'], g['added']
oldapi = f"辞書の版・登録数（既存 {f(gx['variants'])}・足した {f(ga['variants'])}。headless172g の組み立ての出力）・意味コード数（既存 {f(gx['meanings'])}・足した {f(ga['meanings'])}）"
if t.count(oldapi) != 1: raise SystemExit('PATCH_FAIL readme-anchor-api')
t = t.replace(oldapi, f"辞書の版・登録数（既存 {f(ex['variants'])}・足した {f(ad['variants'])}。{HN} の組み立ての出力）・意味コード数（既存 {f(ex['meanings'])}・足した {f(ad['meanings'])}）")
# 2) PRG-2.5 の項目（PRG-2.4 の行のあと）
k = t.index('- PRG-2.4（headless172')
anchor = t[k:].split('\n')[0]
g9 = e.get('gate9') or {}
add = (f"\n- PRG-2.5（{HN}〜。辞書 {e['dict']}・コード prg2-2.5）：独立した審査（O57zh4g の P15・P8）で、表示の行の事実と照らせないとされた主張を表示に使わない。"
       "前の球・前の打席・投手交代・代打を言う既存の文面は、表示の行の事実（この試合の前の行だけから作る）で照らせる行だけで候補にする（救援の投手の最初の打者・打席の初球・2 球つづけて外角・遅い球への手の出かた・同じ投手と打者の前の打席など）。"
       "1035 が前の球を読む条件の規則の行では、前の球を言う新しい文面を候補にしない。"
       "新しい文面の門を版9 にした（前の球を言う文面は、文が言う前の球の事実を requires に持つこと・語の言いかえで落ちた物の一覧を組み立ての出力に書く）。"
       "「ピンチ」と言う新しい文面は、1035 の条件（終盤の接戦か満塁）に合う言い方に置きかえた。"
       "照らして合う文面が 1 つも残らない理由（候補が全部外れた行）では、外した主張が記録の文として画面にもどらないよう、新しい文の表示に記録の文の代わりに断りの文「（照らして合う理由の文が無いため、この理由は出していません）」を出す。"
       "getPitchReasons の理由の hidden がその行で真になり、hc に原因の印（skip・guard・flag・claim・last）が入る（ほかの行は null）。印は、候補が 0 になった道（why 'skip'）では文面ごとに先に当たった原因を + でつなぎ、記録の文が文面で読めない道（why 'slots'）では 1 つだけ（skip・guard・flag の順に先に当たった物）。orig は記録の文のまま。今までの文（1035 の記録の文）の表示では記録の文を出す。"
       f"記録に固定（record）と記録の文は変えない。登録は {f(e['registered'])}（既存 {f(ex['variants'])}＋新 {f(ad['variants'])}）・意味コード数 {f(mc)}"
       + (f"・門 版9 で落ちた新しい文面 {f(sum(int(v.get('dropped', 0)) for v in g9.values()))}" if g9 else "")
       + "（組み立ての出力 結果/prg2f_build/build.json）。配球・試合・乱数・セーブは変えない。")
t = t.replace(anchor, anchor + add, 1)
open(R, 'w', encoding='utf-8').write(t)
print('PATCH_HL_PRG2F_OK', e['registered'], ad['variants'], mc)
