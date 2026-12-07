# ct22c1_crs.py：ct22c1.py の H-T4 のコースの読み方だけを直した版（括弧の中の「・」をコースと読んでいた道具の誤り）。基準は変えない。元の道具の判定 FAIL は残す。
# CI4 第2段.2c-1 の写真の検査（計画 CI4_S2_2c1_PLAN.md の H-T4〜H-T10）。書いた時刻はファイルの保存の時刻を見ること。
# 元のデータ：写真の道具（work/ci4f/ci4f_c2shot{2,F,R}.js）が書いた *_txt.json（球跡タブのパネルに描いた文字 L と、塗った四角 R）と、場面の元のデータ（<版>.json の probe）。
# 画素は「描く命令の記録」（K.rect の位置と色。K.box・K.line も K.rect を呼ぶ）で数える。写真の画素の色の距離ではなく、塗った色そのもの（#a5eeee・#f5c956・#8c97b8）で数える。
# python3 -I ct22c1.py <新しい版の写真のフォルダ s/O57ze6> <比べる相手 s/O57ze5>
import json, os, re, sys
NEW, OLD = sys.argv[1], sys.argv[2]
BN, BO = os.path.basename(NEW.rstrip('/')), os.path.basename(OLD.rstrip('/'))
CYAN, YEL, GRAY, WHITE, WARN = '#a5eeee', '#f5c956', '#8c97b8', '#ffffff', '#ffc43d'
def dist(a, b):
    a, b = a.lstrip('#'), b.lstrip('#')
    if len(a) != 6 or len(b) != 6: return 999
    return sum((int(a[i:i+2], 16) - int(b[i:i+2], 16)) ** 2 for i in (0, 2, 4)) ** 0.5
def dhit_ok(root, vp, k):
    f = os.path.join(root, 'dhit_%s_try%d.txt' % (vp, k))
    return os.path.exists(f) and 'HIT' in open(f, encoding='utf-8').read()
def ddir(root, vp):
    for k in (1, 2, 3):
        if dhit_ok(root, vp, k): return os.path.join(root, 'c2shotD_try1' if k == 1 else 'c2shotD_%s_try%d' % (vp, k)), k
    return os.path.join(root, 'c2shotD_try1'), 1
PHOTOS = [(sc, vp, sub) for sub, vps, scs in [('c2shot2', ['390x844', '320x640'], 'ABC'), ('c2shot2_360', ['360x780'], 'ABC'), ('D', ['390x844', '320x640'], 'D'), ('c2shotF', ['390x844', '320x640'], 'FG')] for vp in vps for sc in scs]
def load(root, B, sc, vp, sub):
    if sub == 'D': d, k = ddir(root, vp)
    else: d, k = os.path.join(root, sub), None
    tf = os.path.join(d, '%s_%s_%s_txt.json' % (B, sc, vp)); jf = os.path.join(d, B + '.json')
    if not os.path.exists(tf) or not os.path.exists(jf): return None
    t = json.load(open(tf, encoding='utf-8')); j = json.load(open(jf, encoding='utf-8'))
    run = next((r for r in j['runs'] if r.get('vp') == vp), None); s = run and run['scenes'].get(sc)
    if not s: return None
    return {'t': t, 'probe': s['probe'], 'step': s['step'], 'dir': d, 'try': k}
def rows_area(t):
    low = next((l for l in t['L'] if l[0] == '低め'), None); return low[2] if low else 247
def first_row_y(t):
    lo = rows_area(t); ys = [l[2] for l in t['L'] if l[1] in (10, 30) and l[2] > lo + 10]
    return min(ys) if ys else None
def left_right_bottom(t, fy):
    lo = rows_area(t); L = [l for l in t['L'] if l[2] < fy]
    left = max([l[2] + l[3] for l in L if l[1] < 195 and l[5] != 'right' or (l[5] == 'right' and l[1] <= 190)] or [0])
    right = max([l[2] + l[3] for l in L if l[1] >= 195 and not (l[5] == 'right' and l[1] <= 190)] or [0])
    return left, right
def joined(t, start_pred):
    L = t['L']
    for i, l in enumerate(L):
        if start_pred(l):
            s = l[0]; k = i + 1
            while k < len(L) and L[k][1] == l[1] and L[k][0].startswith('　') and abs(L[k][2] - L[k - 1][2] - (L[k - 1][3] + 5)) <= 1: s += L[k][0]; k += 1
            return s, i, k
    return None, None, None
