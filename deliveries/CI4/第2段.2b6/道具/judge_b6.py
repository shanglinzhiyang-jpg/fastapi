# CI4 第2段.2b-6 の判定の台本（試験の結果を見る前に書いた）。計画 deliveries/CI4/第2段.2b6/CI4_S2_2b6_PLAN.md §2 の基準をそのまま判定にした。
# python3 -I judge_b6.py <scratchpad>
# 159 の側の出力は第2段.2b-5 の列（out/b2b5/a。同じ道具・同じ引数）を使う（計画 §4）。書いた時刻はファイルの保存の時刻を見ること。
import sys, os, json, re, subprocess, difflib, tempfile, shutil
from collections import Counter
S = sys.argv[1]; A = os.path.join(S, 'out/b2b6/a'); A5 = os.path.join(S, 'out/b2b5/a'); H9, H1 = os.path.join(S, 'headless159'), os.path.join(S, 'headless161')
FIX = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fix_readme_2b6.py')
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

# ---- B6-T1：組み立て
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
m = re.search(r'FIX_2B6_OK (\d+)', p.stdout)
put('B6-T1 ちがうファイルが README.md だけ・README の差は第2段.2b の節の中だけ・直しの道具を 159 の README に当てると 161 の README とバイト単位で同じ',
    diff == ['README.md'] and inSec and bool(m) and rep and oldChanged > 0,
    {'diff': diff, 'section': [at, nx], 'ops': [o[:5] for o in ops], 'oldChanged': oldChanged, 'newChanged': newChanged, 'inSection': inSec, 'fix': p.stdout.strip() + p.stderr.strip(), 'reproduced': rep})

# ---- B6-T2・B6-T3（own6 の 161）
o6 = J(os.path.join(A, 'own6_161.json'))
for cid, d in (('B6-T2', 'README の言葉'), ('B6-T3a', '配球サインの行（白箱）'), ('B6-T3b', '狙い球・進塁打の行'), ('B6-T3c', '指示なしの行')):
    c = chk(o6, cid); put(f'{cid} {d}（headless161）', c['st'] if c else 'UNVERIFIED', c and c['v'])

# ---- B6-T4：非干渉
sh = txt(os.path.join(A, 'same_hl.log')); put('B6-T4 same_hl 161 と 159', 'PASS' if 'SAME-ALL PASS' in sh else ('FAIL' if sh else 'UNVERIFIED'), [l for l in sh.splitlines() if l.startswith('{"lbl"') or 'SAME-ALL' in l][:4])
q9, q1 = os.path.join(A5, 'quick_159.json'), os.path.join(A, 'quick_161.json')
if os.path.exists(q9) and os.path.exists(q1):
    p = subprocess.run(['python3', '-I', S + '/work/ci4e/t22/qcmp22.py', q9, q1], capture_output=True, text=True); o = p.stdout + p.stderr
    open(os.path.join(A, 'qcmp22.txt'), 'w', encoding='utf-8').write(o); n = re.findall(r'ちがう所 (\d+)', o)
    put('B6-T4 ci4_quick の比べ（qcmp22）のちがう所 0', (n[-1] == '0') if n else 'UNVERIFIED', {'ちがう所': n[-1:]})
else: put('B6-T4 ci4_quick', 'UNVERIFIED', {'出力が無い': [x for x in (q9, q1) if not os.path.exists(x)]})

# ---- B6-T5：前の試験の回しなおし（合否がちがってよいのは own5 の B5-T2 だけ。そのときの言葉は R1〜R4 で直した言葉だけ）
OK_MISS = {'両球団の行の合計', '2b-5 で説明を直した'}
for nm in ('own2', 'own3', 'own4', 'own5'):
    u, v = J(os.path.join(A5, f'{nm}_159.json')), J(os.path.join(A, f'{nm}_161.json'))
    if not (u and v): put(f'B6-T5 {nm}', 'UNVERIFIED', {'出力が無い': [n for n, x in ((f'{nm}_159', u), (f'{nm}_161', v)) if not x]}); continue
    X, Y = sts(u), sts(v); d = [(k, X.get(k), Y.get(k)) for k in sorted(set(X) | set(Y)) if X.get(k) != Y.get(k)]
    bad = [x for x in d if not (nm == 'own5' and x[0] == 'B5-T2' and x[1] == 'PASS' and x[2] == 'FAIL')]
    extra = {}
    if nm == 'own5':
        c = chk(v, 'B5-T2'); extra['B5-T2_161'] = c and c['v']
        if c and c['st'] == 'FAIL' and not (set(c['v'].get('missing', [])) <= OK_MISS and c['v'].get('stillThere') == []): bad.append(('B5-T2 の言葉が計画とちがう', c['v']))
        vd = [k for k in ('B5-T3a', 'B5-T3b', 'B5-T3c', 'B5-T3d', 'B5-T3e') if (chk(u, k) or {}).get('v') != (chk(v, k) or {}).get('v')]
        extra['B5-T3 の値がちがう'] = vd
        if vd: bad.append(('B5-T3 の値が 159 と 161 でちがう', vd))
    if nm in ('own3', 'own4'):
        cid = 'I-T6' if nm == 'own3' else 'J-T4'; a_, b_ = chk(u, cid), chk(v, cid); extra[cid] = [a_ and a_['v'].get('missing'), b_ and b_['v'].get('missing'), a_ and a_['v'].get('stillThere'), b_ and b_['v'].get('stillThere')]
    put(f'B6-T5 {nm} の合否のちがいが計画に書いた所だけ', not bad, {'159': dict(Counter(X.values())), '161': dict(Counter(Y.values())), '合否がちがう': d, '計画にないちがい': bad, **extra})

# ---- B6-T6：CI4 の道具（fix2・memo）
for nm in ('fix2', 'memo'):
    u, v = J(os.path.join(A5, f'{nm}_159.json')), J(os.path.join(A, f'{nm}_161.json'))
    if u and v:
        X, Y = sts(u), sts(v); d = [(k, X.get(k), Y.get(k)) for k in sorted(set(X) | set(Y)) if X.get(k) != Y.get(k)]
        put(f'B6-T6 {nm} の合否が 159 と同じ', not d, {'159': dict(Counter(X.values())), '161': dict(Counter(Y.values())), '合否がちがう': d})
    else: put(f'B6-T6 {nm}', 'UNVERIFIED', {'出力が無い': [n for n, x in ((f'{nm}_159', u), (f'{nm}_161', v)) if not x]})
put('B6-T6 ゲーム全体の回帰試験（HTML は O57zg2 のまま。第3段.2 の S32-T10 をそのまま使う）', 'INFO', {'HTML': 'O57zg2（変えていない）'})

print('まとめ', json.dumps({s: [i for i, x in res if x == s] for s in ('PASS', 'FAIL', 'UNVERIFIED')}, ensure_ascii=False))
