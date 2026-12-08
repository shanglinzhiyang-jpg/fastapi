# CI4 第2段.2a E-T4〜E-T7：球跡タブの写真の道具が書き出した文字（*_txt.json：{W, L:[[文字, x, y, 大きさ, 幅]…]}）で調べる。
#   計画 work/ci4e/CI4_S2_2_PLAN.md（基準は試験の前に書いた。E-T5 の名前の訂正も試験の前）。読むだけ。
# 使い方：python3 -I ct22.py --new <O57ze2 の写真のフォルダ…> --old <O57zd4 の写真のフォルダ…>
import json, sys, glob, os, re
args = sys.argv[1:]; NEW, OLD = [], []; cur = None
for a in args:
    if a in ('--new', '--old'): cur = NEW if a == '--new' else OLD
    else: cur.append(a)
TERMS = ['最初のサイン', '投手の代案', '投手の第1希望', '捕手リードAI', '判断根拠']
AGREED = ('次球の合意', '直近の合意', '合意')

def load(d):
    out = []
    for f in sorted(glob.glob(os.path.join(d, '*_txt.json'))):
        m = re.match(r'(.+?)_([A-Z])_(\d+x\d+)_txt\.json$', os.path.basename(f))
        if not m: continue
        ver, sc, vp = m.groups(); t = json.load(open(f, encoding='utf-8'))
        batter = None; sj = os.path.join(d, ver + '.json')
        if os.path.exists(sj):
            for r in json.load(open(sj, encoding='utf-8')).get('runs', []):
                if r.get('vp') == vp and sc in r.get('scenes', {}): batter = (r['scenes'][sc].get('probe') or {}).get('batter')
        out.append(dict(f=f, key=sc + '_' + vp, ver=ver, L=t['L'], batter=batter))
    return out

def rows10(L): return [l for l in sorted(L, key=lambda l: l[2]) if l[1] == 10]

def value_after(rows, i, label_pred):
    t = rows[i][0]
    if '　' in t:
        return t.split('　', 1)[1]
    if i + 1 < len(rows): return rows[i + 1][0].lstrip('　')
    return ''

def course(v):
    v = v.split('　首振り')[0].split('　')[0]
    return v.split('・')[-1].strip() if '・' in v else None

def splits(L):
    R = rows10(L); n = 0; ex = []
    for a, b in zip(R, R[1:]):
        s1, s2 = a[0], b[0].lstrip('　')
        for tm in TERMS:
            for k in range(1, len(tm)):
                if s1.endswith(tm[:k]) and s2.startswith(tm[k:]): n += 1; ex.append(s1[-8:] + '／' + s2[:8])
    return n, ex

new = [x for d in NEW for x in load(d)]; old = [x for d in OLD for x in load(d)]
print('写真（新）', len(new), '（元）', len(old))
# ---- E-T4 ----
e4 = []; e4bad = 0; e4n = 0
for x in new:
    R = rows10(x['L']); texts = [l[0] for l in x['L']]
    fi = next((i for i, l in enumerate(R) if l[0].startswith('最初のサイン（')), None)
    ai = next((i for i, l in enumerate(R) if any(l[0] == p or l[0].startswith(p + '　') for p in AGREED)), None)
    lg1 = '＝最初のサイン' in texts; lg2 = [t for t in texts if t in ('＝合意', '＝合意（同じ所）')]
    ell = [t for t in texts if t.startswith('＝') and '…' in t]
    if fi is None:
        e4.append((x['key'], '行「最初のサイン（…）」なし', '凡例あり' if (lg1 or lg2) else '凡例なし')); continue
    e4n += 1
    c1 = course(value_after(R, fi, None)); c2 = course(value_after(R, ai, None)) if ai is not None else None
    same = c1 is not None and c1 == c2; want = '＝合意（同じ所）' if same else '＝合意'
    ok = lg1 and len(lg2) == 1 and lg2[0] == want and not ell and c1 is not None and c2 is not None
    e4bad += 0 if ok else 1
    e4.append((x['key'], '最初のサイン', c1, '合意', c2, '凡例', lg1, lg2, '合格' if ok else '不合格'))
print('\n== E-T4 十字の凡例 ==')
for r in e4: print(' ', *r)
print('E-T4', 'PASS' if e4n > 0 and e4bad == 0 else ('未確認（行のある写真なし）' if e4n == 0 else 'FAIL'), '対象', e4n, '不合格', e4bad)
# ---- E-T5 ----
print('\n== E-T5 ※の注 ==')
e5n = 0; e5bad = 0
for x in new:
    L = sorted(x['L'], key=lambda l: l[2]); top = next((l for l in L if l[0].startswith('※点＝')), None)
    if not top: continue
    e5n += 1; end = next((l[2] for l in L if l[0] == '赤＝得意'), 10 ** 9)
    note = [l for l in L if l[1] == 12 and top[2] <= l[2] < end]; j = ''.join(l[0] for l in note)
    nm = (x['batter'] or '').split(' ')[0]; after = j.split('いまの打者', 1)[1] if 'いまの打者' in j else ''
    ok = '※色・内外は、' in j and 'いまの打者' in j and bool(nm) and nm in after and not any('…' in l[0] for l in note)
    e5bad += 0 if ok else 1
    print(' ', x['key'], [l[0] for l in note], '今の打者（probe）', x['batter'], '合格' if ok else '不合格')
print('E-T5', 'PASS' if e5n > 0 and e5bad == 0 else ('未確認（※点＝ のある写真なし）' if e5n == 0 else 'FAIL'), '対象', e5n, '不合格', e5bad)
# ---- E-T6 ----
print('\n== E-T6 守る言葉の途中の折り返し ==')
tn = 0
for x in new:
    n, ex = splits(x['L']); tn += n
    if n: print('  新', x['key'], n, ex)
to = 0
for x in old:
    n, ex = splits(x['L']); to += n
    if n: print('  元', x['key'], n, ex)
print('E-T6', 'PASS' if tn == 0 and new else 'FAIL', '新（O57ze2）', tn, '／比べる用：元（O57zd4）', to, '写真', len(new), len(old))
# ---- E-T7 ----
print('\n== E-T7 リードの型の見出し ==')
ST_OLD = re.compile(r'^\S+型　')
NB = {x['key']: x for x in new}; e7n = 0; e7bad = 0
for x in old:
    if not any(ST_OLD.match(l[0]) and re.search(r'の第\d+打席', l[0]) for l in rows10(x['L'])): continue
    e7n += 1; y = NB.get(x['key'])
    ok = bool(y) and any(l[0].startswith('リードの型　') and '型（' in l[0] for l in rows10(y['L']))
    e7bad += 0 if ok else 1
    print(' ', x['key'], '新の行', [l[0] for l in rows10(y['L']) if l[0].startswith('リードの型')] if y else '写真なし', '合格' if ok else '不合格')
gen = [(x['key'], l[0]) for x in new for l in rows10(x['L']) if ST_OLD.match(l[0]) and not l[0].startswith('リードの型')]
print('  （あわせて）新の写真で見出しの無い型の行', len(gen), gen[:5])
print('E-T7', 'PASS' if e7n > 0 and e7bad == 0 else ('未確認' if e7n == 0 else 'FAIL'), '対象', e7n, '不合格', e7bad)
