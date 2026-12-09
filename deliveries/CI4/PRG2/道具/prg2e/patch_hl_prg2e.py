# CI4 PRG2 PRG-2.4：ヘッドレス（headless172e を雛形にした headless172f）の README の PRG2 の節に、PRG-2.4 の直し（計画 §10 D45）の説明を足す。
#  数は手で書かず、組み立ての出力（結果/prg2e_build/build.json・結果/prg2d_build/build.json）から書く（計画 D45 の「README の数は組み立ての出力から」）。
#  あわせて、雛形の README の古い数（PRG-2.3 の行の「登録は 1,385」・命令の表の getReasonDictionary の「足した 0」）を組み立ての出力の数に直す。命令は変えない。
#  python3 -I patch_hl_prg2e.py <headlessDir> <PRG2 のフォルダ>。当てる所がちょうど1つ無ければ止める。書いた時刻はファイルの保存の時刻（git の commit）を見ること。
#  D45 の追記 2（O57zh4g の組み立ての前）：版の名前を headlessDir の名前から書き（headless172f・headless172g のどちらも）、辞書の版 prg2-d2.6 も受ける。
#   prg2-d2.6 のときは、D45b で足した文面（高さの読み・フォークを低めに要求する理由のカウントごとの文面）の一文を足す。O57zh4f（prg2-d2.5）の文は変えない。
import sys, os, json
D, P = sys.argv[1], sys.argv[2]
R = os.path.join(D, 'README.md')
t = open(R, encoding='utf-8').read()
HN = os.path.basename(os.path.normpath(D))
if 'PRG-2.4（headless172' in t:
    print('ALREADY'); sys.exit(0)
e = json.load(open(os.path.join(P, '結果', 'prg2e_build', 'build.json'), encoding='utf-8'))
d = json.load(open(os.path.join(P, '結果', 'prg2d_build', 'build.json'), encoding='utf-8'))
if e.get('dict') not in ('prg2-d2.5', 'prg2-d2.6') or d.get('dict') != 'prg2-d2.4': raise SystemExit('PATCH_FAIL build.json の辞書の版がちがう')
f = lambda n: f'{n:,}'
ex, ad, mc = e['existing'], e['added'], e['meaningCodes']
# 1) PRG-2.3 の行の古い数（組み立ての出力は prg2d_build）
old23 = "独立した審査で事実の誤り・不自然・水増しとされた文面を直すか外した。記録に固定（record）と記録の文は変えない。登録は 1,385（既存 1,035＋新 350）。"
if t.count(old23) != 1: raise SystemExit('PATCH_FAIL readme-anchor-23')
t = t.replace(old23, old23.replace('登録は 1,385（既存 1,035＋新 350）。', f"登録は {f(d['registered'])}（既存 {f(d['existing']['variants'])}＋新 {f(d['added']['variants'])}。組み立ての出力 結果/prg2d_build/build.json。headless172e の README の 1,385 は古い数だった）。"))
# 2) 命令の表の getReasonDictionary の古い数
oldapi = "辞書の版・登録数（既存 1,035・足した 0）・意味コード数（既存 415・足した 0）"
if t.count(oldapi) != 1: raise SystemExit('PATCH_FAIL readme-anchor-api')
t = t.replace(oldapi, f"辞書の版・登録数（既存 {f(ex['variants'])}・足した {f(ad['variants'])}。{HN} の組み立ての出力）・意味コード数（既存 {f(ex['meanings'])}・足した {f(ad['meanings'])}）")
# 3) PRG-2.4 の項目
anchor = t[t.index('- PRG-2.3（headless172e〜'):].split('\n')[0]
add = (f"\n- PRG-2.4（{HN}〜。辞書 {e['dict']}・コード prg2-2.4）：独立した審査（O57zh4e の P15）で事実の誤りとされた主張を表示に使わない。"
       "既存の XSEQ-01（直前の球と途中まで似た軌道）は、1035 の条件と目的が前の球と軌道を比べない（目的 tunnel は主武器と比べる）ので、選ぶ（select）ときに全部の行で使わない。"
       "既存の TSU-13（第二の決め球{finishPitch}）は、差し込みの球が 1035 の第二の決め球と同じかを判断の前の欄で照らせないので、全部の行で使わない。"
       "既存の PAIR-07（異なる変化方向の{pitch}）は、同じ打席の直前の行の実投球がチェンジアップで、その行が指定の球でなく、要求（合意の段は合意）の球種の変化の向き（1035 の PT_M の横・縦の角度）がチェンジアップと 45 度以上ちがう行だけで使う。"
       "「ボール先行」と言う新しい文面は 2 ストライク（3-2）で使わない。前の球と軌道を比べる新しい文面・水増し・不自然とされた文面を外し、主武器と比べる代わりの文面（カウントごと）を足した。"
       + ("打者の低めの変化球への警戒を読んで高めを使う理由・フォークを低めに要求する理由は、カウントごとの文面を足した（D45b。前の球と同じ高さへの要求の行で、記録の文〔「高さを変える」〕にもどらない。打席の初球〔前の球が無い〕の行は、計画 D43 のとおり記録の文も候補に残る）。" if e['dict'] == 'prg2-d2.6' else "")
       + 
       f"記録に固定（record）と記録の文は変えない。登録は {f(e['registered'])}（既存 {f(ex['variants'])}＋新 {f(ad['variants'])}）・意味コード数 {f(mc)}（組み立ての出力 結果/prg2e_build/build.json）。配球・試合・乱数・セーブは変えない。")
t = t.replace(anchor, anchor + add, 1)
open(R, 'w', encoding='utf-8').write(t)
print('PATCH_HL_PRG2E_OK', e['registered'], ad['variants'], mc)
