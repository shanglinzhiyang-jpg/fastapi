# CI4 第2段.2b-5：ヘッドレスの README.md の書き足し（第2段.2b-4 の審査 J-T11 の軽い指摘 1〜4）。README だけを変える（コードは変えない）。
# 当てる所が README に1か所だけでなければ止まる。書いた時刻はファイルの保存の時刻を見ること。
# python3 -I fix_readme_2b5.py <headlessDir>/README.md
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
R = [
 # 指摘3：cut の null の条件（有限）と、どの行を数えるか
 ('各試合 600 球まで（`cut`：600 球の上限で切れた試合は true、切れていなければ false、行が 600 以上で、記録の試合の球の数 `pitches` が数の型でない〔無い・文字など。古い記録〕ときは null〔分からない〕）。',
  '各試合 600 球まで（`cut`：600 球の上限で切れた試合は true、切れていなければ false。その試合の記録の行〔両球団の行の合計。答えの `n`〔自分の球団の行だけ〕ではない〕が 600 以上で、記録の試合の球の数 `pitches` が有限の数でない〔無い・文字・真偽・配列・null・NaN・Infinity など。古い記録。NaN・Infinity はセーブの JSON では null になるので、起きるのはメモリの中の値だけ〕ときは null〔分からない〕。行の合計で見るので、`n` が 300 ほどでも `cut` が true や null になることがある）。'),
 # 指摘1・2：作戦の球の req、手動の見分け方、敬遠の行の数
 ("行の `req` は、判断の監査がある球では捕手リードAIの要求（第1候補）で、最初のサインと同じとはかぎらない。**申告敬遠・手動の球（`exception:'MANUAL'`）と、",
  "行の `req` は、判断の監査がある球では捕手リードAIの要求（第1候補）で、最初のサインと同じとはかぎらない。**作戦の球**（配球サイン・ウエスト・ピッチアウトなど、監督の指示の中で捕手リードAIが選んだ球。行の `forced` が真で、`exception` が 'MANUAL' でない）にも判断の監査があり、`req` は**指示の範囲の中の第1候補**（捕手リードAIが全部の候補から自由に選んだ要求ではない）。手動かどうかは `source` でなく `exception` で見分ける（`source:'M'` は手動・作戦の印で、それだけでは手動と決まらない。`exception:'MANUAL'` は敬遠と監督の1球だけ）。**敬遠（申告敬遠の命令でも、投げた球の数だけ MANUAL の行が残る）・手動の球（`exception:'MANUAL'`）と、"),
 # 指摘4：NOT_READY の条件
 ('NOT_READY（getOwnBatterySign。ゲームを読みこんでいて `team` が自分の球団と合うときはいつも。先に NO_GAME・NOT_MY_TEAM が返ることがある）。',
  'NOT_READY（getOwnBatterySign。NO_GAME・NOT_MY_TEAM にならないときはいつも。`team` を省いたとき・null のとき・自分の球団が無いセーブでも NOT_READY）。'),
]
for a, b in R:
    n = s.count(a)
    if n != 1: sys.exit(f'当てる所が {n} か所：{a[:40]}')
    s = s.replace(a, b)
open(p, 'w', encoding='utf-8').write(s); print('FIX_2B5_OK', len(R))
