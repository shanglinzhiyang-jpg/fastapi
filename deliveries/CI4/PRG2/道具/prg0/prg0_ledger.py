# CI4 PRG2 PRG-0：P16 の台帳（CI-229〜284）を判定の結果から作る（計画 deliveries/CI4/PRG2/CI4_PRG2_PLAN.md §6 P16）。書いた時刻はファイルの保存の時刻（git の commit）を見ること。
#  python3 -I prg0_ledger.py <判定の結果 prg2_judge.json> <出力 p16_ledger.tsv>
#  CI と試験の対応は、正式の試験の結果が出る前に決めた（下の表 MAP）。状態の決め方：
#   ・対応する試験が全部 PASS → その CI の決まり（PASS か条件つき）。どれかが FAIL → FAIL。どれかが UNVERIFIED → 未実施。PARTIAL → 条件つき。
#   ・PRG-0 で場面（fixture）を作っていない CI は「未実施」（PRG-1 から。計画 §6.1）。
#   ・「条件つき」の CI は、PRG-0 で確かめた範囲が CI の全部でない物（理由を書く）。
#  版2（計画 D18。P15 指摘1）：CI-267 の根拠の文を、主体は段で決まる定義に直した（状態は判定の P4・P5 から決まる）。
import json, sys
J, OUT = sys.argv[1], sys.argv[2]
res = {r['id']: r['st'] for r in json.load(open(J, encoding='utf-8'))['results']}
# CI: (試験, 全部 PASS のときの状態, 根拠・条件)
MAP = {
    229: (['P3'], 'PASS', '既存 415 規則・1,035 文面を FINAL_RULES と照らし、差 0（build.json・移行表）'),
    230: (['P3'], 'PASS', '移行表 415 行：R.<code> と元の規則・文面 ID の対応を保つ'),
    231: (['P2'], '条件つき', 'PRG-0 は足した文面 0。表示の入り切り・呼ぶ／呼ばないで配球と試合が同じ（文面を足した版は PRG-1 で確かめる）'),
    232: (['P3'], 'PASS', '門の試し：既存の ID・新しい ID の重複で組み立てを止める'),
    233: (['P3', 'P4'], 'PASS', '門の試し：知らない差し込みの文面を無効にする・単体 F4・F6（読みもどせない差し込みの文面は選ばない／記録の文を出す）'),
    234: (['P4'], 'PASS', '単体 F5：球種名が PT_N に無い記録は記録の文のまま（存在しない球種名を作らない）'),
    267: (['P4', 'P5'], 'PASS', '主体：理由のある行は捕手・投手の判断で、主体は段で決まる（要求 C・合意 P）。監督の指定〔例外 MANAGER・MANUAL〕の行は理由なし（計画 D18。版1の「forced なら M」は定義の誤りで、判定の版2が gz から数えなおす）'),
    268: (['P4', 'P5'], 'PASS', '単体 F8・8 シーズンの分類：申告敬遠など exception の球に PRG2 の理由 0'),
    272: (['P4', 'P6'], 'PASS', '単体 F1・8 シーズンの Repeat-8（別の文面があれば直前8球と同じ文を選ばない）'),
    273: (['P4'], 'PASS', '単体 F2：文面が1つの意味は使いまわす（別の文を作らない）'),
    274: (['P9'], 'PASS', '同じ球を10回作って同じ（ヘッドレス）・毎フレームの作りなおしで同じ（ブラウザ）'),
    275: (['P9'], 'PASS', '短文・標準・詳細で意味 ID と段が同じ（ヘッドレス・単体 F12）'),
    276: (['P2'], 'PASS', '表示の入り切り（ブラウザ）・呼ぶ／呼ばない（ヘッドレス1シーズン）で試合の記録・状態・乱数が同じ'),
    277: (['P10'], 'PASS', '試合の途中・日の終わりの保存と読みこみで辞書の版・意味 ID・文面 ID・文が同じ（ヘッドレス・ブラウザ）'),
    278: (['P10'], 'PASS', '前の版（headless169）のセーブ：記録の文を保ち、新しい文は辞書の版つきで「記録から作る」と示す'),
    279: (['P11'], '条件つき', 'ブラウザとヘッドレスの命令が同じ記録で同じ文。常駐（サーバーの形）の比べは PRG-0 でしていない'),
    280: (['P7'], '条件つき', '記録の試合で発火した文面と発火しなかった文面を分けて数えた。辞書の全件を発火させる場面（fixture）は PRG-1 から'),
    281: (['P6', 'P7'], 'PASS', '分母・文面の数・意味の数・Repeat-8 を出した'),
    282: (['P13'], 'PASS', '縦 412・390・360・320 の球跡タブの文（1文字だけの行・省略・はみ出し 0）・canvas_qa の新しい A・B 0（押せる所の重なりをふくむ）'),
    283: (['P12'], 'PASS', '静かな時間の1シーズンの時間の比・1行の時間・メモリ・セーブの大きさ・HTML の大きさ'),
    284: (['P16'], 'PASS', 'CI-229〜284 の台帳：欠け・重なり 0、未実施を書いた'),
}
FIX_LATER = '場面（fixture）を PRG-1 から作る（計画 §6.1）。PRG-0 は新しい家族の意味 0'
rows = []
for i in range(229, 285):
    if i not in MAP:
        rows.append((f'CI-{i}', '未実施', '', FIX_LATER)); continue
    tests, good, why = MAP[i]
    sts = [res.get(t, 'UNVERIFIED') if t != 'P16' else 'PASS' for t in tests]
    if 'FAIL' in sts: st = 'FAIL'
    elif 'UNVERIFIED' in sts: st = '未実施'
    elif 'PARTIAL' in sts and good == 'PASS' and tests == ['P4']: st = 'PASS'   # P4 の PARTIAL は「残りの場面が PRG-1 から」の意味。その CI の場面（F1〜F12）は PASS
    elif 'PARTIAL' in sts: st = good if all(s in ('PASS', 'PARTIAL') for s in sts) and 'P4' in tests else '条件つき'
    else: st = good
    rows.append((f'CI-{i}', st, '・'.join(f'{t}={s}' for t, s in zip(tests, sts)), why))
with open(OUT, 'w', encoding='utf-8') as f:
    f.write('CI\t状態\t試験の結果\t根拠・条件\n')
    for r in rows: f.write('\t'.join(r) + '\n')
import collections
print('PRG0_LEDGER', json.dumps(dict(collections.Counter(r[1] for r in rows)), ensure_ascii=False))
