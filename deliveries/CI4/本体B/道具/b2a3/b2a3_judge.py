#!/usr/bin/env python3
# CI4 本体B-2a-3 判定の台本。基準は計画 deliveries/CI4/本体B/CI4_BODY_B2a3_PLAN.md §2（組み立ての前に書いた）をそのまま写す。基準を試験のあとで変えない。
# B-2a-2 の台本（道具/b2a2/b2a2_judge.py。T10 の文の直し・T14 の消えた項目の直しのあとの版）を写して、計画 §2 のとおりに足した・直した：
#  ・T1：モジュールの差は zzci4g・zzci4v・zzci4b。ヘッドレスの差は engine.js・README.md だけ。包む関数の一覧が土台（O57zg9）と同じ。
#  ・T2：same_hl を headless168 と headless165 の両方とくらべる。版の印は ci4g-strict-3。
#  ・T3：計画の数の基準を書きなおした（審査 B2A2-T15 の指摘1）。列の試合の flags がすべて c3（1035 が動く）なら n＞0・planN＝n・planRouteN＞0・guard.cont＝n、
#        すべて duelOff か c2（動かない）なら n＞0 かつ guard.elig・guard.cont・planN・planRouteN がすべて 0。flags が混ざっていたら未確認。中央 0 の基準は B-2a-2 と同じ。
#  ・T5：中央でない配球サイン・ピッチアウトの判断の計画の中央 0（数えた計画が 0 より大きい）、中央の配球サイン・中央でない配球サイン・ピッチアウトがそれぞれ 50 球以上。
#  ・T11：設定の窓の足した行の説明に1文字だけの行が無い（4つの幅）・分析の表の (a)(b)(c) の文が出る写真。
#  ・T14：r130 を r129 と r126 の両方とくらべる（消えた項目は未確認）。
#  ・T16：strict の自動の guard.cont＝自動の planN、中央でない配球サインの判断の分岐の中央 0。
#  ・T17 (c)：作りなおしのあとの集計の全部の欄が頭の集計と同じ・games が同じ・4回の表まで進めた自動の数が頭より大きい（rebuilt は INFO）。
#  ・T19（比較モデルの候補）を足した。U は合格 18 以上。
# python3 -I b2a3_judge.py <出力のフォルダ>  → 各試験の PASS／FAIL／UNVERIFIED と理由。書いた時刻はファイルの保存の時刻を見ること。
import json, os, sys, re
D = sys.argv[1]
R = []
def put(tid, st, why, info=None): R.append({'id': tid, 'st': st, 'why': why, 'info': info})
def J(n):
    p = os.path.join(D, n)
    if not os.path.exists(p): return None
    with open(p, encoding='utf-8') as f: return json.load(f)
def T(n):
    p = os.path.join(D, n)
    if not os.path.exists(p): return None
    with open(p, encoding='utf-8', errors='replace') as f: return f.read()
def miss(tid, names): put(tid, 'UNVERIFIED', '入力が無い：' + '・'.join(names))
AUTO0 = ['reqCenter', 'agrCenter', 'altCenter', 'pitcherTopCenter', 'auditReqCenter', 'auditBestCenter']
VER = 'ci4g-strict-3'

# ---- T1 組み立て ----
b, w1 = J('t1_build.json'), J('t1_wrap.json')
if b is None or w1 is None: miss('T1', [n for n, x in [('t1_build.json', b), ('t1_wrap.json', w1)] if x is None])
else:
    bad = []
    if b.get('rbcExit') != 0: bad.append('rbc の exit が 0 でない')
    if b.get('refusedOrWarning', 1) != 0: bad.append('refused／WARNING がある')
    g, gb = b.get('guards') or {}, b.get('guardsBase') or {}
    if g.get('outside_factory_identical') is not True: bad.append('outside_factory_identical が真でない')
    if g.get('final1035_only_det_pow_rewrites') is not True: bad.append('final1035_only_det_pow_rewrites が真でない')
    if not g.get('final1035_sha256') or g.get('final1035_sha256') != gb.get('final1035_sha256'): bad.append('凍結区間の sha256（manifest）が土台とちがう')
    if b.get('base') != 'O57zg9': bad.append(f'土台が O57zg9 でない：{b.get("base")}')
    if sorted(b.get('moduleDiff', [])) != sorted(['tm_O53_99_zzci4b.js', 'tm_O53_99_zzci4g.js', 'tm_O53_99_zzci4v.js']): bad.append('モジュールの差が zzci4b・zzci4g・zzci4v でない：' + str(b.get('moduleDiff')))
    if sorted(b.get('headlessDiff', [])) != sorted(['engine.js', 'README.md']): bad.append('ヘッドレスの差が engine.js・README.md だけでない：' + str(b.get('headlessDiff')))
    allowed = {'leadOptions', 'duelPitchRank', 'finalForecast', 'finalEligible', 'leadDecision', 'leadCommit', 'bp4TxSnap', 'bp4TxRestore', 'gOptMenu', 'AIUI_VIEW.analysis'}
    w = set(b.get('wrapped', []))
    if not w <= allowed: bad.append('足した行で包む関数が一覧の外：' + str(sorted(w - allowed)))
    if w1.get('same') is not True or not w1.get('wrapNew') or w1.get('wrapNew') != w1.get('wrapBase'): bad.append('包む関数の全部の一覧が土台とちがう、または空：' + str(sorted(set(w1.get('wrapNew') or []) ^ set(w1.get('wrapBase') or []))))
    if b.get('rngGrep', 1) != 0: bad.append('ガードのモジュールに乱数の関数の呼び出しがある：' + str(b.get('rngGrep')))
    put('T1', 'FAIL' if bad else 'PASS', '；'.join(bad) or 'exit 0・refused／WARNING 0・ガード（外の同一・1035 は決まった書きかえだけ・sha256 が土台と同じ）・差が zzci4b・zzci4g・zzci4v／engine.js・README.md だけ・包む関数の一覧が土台と同じ・乱数 0',
        {'wrappedAdded': sorted(w), 'wrapAll': w1.get('wrapNew')})

