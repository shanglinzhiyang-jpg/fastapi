# 納品131 調整用の比べ（設計 4 章）の結果：予算の配り方（budget）は採用しない。版 3 の既定で budget を false にする（書けば使える）
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
reps = [
 ("budget: SO.budget !== false,", "budget: SO.budget === true,"),
 ("  /* 版 3：searchOptions の一つ（版 3 だけ。既定は全部 true） */", "  /* 版 3：searchOptions の一つ（版 3 だけ。既定は sample・lookahead・state が true、budget が false〈調整用の比べで採用しなかった〉） */"),
 (" *   searchOptions で一つずつ切れる（比べの試験のため）。", " *   searchOptions で一つずつ切れる（比べの試験のため）。調整用の比べ（設計 4 章）で予算の配り方（budget）は採用しなかったので、既定は false（書けば使える）。"),
]
for o, n in reps:
    assert s.count(o) == 1, o
    s = s.replace(o, n)
open(p, 'w', encoding='utf-8').write(s); print('ok')
