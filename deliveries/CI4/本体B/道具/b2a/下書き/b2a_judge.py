#!/usr/bin/env python3
# CI4 本体B-2a 判定の台本（下書き）。基準は計画 deliveries/CI4/本体B/CI4_BODY_B2a_PLAN.md §4（試験の前に書いた）をそのまま写す。基準を試験のあとで変えない。
# python3 -I b2a_judge.py <出力のフォルダ>  → 各試験の PASS／FAIL／UNVERIFIED（入力が無い）と理由。書いた時刻はファイルの保存の時刻を見ること。
# 入力（列の台本が書く）：
#  t1_build.json（組み立ての台本）・t2_same_hl.log・t2_state.json・t2_shadow.log・t3_2004.json・t3_2011.json・t3_ai1..4.json・t3_phys.json・
#  t4_legacy_bias.json・t4_strict_bias.json・t5_live.json・t7_a.json・t7_b.json・t8_<年>_legacy.json・t8_<年>_strict.json（2004・2011 は t3_<年>.json の reg を使う）・
#  t10_save.json・t11_browser.json・t12_perf.json・t14_reg.txt・t15_review.txt・unit.json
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

# ---- T1 組み立て ----
b = J('t1_build.json')
if b is None: miss('T1', ['t1_build.json'])
else:
    bad = []
    if b.get('rbcExit') != 0: bad.append('rbc の exit が 0 でない')
    if b.get('refusedOrWarning', 1) != 0: bad.append('refused／WARNING がある')
    g, gb = b.get('guards') or {}, b.get('guardsBase') or {}   # 計画 §6 の直し：final1035_identical はいまの版ではどれも false。only_det_pow_rewrites と sha256 で見る
    if g.get('outside_factory_identical') is not True: bad.append('outside_factory_identical が真でない')
    if g.get('final1035_only_det_pow_rewrites') is not True: bad.append('final1035_only_det_pow_rewrites が真でない')
    if not g.get('final1035_sha256') or g.get('final1035_sha256') != gb.get('final1035_sha256'): bad.append('凍結区間の sha256（manifest）が土台とちがう')
    if sorted(b.get('moduleDiff', [])) != sorted(['tm_O53_99_zzci4b.js', 'tm_O53_99_zzci4g.js', 'tm_O53_99_zzci4v.js']): bad.append('モジュールの差が zzci4b・zzci4g・zzci4v だけでない：' + str(b.get('moduleDiff')))
    if sorted(b.get('headlessDiff', [])) != sorted(['engine.js', 'headless-api.js', 'README.md']): bad.append('ヘッドレスの差が engine.js・headless-api.js・README.md だけでない：' + str(b.get('headlessDiff')))
    allowed = {'leadOptions', 'duelPitchRank', 'finalForecast', 'finalEligible', 'leadDecision', 'leadCommit', 'bp4TxSnap', 'bp4TxRestore', 'gOptMenu', 'AIUI_VIEW.analysis'}
    w = set(b.get('wrapped', []))
    if not w or not w <= allowed: bad.append('包む関数が一覧の外：' + str(sorted(w - allowed)))
    if b.get('rngGrep', 1) != 0: bad.append('ガードのモジュールに乱数の関数の呼び出しがある：' + str(b.get('rngGrep')))
    put('T1', 'FAIL' if bad else 'PASS', '；'.join(bad) or 'exit 0・refused／WARNING 0・ガード（外の同一・1035 は決まった書きかえだけ・sha256 が土台と同じ）・差と包む関数が一覧の中・乱数 0', b)

# ---- T2 legacy が変わらない ----
s1, s2, s3 = T('t2_same_hl.log'), J('t2_state.json'), T('t2_shadow.log')
if s1 is None or s2 is None or s3 is None: miss('T2', [n for n, x in [('t2_same_hl.log', s1), ('t2_state.json', s2), ('t2_shadow.log', s3)] if x is None])
else:
    bad = []
    if 'SAME-ALL PASS' not in s1: bad.append('same_hl が SAME-ALL PASS でない')
    if s2.get('same') is not True: bad.append('state_hash（描く・描かない）が土台とちがう：' + json.dumps(s2.get('diff'), ensure_ascii=False)[:300])
    m = re.search(r'IDENT_LG_CMP (\{.*\})', s3)
    if not m or json.loads(m.group(1)).get('same') is not True: bad.append('shadow の 200 場面の評価のハッシュが土台とちがう')
    put('T2', 'FAIL' if bad else 'PASS', '；'.join(bad) or 'same_hl・state_hash・shadow の評価が土台と同じ')

# ---- T3・T13 strict で自動の中央 0 ----
def gsel(o, sel):
    g = (o.get('last') or {}).get('guard') or {}
    return g.get(sel)
