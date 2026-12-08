# CI4 PRG2 PRG-1：ヘッドレス（headless170a を雛形にした headless171）の README の PRG2 の節に、PRG-1 の辞書（足した文面・意味）の説明を足す。
# 命令は PRG-0 のまま（getPitchReasons・getReasonDictionary）。python3 -I patch_hl_prg1.py <headlessDir>
#  当てる所がちょうど1つ無ければ止める。書いた時刻はファイルの保存の時刻（git の commit）を見ること。
import sys, os
D = sys.argv[1]
R = os.path.join(D, 'README.md')
t = open(R, encoding='utf-8').read()
if 'PRG-1（headless171〜）' in t:
    print('ALREADY'); sys.exit(0)
anchor = "- 切りかえ：エンジンの `window.__PRG2_OFF` が真なら画面は今までの文（命令の答えは同じ。`off` の欄が真になる）。"
if t.count(anchor) != 1:
    raise SystemExit('PATCH_FAIL readme-anchor')
add = ("\n- PRG-1（headless171〜）：辞書に、既存の規則と同じ理由を言う新しい文面と、既存の規則にむすんだ新しい意味（カウント・交渉の段など）を足した（数は `getReasonDictionary` の `registered`・`meanings`）。"
       "新しい文面は、文に書いた事実（カウント・走者・アウト・回・点差・同じ打席の前の球・打者と投手の交代・首振りと合意）が、その球の記録の行で全部成り立つときだけ選ぶ。"
       "事実は判断のときにあった物だけ（その球の実投球・結果・あとの球は使わない）。監督の指定は投げる前に分からないので使わない。"
       "新しい意味は、記録の理由の規則がその意味のむすぶ規則にあり、段が同じときだけ、その理由の代わりの文になる（`meaningId` が新しい意味の ID、`rule` が記録の規則）。"
       "配球・試合・乱数・セーブは PRG-0 と同じく変えない。")
t = t.replace(anchor, anchor + add)
open(R, 'w', encoding='utf-8').write(t)
print('PATCH_HL_PRG1_OK')
