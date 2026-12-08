# CI4 第2段.2b-6：ヘッドレスの README.md の直し（第2段.2b-5 の審査 B5-T7 の中1・中2・軽3・軽4）。README だけを変える（コードは変えない）。
# 当てる所が README に1か所だけでなければ止まる。書いた時刻はファイルの保存の時刻を見ること。
# 文の中身は headless159 の engine.js・headless-live.js・headless-api.js で確かめた（計画 CI4_S2_2b6_PLAN.md §0 の D1〜D11）：
#   行の team は守備の球団。自分の球団が守る球の policy は sign・plan・shift・pitchout・cold・quick・visit、打つ球は swing・aim・hitRun（leadPolicy）。
#   source 'M' は o.override（sign か pitchout）と ibb・manualBall だけ。override なら leadNegotiate・duelNegotiate のはじめから 'M' で、finalNegotiate でも 'M' のまま。
#   override の行は reason・agreement が空、首振りなし。生中継の pitchout は打席ごと（lvCmdFor）。cut の行は g.rows の長さ。NOT_MY_TEAM は team を渡していてちがうとき。
# python3 -I fix_readme_2b6.py <headlessDir>/README.md
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
R = [
 # 節の見出し
 ('（読むだけ。第2段.2b-2・2b-3・2b-4・2b-5 で説明を直した）',
  '（読むだけ。第2段.2b-2・2b-3・2b-4・2b-5・2b-6 で説明を直した）'),
 # 軽4（1）：cut の「行」
 ('その試合の記録の行〔両球団の行の合計。答えの `n`〔自分の球団の行だけ〕ではない〕が 600 以上で',
  'その試合の記録の行の数〔記録の `rows` の長さ。両球団の行も、守備の球団が無い行もふくむ。答えの `n`〔自分の球団の行だけ〕ではない〕が 600 以上で'),
 ('行の合計で見るので、`n` が 300 ほどでも',
  '記録の行の数で見るので、`n` が 300 ほどでも'),
 # 中2：配球サインはブラウザだけ
 ('ただし**監督の作戦の球**（配球サインと、ウエスト〔生中継の `pitchout`〕。',
  'ただし**監督の作戦の球**（配球サイン〔ブラウザだけ。ヘッドレスの生中継には無い〕と、ウエスト〔生中継の `pitchout`〕。'),
 # 中1・中2・軽3：作戦の球の source と行の形、forced が真になる場合の全部
 ("捕手リードAIが全部の候補から自由に選んだ要求ではない）。行の `forced` が真になるのは、(1) 監督の作戦の球、(2) 相手のバント・スクイズの球（`exception` は 'MANAGER' でも 'MANUAL' でもない。候補はしぼられず、`req` はふだんと同じ第1候補）、(3) 敬遠と手動の球（`exception:'MANUAL'`）。",
  "捕手リードAIが全部の候補から自由に選んだ要求ではない）。作戦の球では、最初のサインもいつも指示の範囲の中から選ばれ、`source` はいつも 'M'（最初のサインが範囲の中でも 'C' にはならない）。作戦の球の行の形は、`req` と `ag` が指示の範囲の中・`reject` 0（首振りをしない）・`reason` 空（要求の理由も合意の理由も記録しない）。生中継のウエストは打席ごとの指示で、出した打席の全部の球にかかる（その打席の自分の球団の行は全部 'MANAGER'）。"
  "**自分の球団が守った行で `forced` が真になるのは次の3つだけ**：(1) 監督の作戦の球（`exception:'MANAGER'`・`source:'M'`）、(2) 手動の球（敬遠と監督の1球。`exception:'MANUAL'`・`source:'M'`）、(3) 相手のバント・スクイズの球（`source` は 'C' か 'P'、`exception` は null・'CENTER-02'・'FORK-HIGH' のどれか。候補はしぼられず、`req` はふだんと同じ第1候補）。"
  "`source:'M'` が付くのは (1)(2) だけなので、`source:'M'` で `exception` が 'MANAGER' でも 'MANUAL' でもない行は、いまのエンジンでは自分の球団が守った行に出ない（もし出たら、作戦か手動の球として扱う。CI4 本体 第A段の `manualOther` と同じ分け方）。"
  "1035 の `forced` の式には狙い球（`aim`）・進塁打（`hitRun`）・手動の打撃もあるが、どれも自分の球団が**打つ**ときの指示なので、相手の球団が守った行にだけ付く（この命令はその行を返さず、`excluded.opponent` に数える）。"),
 # 軽4（2）：誤りの一覧の NOT_MY_TEAM・NOT_READY
 ('NOT_MY_TEAM（`team` が自分の球団とちがう）',
  'NOT_MY_TEAM（`team` を渡していて、自分の球団とちがう。自分の球団が無いセーブで `team` を渡したときも）'),
 ('NOT_READY（getOwnBatterySign。NO_GAME・NOT_MY_TEAM にならないときはいつも。`team` を省いたとき・null のとき・自分の球団が無いセーブでも NOT_READY）。',
  'NOT_READY（getOwnBatterySign。NO_GAME・NOT_MY_TEAM にならないときはいつも。つまり、ゲームを読みこんでいて、`team` を省いたとき・null のとき・自分の球団と同じ文字のとき。自分の球団が無いセーブでは、`team` を省くか null なら NOT_READY、`team` を渡すと〔どの値でも〕NOT_MY_TEAM）。'),
]
for a, b in R:
    n = s.count(a)
    if n != 1: sys.exit(f'当てる所が {n} か所：{a[:40]}')
    s = s.replace(a, b)
open(p, 'w', encoding='utf-8').write(s); print('FIX_2B6_OK', len(R))