# ---- T2 legacy が変わらない ----
s1, s1b, s2, s3 = T('t2_same_hl.log'), T('t2_same_hl165.log'), J('t2_state.json'), T('t2_shadow.log')
if s1 is None or s1b is None or s2 is None or s3 is None: miss('T2', [n for n, x in [('t2_same_hl.log', s1), ('t2_same_hl165.log', s1b), ('t2_state.json', s2), ('t2_shadow.log', s3)] if x is None])
else:
    bad = []
    if 'SAME-ALL PASS' not in s1: bad.append('same_hl（headless168）が SAME-ALL PASS でない')
    if 'SAME-ALL PASS' not in s1b: bad.append('same_hl（headless165）が SAME-ALL PASS でない')
    if s2.get('same') is not True: bad.append('state_hash（描く・描かない）が土台とちがう：' + json.dumps(s2.get('diff'), ensure_ascii=False)[:300])
    m = re.search(r'IDENT_LG_CMP (\{.*\})', s3)
    if not m or json.loads(m.group(1)).get('same') is not True: bad.append('shadow の 200 場面の評価のハッシュが土台とちがう')
    put('T2', 'FAIL' if bad else 'PASS', '；'.join(bad) or 'same_hl（168・165）・state_hash・shadow の評価が土台と同じ')

# ---- T3・T13 strict で自動の中央 0 ----
def gsel(o, sel):
    g = (o.get('last') or {}).get('guard') or {}
    return g.get(sel)
def lane_kind(G):
    f = G.get('flags') or {}
    ks = [k for k, v in f.items() if v]
    if not ks: return None
    on = [k for k in ks if re.fullmatch(r'b[23]p[23]c3', k)]; off = [k for k in ks if k == 'duelOff' or re.fullmatch(r'b[23]p[23]c2', k)]
    return 'on' if len(on) == len(ks) else 'off' if len(off) == len(ks) else 'mixed'
def plan_check(A, name, bad, kind=None, unv=None):
    # 計画 §2 T3（書きなおし）：中央 0 の基準はどの列も同じ。計画の数は 1035 が動く列と動かない列で分け、どちらも「何かを数えたこと」を求める
    if A.get('planEndCenter') != 0: bad.append(f'{name}：計画の終わりの球が中央 {A.get("planEndCenter")}')
    if A.get('planRouteCenter') != 0: bad.append(f'{name}：計画の分岐の候補が中央 {A.get("planRouteCenter")}')
    g = A.get('guard') or {}
    if kind == 'on':
        if not A.get('n') or A.get('planN') != A.get('n'): bad.append(f'{name}（1035 が動く列）：planN {A.get("planN")} が自動の判断 n {A.get("n")} と同じでない、または 0')
        if not A.get('planRouteN'): bad.append(f'{name}（1035 が動く列）：計画の分岐の候補を数えた数が 0')
        if g.get('cont') != A.get('n'): bad.append(f'{name}（1035 が動く列）：guard.cont {g.get("cont")} が n {A.get("n")} と同じでない')
    elif kind == 'off':
        if not A.get('n'): bad.append(f'{name}（1035 が動かない列）：自動の判断が 0')
        for k, v in (('guard.elig', g.get('elig')), ('guard.cont', g.get('cont')), ('planN', A.get('planN')), ('planRouteN', A.get('planRouteN'))):
            if v != 0: bad.append(f'{name}（1035 が動かない列）：{k} が {v}（0 のはず）')
    elif unv is not None: unv.append(f'{name}：列の試合の flags が混ざっている、または無い（{kind}）')
def zero_check(o, name, bad, notes):
    G = gsel(o, 'strict')
    if not G or not G.get('ok'): bad.append(f'{name}：getCi4Guard が読めない'); return None
    if (G.get('ver') or {}).get('guard') != VER: bad.append(f'{name}：ガードの版が {VER} でない：{(G.get("ver") or {}).get("guard")}')
    A = G['auto']
    if not A['n']: bad.append(f'{name}：strict の自動の判断が 0 件（数えていない）')
    for k in AUTO0:
        if A.get(k) != 0: bad.append(f'{name}：自動の {k} が {A.get(k)}')
    plan_check(A, name, bad, lane_kind(G), UNV3)
    if G.get('err'): bad.append(f'{name}：集計の誤り {G.get("err")}')
    for c in G['byCount']:
        if c['req'] or c['agr']: bad.append(f'{name}：カウント {c["count"]} で中央 req {c["req"]} agr {c["agr"]}')
    for t, x in G['byTeam'].items():
        if x[1] or x[2]: bad.append(f'{name}：球団 {t} で中央')
    for s in G['byStyle']:
        if s['req'] or s['agr']: bad.append(f'{name}：捕手のタイプ {s["name"]} で中央')
    for sd, x in G['bySide'].items():
        if x[1] or x[2]: bad.append(f'{name}：打者の{sd}で中央')
    for sn, x in G['bySit'].items():
        if x[1] or x[2]: bad.append(f'{name}：場面 {sn} で中央')
    if (G.get('modes') or {}).get('other'): notes.append(f'{name}：strict でない試合 {G["modes"]["other"]}（集計は strict の試合だけで見た）')
    return G
