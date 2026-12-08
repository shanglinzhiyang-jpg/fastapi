# CI4 第2段.2b-7 の判定の台本（試験の結果を見る前に書いた。judge_b6.py の写しから作った）。計画 deliveries/CI4/第2段.2b7/CI4_S2_2b7_PLAN.md §2 の基準をそのまま判定にした。
# python3 -I judge_b7.py <scratchpad>
# 161 の側の出力は第2段.2b-6 の列（out/b2b6/a。同じ道具・同じ引数。own6b の比べる相手は own6 の 161）を使う。書いた時刻はファイルの保存の時刻を見ること。
import sys, os, json, re, subprocess, difflib, tempfile, shutil
from collections import Counter
S = sys.argv[1]; A = os.path.join(S, 'out/b2b7/a'); A5 = os.path.join(S, 'out/b2b6/a'); H9, H1 = os.path.join(S, 'headless161'), os.path.join(S, 'headless163')
FIX = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fix_readme_2b7.py')
res = []
def put(i, ok, v):
    st = ok if isinstance(ok, str) else ('PASS' if ok else 'FAIL'); res.append((i, st)); print(st, i, json.dumps(v, ensure_ascii=False)[:1800])
def J(p):
    try: return json.load(open(p, encoding='utf-8'))
    except Exception: return None
def txt(p):
    try: return open(p, encoding='utf-8', errors='replace').read()
    except Exception: return ''
def chk(d, cid):
    for c in (d or {}).get('checks', []):
        if c['id'] == cid: return c
    return None
def sts(d): return {c['id']: c['st'] for c in (d or {}).get('checks', [])}

# ---- B7-T1：組み立て
def files(root):
    out = {}
    for dp, dn, fn in os.walk(root):
        for f in fn: p = os.path.join(dp, f); out[os.path.relpath(p, root)] = open(p, 'rb').read()
    return out
F9, F1 = files(H9), files(H1)
diff = sorted(k for k in set(F9) | set(F1) if F9.get(k) != F1.get(k))
r9, r1 = F9.get('README.md', b'').decode('utf-8'), F1.get('README.md', b'').decode('utf-8')
L9, L1 = r9.splitlines(), r1.splitlines()
at = next((i for i, l in enumerate(L9) if l.startswith('## CI4 第2段.2b：')), None); nx = next((i for i in range((at or 0) + 1, len(L9)) if L9[i].startswith('## ')), len(L9)) if at is not None else None
ops = [o for o in difflib.SequenceMatcher(a=L9, b=L1, autojunk=False).get_opcodes() if o[0] != 'equal']
oldChanged = sum(o[2] - o[1] for o in ops); newChanged = sum(o[4] - o[3] for o in ops)
inSec = at is not None and all(at <= o[1] and o[2] <= nx for o in ops)
tmp = tempfile.mkdtemp(); shutil.copy(os.path.join(H9, 'README.md'), os.path.join(tmp, 'README.md'))
p = subprocess.run(['python3', '-I', FIX, os.path.join(tmp, 'README.md')], capture_output=True, text=True); rep = open(os.path.join(tmp, 'README.md'), 'rb').read() == F1.get('README.md'); shutil.rmtree(tmp)
m = re.search(r'FIX_2B7_OK (\d+)', p.stdout)
put('B7-T1 ちがうファイルが README.md だけ・README の差は第2段.2b の節の中だけ・直しの道具を 161 の README に当てると 163 の README とバイト単位で同じ（FIX_2B7_OK 7）',
    diff == ['README.md'] and inSec and bool(m) and m.group(1) == '7' and rep and oldChanged > 0,
    {'diff': diff, 'section': [at, nx], 'ops': [o[:5] for o in ops], 'oldChanged': oldChanged, 'newChanged': newChanged, 'inSection': inSec, 'fix': p.stdout.strip() + p.stderr.strip(), 'reproduced': rep})

# ---- B7-T2・B7-T3（own7 の 163）
o7 = J(os.path.join(A, 'own7_163.json'))
for cid, d in (('B7-T2', 'README の言葉'), ('B7-T3a', '作戦の球の行（サイン 0〜12・ウエスト・サイン＋ウエスト）'), ('B7-T3b', 'ウエストの例外（ibb・auto）'), ('B7-T3c', '判断の監査が無い作戦の球（捕手リード 1）')):
    c = chk(o7, cid); put(f'{cid} {d}（headless163）', c['st'] if c else 'UNVERIFIED', c and c['v'])

