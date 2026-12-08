# CI4 本体B-2a-4：ヘッドレスの README の strict の節に、新しいゲームの初期値が strict になったことを書き足す（計画 deliveries/CI4/本体B/CI4_BODY_B2a4_PLAN.md §1.3）。
# python3 -I patch_hl_b2a4.py <headlessDir>。headless-api.js は変えない。書いた時刻はファイルの保存の時刻を見ること。
import sys, os
F = os.path.join(sys.argv[1], 'README.md')
s = open(F, encoding='utf-8').read()
if 'B-2a-4' in s: print('ALREADY'); sys.exit(0)
a = "## CI4 本体B-2a：strict（中央の要求の禁止）\n"
if s.count(a) != 1: print('PATCH_FAIL anchor', s.count(a)); sys.exit(1)
add = a + ("- **B-2a-4（headless171c〜。計画 CI4_BODY_B2a4_PLAN.md）：新しいゲームは strict で始まる**。`newSeason`（とブラウザの新しいゲーム）でペナントのデータを作ったとき、`ci4Mode`＝'strict' を置く（最初の試合の前）。"
           "legacy で始めたいときは `newSeason` のすぐあとに `setCi4Mode {\"mode\":\"legacy\"}`。**すでにあるセーブは変えない**：キーの無い古いセーブは今までどおり legacy、モードを選んだセーブはそのモード。"
           "strict と legacy の中身（配球・乱数・セーブ）は前の版と同じ。新しいセーブのキーは足していない。\n")
s = s.replace(a, add); open(F, 'w', encoding='utf-8').write(s); print('PATCH_OK')