UNV3 = []
t3n = ['t3_2004.json', 't3_2011.json', 't3_ai1.json', 't3_ai2.json', 't3_ai3.json', 't3_ai4.json', 't3_phys.json']
t3 = {n: J(n) for n in t3n}
if any(v is None for v in t3.values()): miss('T3', [n for n, v in t3.items() if v is None]); miss('T13', [n for n, v in t3.items() if v is None])
else:
    bad, notes, cnt, teams, styles, kinds, plan = [], [], {}, set(), {}, {}, {'planN': 0, 'planEndCenter': 0, 'planRouteN': 0, 'planRouteCenter': 0, 'cont': 0, 'autoN': 0}
    for n, o in t3.items():
        G = zero_check(o, n, bad, notes)
        if not G: continue
        for c in G['byCount']: cnt[c['count']] = cnt.get(c['count'], 0) + c['n']
        for t, x in G['byTeam'].items():
            if x[0]: teams.add(t)
        for s in G['byStyle']:
            if s['n']: styles[s['name']] = styles.get(s['name'], 0) + s['n']
        for k, v in (G.get('kinds') or {}).items(): kinds[k] = kinds.get(k, 0) + v
        for k in ('planN', 'planEndCenter', 'planRouteN', 'planRouteCenter'): plan[k] += G['auto'].get(k) or 0
        plan['cont'] += (G['auto'].get('guard') or {}).get('cont') or 0; plan['autoN'] += G['auto']['n']
    for y in ('t3_2004.json', 't3_2011.json'):
        if not t3[y].get('post'): bad.append(f'{y}：ポストシーズンまで回していない')
    if len(cnt) != 12 or any(v == 0 for v in cnt.values()): bad.append('12 のカウントがすべて出ていない：' + str(cnt))
    if len([t for t in teams if t != '?']) < 12: bad.append(f'守備の球団が 12 そろっていない：{sorted(teams)}')
    put('T3', 'FAIL' if bad else 'UNVERIFIED' if UNV3 else 'PASS', '；'.join((bad + UNV3)[:30]) or '自動の要求・合意・対案・投手の先の球・1035 の監査の要求と最良・次の球の計画の終わりの球と分岐の候補が中央 0（0.000%）。12 カウント・12 球団・出た捕手のタイプ・左右・場面ごとに 0。1035 が動く列は planN＝n・cont＝n、動かない列は資格・計画の計算・計画の数が 0',
        {'counts': cnt, 'teams': sorted(teams), 'styles': styles, 'kinds': kinds, 'plan': plan, 'notes': notes,
         'note_kinds': '試合の種類ごとの中央の数は集計に分けて持たない。種類ごとの試合の数を書き、全体の中央が 0 なので種類ごとも 0'})
    # T13（B-2a と同じ）
    bad13 = []
    for n, o in t3.items():
        G = gsel(o, 'strict')
        if not G or not G.get('ok') or not (G.get('auto') or {}).get('n'): bad13.append(f'{n}：strict の集計が読めない、または自動の判断が 0 件'); continue
        A = G['auto']
        if A.get('center02') != 0: bad13.append(f'{n}：CENTER-02 が {A.get("center02")}')
        if A.get('centerReason') != 0: bad13.append(f'{n}：中央の例外の理由の文が {A.get("centerReason")}')
        for k in ('reqCenter', 'agrCenter', 'auditReqCenter', 'auditBestCenter'):
            if A.get(k) != 0: bad13.append(f'{n}：{k} が {A.get(k)}')
    put('T13', 'FAIL' if bad13 else 'PASS', '；'.join(bad13) or 'CENTER-02 0・中央の例外の理由の文 0・1035 の監査の要求・最初・合意・最良が中央 0')

# ---- T4 中央がいちばんよい場面（試験の旗） ----
l4, s4 = J('t4_legacy_bias.json'), J('t4_strict_bias.json')
if l4 is None or s4 is None: miss('T4', [n for n, v in [('t4_legacy_bias.json', l4), ('t4_strict_bias.json', s4)] if v is None])
else:
    bad = []
    if not (l4.get('bias') and s4.get('bias')): bad.append('旗を立てていない')
    GL = gsel(l4, 'other'); GS = gsel(s4, 'strict')
    if not GL or not GL['auto']['n']: bad.append('legacy＋旗：自動の判断が無い')
    else:
        rr = GL['auto']['reqCenter'] / GL['auto']['n']
        if rr < 0.50: bad.append(f'legacy＋旗：自動の要求が中央の割合 {rr:.4f}（50% 未満。旗が効いていない）')
    if not GS or not GS['auto']['n']: bad.append('strict＋旗：自動の判断が無い')
    else:
        for k in AUTO0:
            if GS['auto'].get(k) != 0: bad.append(f'strict＋旗：{k} が {GS["auto"].get(k)}')
        plan_check(GS['auto'], 'strict＋旗', bad)
        if not GS['auto'].get('planN') or not GS['auto'].get('planRouteN'): bad.append(f"strict＋旗：次の球の計画を数えていない（planN {GS['auto'].get('planN')}・planRouteN {GS['auto'].get('planRouteN')}）")   # B-2a-2 の T4 と同じ
    put('T4', 'FAIL' if bad else 'PASS', '；'.join(bad) or 'legacy＋旗で中央の要求 50% 以上、strict＋旗で中央 0（次の球の計画の終わりの球・分岐の候補も 0）',
        {'legacyRate': GL and GL['auto']['n'] and GL['auto']['reqCenter'] / GL['auto']['n'], 'legacyPlanEndCenter': GL and GL['auto'].get('planEndCenter'), 'strictPlan': GS and {k: GS['auto'].get(k) for k in ('planN', 'planEndCenter', 'planRouteN', 'planRouteCenter')}})