def zero_check(o, name, bad, notes):
    G = gsel(o, 'strict')
    if not G or not G.get('ok'): bad.append(f'{name}：getCi4Guard が読めない'); return None
    A = G['auto']
    if not A['n']: bad.append(f'{name}：strict の自動の判断が 0 件（数えていない）')
    for k in AUTO0:
        if A.get(k) != 0: bad.append(f'{name}：自動の {k} が {A.get(k)}')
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
t3n = ['t3_2004.json', 't3_2011.json', 't3_ai1.json', 't3_ai2.json', 't3_ai3.json', 't3_ai4.json', 't3_phys.json']
t3 = {n: J(n) for n in t3n}
if any(v is None for v in t3.values()): miss('T3', [n for n, v in t3.items() if v is None])
else:
    bad, notes, cnt, teams, styles, kinds = [], [], {}, set(), {}, {}
    for n, o in t3.items():
        G = zero_check(o, n, bad, notes)
        if not G: continue
        for c in G['byCount']: cnt[c['count']] = cnt.get(c['count'], 0) + c['n']
        for t, x in G['byTeam'].items():
            if x[0]: teams.add(t)
        for s in G['byStyle']:
            if s['n']: styles[s['name']] = styles.get(s['name'], 0) + s['n']
        for k, v in (G.get('kinds') or {}).items(): kinds[k] = kinds.get(k, 0) + v
    for y in ('t3_2004.json', 't3_2011.json'):
        if not t3[y].get('post'): bad.append(f'{y}：ポストシーズンまで回していない')
    if len(cnt) != 12 or any(v == 0 for v in cnt.values()): bad.append('12 のカウントがすべて出ていない：' + str(cnt))
    if len([t for t in teams if t != '?']) < 12: bad.append(f'守備の球団が 12 そろっていない：{sorted(teams)}')
    put('T3', 'FAIL' if bad else 'PASS', '；'.join(bad[:30]) or '自動の要求・合意・対案・投手の先の球・1035 の監査の要求と最良が中央 0（0.000%）。12 カウント・12 球団・出た捕手のタイプ・左右・場面ごとに 0',
        {'counts': cnt, 'teams': sorted(teams), 'styles': styles, 'kinds': kinds, 'notes': notes,
         'note_kinds': '試合の種類ごとの中央の数は集計に分けて持たない。種類ごとの試合の数を書き、全体の中央が 0 なので種類ごとも 0'})
    # T13
    bad13 = []
    for n, o in t3.items():
        G = gsel(o, 'strict')
        if not G or not G.get('ok') or not (G.get('auto') or {}).get('n'): bad13.append(f'{n}：strict の集計が読めない、または自動の判断が 0 件'); continue   # 計画 §7（審査 B13-T11 の指摘4 と同じ型の穴をふさぐ。試験の前の直し）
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
    put('T4', 'FAIL' if bad else 'PASS', '；'.join(bad) or 'legacy＋旗で中央の要求 50% 以上、strict＋旗で中央 0', {'legacyRate': GL and GL['auto']['n'] and GL['auto']['reqCenter'] / GL['auto']['n']})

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
    put('T5', 'FAIL' if bad else 'PASS', '；'.join(bad) or "中央の配球サインは中央で手動に数え、plan='zone' は自動で中央 0", l5)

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
    same = bool(a7.get('fp')) and a7.get('fp') == b7.get('fp') and a7.get('mode') == 'strict' and b7.get('mode') == 'strict'   # 計画 §7：fp が空どうしで同じにならないように
    put('T7', 'PASS' if same else 'FAIL', '状態のハッシュ（セーブの文字）・乱数の状態が2回で同じ' if same else f'ちがう、または空：{a7.get("fp")} {b7.get("fp")}')

# ---- T8・T9 試合への影響 ----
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

# ---- T10 セーブ・切りかえ ----
t10 = J('t10_save.json')
if t10 is None: miss('T10', ['t10_save.json'])
else:
    need = ['legacyNoKey', 'strictKey', 'oldBuildStops', 'oldBuildNoAdvance', 'strictToLegacy', 'tenDaysSame', 'refuseLive', 'refuseIlSave']
    bad = [k for k in need if t10.get(k) is not True]
    put('T10', 'FAIL' if bad else 'PASS', ('通らない：' + '・'.join(bad)) if bad else 'legacy にキー無し・strict のキー・古い版で止まる（日付・乱数が進まない）・legacy にもどせる・10日＝5日＋セーブ＋読みこみ＋5日・試合の途中と途中のセーブで断る', t10)

# ---- T11 ブラウザ ----
t11 = J('t11_browser.json')
if t11 is None: miss('T11', ['t11_browser.json'])
else:
    need = ['menuItem', 'pickStrict', 'qaNewAB0', 'hashSameDrawNoDraw', 'sameAsHeadless', 'guardAuto0', 'liveAutoNoCenter', 'liveSignCenterThrown', 'liveSignCenterManual', 'analysisPanel']
    bad = [k for k in need if t11.get(k) is not True]
    put('T11', 'FAIL' if bad else 'PASS', ('通らない：' + '・'.join(bad)) if bad else '設定の項目・strict を選べる・canvas_qa の新しい A・B 0・描く／描かないで同じ・ヘッドレスと同じ・自動の中央 0・生中継で中央のサインは手動・分析の表', t11)

