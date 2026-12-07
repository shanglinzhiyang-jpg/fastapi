# S1 の報告の 3 章の表を S1_JUDGE.json（harness/s1_judge.js の出力）だけから作る（2026-12-07）。判定は道具のまま。
import json, re, sys, collections
S = sys.argv[1]
d = json.load(open(S + '/work/s1/S1_JUDGE.json', encoding='utf-8'))
JP = {'PASS': '合格', 'FAIL': '**不合格**', 'INFO': '記録（合否なし）', 'UNVERIFIED': '未確認'}
g = collections.OrderedDict()
for r in d['checks']:
    g.setdefault(re.split(r'\[', r['id'])[0], []).append(r)
out = ['判定は `harness/s1_judge.js` が結果のファイルだけから作った（`work/s1/S1_JUDGE.json`、2026-12-07 06:33 の S1 の列の終わりのあとに作りなおした）。ID ごとに、FAIL が1つでもあれば不合格、INFO だけなら記録。', '',
       '| ID | 判定 | 行の数 | 中身（道具の文。長い所は切った） |', '|---|---|---|---|']
cnt = collections.Counter()
for k, rs in g.items():
    st = d['rollup'].get(k, '?'); cnt[st] += 1
    c = collections.Counter(r['st'] for r in rs)
    txt = '<br>'.join(('［%s］' % r['id'][len(k):].strip('[]') if r['id'] != k else '') + (r['d'] if len(r['d']) <= 260 else r['d'][:260] + '…') for r in rs[:3])
    if len(rs) > 3: txt += '<br>（ほか %d 行）' % (len(rs) - 3)
    out.append('| %s | %s | %s | %s |' % (k, JP.get(st, st), '・'.join('%s %d' % (s, c[s]) for s in ('PASS', 'FAIL', 'UNVERIFIED', 'INFO') if c[s]), txt.replace('|', '／')))
out += ['', 'ID の数：合格 %d・記録 %d・不合格 %d・未確認 %d（行の数：%s）。' % (cnt['PASS'], cnt['INFO'], cnt['FAIL'], cnt.get('UNVERIFIED', 0), '・'.join('%s %d' % (s, n) for s, n in collections.Counter(r['st'] for r in d['checks']).items()))]
open(S + '/work/s1/rep_results.md', 'w', encoding='utf-8').write('\n'.join(out) + '\n')
print(dict(cnt))
