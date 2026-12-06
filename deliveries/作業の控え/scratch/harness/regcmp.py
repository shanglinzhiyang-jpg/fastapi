# 全体の回帰試験の2つの回（例：r96 と r97）の合否を、試験の ID ごとにくらべる（読むだけ）
# python3 regcmp.py <dirA> <dirB> [--extra A=B ...] [--out out.json]
#   dir の中の *.json（セーブ *.save.json と 8MB をこえるものは除く）と *.log を読む。
#   JSON：{id（「-」を含むもの）, ok|st|status|v} の並び・{ID: {status|ok}} の形・R／results の中。eq10 の same、SAME-ALL の行も拾う。
#   log：行頭が PASS／FAIL／INFO／NA ＋ ID の行、最後の EXIT の値。
#   --extra は、回の外にある出力の場所（bp5_map・bp5_save など）を A=B の組でくらべる。
import json, os, re, sys
args = sys.argv[1:]; out = None; extra = []
A, B = args[0], args[1]; i = 2
while i < len(args):
    if args[i] == '--out': out = args[i + 1]; i += 2
    elif args[i] == '--extra': extra.append(args[i + 1].split('=', 1)); i += 2
    else: raise SystemExit('unknown arg ' + args[i])
def norm(v):
    if v is True: return 'PASS'
    if v is False: return 'FAIL'
    if isinstance(v, str):
        u = v.upper()
        for k in ('PASS', 'FAIL', 'INFO', 'NA', 'SKIP', 'WARN'):
            if u.startswith(k): return k
        return u[:12]
    return None
def walk(j, put):
    if isinstance(j, list):
        for x in j:
            if isinstance(x, dict) and 'id' in x and '-' in str(x['id']):
                s = None
                for k in ('ok', 'st', 'status', 'pass'):
                    if k in x: s = norm(x[k]); break
                if s is None and isinstance(x.get('v'), str) and x['v'].upper() in ('PASS', 'FAIL', 'INFO', 'NA'): s = x['v'].upper()
                if s: put(str(x['id']), s); continue
            walk(x, put)
    elif isinstance(j, dict):
        for k, v in j.items():
            if isinstance(v, dict) and re.match(r'^[A-Z][A-Z0-9]*(-[A-Za-z0-9_]+)+$', k) and ('status' in v or 'ok' in v):
                put(k, norm(v.get('status', v.get('ok'))))
            elif isinstance(v, bool) and re.match(r'^[A-Z][A-Z0-9]*(-[A-Za-z0-9_]+)+$', k):
                put(k, norm(v))
            elif isinstance(v, (list, dict)) and k not in ('state', 'meta'):
                walk(v, put)
LINE = re.compile(r'^(PASS|FAIL|INFO|NA)\s+([A-Za-z0-9][\w\-\.]*)')
def collect(d):
    R = {}; EX = {}
    for root, dirs, files in os.walk(d):
        for f in sorted(files):
            p = os.path.join(root, f); rel = os.path.relpath(p, d)
            if f.endswith('.save.json') or os.path.getsize(p) > 8 * 1024 * 1024: continue
            if f.endswith('.json'):
                try: j = json.load(open(p, encoding='utf8'))
                except Exception: continue
                def put(i, s, rel=rel):
                    if s: R[rel + '::' + i] = s
                walk(j, put)
                if isinstance(j, dict) and isinstance(j.get('same'), bool) and 'days' in j: put('same', norm(j['same']))
            elif f.endswith('.log'):
                last = None
                for line in open(p, encoding='utf8', errors='replace'):
                    m = LINE.match(line)
                    if m: R[rel + '::' + m.group(2)] = m.group(1)
                    if line.startswith('SAME-ALL'): R[rel + '::SAME-ALL'] = norm(line.split()[1])
                    if line.startswith('EXIT '): last = line.split()[1]
                if last is not None: EX[rel] = last
    return R, EX
def cmp(a, b, label):
    Ra, Ea = collect(a); Rb, Eb = collect(b)
    keys = sorted(set(Ra) | set(Rb))
    rows = {'same': 0, 'changed': [], 'onlyA': [], 'onlyB': []}
    for k in keys:
        x, y = Ra.get(k), Rb.get(k)
        if x is None: rows['onlyB'].append([k, y])
        elif y is None: rows['onlyA'].append([k, x])
        elif x == y: rows['same'] += 1
        else: rows['changed'].append([k, x, y])
    ex = {'changed': [[k, Ea.get(k), Eb.get(k)] for k in sorted(set(Ea) | set(Eb)) if Ea.get(k) != Eb.get(k)]}
    cnt = lambda R: {s: sum(1 for v in R.values() if v == s) for s in sorted(set(R.values()))}
    res = {'A': a, 'B': b, 'countA': cnt(Ra), 'countB': cnt(Rb), 'items': rows, 'exit': ex, 'failB': sorted(k for k, v in Rb.items() if v == 'FAIL')}
    print('==', label, 'A', res['countA'], 'B', res['countB'])
    print('  同じ', rows['same'], '・合否が変わった', len(rows['changed']), '・Aだけ', len(rows['onlyA']), '・Bだけ', len(rows['onlyB']))
    for r in rows['changed']: print('  変化', r)
    for r in rows['onlyA'][:40]: print('  Aだけ', r)
    for r in rows['onlyB'][:40]: print('  Bだけ', r)
    for r in ex['changed']: print('  EXIT', r)
    print('  Bの不合格', len(res['failB'])); [print('   ', k) for k in res['failB']]
    return res
res = {'main': cmp(A, B, 'main')}
for a, b in extra: res[os.path.basename(b)] = cmp(a, b, os.path.basename(a) + '→' + os.path.basename(b))
if out: json.dump(res, open(out, 'w'), ensure_ascii=False, indent=1)
