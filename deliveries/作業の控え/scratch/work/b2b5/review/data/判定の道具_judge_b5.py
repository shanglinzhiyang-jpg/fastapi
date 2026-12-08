# CI4 第2段.2b-5 の判定の台本（試験の結果を見る前に書いた）。計画 deliveries/CI4/第2段.2b5/CI4_S2_2b5_PLAN.md §2 の基準をそのまま判定にした。
# python3 -I judge_b5.py <scratchpad>
# 書いた時刻はファイルの保存の時刻を見ること。
import sys, os, json, re, subprocess, difflib, tempfile, shutil
from collections import Counter
S = sys.argv[1]; D = os.path.join(S, 'out/b2b5'); A = os.path.join(D, 'a'); H8, H9 = os.path.join(S, 'headless158'), os.path.join(S, 'headless159')
FIX = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fix_readme_2b5.py')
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

# ---- B5-T1：組み立て
def files(root):
    out = {}
    for dp, dn, fn in os.walk(root):
        for f in fn: p = os.path.join(dp, f); out[os.path.relpath(p, root)] = open(p, 'rb').read()
    return out
F8, F9 = files(H8), files(H9)
diff = sorted(k for k in set(F8) | set(F9) if F8.get(k) != F9.get(k))
r8, r9 = F8.get('README.md', b'').decode('utf-8'), F9.get('README.md', b'').decode('utf-8')
L8, L9 = r8.splitlines(), r9.splitlines()
at = next((i for i, l in enumerate(L8) if l.startswith('## CI4 第2段.2b：')), None); nx = next((i for i in range((at or 0) + 1, len(L8)) if L8[i].startswith('## ')), len(L8)) if at is not None else None
ops = [o for o in difflib.SequenceMatcher(a=L8, b=L9, autojunk=False).get_opcodes() if o[0] != 'equal']
oldChanged = sum(o[2] - o[1] for o in ops); newChanged = sum(o[4] - o[3] for o in ops)
inSec = at is not None and all(at <= o[1] and o[2] <= nx for o in ops)
tmp = tempfile.mkdtemp(); shutil.copy(os.path.join(H8, 'README.md'), os.path.join(tmp, 'README.md'))
p = subprocess.run(['python3', '-I', FIX, os.path.join(tmp, 'README.md')], capture_output=True, text=True); rep = open(os.path.join(tmp, 'README.md'), 'rb').read() == F9.get('README.md'); shutil.rmtree(tmp)
put('B5-T1 ちがうファイルが README.md だけ・README の差は第2段.2b の節の中の 5 行・直しの道具を 158 の README に当てると 159 の README とバイト単位で同じ',
    diff == ['README.md'] and inSec and oldChanged == 5 and newChanged == 5 and 'FIX_2B5_OK 5' in p.stdout and rep,
    {'diff': diff, 'section': [at, nx], 'ops': [o[:5] for o in ops], 'oldChanged': oldChanged, 'newChanged': newChanged, 'inSection': inSec, 'fix': p.stdout.strip() + p.stderr.strip(), 'reproduced': rep})

# ---- B5-T2・B5-T3（own5 の 159）
o9, o8 = J(os.path.join(A, 'own5_159.json')), J(os.path.join(A, 'own5_158.json'))
for cid, d in (('B5-T2', 'README の言葉'), ('B5-T3a', 'ウエストの行'), ('B5-T3b', '配球の方針の行'), ('B5-T3c', '敬遠の命令の行'), ('B5-T3d', '指示なしの行')):
    c = chk(o9, cid); put(f'{cid} {d}（headless159）', c['st'] if c else 'UNVERIFIED', c and c['v'])
c = chk(o9, 'B5-T3e'); put('B5-T3e 相手のバント・スクイズの行（数だけ）', 'INFO', c and c['v'])

# ---- B5-T4：非干渉
sh = txt(os.path.join(A, 'same_hl.log')); put('B5-T4 same_hl 159 と 158', 'PASS' if 'SAME-ALL PASS' in sh else ('FAIL' if sh else 'UNVERIFIED'), [l for l in sh.splitlines() if l.startswith('{"lbl"') or 'SAME-ALL' in l][:4])
q8, q9 = os.path.join(A, 'quick_158.json'), os.path.join(A, 'quick_159.json')
if os.path.exists(q8) and os.path.exists(q9):
    p = subprocess.run(['python3', '-I', S + '/work/ci4e/t22/qcmp22.py', q8, q9], capture_output=True, text=True); o = p.stdout + p.stderr
    open(os.path.join(A, 'qcmp22.txt'), 'w', encoding='utf-8').write(o); n = re.findall(r'ちがう所 (\d+)', o)
    put('B5-T4 ci4_quick の比べ（qcmp22）のちがう所 0', (n[-1] == '0') if n else 'UNVERIFIED', {'ちがう所': n[-1:]})
