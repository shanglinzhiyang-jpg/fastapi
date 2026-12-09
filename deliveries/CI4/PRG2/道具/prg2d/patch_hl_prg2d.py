# CI4 PRG2 PRG-2.3：ヘッドレス（headless172d を雛形にした headless172e）の README の PRG2 の節に、PRG-2.3 の直し（計画 §10 D44 と D44 の追記）の説明を足す。
#  PRG-2.2 の節（patch_hl_prg2c.py が足した物）のあとに 1 項目を足す。命令は変えない（getPitchReasons・getReasonDictionary）。
#  python3 -I patch_hl_prg2d.py <headlessDir>。当てる所がちょうど1つ無ければ止める。書いた時刻はファイルの保存の時刻（git の commit）を見ること。
import sys, os
D = sys.argv[1]
R = os.path.join(D, 'README.md')
t = open(R, encoding='utf-8').read()
if 'PRG-2.3（headless172e〜' in t:
    print('ALREADY'); sys.exit(0)
anchor = "記録に固定（record）と記録の文は変えない。登録は 1,384（既存 1,035＋新 349）。配球・試合・乱数・セーブは変えない。"
if t.count(anchor) != 1:
    raise SystemExit('PATCH_FAIL readme-anchor')
add = ("\n- PRG-2.3（headless172e〜。辞書 prg2-d2.4・コード prg2-2.3）：legacy で要求が真ん中（区画 4）の行では、コースの名を差し込む新しい文面が「新しい文面は真ん中を言わない」守りで使えず、"
       "「反対側の」「別候補の」と言う記録の文にもどっていた。コースの名を言わない文面に置きかえた（意味と条件は同じ）。走者の塁を言う文面（主武器の後逸の危険）を足した。"
       "既存の文面のうち、{finishPitch}（1035 の続きの計画の次の球）が要求の球種と同じになる TAN-01・TAN-11・XSEQ-10 は、選ぶ（select）ときに表示に使わない。"
       "独立した審査で事実の誤り・不自然・水増しとされた文面を直すか外した。記録に固定（record）と記録の文は変えない。登録は 1,385（既存 1,035＋新 350）。配球・試合・乱数・セーブは変えない。")
t = t.replace(anchor, anchor + add)
open(R, 'w', encoding='utf-8').write(t)
print('PATCH_HL_PRG2D_OK')
