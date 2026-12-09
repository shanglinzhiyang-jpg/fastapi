# CI4 PRG2 PRG-2.2：ヘッドレス（headless172b を雛形にした headless172c）の README の PRG2 の節に、PRG-2.2 の直し（計画 §10 D40・D41）の説明を足す。
# 命令は変えない（getPitchReasons・getReasonDictionary）。python3 -I patch_hl_prg2c.py <headlessDir>
#  当てる所がちょうど1つ無ければ止める。書いた時刻はファイルの保存の時刻（git の commit）を見ること。
import sys, os
D = sys.argv[1]
R = os.path.join(D, 'README.md')
t = open(R, encoding='utf-8').read()
if 'PRG-2.2（headless172c〜）' in t:
    print('ALREADY'); sys.exit(0)
anchor = "状況の意味は、文に書いた状況がその球の記録の行で成り立つときだけ選ぶ。配球・試合・乱数・セーブは変えない。"
if t.count(anchor) != 1:
    raise SystemExit('PATCH_FAIL readme-anchor')
add = ("\n- PRG-2.2（headless172c〜。辞書 prg2-d2.2）：文面に「立てば使わない条件」（forbids）を足した。前の球の高さ・横を言う文面は、要求のコースが前の球と同じ区分のときは選ばない"
       "（要求のコースの区分は、要求の段の文が説明する判断そのもの）。首振りのあとの合意の文は、首振りの結果（要求のまま・球種だけ・コースだけ）と食いちがう物を選ばない。"
       "既存の文面のうち、2 ストライクで「早めに追い込む」と言う物と、差し込みの球種がフォークのときに「代わりに{pitch}を選ぶ」と言う物は、その球では表示に使わない"
       "（記録の文は変えない。代わりの文面が無いときは今までどおり記録の文のまま）。登録は 1,362（既存 1,035＋新 327）。配球・試合・乱数・セーブは変えない。")
t = t.replace(anchor, anchor + add)
open(R, 'w', encoding='utf-8').write(t)
print('PATCH_HL_PRG2C_OK')