else: put('B5-T4 ci4_quick', 'UNVERIFIED', {'出力が無い': [x for x in (q8, q9) if not os.path.exists(x)]})

# ---- B5-T5：前の試験の回しなおし（合否がちがってよいのは計画に書いた所だけ）
EXP = {('own4', 'J-T4'): ('PASS', 'FAIL'), ('own5', 'B5-T2'): ('FAIL', 'PASS')}   # (158, 159)
allD, okB5 = [], True
for nm in ('own2', 'own3', 'own4', 'own5'):
    u, v = J(os.path.join(A, f'{nm}_158.json')), J(os.path.join(A, f'{nm}_159.json'))
    if not (u and v): put(f'B5-T5 {nm}', 'UNVERIFIED', {'出力が無い': [n for n, x in ((f'{nm}_158', u), (f'{nm}_159', v)) if not x]}); okB5 = False; continue
    X, Y = sts(u), sts(v); d = [(k, X.get(k), Y.get(k)) for k in sorted(set(X) | set(Y)) if X.get(k) != Y.get(k)]
    bad = [x for x in d if EXP.get((nm, x[0])) != (x[1], x[2])]; miss = [k for (n_, k), e in EXP.items() if n_ == nm and (X.get(k), Y.get(k)) != e]
    allD += [(nm,) + x for x in d]
    extra = {}
    if nm == 'own4':
        c = chk(v, 'J-T4'); extra['J-T4_159'] = c and c['v']; okw = bool(c) and sorted(c['v'].get('missing', [])) == sorted(['先に NO_GAME・NOT_MY_TEAM が返ることがある', '数の型']) and c['v'].get('stillThere') == []
        if not okw: bad.append(('J-T4 の足りない言葉が計画とちがう', c and c['v']))
    if nm == 'own3':
        c8_, c9_ = chk(u, 'I-T6'), chk(v, 'I-T6'); extra['I-T6'] = [c8_ and c8_['v'].get('missing'), c9_ and c9_['v'].get('missing')]
        if not (c8_ and c9_ and c8_['v'].get('missing') == ['`v`（答えの形の版）'] == c9_['v'].get('missing') and c8_['v'].get('stillThere') == [] == c9_['v'].get('stillThere')): bad.append(('I-T6 の言葉が計画とちがう', extra['I-T6']))
    if nm == 'own5':
        vd = [k for k in ('B5-T3a', 'B5-T3b', 'B5-T3c', 'B5-T3d', 'B5-T3e') if (chk(u, k) or {}).get('v') != (chk(v, k) or {}).get('v')]
        extra['B5-T3 の値がちがう'] = vd
        if vd: bad.append(('B5-T3 の値が 158 と 159 でちがう', vd))
    put(f'B5-T5 {nm} の合否のちがいが計画に書いた所だけ', not bad and not miss, {'158': dict(Counter(X.values())), '159': dict(Counter(Y.values())), '合否がちがう': d, '計画にないちがい': bad, '計画のちがいが出ない': miss, **extra})

# ---- B5-T6：CI4 の道具（fix2・memo）。158 の側は本体A-5 の列の出力
for nm in ('fix2', 'memo'):
    u, v = J(os.path.join(S, f'out/ci4a5/a/{nm}_158.json')), J(os.path.join(A, f'{nm}_159.json'))
    if u and v:
        X, Y = sts(u), sts(v); d = [(k, X.get(k), Y.get(k)) for k in sorted(set(X) | set(Y)) if X.get(k) != Y.get(k)]
        put(f'B5-T6 {nm} の合否が 158 と同じ', not d, {'158': dict(Counter(X.values())), '159': dict(Counter(Y.values())), '合否がちがう': d})
    else: put(f'B5-T6 {nm}', 'UNVERIFIED', {'出力が無い': [n for n, x in ((f'{nm}_158', u), (f'{nm}_159', v)) if not x]})
put('B5-T6 ゲーム全体の回帰試験（HTML は O57zg2 のまま。第3段.2 の S32-T10 をそのまま使う）', 'INFO', {'HTML': 'O57zg2（変えていない）'})

print('まとめ', json.dumps({s: [i for i, x in res if x == s] for s in ('PASS', 'FAIL', 'UNVERIFIED')}, ensure_ascii=False))
