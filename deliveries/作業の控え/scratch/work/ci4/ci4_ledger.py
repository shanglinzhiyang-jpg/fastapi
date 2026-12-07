# CI4 第1段：台帳（512 項目、deliveries/CI4/CI4_TEST_LEDGER.tsv）の状態を、第1段の試験の結果の JSON だけから更新する（2026-12-07）。
# 計画（deliveries/計画/CI4_第1段_…_計画と合格基準.md）の各試験の「CI」の列で、試験 → 台帳の項目をつなぐ。基準は変えない。
# 試験の判定：行が無い → 未確認。FAIL が1つでもある → 不合格。UNVERIFIED がある → 未確認（一部）。PASS だけ → 合格。
# 項目の状態：つながる試験をまとめる（不合格 > 未確認 > 合格）。計画で「一部」と書いた項目は、合格でも「一部合格」。
# 2026-12-07 03:39 S3.1 を採ったので、K-1〜K-3 は作りなおした版（O57zc4・headless152d、結果は out/ci4/g）で読む。ほかは O57zc3・headless152c（out/ci4/f）のまま。
#   版の列には、その項目につながる結果の版をすべて書く。
# python3 -I ci4_ledger.py <出力の tsv> <出力の md>
import json, os, re, sys, collections
S = '/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad'
# 2026-12-07 05:53 U-2 の結論 fix を受けて作りなおした版で、計画の試験をすべて測りなおす。台帳はその結果だけで読む（版は1つ）。
# 2026-12-07 06:05 出す版は O57zc7・headless152g（O57zc5 は分析タブの表の直し方がまちがっていたので止め、zc6 を経て zc7 にした）。結果は out/ci4/j。
# 2026-12-07 06:27 U-2 の見なおしの結論 fix を受けて O57zc8・headless152h を作った。結果は out/ci4/k（O57zc7 の列は途中で止めた）。
F = S + '/out/ci4/k'
G = F
VER = {F: 'O57zc8・headless152h'}
LED = '/home/user/fastapi/deliveries/CI4/CI4_TEST_LEDGER.tsv'
# 計画の試験 → (台帳の項目, [(結果のファイル, ID の頭)])
T = {
  'K-1': (['CI-087', 'CI-099', 'CI-120', 'CI-212', 'CI-276', 'CI-321'], [(G + '/k1.json', ['K-1'])]),
  'K-2': (['CI-099', 'CI-120', 'CI-321'], [(G + '/k2.json', ['K-2'])]),
  'K-3': (['CI-089', 'CI-322', 'CI-323', 'CI-494'], [(G + '/k34.json', ['K-3']), ('real.json', ['K-3a'])]),
  'C1-a': (['CI-229'], [('real.json', ['C1-a', 'C1-fire'])]),
  'C1-b': (['CI-232'], [('fix.json', ['C1-b'])]),
  'C1-c': (['CI-281'], [('real.json', ['C1-c']), ('fix.json', ['C1-c'])]),
  'C2-a': (['CI-298', 'CI-316'], [('fix.json', ['C2-a'])]),
  'C2-b': (['CI-264', 'CI-298'], [('fix.json', ['C2-b'])]),
  'C2-c': (['CI-299', 'CI-316'], [('fix.json', ['C2-c'])]),
  'C2-d': (['CI-318'], [('fix.json', ['C2-d', 'C2-d2'])]),
  'C3-a': (['CI-215'], [('real.json', ['C3-a', 'C3-a2']), ('fix.json', ['C3-a'])]),
  'C4-b/C5-b': (['CI-080'], [('fix.json', ['C4-b/C5-b'])]),
}
C6 = ['CI-206', 'CI-207', 'CI-237', 'CI-239', 'CI-248', 'CI-249', 'CI-253', 'CI-259', 'CI-260', 'CI-261', 'CI-264', 'CI-265', 'CI-267', 'CI-270', 'CI-271']
PARTIAL = {'CI-232': '計画で、ビルドで重複を拒否する仕組みは第2段'}
def where(fn): return os.path.dirname(fn) if os.path.isabs(fn) else F
def rows(fn):
  try: d = json.load(open(os.path.join(F, fn), encoding='utf-8'))
  except Exception: return None
  return (d.get('checks') or d.get('R') or d.get('pairs') or []) if isinstance(d, dict) else d  # k1.json は pairs（2026-12-07 05:36）