# ---- T5 監督の中央の指定（試合采配） ----
l5 = J('t5_live.json')
if l5 is None: miss('T5', ['t5_live.json'])
else:
    bad = []
    if not l5.get('signCenterN'): bad.append('中央の配球サインの球が無い')
    if l5.get('signCenterReqCenter') != l5.get('signCenterN') or l5.get('signCenterAgrCenter') != l5.get('signCenterN'): bad.append('中央の配球サインの球で、要求・合意が中央でない球がある')
    if l5.get('guardManualSignCenter') != l5.get('signCenterN'): bad.append('中央の配球サインの球が手動に数えられていない')
    if l5.get('autoReqCenter') != 0 or l5.get('autoAgrCenter') != 0: bad.append('自動の数に中央がある')
    if not l5.get('planZoneN'): bad.append("plan='zone' の球が無い")
    if l5.get('planZoneCenter') != 0: bad.append("plan='zone' の球に中央がある")
    # 計画 §2 T5 の足し：plan='zone' の自動の球の記録の次の球の計画が中央 0（数えた数が 0 より大きい）
    if not l5.get('planZonePlanN'): bad.append("plan='zone' の球の次の球の計画を数えていない（planZonePlanN が 0 か無い）")
    if l5.get('planZonePlanEndCenter') != 0: bad.append(f"plan='zone' の球の計画の終わりの球が中央 {l5.get('planZonePlanEndCenter')}")
    if not l5.get('planZonePlanRouteN'): bad.append("plan='zone' の球の計画の分岐の候補を数えていない（planZonePlanRouteN が 0 か無い）")
    if l5.get('planZonePlanRouteCenter') != 0: bad.append(f"plan='zone' の球の計画の分岐の候補が中央 {l5.get('planZonePlanRouteCenter')}")
    # 計画 §2 T5（B-2a-3 の足し）：中央の配球サイン・中央でない配球サイン・ピッチアウトがそれぞれ 50 球以上。中央でない配球サイン・ピッチアウトの判断の計画の中央 0（数えた計画が 0 より大きい）
    for k, nm in (('signCenterN', '中央の配球サイン'), ('signOffN', '中央でない配球サイン'), ('pitchoutN', 'ピッチアウト')):
        if (l5.get(k) or 0) < 50: bad.append(f'{nm}の球が 50 球に足りない（{l5.get(k)}）')
    for pre, nm in (('signOff', '中央でない配球サイン'), ('pitchout', 'ピッチアウト')):
        if not l5.get(pre + 'PlanN'): bad.append(f'{nm}の判断の次の球の計画を数えていない（{pre}PlanN が 0 か無い）')
        if l5.get(pre + 'PlanEndCenter') != 0: bad.append(f'{nm}の判断の計画の終わりの球が中央 {l5.get(pre + "PlanEndCenter")}')
        if not l5.get(pre + 'PlanRouteN'): bad.append(f'{nm}の判断の計画の分岐の候補を数えていない（{pre}PlanRouteN が 0 か無い）')
        if l5.get(pre + 'PlanRouteCenter') != 0: bad.append(f'{nm}の判断の計画の分岐の候補が中央 {l5.get(pre + "PlanRouteCenter")}')
    put('T5', 'FAIL' if bad else 'PASS', '；'.join(bad) or "中央の配球サインは中央で手動に数え、plan='zone' は自動で中央 0（次の球の計画も中央 0）。中央でない配球サイン・ピッチアウトの判断の計画の中央 0", l5)

# ---- T6 中央の失投は残る ----
if t3.get('t3_2004.json') is None: miss('T6', ['t3_2004.json'])
else:
    acts = 0; info = {}
    for n, o in t3.items():
        if o is None: continue
        G = gsel(o, 'strict')
        if G: acts += G['auto']['actCenter']; info[n] = {'actCenter': G['auto']['actCenter'], 'actN': G['auto']['actN'], 'offRate': G['auto']['offRate']}
    for y in ('2004', '2011', '2007', '2013'):
        lo = J(f't8_{y}_legacy.json')
        if lo: g = gsel(lo, 'other'); info[f'legacy_{y}'] = g and {'offRate': g['auto']['offRate'], 'reqCenter': g['auto']['reqCenter'], 'actCenter': g['auto']['actCenter']}
    put('T6', 'PASS' if acts >= 1 else 'FAIL', f'strict で実投球が中央の球 {acts}（1 以上）。中央でない合意→中央の割合は INFO', info)

# ---- T7 決まった答え ----
a7, b7 = J('t7_a.json'), J('t7_b.json')
if a7 is None or b7 is None: miss('T7', ['t7_a.json', 't7_b.json'])
else:
    same = bool(a7.get('fp')) and a7.get('fp') == b7.get('fp') and a7.get('mode') == 'strict' and b7.get('mode') == 'strict'
    put('T7', 'PASS' if same else 'FAIL', '状態のハッシュ（セーブの文字）・乱数の状態が2回で同じ' if same else f'ちがう、または空：{a7.get("fp")} {b7.get("fp")}')

# ---- T8・T9 試合への影響（B-2a と同じ基準） ----
YRS = ['2004', '2011', '2007', '2013']
def regOf(n):
    o = J(n)
    return (o or {}).get('reg') if o else None
pairs = {}
for y in YRS:
    lg = regOf(f't8_{y}_legacy.json')
    st = regOf(f't3_{y}.json') if y in ('2004', '2011') else regOf(f't8_{y}_strict.json')
    pairs[y] = (lg, st)
