#!/usr/bin/env python3
# CI4 第2段.2b-7：headless の README.md の「## CI4 第2段.2b：」の節だけを直す（第2段.2b-6 の審査 B6-T7 の指摘1〜3）。
# 計画 deliveries/CI4/第2段.2b7/CI4_S2_2b7_PLAN.md §1。直す所が節の中にちょうど1か所でなければ止まる。書いた時刻はファイルの保存の時刻を見ること。
# 使い方：python3 -I fix_readme_2b7.py <README.md>（その場で書きかえる）
import sys
p = sys.argv[1]
s = open(p, encoding='utf-8').read()
H = '## CI4 第2段.2b：'
a = s.find(H)
if a < 0 or s.count(H) != 1:
    sys.exit('STOP 節の見出しが無いか2つ以上')
b = s.find('\n## ', a + 5)
b = len(s) if b < 0 else b
sec = s[a:b]
R = [
 ('（読むだけ。第2段.2b-2・2b-3・2b-4・2b-5・2b-6 で説明を直した）',
  '（読むだけ。第2段.2b-2・2b-3・2b-4・2b-5・2b-6・2b-7 で説明を直した）'),
 ("ウエスト〔生中継の `pitchout`〕。行の `exception` が 'MANAGER'・`source` が 'M'）にも判断の監査があり、その `req` は",
  "ウエスト〔生中継の `pitchout`〕。両方を出したときは配球サインが先）にも、AI設定の捕手リード（`N.gopt.counterLead`）が 2（既定）なら判断の監査があり（行の `exception` が 'MANAGER'・`source` が 'M'）、その `req` は"),
 ("`source` はいつも 'M'（最初のサインが範囲の中でも 'C' にはならない）。",
  "`source` はいつも 'M'（最初のサインが範囲の中でも 'C' にはならない。ブラウザの生中継で投げる前に作る先読みも、同じ判断の処理を通る）。"),
 ('`reject` 0（首振りをしない）・`reason` 空（要求の理由も合意の理由も記録しない）。',
  '`reject` 0（首振りをしない）・`reason` 空（要求の理由も合意の理由も記録しない）。作戦の球では、1035 の安全の判定は指示の範囲だけを見て、予算でも候補を外さないので、最初のサインが 1035 に入れかえられることもない（`reject` を 1 にする入れかえは起きない）。'),
 ("生中継のウエストは打席ごとの指示で、出した打席の全部の球にかかる（その打席の自分の球団の行は全部 'MANAGER'）。",
  "生中継のウエストは打席ごとの指示で、出した打席の全部の球にかかる（その打席の自分の球団の行は、判断の監査があれば全部 'MANAGER'）。ただし、その打席が敬遠になったとき（同じ打席に `ibb` も出したときなど）は敬遠が先で、行は 'MANUAL'。`auto:'pit'`（守りを監督AIにまかせる）を出したあとは、ウエストも配球サインも効かず、行は 'MANAGER' にならない。ヘッドレスの生中継は、どちらの組み合わせも誤りにしない。"),
 ("(1) 監督の作戦の球（`exception:'MANAGER'`・`source:'M'`）",
  "(1) 監督の作戦の球（`source:'M'`。判断の監査があれば `exception:'MANAGER'`、無ければ `exception` null・`risk` null）"),
 ("`source:'M'` で `exception` が 'MANAGER' でも 'MANUAL' でもない行は、いまのエンジンでは自分の球団が守った行に出ない（もし出たら、作戦か手動の球として扱う。",
  "`source:'M'` で `exception` が 'MANAGER' でも 'MANUAL' でもない行は、判断の監査が無い作戦の球（捕手リードの設定が 1 のとき）だけで、判断の監査がある行には出ない（もし出たら、作戦か手動の球として扱う。"),
]
n = 0
for old, new in R:
    if sec.count(old) != 1 or s.count(old) != 1:
        sys.exit('STOP 直す所がちょうど1か所でない：' + old[:40])
    sec = sec.replace(old, new); n += 1
s = s[:a] + sec + s[b:]
open(p, 'w', encoding='utf-8').write(s)
print('FIX_2B7_OK', n)