def head(i): return re.split(r'[\[ ]', i)[0]
def judge(srcs, match=None):
  c, ev, miss = collections.Counter(), [], []
  for fn, heads in srcs:
    ch = rows(fn)
    if ch is None: miss.append(os.path.basename(where(fn)) + '/' + os.path.basename(fn)); continue
    cf = collections.Counter()
    for k in ch:
      ok = match(k['id']) if match else head(k['id']) in heads
      if ok: c[k['st']] += 1; cf[k['st']] += 1
    if sum(cf.values()): ev.append('%s/%s（%s）' % (os.path.basename(where(fn)), os.path.basename(fn), '・'.join('%s %d' % (s, cf[s]) for s in ('PASS', 'FAIL', 'UNVERIFIED', 'INFO') if cf[s])))
  if c['FAIL']: v = '不合格'
  elif not sum(c.values()): v = '未確認'
  elif c['UNVERIFIED'] or miss: v = '未確認'
  else: v = '合格'
  return v, ev, miss
res = {}   # CI → [(試験, 判定, 根拠)]
vers = {}  # CI → 版の集まり
for tid, (cis, srcs) in T.items():
  v, ev, miss = judge(srcs)
  for ci in cis:
    res.setdefault(ci, []).append((tid, v, ev + (['結果なし：' + '・'.join(miss)] if miss else [])))
    for fn, _ in srcs: vers.setdefault(ci, set()).add(VER[where(fn)])
for ci in C6:   # C6-a は CI ごとの行（「C6-a CI-265」「C6-a CI-265 条件」）
  num = ci.split('-')[1]
  v, ev, miss = judge([('fix.json', [])], match=lambda i, num=num: i.startswith('C6-a') and re.search(r'CI-%s\b' % num, i) is not None)
  res.setdefault(ci, []).append(('C6-a', v, ev + (['結果なし'] if miss else [])))
  vers.setdefault(ci, set()).add(VER[F])
order = {'不合格': 0, '未確認': 1, '合格': 2}
lines = open(LED, encoding='utf-8').read().rstrip('\n').split('\n')
hdr, body = lines[0].split('\t'), [l.split('\t') for l in lines[1:]]
iS, iG, iE = hdr.index('状態'), hdr.index('段階・版'), hdr.index('根拠（試験・ファイル）')
cnt, touched = collections.Counter(), []
for r in body:
  while len(r) < len(hdr): r.append('')
  ci = r[0]
  if ci in res:
    L = res[ci]; worst = min((x[1] for x in L), key=lambda v: order[v])
    st = {'不合格': '不合格（第1段）', '未確認': '未確認（第1段の試験）', '合格': '合格（第1段）'}[worst]
    if worst == '合格' and ci in PARTIAL: st = '一部合格（第1段。' + PARTIAL[ci] + '）'
    r[iS], r[iG] = st, '第1段・' + '／'.join(sorted(vers[ci], reverse=True))
    r[iE] = '；'.join('%s %s：%s' % (t, v, '・'.join(e) if e else '行なし') for t, v, e in L)
    touched.append((ci, st, r[iE]))
  cnt[r[iS]] += 1
open(sys.argv[1], 'w', encoding='utf-8').write('\t'.join(hdr) + '\n' + '\n'.join('\t'.join(r) for r in body) + '\n')
md = ['台帳 512 項目のうち、第1段の試験がつながる項目は %d（計画の各試験の CI の列）。状態は試験の結果の JSON から自動で決めた（`work/ci4/ci4_ledger.py`。更新した台帳は `CI4_TEST_LEDGER_第1段.tsv`）。' % len(touched), '',
      '| 状態 | 項目の数 |', '|---|---|'] + ['| %s | %d |' % (k, v) for k, v in sorted(cnt.items(), key=lambda x: -x[1])] + ['',
      '| 項目 | 状態 | 根拠 |', '|---|---|---|'] + ['| %s | %s | %s |' % t for t in sorted(touched)]
md += ['', '- K-4・K-5・K-6・C3-b・C4-a・C5-a・C6-b・U-1・U-2・P-1〜P-3 は計画で台帳の項目につながっていない（— と書いた試験）ので、この表に入らない。結果は §3 の表。',
       '- 残りの項目は「未対応」のまま（第2段より後）。']
open(sys.argv[2], 'w', encoding='utf-8').write('\n'.join(md) + '\n')
print('touched', len(touched), dict(cnt))