missing = [y for y, (l, s) in pairs.items() if l is None or s is None]
if missing: miss('T8', [f'{y} の legacy／strict' for y in missing]); miss('T9', [f'{y} の legacy／strict' for y in missing])
else:
    def d(k): return sum(pairs[y][1]['lg'][k] - pairs[y][0]['lg'][k] for y in YRS) / len(YRS)
    def tb(reg, sel):
        g = reg['guard'].get(sel); return g['threeBall']['rate'] if g and g.get('threeBall') and g['threeBall']['rate'] is not None else None
    dBB, dK, dHR, dERA, dRG = d('bbPA') * 100, d('kPA') * 100, d('hrPA') * 100, d('era'), d('rG')
    tbs = [(tb(pairs[y][1], 'strict'), tb(pairs[y][0], 'other')) for y in YRS]
    d3 = None if any(a is None or b is None for a, b in tbs) else sum(a - b for a, b in tbs) / len(tbs) * 100
    fails = []
    if not dBB <= 0.50: fails.append(f'四球率 +{dBB:.3f} ポイント（基準 +0.50 以下）')
    if not abs(dK) <= 1.0: fails.append(f'三振率 {dK:+.3f} ポイント（基準 ±1.0）')
    if not abs(dHR) <= 0.30: fails.append(f'被本塁打率 {dHR:+.3f} ポイント（基準 ±0.30）')
    if not abs(dERA) <= 0.30: fails.append(f'防御率 {dERA:+.3f}（基準 ±0.30）')
    if not abs(dRG) <= 0.30: fails.append(f'1試合の得点 {dRG:+.3f}（基準 ±0.30）')
    if d3 is None: fails.append('3ボールの打席の四球の割合が読めない')
    elif not d3 <= 3.0: fails.append(f'3ボールの打席の四球の割合 +{d3:.3f} ポイント（基準 +3.0 以下）')
    info = {'dBBpt': dBB, 'dKpt': dK, 'dHRpt': dHR, 'dERA': dERA, 'dRG': dRG, 'd3ballPt': d3,
            'INFO_dAVG': d('avg'), 'INFO_dOBP': d('obp'), 'INFO_dSLG': d('slg'),
            'byYear': {y: {k: (pairs[y][0]['lg'][k], pairs[y][1]['lg'][k]) for k in ('bbPA', 'kPA', 'hrPA', 'era', 'rG', 'avg', 'obp', 'slg')} for y in YRS}}
    put('T8', 'FAIL' if fails else 'PASS', '；'.join(fails) or '四球率・三振率・被本塁打率・防御率・得点・3ボールの四球が基準の内（4つの年の平均）', info)
    fails9, info9 = [], {}
    for grp in ('pitCtl', 'batPow'):
        for t in ('low', 'mid', 'high'):
            ds = []
            for y in YRS:
                L, S_ = pairs[y][0]['strat'][grp][t], pairs[y][1]['strat'][grp][t]
                if not L[1] or not S_[1]: ds = None; break
                ds.append(S_[0] / S_[1] - L[0] / L[1])
            if ds is None: fails9.append(f'{grp} {t} の分母が 0'); continue
            v = sum(ds) / len(ds) * 100; info9[f'{grp}_{t}'] = v
            if not v <= 1.0: fails9.append(f'{grp} {t} の四球率 +{v:.3f} ポイント（基準 +1.0 以下）')
    if any(pairs[y][0]['strat']['cutCtl'] != pairs[y][1]['strat']['cutCtl'] or pairs[y][0]['strat']['cutPow'] != pairs[y][1]['strat']['cutPow'] for y in YRS): fails9.append('層の切れ目が legacy と strict でちがう（同じ種・同じ年の初めの能力のはず）')
    put('T9', 'FAIL' if fails9 else 'PASS', '；'.join(fails9) or '投手の制球・打者の長打力の3つの層で四球率の差が +1.0 ポイント以下', info9)

# ---- T10 セーブ・切りかえ（道具の版3） ----
t10 = J('t10_save.json')
if t10 is None: miss('T10', ['t10_save.json'])
elif t10.get('toolVer') != 3: put('T10', 'UNVERIFIED', f'道具の版3 の出力でない（toolVer={t10.get("toolVer")}）')
else:
    need = ['legacyNoKey', 'strictKey', 'oldBuildStops', 'oldBuildNoAdvance', 'strictToLegacy', 'tenDaysSame', 'refuseLive', 'refuseIlSave']
    bad = [k for k in need if t10.get(k) is not True]
    put('T10', 'FAIL' if bad else 'PASS', ('通らない：' + '・'.join(bad)) if bad else 'legacy にキー無し・strict のキー・古い版で止まる（日付・乱数が進まない）・legacy にもどせる・10 試合＝5 試合＋セーブ＋読みこみ＋5 試合・試合の途中と途中のセーブで断る', t10)

# ---- T11 ブラウザ ----
t11 = J('t11_browser.json')
if t11 is None: miss('T11', ['t11_browser.json'])
else:
    need = ['menuItem', 'pickStrict', 'qaNewAB0', 'hashSameDrawNoDraw', 'sameAsHeadless', 'guardAuto0', 'liveAutoNoCenter', 'liveSignCenterThrown', 'liveSignCenterManual', 'analysisPanel',
            'optBottomShot', 'analysisFullShots', 'guardPlan0', 'optNoOrphan4', 'analysisWordingShots']   # 計画 §2 T11 の足し（B-2a-2・B-2a-3）
    bad = [k for k in need if t11.get(k) is not True]
    put('T11', 'FAIL' if bad else 'PASS', ('通らない：' + '・'.join(bad)) if bad else '設定の項目・strict を選べる・canvas_qa の新しい A・B 0・描く／描かないで同じ・ヘッドレスと同じ・自動の中央 0・生中継で中央のサインは手動・分析の表・設定の窓の一番下と分析の欄の全部の写真・strict の計画の中央 0・足した行の説明に1文字だけの行が無い（4つの幅）・分析の表の直した文の写真', t11)