# ---- T12 性能 ----
t12 = J('t12_perf.json')
if t12 is None: miss('T12', ['t12_perf.json'])
else:
    # 計画 §7（2026-12-08 のユーザーの指示）：時間は静かな時間（ほかの重い試験 0）に測ったときだけ判定する。静かにならずに測らなかったとき（quiet が 1 でない）は時間を未確認にする（基準は変えない）
    bad = []; quiet = t12.get('quiet') == 1
    if quiet and not (t12.get('ratioMedian3') is not None and t12['ratioMedian3'] <= 1.05): bad.append(f'1日の時間の比（strict／legacy、3回の中央値）{t12.get("ratioMedian3")}（基準 1.05 以下）')
    if not (t12.get('guardMemMB') is not None and t12['guardMemMB'] <= 5): bad.append(f'集計のメモリ {t12.get("guardMemMB")} MB（基準 5 MB 以下）')
    if bad: put('T12', 'FAIL', '；'.join(bad) + ('' if quiet else '；時間は静かな時間に測れず未確認'), t12)
    elif not quiet: put('T12', 'UNVERIFIED', f'時間は静かな時間に測れていない（quiet={t12.get("quiet")}）。メモリは基準内', t12)
    else: put('T12', 'PASS', '時間の比 1.05 以下（静かな時間）・メモリ 5 MB 以下', t12)

# ---- T14 全体の回帰試験 ----
t14 = T('t14_reg.txt')
if t14 is None: miss('T14', ['t14_reg.txt'])
else:
    # 直し（2026-12-08。審査 B2A2-T15 の指摘5 と、その点検で見つけた穴。r128 の比べの前に入れた。保存の時刻を見ること）：
    #   前は最初の「新しく不合格」だけを読んでいた（計画 §4 T14 は r127 と r126 の両方とくらべる）。比べの行（t14_cmp.py の形）をすべて読み、r127・r126 の両方を求める。消えた項目がある比べは合格にしない。
    rows = {m.group(1): (int(m.group(2)), int(m.group(3)), bool(m.group(4))) for m in re.finditer(r'^比べ\s+(\S+)\s+比べた項目\s*(\d+)\s+新しく不合格\s*(\d+)[^\n]*?(消えた項目で未確認)?$', t14, re.M)}
    want = [k for k in rows if k.startswith('r127')] + [k for k in rows if k.startswith('r126')]
    if not any(k.startswith('r127') for k in want) or not any(k.startswith('r126') for k in want): put('T14', 'UNVERIFIED', f'r127 と r126 の両方との比べの行が無い：{sorted(rows)}')
    elif any(rows[k][0] == 0 for k in want): put('T14', 'UNVERIFIED', '比べた項目の数が 0 の比べがある：' + str(rows))   # 計画 §7：比べた項目が 0 なら未確認
    elif sum(rows[k][1] for k in want) == 0 and any(rows[k][2] for k in want): put('T14', 'UNVERIFIED', '新しく不合格は 0 だが、消えた項目がある比べがある（確かめられない）：' + '；'.join(k for k in want if rows[k][2]))
    else:
        nf = sum(rows[k][1] for k in want)
        put('T14', 'PASS' if nf == 0 else 'FAIL', '；'.join(f'{k}：新しく不合格 {rows[k][1]}（比べた項目 {rows[k][0]}）' for k in want) + '（基準 どれも 0）')

# ---- T15 独立した審査 ----
t15 = T('t15_review.txt')
if t15 is None: miss('T15', ['t15_review.txt'])
else:
    m = re.search(r'判定\s*[:：]\s*(ship|fix|rebuild)', t15); hi = re.search(r'重大\s*[:：]?\s*(\d+)', t15); md = re.search(r'中\s*[:：]?\s*(\d+)', t15)
    ok_ = m and m.group(1) == 'ship' and (not hi or int(hi.group(1)) == 0) and (not md or int(md.group(1)) == 0)
    put('T15', 'PASS' if ok_ else 'FAIL', (m.group(1) if m else '判定の行が無い') + '（基準：重大・中 0 で ship）')

# ---- U 単体の試験 ----
u = J('unit.json')
if u is None: miss('U', ['unit.json'])
else: put('U', 'PASS' if u.get('fail') == 0 and u.get('pass', 0) >= 12 else 'FAIL', f'単体の試験 合格 {u.get("pass")}・不合格 {u.get("fail")}')

order = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12', 'T13', 'T14', 'T15', 'U']
R.sort(key=lambda r: order.index(r['id']) if r['id'] in order else 99)
for r in R: print(f"{r['id']}\t{r['st']}\t{r['why']}")
from collections import Counter
c = Counter(r['st'] for r in R)
print(f"B2A_JUDGE 合格 {c.get('PASS', 0)}・不合格 {c.get('FAIL', 0)}・未確認 {c.get('UNVERIFIED', 0)}")
with open(os.path.join(D, 'b2a_judge.json'), 'w', encoding='utf-8') as f: json.dump(R, f, ensure_ascii=False, indent=1)