# ---- B7-T5：非干渉
sh = txt(os.path.join(A, 'same_hl.log')); put('B7-T5 same_hl 163 と 161', 'PASS' if 'SAME-ALL PASS' in sh else ('FAIL' if sh else 'UNVERIFIED'), [l for l in sh.splitlines() if l.startswith('{"lbl"') or 'SAME-ALL' in l][:4])
q9, q1 = os.path.join(A5, 'quick_161.json'), os.path.join(A, 'quick_163.json')
if os.path.exists(q9) and os.path.exists(q1):
    p = subprocess.run(['python3', '-I', S + '/work/ci4e/t22/qcmp22.py', q9, q1], capture_output=True, text=True); o = p.stdout + p.stderr
    open(os.path.join(A, 'qcmp22.txt'), 'w', encoding='utf-8').write(o); n = re.findall(r'ちがう所 (\d+)', o)
    put('B7-T5 ci4_quick の比べ（qcmp22）のちがう所 0', (n[-1] == '0') if n else 'UNVERIFIED', {'ちがう所': n[-1:]})
else: put('B7-T5 ci4_quick', 'UNVERIFIED', {'出力が無い': [x for x in (q9, q1) if not os.path.exists(x)]})

# ---- B7-T4：前の試験の回しなおし（合否がちがってよいのは own6b の B6-T2 だけ。そのときの足りない言葉はちょうど R6・R8 で変えた2つ）
OK_MISS = {'2b-5・2b-6 で説明を直した', 'いまのエンジンでは自分の球団が守った行に出ない'}
for nm, nm1 in (('own2', 'own2'), ('own3', 'own3'), ('own4', 'own4'), ('own5', 'own5'), ('own6b', 'own6')):
    u, v = J(os.path.join(A5, f'{nm1}_161.json')), J(os.path.join(A, f'{nm}_163.json'))
    if not (u and v): put(f'B7-T4 {nm}', 'UNVERIFIED', {'出力が無い': [n for n, x in ((f'{nm1}_161', u), (f'{nm}_163', v)) if not x]}); continue
    X, Y = sts(u), sts(v); d = [(k, X.get(k), Y.get(k)) for k in sorted(set(X) | set(Y)) if X.get(k) != Y.get(k)]
    bad = [x for x in d if not (nm == 'own6b' and x[0] == 'B6-T2' and x[1] == 'PASS' and x[2] == 'FAIL')]
    extra = {}
    if nm == 'own6b':
        c = chk(v, 'B6-T2'); extra['B6-T2_163'] = c and c['v']
        if not (c and c['st'] == 'FAIL' and set(c['v'].get('missing', [])) == OK_MISS and c['v'].get('stillThere') == []): bad.append(('B6-T2 の言葉が計画とちがう', c and c['v']))
        for k in ('B6-T3a', 'B6-T3b', 'B6-T3c'):
            if Y.get(k) != 'PASS': bad.append((k + ' が PASS でない', Y.get(k)))
        r = (v.get('data') or {}).get('live', {}).get('aim', {}).get('reset'); extra['aim のもどし'] = r
        if not r: bad.append(('aim:null を出した打席が無い', r))
    if nm == 'own5':
        c = chk(v, 'B5-T2'); extra['B5-T2_163'] = c and c['v'].get('missing'), c and c['v'].get('stillThere')
    if nm in ('own3', 'own4'):
        cid = 'I-T6' if nm == 'own3' else 'J-T4'; a_, b_ = chk(u, cid), chk(v, cid); extra[cid] = [a_ and a_['v'].get('missing'), b_ and b_['v'].get('missing'), a_ and a_['v'].get('stillThere'), b_ and b_['v'].get('stillThere')]
    put(f'B7-T4 {nm} の合否のちがいが計画に書いた所だけ', not bad, {'161': dict(Counter(X.values())), '163': dict(Counter(Y.values())), '合否がちがう': d, '計画にないちがい': bad, **extra})

# ---- B7-T6：CI4 の道具（fix2・memo）
for nm in ('fix2', 'memo'):
    u, v = J(os.path.join(A5, f'{nm}_161.json')), J(os.path.join(A, f'{nm}_163.json'))
    if u and v:
        X, Y = sts(u), sts(v); d = [(k, X.get(k), Y.get(k)) for k in sorted(set(X) | set(Y)) if X.get(k) != Y.get(k)]
        put(f'B7-T6 {nm} の合否が 161 と同じ', not d, {'161': dict(Counter(X.values())), '163': dict(Counter(Y.values())), '合否がちがう': d})
    else: put(f'B7-T6 {nm}', 'UNVERIFIED', {'出力が無い': [n for n, x in ((f'{nm}_161', u), (f'{nm}_163', v)) if not x]})
put('B7-T6 ゲーム全体の回帰試験（HTML は O57zg2 のまま。第3段.2 の S32-T10 をそのまま使う）', 'INFO', {'HTML': 'O57zg2（変えていない）'})

print('まとめ', json.dumps({s: [i for i, x in res if x == s] for s in ('PASS', 'FAIL', 'UNVERIFIED')}, ensure_ascii=False))