# ---- T12 性能（B-2a と同じ） ----
t12 = J('t12_perf.json')
if t12 is None: miss('T12', ['t12_perf.json'])
else:
    bad = []; quiet = t12.get('quiet') == 1
    if quiet and not (t12.get('ratioMedian3') is not None and t12['ratioMedian3'] <= 1.05): bad.append(f'1日の時間の比（strict／legacy、3回の中央値）{t12.get("ratioMedian3")}（基準 1.05 以下）')
    if not (t12.get('guardMemMB') is not None and t12['guardMemMB'] <= 5): bad.append(f'集計のメモリ {t12.get("guardMemMB")} MB（基準 5 MB 以下）')
    if bad: put('T12', 'FAIL', '；'.join(bad) + ('' if quiet else '；時間は静かな時間に測れず未確認'), t12)
    elif not quiet: put('T12', 'UNVERIFIED', f'時間は静かな時間に測れていない（quiet={t12.get("quiet")}）。メモリは基準内', t12)
    else: put('T12', 'PASS', '時間の比 1.05 以下（静かな時間）・メモリ 5 MB 以下', t12)

# ---- T14 全体の回帰試験（r130 を r129 と r126 の両方とくらべる） ----
t14 = T('t14_reg.txt')
if t14 is None: miss('T14', ['t14_reg.txt'])
else:
    # 直し（2026-12-08。審査 B2A2-T15 の指摘5。r129 の比べの前に入れた）：消えた項目がある比べ（t14_cmp.py が「消えた項目で未確認」と書く）は合格にしない。不合格があれば不合格、なければ未確認。
    rows = {m.group(1): (int(m.group(2)), int(m.group(3)), bool(m.group(4))) for m in re.finditer(r'^比べ\s+(\S+)\s+比べた項目\s*(\d+)\s+新しく不合格\s*(\d+)[^\n]*?(消えた項目で未確認)?$', t14, re.M)}
    want = [k for k in rows if k.startswith('r129')], [k for k in rows if k.startswith('r126')]
    if not want[0] or not want[1]: put('T14', 'UNVERIFIED', f'r129 と r126 の両方との比べの行が無い：{sorted(rows)}')
    elif any(rows[k][0] == 0 for k in want[0] + want[1]): put('T14', 'UNVERIFIED', '比べた項目が 0 の比べがある：' + str(rows))
    elif sum(rows[k][1] for k in want[0] + want[1]) == 0 and any(rows[k][2] for k in want[0] + want[1]):
        put('T14', 'UNVERIFIED', '新しく不合格は 0 だが、消えた項目がある比べがある（確かめられない）：' + '；'.join(k for k in want[0] + want[1] if rows[k][2]), rows)
    else:
        nf = sum(rows[k][1] for k in want[0] + want[1])
        put('T14', 'PASS' if nf == 0 else 'FAIL', '；'.join(f'{k}：新しく不合格 {rows[k][1]}（比べた項目 {rows[k][0]}）' for k in want[0] + want[1]) + '（基準 どちらも 0）', rows)

# ---- T15 独立した審査（軽の指摘6 の直し：行頭の1行を必須にする） ----
t15 = T('t15_review.txt')
if t15 is None: miss('T15', ['t15_review.txt'])
else:
    m = re.search(r'^判定\s*[:：]\s*(ship|fix|rebuild)\b', t15, re.M); c = re.search(r'^重大\s*(\d+)\s*・\s*中\s*(\d+)\s*・\s*軽\s*(\d+)', t15, re.M)
    if not m or not c: put('T15', 'UNVERIFIED', '行頭の「判定：」の行、または行頭の「重大 N・中 N・軽 N」の行が無い')
    else:
        ok_ = m.group(1) == 'ship' and int(c.group(1)) == 0 and int(c.group(2)) == 0
        put('T15', 'PASS' if ok_ else 'FAIL', f'{m.group(1)}（重大 {c.group(1)}・中 {c.group(2)}・軽 {c.group(3)}）（基準：ship かつ重大・中 0）')

