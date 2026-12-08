# CI4 本体B-2a-4：zzci4b の「CI4（捕手の新しい評価）のモード」の選択の説明の文だけを直す（計画 deliveries/CI4/本体B/CI4_BODY_B2a4_PLAN.md §1.2）。
# python3 -I patch_b2a4_v.py <modsDir>。直す前の文がちょうど1つ無ければ止める。書いた時刻はファイルの保存の時刻を見ること。
import sys, os
F = os.path.join(sys.argv[1], 'tm_O53_99_zzci4b.js')
s = open(F, encoding='utf-8').read()
R = [("legacy: 'いまの捕手リードAI（1035 FINAL）だけ。初期値'", "legacy: 'いまの捕手リードAI（1035 FINAL）だけ。前の版のセーブ（モードの欄が無いセーブ）はこれ'"),
     ("strict: 'ど真ん中（中央）を自動で要求・合意しない。", "strict: '新しいゲームの初期値。ど真ん中（中央）を自動で要求・合意しない。")]
for a, b in R:
    if s.count(a) != 1: print('PATCH_FAIL', a, s.count(a)); sys.exit(1)
    s = s.replace(a, b)
open(F, 'w', encoding='utf-8').write(s); print('PATCH_OK zzci4b')
