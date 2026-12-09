# CI4 本体B-2a-6：ヘッドレスの README の B-2a-4 の行に「リーグを作ったとき」を書き足す（計画 CI4_BODY_B2a6_PLAN.md §1 H1）。headless-api.js は変えない。
import sys, os
F = os.path.join(sys.argv[1], 'README.md'); s = open(F, encoding='utf-8').read()
if 'B-2a-6' in s: print('ALREADY'); sys.exit(0)
a = "`newSeason`（とブラウザの新しいゲーム）でペナントのデータを作ったとき、`ci4Mode`＝'strict' を置く（最初の試合の前）。"
if s.count(a) != 1: print('PATCH_FAIL anchor', s.count(a)); sys.exit(1)
b = a + "（B-2a-6〜：正しいリーグのデータが無く、ゲームがリーグを作ったときに置く。リーグの無い前の版のセーブ・壊れたセーブでも、ゲームがリーグを作りなおしたときは strict になる。リーグのあるセーブは変えない。）"
s = s.replace(a, b); open(F, 'w', encoding='utf-8').write(s); print('PATCH_OK')