# ---- T16 計画の値が中央を使わない（直しの中身） ----
t16 = J('t16_cont.json')
if t16 is None: miss('T16', ['t16_cont.json'])
else:
    bad = []; s_, l_ = t16.get('strict') or {}, t16.get('legacy') or {}
    if not s_.get('dec'): bad.append('strict：自動の判断を数えていない')
    if not s_.get('copies'): bad.append('strict：写しの入れ物で呼んだ回数が 0')
    if not s_.get('contN'): bad.append('strict：分岐の番号を引いた数が 0')
    if s_.get('contCenter') != 0: bad.append(f'strict：分岐の番号が指す元の項目が中央 {s_.get("contCenter")}')
    if s_.get('contBadId') != 0: bad.append(f'strict：分岐の番号が元の一覧の外 {s_.get("contBadId")}')
    if not s_.get('rqN'): bad.append('strict：routeQ の値を数えていない')
    if s_.get('rqBad') != 0: bad.append(f'strict：routeQ が数でない（NaN・Infinity）{s_.get("rqBad")}')
    if not l_.get('dec'): bad.append('legacy：判断を数えていない')
    if l_.get('copies') != 0: bad.append(f'legacy：写しの入れ物を作った {l_.get("copies")}')
    if l_.get('guardCont') != 0: bad.append(f'legacy：ガードの cont が {l_.get("guardCont")}')
    # 計画 §2 T16（B-2a-3 の足し）：ガード自身の数 guard.cont＝記録から数えた自動の planN（審査の指摘5 (c)）。中央でない配球サインの判断の分岐も中央 0
    if not s_.get('guardCont') or s_.get('guardCont') != s_.get('autoPlanN'): bad.append(f'strict：guard.cont {s_.get("guardCont")} が自動の planN {s_.get("autoPlanN")} と同じでない、または 0')
    if not s_.get('signOffContN'): bad.append('strict：中央でない配球サインの判断の分岐の番号を数えていない')
    if s_.get('signOffContCenter') != 0: bad.append(f'strict：中央でない配球サインの判断の分岐が中央 {s_.get("signOffContCenter")}')
    put('T16', 'FAIL' if bad else 'PASS', '；'.join(bad) or 'strict の自動の判断で、分岐の番号が指す元の項目に中央 0・routeQ はすべて数・guard.cont＝自動の planN。中央でない配球サインの判断の分岐も中央 0。legacy では写しを作らない', t16)

# ---- T17 集計の取り消し ----
t17 = J('t17_rollback.json')
if t17 is None: miss('T17', ['t17_rollback.json'])
else:
    parts = {'a': 'liveAbort', 'b': '書く命令の失敗', 'c': 'liveRestoreInning', 'd': 'ブラウザの1日の途中の失敗'}
    fails, unv, ok = [], [], []
    if t17.get('hd') != 'headless169' or t17.get('html') != 'dot-npb.O57zh1.html': fails.append(f'回した版が headless169・O57zh1 でない：{t17.get("hd")} {t17.get("html")}')
    for k, nm in parts.items():
        p = t17.get(k) or {}
        if k == 'c':
            # (c) は道具の ok を使わず、欄から計画の基準で決める（B-2a-3 の計画 §2 T17）。rebuilt は INFO
            if not all(x in p for x in ('allSame', 'gamesSame', 'grew')): unv.append(f'{nm}：道具の出力に allSame・gamesSame・grew が無い（{p.get("why") or "出力が無い"}）'); continue
            info = f'（rebuilt は INFO：{"増えた" if p.get("rebuiltUp") else "増えない"}）'
            if p.get('grew') is not True: unv.append(f'{nm}：4 回の表まで進めても自動の数が頭より増えず、数えなおしを確かめられない{info}')
            elif p.get('allSame') is True and p.get('gamesSame') is True: ok.append(nm + info)
            else: fails.append(f'{nm}：' + '・'.join(([] if p.get('allSame') is True else [f'集計の欄が 3 回の表の頭とちがう {p.get("diffKeys")}']) + ([] if p.get('gamesSame') is True else ['games が変わった'])) + info)
            continue
        if p.get('ok') is True: ok.append(nm)
        elif p.get('ok') is False: fails.append(f'{nm}：{p.get("why")}')
        else: unv.append(f'{nm}：{p.get("why") or "出力が無い"}')
    if fails: put('T17', 'FAIL', '；'.join(fails + unv), t17)
    elif unv: put('T17', 'UNVERIFIED', '；'.join(unv), t17)
    else: put('T17', 'PASS', '・'.join(ok) + 'で集計がもどる／数えなおされる', t17)

# ---- T18 従来の打席判定（pitchEngine 0） ----
p18s, p18l = J('t18_pe0_strict.json'), J('t18_pe0_legacy.json')
if p18s is None or p18l is None: miss('T18', [n for n, v in [('t18_pe0_strict.json', p18s), ('t18_pe0_legacy.json', p18l)] if v is None])
else:
    bad = []
    for nm, o in (('strict', p18s), ('legacy', p18l)):
        if (o.get('opts') or {}).get('pitchEngine') != 0: bad.append(f'{nm}：pitchEngine 0 で回していない')
        G = gsel(o, 'all')
        if not G or not G.get('ok'): bad.append(f'{nm}：getCi4Guard が読めない'); continue
        # ガードは 1035 の判断がある試合だけを数える（pitchEngine 0 では games も 0）。試合が進んだことはリーグの成績の teamGames で見る
        if not ((o.get('reg') or {}).get('lg') or {}).get('teamGames'): bad.append(f'{nm}：試合が進んでいない（teamGames が 0）')
        A = G['auto']
        for k in ('n', 'reqCenter', 'agrCenter', 'altCenter', 'pitcherTopCenter', 'auditReqCenter', 'auditBestCenter', 'actN', 'planN', 'planRouteN'):
            if A.get(k) != 0: bad.append(f'{nm}：auto.{k} が {A.get(k)}')
        if any((A.get('guard') or {}).get(k) for k in ('lead', 'picks', 'duel', 'elig', 'cont', 'rawCenter')): bad.append(f'{nm}：ガードの働きが 0 でない {A.get("guard")}')
        M = G.get('manual') or {}
        if any(v for k, v in M.items() if isinstance(v, (int, float))): bad.append(f'{nm}：手動の数が 0 でない')
    if p18s.get('mode') != 'strict' or p18l.get('mode') != 'legacy': bad.append('モードの組がちがう')
    ls_, ll_ = (p18s.get('reg') or {}).get('lg'), (p18l.get('reg') or {}).get('lg')
    if not ls_ or ls_ != ll_: bad.append('リーグの成績が strict と legacy でちがう')
    rs, rl = ((p18s.get('reg') or {}).get('fp') or {}).get('rng'), ((p18l.get('reg') or {}).get('fp') or {}).get('rng')   # reg.fp＝{save：セーブの文字のハッシュ, rng：乱数の状態}。save は strict のキー ci4Mode でちがってよい
    if not rs or rs != rl: bad.append(f'乱数の状態（reg.fp.rng）が strict と legacy でちがう、または空：{rs} {rl}')
    put('T18', 'FAIL' if bad else 'PASS', '；'.join(bad) or 'pitchEngine 0 の試合で集計がすべて 0。リーグの成績と乱数の状態が strict と legacy で同じ',
        {'lg': ls_, 'rng': rs, 'saveFp': [((p18s.get('reg') or {}).get('fp') or {}).get('save'), ((p18l.get('reg') or {}).get('fp') or {}).get('save')], 'note': 'save はセーブの文字のハッシュ（strict はキー ci4Mode があるのでちがってよい）'})

