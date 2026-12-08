# CI4 第2段.2b-5：ヘッドレスの README.md の書き足し（第2段.2b-4 の審査 J-T11 の軽い指摘 1〜4）。README だけを変える（コードは変えない）。
# 当てる所が README に1か所だけでなければ止まる。書いた時刻はファイルの保存の時刻を見ること。
# 文の中身は headless158 の engine.js で確かめた（計画 CI4_S2_2b5_PLAN.md §0）：
#   finalCommit の forced＝ibb・manualBall・manual・sign・pitchout・aim・hitRun・duel.bunt・source 'M'。
#   exception 'MANAGER' は o.override（＝policy.sign!=null||policy.pitchout）のときだけ。source は override→'M'、投手の案→'P'、ほか→'C'。
#   ibb・manualBall の行は source 'M'・exception 'MANUAL'。policy.plan（low・zone・waste・brk。liveCommand の plan）は重みだけで forced に入らない。
#   配球サインは z===policy.sign の候補だけ、ピッチアウトは z>=9（外す球）の候補だけ（engine.js 2484・2843 行）。
# python3 -I fix_readme_2b5.py <headlessDir>/README.md
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
R = [
 # 節の見出し
 ('（読むだけ。第2段.2b-2・2b-3・2b-4 で説明を直した）',
  '（読むだけ。第2段.2b-2・2b-3・2b-4・2b-5 で説明を直した）'),
 # 指摘4（表）：NOT_READY の言い方をそろえる
 ('この命令は**いつも未対応（CI-311）として扱う**',
  'この命令は、NO_GAME・NOT_MY_TEAM にならないときは**いつも未対応（CI-311）として扱う**'),
 # 指摘3：cut の null の条件（有限）と、どの行を数えるか
 ('各試合 600 球まで（`cut`：600 球の上限で切れた試合は true、切れていなければ false、行が 600 以上で、記録の試合の球の数 `pitches` が数の型でない〔無い・文字など。古い記録〕ときは null〔分からない〕）。',
  '各試合 600 球まで（`cut`：600 球の上限で切れた試合は true、切れていなければ false。その試合の記録の行〔両球団の行の合計。答えの `n`〔自分の球団の行だけ〕ではない〕が 600 以上で、記録の試合の球の数 `pitches` が有限の数でない〔無い・文字・真偽・配列・null・NaN・Infinity など。古い記録。NaN・Infinity はセーブの JSON では null になるので、起きるのはメモリの中の値だけ〕ときは null〔分からない〕。行の合計で見るので、`n` が 300 ほどでも `cut` が true や null になることがある）。'),
 # 指摘1・2：作戦の球の req、forced の3つの場合、手動の見分け方、敬遠の行の数
 ("行の `req` は、判断の監査がある球では捕手リードAIの要求（第1候補）で、最初のサインと同じとはかぎらない。**申告敬遠・手動の球（`exception:'MANUAL'`）と、",
  "行の `req` は、判断の監査がある球では捕手リードAIの要求（第1候補）で、最初のサインと同じとはかぎらない。ただし**監督の作戦の球**（配球サインと、ウエスト〔生中継の `pitchout`〕。行の `exception` が 'MANAGER'・`source` が 'M'）にも判断の監査があり、その `req` は**指示の範囲の中の第1候補**（配球サインは指定したコースの候補の中、ウエストは外す球の候補の中で選んだ球。捕手リードAIが全部の候補から自由に選んだ要求ではない）。行の `forced` が真になるのは、(1) 監督の作戦の球、(2) 相手のバント・スクイズの球（`exception` は 'MANAGER' でも 'MANUAL' でもない。候補はしぼられず、`req` はふだんと同じ第1候補）、(3) 敬遠と手動の球（`exception:'MANUAL'`）。試合中の配球の方針（生中継の `liveCommand` の `plan`：low・zone・waste・brk。ブラウザの「配球：低めに集める」など）は候補の重みを変えるだけで、`forced` を真にせず、`exception` も 'MANAGER' にしない（`liveStart` の `plan`〔先発の降板ライン・攻撃方針・勝ちパターン〕は配球の指示ではない）。手動かどうかは `source` でなく `exception` で見分ける（`source:'M'` は監督の作戦の球と手動の球の印で、それだけでは手動と決まらない。`exception:'MANUAL'` は敬遠と監督の1球だけ）。**敬遠（申告敬遠の命令でも、ゲームが自動で決めた敬遠でも、投げた球の数だけ `exception:'MANUAL'` の行が残る）・手動の球（`exception:'MANUAL'`）と、"),
 # 指摘4（誤りの一覧）：NOT_READY の条件
 ('NOT_READY（getOwnBatterySign。ゲームを読みこんでいて `team` が自分の球団と合うときはいつも。先に NO_GAME・NOT_MY_TEAM が返ることがある）。',
  'NOT_READY（getOwnBatterySign。NO_GAME・NOT_MY_TEAM にならないときはいつも。`team` を省いたとき・null のとき・自分の球団が無いセーブでも NOT_READY）。'),
]
for a, b in R:
    n = s.count(a)
    if n != 1: sys.exit(f'当てる所が {n} か所：{a[:40]}')
    s = s.replace(a, b)
open(p, 'w', encoding='utf-8').write(s); print('FIX_2B5_OK', len(R))
