# 審査 8 回目（読むだけ）：chk7 の書き出しで、行の文末の重なり（同じ文末が 2 本以上の行）を文末ごとに数える
import json, sys
FAM = ['を使う。', '選ぶ。', '要求する。', '勝負する。', '攻める。', '求める。', '狙う。']
for p in sys.argv[1:]:
    rows = json.load(open(p))['rows']; cnt = {f: 0 for f in FAM}; any2 = 0
    for x in rows:
        ts = [y['t'] for y in x['sh'] if not y['h']]
        hit = False
        for f in FAM:
            if sum(1 for t in ts if t.endswith(f)) >= 2: cnt[f] += 1; hit = True
        any2 += hit
    print(p.split('/')[-1], len(rows), json.dumps(cnt, ensure_ascii=False), 'どれかの文末が2本以上', any2)
sys.exit(0)