# ---- T19 比較モデルの候補（指摘3 の直し） ----
t19s, t19l = J('t19_strict.json'), J('t19_legacy.json')
if t19s is None or t19l is None: miss('T19', [n for n, v in [('t19_strict.json', t19s), ('t19_legacy.json', t19l)] if v is None])
else:
    bad, unv19 = [], []
    for nm, o, m in (('strict', t19s, 'strict'), ('legacy', t19l, 'legacy')):
        if o.get('hd') != 'headless169' or o.get('mode') != m or o.get('year') != 2004 or o.get('seed') != 601 or o.get('span') != 'season': bad.append(f'{nm}：条件がちがう {o.get("hd")} {o.get("mode")} {o.get("year")} {o.get("seed")} {o.get("span")}')
        W = o.get('watch') or {}
        if W.get('err'): bad.append(f'{nm}：道具の包みの誤り {W.get("err")}')
        if o.get('errors'): bad.append(f'{nm}：ヘッドレスのエラー {str(o.get("errors"))[:200]}')
    Ws, Wl, Ss, Sl = t19s.get('watch') or {}, t19l.get('watch') or {}, t19s.get('sel') or {}, t19l.get('sel') or {}
    cs = (Ws.get('cen') or [None] * 4)
    if not Ws.get('n'): unv19.append('strict：自動の判断を1つも読めなかった（確かめられない）')
    if any(c != 0 for c in cs[1:4]): bad.append(f'strict：best[1..3] が中央の判断 {cs[1:4]}（基準 0）')
    if cs[0] != 0: bad.append(f'strict：best[0] が中央の判断 {cs[0]}（基準 0）')
    if Ss.get('cmpMiss') != 0: bad.append(f'strict：guard.cmpMiss {Ss.get("cmpMiss")}（基準 0）')
    if not (isinstance(Ss.get('cmp'), (int, float)) and Ss.get('cmp') > 0): unv19.append(f'strict：選びなおした判断 guard.cmp が {Ss.get("cmp")}（0 より大きいことを求める。数えたことの確かめ）')
    if Sl.get('cmp') != 0 or Sl.get('cmpMiss') != 0: bad.append(f'legacy：guard.cmp {Sl.get("cmp")}・cmpMiss {Sl.get("cmpMiss")}（基準 0）')
    if not Wl.get('n'): unv19.append('legacy：自動の判断を1つも読めなかった')
    info = f'strict 自動の判断 {Ws.get("n")}・best[1..3] の中央 {cs[1:4]}・cmp {Ss.get("cmp")}・cmpMiss {Ss.get("cmpMiss")}；legacy 自動の判断 {Wl.get("n")}・cmp {Sl.get("cmp")}・best[1..3] の中央（INFO。元のまま）{(Wl.get("cen") or [None] * 4)[1:4]}。legacy の best が元のままなことは T2 の same_hl で見る'
    if bad: put('T19', 'FAIL', '；'.join(bad + unv19) + '｜' + info, {'strict': {'watch': Ws, 'sel': Ss}, 'legacy': {'watch': Wl, 'sel': Sl}})
    elif unv19: put('T19', 'UNVERIFIED', '；'.join(unv19) + '｜' + info, {'strict': {'watch': Ws, 'sel': Ss}, 'legacy': {'watch': Wl, 'sel': Sl}})
    else: put('T19', 'PASS', info, {'strict': {'watch': Ws, 'sel': Ss}, 'legacy': {'watch': Wl, 'sel': Sl}})

# ---- U 単体の試験 ----
u = J('unit.json')
if u is None: miss('U', ['unit.json'])
else: put('U', 'PASS' if u.get('fail') == 0 and u.get('pass', 0) >= 18 and u.get('hd') == 'headless169' and {'U16', 'U17', 'U18'} <= {x.get('id') for x in (u.get('results') or [])} else 'FAIL', f'単体の試験 合格 {u.get("pass")}・不合格 {u.get("fail")}（基準 合格 18 以上〔U16〜U18 をふくむ〕・不合格 0・版 headless169：{u.get("hd")}）')

order = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12', 'T13', 'T14', 'T15', 'T16', 'T17', 'T18', 'T19', 'U']
R.sort(key=lambda r: order.index(r['id']) if r['id'] in order else 99)
for r in R: print(f"{r['id']}\t{r['st']}\t{r['why']}")
from collections import Counter
c = Counter(r['st'] for r in R)
print(f"B2A3_JUDGE 合格 {c.get('PASS', 0)}・不合格 {c.get('FAIL', 0)}・未確認 {c.get('UNVERIFIED', 0)}")
with open(os.path.join(D, 'b2a3_judge.json'), 'w', encoding='utf-8') as f: json.dump(R, f, ensure_ascii=False, indent=1)
