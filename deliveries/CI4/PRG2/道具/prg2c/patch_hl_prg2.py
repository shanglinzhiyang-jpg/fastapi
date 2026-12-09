# CI4 PRG2 PRG-2：ヘッドレス（headless171b を雛形にした headless172）の README の PRG2 の節に、PRG-2 の辞書（型の家族 S.・状況の家族 O.）の説明を足す。
# 命令は PRG-0・PRG-1 のまま（getPitchReasons・getReasonDictionary）。python3 -I patch_hl_prg2.py <headlessDir>
#  当てる所がちょうど1つ無ければ止める。書いた時刻はファイルの保存の時刻（git の commit）を見ること。
#  計画 §10 D33：本体B-2a-6/7 の審査 T6 の軽の 2（strict の節の括弧の中の書き足しが、すぐあとの太字と食いちがう）も、ここで文書だけ直す（ゲームのコードは変えない）。
import sys, os
D = sys.argv[1]
R = os.path.join(D, 'README.md')
t = open(R, encoding='utf-8').read()
# D33：strict の節の括弧の中と太字を直す（headless171e・171f の README の 385 行）
OLD_P = "（B-2a-6〜：正しいリーグのデータが無く、ゲームがリーグを作ったときに置く。リーグの無い前の版のセーブ・壊れたセーブでも、ゲームがリーグを作りなおしたときは strict になる。リーグのあるセーブは変えない。）"
NEW_P = "（headless171c〜：正しいリーグの無いセーブにゲームがリーグを作ったときも strict。headless171e〜：players・teams が配列の壊れたセーブも同じ。）"
OLD_B = "**すでにあるセーブは変えない**：キーの無い古いセーブは今までどおり legacy、"
NEW_B = "**すでにリーグのあるセーブは変えない**：キーの無い古いセーブ（リーグのあるもの）は今までどおり legacy、"
if NEW_P in t and NEW_B in t: print('ALREADY_D33')
else:
    if t.count(OLD_P) != 1 or t.count(OLD_B) != 1: raise SystemExit('PATCH_FAIL readme-d33')
    t = t.replace(OLD_P, NEW_P).replace(OLD_B, NEW_B); open(R, 'w', encoding='utf-8').write(t); print('PATCH_HL_D33_OK')
if 'PRG-2（headless172〜）' in t:
    print('ALREADY'); sys.exit(0)
anchor = "配球・試合・乱数・セーブは PRG-0 と同じく変えない。"
if t.count(anchor) != 1:
    raise SystemExit('PATCH_FAIL readme-anchor')
add = ("\n- PRG-2（headless172〜）：辞書に、捕手の配球思想（14 の型）の意味（`meaningId` が `S.` で始まる）と、前の球・投手の交代・走者などの状況の意味（`O.`）を足した。"
       "型の意味は、その球の捕手の主の型（記録の行の `style` の最初の値）がその型で、記録の理由がその型の規則のときだけ、その理由の代わりの文になる（副の型のことは言わない）。"
       "状況の意味は、文に書いた状況がその球の記録の行で成り立つときだけ選ぶ。配球・試合・乱数・セーブは変えない。")
t = t.replace(anchor, anchor + add)
open(R, 'w', encoding='utf-8').write(t)
print('PATCH_HL_PRG2_OK')