def zone_geom(t):
    W = [r for r in t.get('R', []) if r[4] == WHITE and r[3] == 1 and r[2] > 100]
    V = [r for r in t.get('R', []) if r[4] == WHITE and r[2] == 1 and r[3] > 100]
    if not W or not V: return None
    o = min(W, key=lambda r: (r[1], r[0])); v = max(V, key=lambda r: r[3])
    zx, zy, zw, zh = o[0] + 1, o[1] + 1, o[2] - 2, v[3] - 2
    return zx, zy, zw, zh, 24
def cell(g, z):
    zx, zy, zw, zh, r = g
    if z < 9: c = [zx + (z % 3) * zw / 3, zy + (z // 3) * zh / 3, zw / 3, zh / 3]
    elif z == 9: c = [zx, zy - r, zw, r]
    elif z == 10: c = [zx, zy + zh, zw, r]
    elif z == 11: c = [zx - r, zy, r, zh]
    else: c = [zx + zw, zy, r, zh]
    return [int(v + 0.5) if v >= 0 else -int(-v + 0.5) for v in c]   # Math.round と同じ（正の数）
def inter(a, b):   # [x,y,w,h] どうしが重なるか
    return a[0] < b[0] + b[2] and b[0] < a[0] + a[2] and a[1] < b[1] + b[3] and b[1] < a[1] + a[3]
def numbox(l):
    x, y, sz, w, al = l[1], l[2], l[3], l[4], l[5]
    x0 = x - w / 2 if al == 'center' else (x - w if al == 'right' else x)
    return [x0, y, w, sz]
def agreed_z(p):
    if p.get('path') == 'lead' and p.get('lead'): return (p['lead'].get('agreed') or {}).get('z'), (p['lead'].get('initial') or {}).get('z')
    if p.get('path') == 'hist' and p.get('hist'): return (p['hist'].get('agreed') or {}).get('z'), (p['hist'].get('call') or {}).get('z')
    return None, None
OUT = []; RES = {k: [] for k in ['H-T4', 'H-T5', 'H-T6', 'H-T7', 'H-T8', 'H-T9', 'H-T10']}
def put(k, ok, msg): RES[k].append(ok); OUT.append('%s %s %s' % (k, 'ok' if ok else ('NG' if ok is False else '—'), msg))
PREP = tuple('にをはがのでとへも')
for sc, vp, sub in PHOTOS:
    a = load(NEW, BN, sc, vp, sub); b = load(OLD, BO, sc, vp, sub); tag = '%s %s' % (sc, vp)
    OUT.append('== %s（%s step %s%s ／ %s step %s）' % (tag, BN, a and a['step'], (' D の回 %s' % a['try']) if a and a['try'] else '', BO, b and b['step']))
    if not a: put('H-T4', False, tag + ' 新しい版の写真が無い'); continue
    t, p = a['t'], a['probe']; L = t['L']; R = t.get('R', [])
    if b and b['step'] != a['step']: OUT.append('  注：場面の球の番号がちがう（%s と %s）' % (a['step'], b['step']))
    lo = rows_area(t); fy = first_row_y(t)
    # H-T4 行の印
    leg = [l[0] for l in L if l[0].startswith(('＝最初のサイン', '＝合意', '＝要求'))]
    ci4 = any(l[0].startswith('最初のサイン') for l in L)
    fl = next((l for l in L if l[1] == 30 and (l[0].startswith('最初のサイン') if ci4 else re.match('^(次球|直近)の要求', l[0]))), None)
    al = next((l for l in L if l[1] == 30 and re.match('^((次球|直近)の合意|合意[　 ])', l[0])), None)
    def icon(l, col):
        if not l: return 0
        return sum(1 for r in R if r[4] == col and 10 <= r[0] <= 26 and l[2] - 2 <= r[1] <= l[2] + 18)
    yi, ci = icon(fl, YEL), icon(al, CYAN)
    acol = al[6] if al else None
    aj, _, _ = joined(t, lambda l: l is al)
    same_note = '（図では最初のサインと同じ所）' if ci4 else '（図では要求と同じ所）'
    fj, _, _ = joined(t, lambda l: l is fl)
    crs = lambda s: (re.search('・([^　 （]+)', re.sub('（[^）]*）', '', s or '')) or [None, None])[1]   # 訂正版：行の頭の「（手動・作戦）」などの括弧の中の・を読まない
    same_course = crs(aj) is not None and crs(aj) == crs(fj)
    has_note = bool(aj and same_note in aj)
    ok4 = not leg and fl is not None and al is not None and yi > 0 and ci > 0 and acol == CYAN and dist(acol or '', '#f5c956') > 40 and has_note == same_course
    put('H-T4', ok4, '%s 凡例の行 %s・最初の行 %s（黄色の四角 %d）・合意の行 %s（水色の四角 %d・字の色 %s）・コース %s／%s・「同じ所」%s' % (tag, leg or 'なし', fl and fl[0][:12], yi, al and al[0][:12], ci, acol, crs(fj), crs(aj), '有' if has_note else '無'))
    # H-T5 合意の枠と数字
    g = zone_geom(t); az, iz = agreed_z(p)
    zr = [r for r in R if r[4] in (CYAN, YEL) and r[1] < lo + 4]   # 図の中の印（行の頭の印は図の下）
    nums = [l for l in L if l[3] == 12 and re.match(r'^(\.\d{3}|\d{3}|---|-)$', l[0]) and l[2] < lo]
    if g is None or az is None: put('H-T5', False, '%s ゾーンの枠か合意の区画が分からない（%s %s）' % (tag, g, az))
    else:
        c = cell(g, az); cy = [r for r in zr if r[4] == CYAN]
        bx = [min(r[0] for r in cy), min(r[1] for r in cy), max(r[0] + r[2] for r in cy), max(r[1] + r[3] for r in cy)] if cy else None
        inside = bool(bx) and bx[0] >= c[0] and bx[1] >= c[1] and bx[2] <= c[0] + c[2] and bx[3] <= c[1] + c[3]
        anum = [l for l in nums if c[0] <= (numbox(l)[0] + numbox(l)[2] / 2) <= c[0] + c[2] and c[1] <= (numbox(l)[1] + numbox(l)[3] / 2) <= c[1] + c[3]]
        hitA = [(l[0], r) for l in anum for r in zr if inter(numbox(l), r[:4])]
        hitAll = [(l[0], r[4]) for l in nums for r in zr if inter(numbox(l), r[:4])]
        ok5 = inside and len(anum) == 1 and not hitA
        put('H-T5', ok5, '%s 合意 z=%s 区画 %s・水色の枠 %s（中 %s）・区画の数字 %s・重なり %d（ほかの区画もふくめた重なり %d %s）・最初のサイン z=%s' % (tag, az, c, bx, inside, [l[0] for l in anum], len(hitA), len(hitAll), hitAll[:3], iz))
    # H-T6 代案の行
    alt = next((i for i, l in enumerate(L) if l[0].startswith('投手の代案')), None)
    t2 = next((l[6] for l in L if re.match('^(いま　|直前　)?投手 ', l[0])), None)
    if alt is None: put('H-T6', None, '%s 代案の行なし' % tag)
    else:
        l = L[alt]; nx = L[alt + 1] if alt + 1 < len(L) else None; lh = nx[2] - l[2] if nx else None
        v = l[0].split('　', 1)[1] if '　' in l[0] else ''
        grey = re.match('^(なし|—)', v) is not None
        ok6 = l[3] == 18 and lh == 23 and ((l[6] == t2) if grey else True)
        put('H-T6', ok6, '%s 「%s」大きさ %s・次の行まで %s・色 %s（P.t2 %s・灰色にする値 %s）' % (tag, l[0][:20], l[3], lh, l[6], t2, grey))
    # H-T7 球の順の凡例
    npitch = sum(1 for l in L if l[3] == 12 and re.match(r'^\d+$', l[0]) and l[1] >= 195 and l[2] < lo)
    leg7 = next((l for l in L if l[0] == '＝投げた順'), None)
    samp = [r for r in R if r[4] == GRAY and leg7 and leg7[2] <= r[1] <= leg7[2] + 16 and r[0] < leg7[1]]
    dotted = bool(samp) and all(r[2] == 1 and r[3] == 1 for r in samp) and len(set(r[1] for r in samp)) == 1 and all(x2 - x1 == 2 for x1, x2 in zip(sorted(r[0] for r in samp), sorted(r[0] for r in samp)[1:]))
    zdots = [r for r in R if r[4] == GRAY and r[1] < lo]
    ok7 = (leg7 is not None and dotted and (not zdots or all(r[2] == 1 and r[3] == 1 for r in zdots))) if npitch >= 2 else (leg7 is None)
    put('H-T7', ok7, '%s 球の数 %d・「＝投げた順」%s・見本の点 %d（1 ドットの点線 %s）・図の点線の点 %d' % (tag, npitch, '有' if leg7 else '無', len(samp), dotted, len(zdots)))
    # H-T8 打者の向き（場面 C・G）と注の折り返し
    if sc in 'CG':
        pj, _, _ = joined(t, lambda l: l[0].startswith('前の打席：'))
        m = re.match('^前の打席：(.+?)への最後の球　?（内外は(.+?)から見て）$', pj or '')
        put('H-T8', bool(m and m.group(1) == m.group(2)), '%s 「%s」' % (tag, pj))
    notes = [l for l in L if l[1] == 12 and l[6] == WARN and lo < l[2] < (fy or 9999)]
    badn = [l[0] for l in notes if l[0].startswith(PREP) or '…' in l[0]]
    if notes: put('H-T8', not badn, '%s 注の行 %s・助詞で始まる・「…」 %s' % (tag, [l[0] for l in notes], badn or 'なし'))
    # H-T9 リードの型・項目名
    li = next((i for i, l in enumerate(L) if l[0].startswith('リードの型')), None)
    if li is None: put('H-T9', None, '%s リードの型の行なし' % tag)
    else:
        l, nx = L[li], L[li + 1] if li + 1 < len(L) else None
        ok9a = '／' not in l[0] and '打席' not in l[0] and bool(nx and re.match('^打席　.+の第\\d+打席$', nx[0]))
        put('H-T9', ok9a, '%s (a)(b) 「%s」→「%s」' % (tag, l[0], nx and nx[0]))
    bj, _, _ = joined(t, lambda l: re.match('^(いま　|直前　)?投手 ', l[0]) is not None)
    mN = re.match('^(いま　|直前　)?投手 (.+?) × 捕手 (.+?)　球数(\\d+)　カウント(\\d+)－(\\d+)$', bj or '')
    ob = None
    if b:
        ob = next((l[0] for l in b['t']['L'] if re.match('^(いま　|直前　)?.+ × .+　\\d+球　\\d+－\\d+$', l[0])), None)
    mO = re.match('^(いま　|直前　)?(.+?) × (.+?)　(\\d+)球　(\\d+)－(\\d+)$', ob or '')
    ok9c = bool(mN and mO and mN.groups() == mO.groups())
    put('H-T9', ok9c, '%s (c) 新「%s」／前「%s」' % (tag, bj, ob))
    pc = p.get('pcInfo') or {}
    put('H-T9', pc.get('rowFpc') is not None and pc.get('rowFpc') == pc.get('vsTabPc'), '%s (d) 行の球数 F.pc %s・対戦タブの球数（V.cur.pc＋V.cnt.n）%s（%s）' % (tag, pc.get('rowFpc'), pc.get('vsTabPc'), pc))
    # H-T10 配球の段の位置
    if b:
        ofy = first_row_y(b['t']); lb, rb = left_right_bottom(b['t'], ofy or 9999)
        need = 20 if lb > rb else 0
        ok10 = fy is not None and ofy is not None and (ofy - fy) >= need
        put('H-T10', ok10, '%s 最初の行の y：%s %s → %s %s（上へ %s。前の左の列の下 %s・右の列の下 %s → 要る %s 以上）' % (tag, BO, ofy, BN, fy, (ofy - fy) if fy is not None and ofy is not None else None, lb, rb, need))
    else: put('H-T10', False, '%s 比べる相手の写真が無い' % tag)
print('\n'.join(OUT)); print()
for k, v in RES.items():
    n = [x for x in v if x is not None]
    print('%s %s（ok %d・NG %d・対象外 %d）' % (k, 'PASS' if n and all(n) else 'FAIL', sum(1 for x in n if x), sum(1 for x in n if not x), len(v) - len(n)))
