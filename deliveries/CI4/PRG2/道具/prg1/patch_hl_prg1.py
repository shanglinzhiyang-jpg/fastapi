# CI4 PRG2 PRG-1：ヘッドレス（headless170a を雛形にした headless171）の README の PRG2 の節に、PRG-1 の辞書（足した文面・意味）の説明を足す。
# 命令は PRG-0 のまま（getPitchReasons・getReasonDictionary）。python3 -I patch_hl_prg1.py <headlessDir>
# 版2（D18）：主体の説明（段で決まる）・行の tactic・理由の near・近い文を避けること・球跡タブの短文の全文を足した。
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
# 版2（計画 §10 D18・PRG-0 の P15 指摘1・3・4）：主体の説明を段で決まる形に直し、作戦の欄（tactic）と近い文（near）の説明を足す。当てる所がちょうど1つ無ければ止める。
old = "主体（C 捕手・P 投手・M 監督の指定）"
if t.count(old) != 1:
    raise SystemExit('PATCH_FAIL readme-actor')
t = t.replace(old, "主体（段で決まる：request は C 捕手・agreement は P 投手。監督の指定〔記録の例外 MANAGER・MANUAL〕の球は理由が無いので出ない）")
old2 = "`audit.skip`＝記録で決まらない条件） |"
if t.count(old2) != 1:
    raise SystemExit('PATCH_FAIL readme-row')
t = t.replace(old2, old2[:-2] + "。PRG-1（headless171b〜）：行の `tactic`＝その球に作戦がからんだか（記録の forced。配球サイン・ピッチアウト・申告敬遠・攻撃側のバントやエンドランなど。理由の主体は変えない）、理由ごとの `near`＝直前8球に近い文〔組み立ての重複の門と同じ定義〕しか残らず、近い文を選んだか |")
add2 = ("\n- 近い文を避ける（PRG-1・headless171b〜）：直前8球（同じ試合・同じ守備の球団）に出た文と同じ文に加えて、辞書の組み立てで「近い」と判定した同じ規則の文面の組"
        "（差し込みだけちがう・語順だけちがう・文字の 2-gram の重なり 0.75 以上）も、ほかに選べる文面があるときは選ばない。残りが無いときだけ近い文を選び `near` を真にする。"
        "生中継の球跡タブは、表示の量が「短文」でも全文を出す（PRG-0 は短文で最初の文だけになり、後半の文が消えていた）。")
t = t.replace(anchor + add, anchor + add + add2)
open(R, 'w', encoding='utf-8').write(t)
print('PATCH_HL_PRG1_OK')
