# CI4 本体B-2a-4 の判定の台本（計画 deliveries/CI4/本体B/CI4_BODY_B2a4_PLAN.md §2・§5 D1）。T1 の組み立てのあと・ほかの試験の前に書いて commit した。書いた時刻はファイルの保存の時刻を見ること。
# python3 -I b2a4_judge.py <H（$S/out/ci4b2a4/t）> <組み立ての dir（$S/out/ci4b2a4/build_O57zh3c）> <Q（$S/out/ci4b2a4/q）>
# 入力：組み立ての dir の t1_build.json。H の hl.json（b2a4_hl.js）・t6_2004_601.json・t6_2011_602.json（b2a4_season.js --mode default）・t12.json（b2a4_prg1season.js --mode default）・
#   ui.json（b2a4_ui.js）・t10_reg.txt（r133 と r132 の比べ）・t11_review.txt（独立した審査）。Q の quiet.json・perf_*.json（b2a4_quiet.sh）。
# 基準は計画 §2 のとおり。§5 D1（試験の前に決めた）：T3 のセーブの比べは、ci4Mode を両方から取り除いて書きなおした文字が同じ＋両方に "ci4Mode":"strict" がちょうど1つ（キーの位置だけがちがうため）。
# 計画より厳しくした所（試験の前）：T6 は B-2a-3 の自動の中央の数（pitcherTopCenter・auditReqCenter・auditBestCenter）も 0 を求める。T5 は 10 試合のあとのセーブに ci4Mode が無いことも求める。
import json, os, re, sys, statistics, collections
D = sys.argv[1]; BD = sys.argv[2] if len(sys.argv) > 2 else D; QD = sys.argv[3] if len(sys.argv) > 3 else D
R = []
def put(tid, st, why, info=None): R.append({'id': tid, 'st': st, 'why': why, 'info': info})
def J(n, d=None):
    p = os.path.join(d or D, n)
    if not os.path.exists(p): return None
    with open(p, encoding='utf-8') as f: return json.load(f)
def T(n):
    p = os.path.join(D, n)
    if not os.path.exists(p): return None
    with open(p, encoding='utf-8', errors='replace') as f: return f.read()
def miss(tid, names): put(tid, 'UNVERIFIED', '入力が無い：' + '・'.join(names))
NAME, BASE, HD, BHD = 'O57zh3c', 'O57zh3b', 'headless171c', 'headless171b'
VER = 'ci4g-strict-3'
AUTO0 = ['reqCenter', 'agrCenter', 'altCenter', 'pitcherTopCenter', 'auditReqCenter', 'auditBestCenter']

# ---- T1 組み立て ----
b = J('t1_build.json', BD)
if b is None: miss('T1', ['t1_build.json'])
else:
    bad = []
    if b.get('rbcExit') != 0: bad.append('rbc の exit が 0 でない')
    if b.get('refusedOrWarning', 1) != 0: bad.append('refused／WARNING がある')
    g, gb = b.get('guards') or {}, b.get('guardsBase') or {}
    if g.get('outside_factory_identical') is not True: bad.append('outside_factory_identical が真でない')
    if g.get('final1035_only_det_pow_rewrites') is not True: bad.append('final1035_only_det_pow_rewrites が真でない')
    if not g.get('final1035_sha256') or g.get('final1035_sha256') != gb.get('final1035_sha256'): bad.append('凍結区間の sha256（manifest）が土台とちがう')
    if b.get('name') != NAME or b.get('base') != BASE: bad.append(f'版・土台が {NAME}・{BASE} でない：{b.get("name")}・{b.get("base")}')
    if sorted(b.get('moduleDiff', [])) != sorted(['tm_O53_99_zzci4b.js', 'tm_O53_99_zzci4d.js']): bad.append('モジュールの差が zzci4b・zzci4d でない：' + str(b.get('moduleDiff')))
    if sorted(b.get('headlessDiff', [])) != sorted(['engine.js', 'README.md']): bad.append('ヘッドレスの差が engine.js・README.md だけでない：' + str(b.get('headlessDiff')))
    if sorted(b.get('wrapped', [])) != ['getN']: bad.append('包む関数が getN だけでない：' + str(b.get('wrapped')))
    if b.get('rngGrep', 1) != 0: bad.append('zzci4d に乱数の関数の呼び出しがある：' + str(b.get('rngHits')))
    put('T1', 'FAIL' if bad else 'PASS', '；'.join(bad) or 'exit 0・refused／WARNING 0・ガード（凍結区間の sha256 が土台と同じ）・差が zzci4b・zzci4d／engine.js・README.md だけ・包む関数 getN だけ・乱数 0',
        {k: b.get(k) for k in ('moduleDiff', 'headlessDiff', 'wrapped', 'rngGrep')})

# ---- U・T2・T3・T4・T5・T8（b2a4_hl.js） ----
h = J('hl.json')
if h is None:
    for t in ('U', 'T2', 'T3', 'T4', 'T5', 'T8'): miss(t, ['hl.json'])
else:
    W = h.get('why') or {}
    ok_hd = h.get('hdNew') == HD and h.get('hdBase') == BHD and h.get('games') == 30
    us = ['U1_new_league_strict', 'U2_existing_keyless_stays', 'U3_create_false_untouched', 'U4_shadow_stays', 'U5_no_league_create_false']
    badU = [k for k in us if h.get(k) is not True]
    put('U', 'PASS' if not badU and ok_hd else 'FAIL', ('通らない：' + '・'.join(badU)) if badU else ('版・試合の数がちがう' if not ok_hd else 'U1〜U5（getN の包み）がすべて通る'), {k: W.get(k) for k in us})
    def one(tid, key, why):
        if key not in h: miss(tid, [f'hl.json の {key}']); return
        put(tid, 'PASS' if h.get(key) is True and ok_hd else 'FAIL', why if h.get(key) is True else '通らない：' + json.dumps(W.get(key), ensure_ascii=False)[:600], W.get(key))
    # T2（ヘッドレス）。ブラウザは ui.json の T2b と合わせて下で T2 にまとめる
    t2h = h.get('T2_newSeason_strict')
    one('T3', 'T3_strict_same_as_base', '新版の既定と土台＋setCi4Mode strict が 30 試合で、ci4Mode を取り除いたセーブの文字・乱数の状態・strict の auto の数が同じ（2004／601・2011／602。§5 D1）')
    one('T4', 'T4_legacy_same_as_base', '新版＋setCi4Mode legacy と土台の既定が 30 試合でセーブの文字・乱数の状態が同じ・セーブに ci4Mode が無い（2004／601・2011／602）')
    one('T5', 'T5_old_save_legacy', '土台のキーの無いセーブを新版で読むと legacy・inSave 偽、10 試合で土台と同じ（セーブの文字・乱数）・キーが増えない。新版の strict のセーブを読みなおすと strict')
    t8 = W.get('T8_no_new_key') or {}
    if 'T8_no_new_key' not in h: miss('T8', ['hl.json の T8_no_new_key'])
    else: put('T8', 'PASS' if h.get('T8_no_new_key') is True and ok_hd else 'FAIL',
              ('新しいキー 0（キーの一覧が土台の strict のセーブと同じ。土台の既定のセーブに比べて足したキーは ci4Mode だけ）' if h.get('T8_no_new_key') is True else '通らない：' + json.dumps(t8, ensure_ascii=False)[:600])
              + f'。参考：大きさの差 {t8.get("diff")} バイト（ci4Mode の分 {t8.get("keyLen")} バイト）', t8)

# ---- T2 まとめ（ヘッドレス＋ブラウザ） ----
u = J('ui.json')
cks = {c['id']: c for c in (u or {}).get('checks', [])}
if h is None or u is None: miss('T2', [n for n, x in [('hl.json', h), ('ui.json', u)] if x is None])
else:
    bad, unv = [], []
    if h.get('T2_newSeason_strict') is not True: bad.append('ヘッドレス：' + json.dumps((h.get('why') or {}).get('T2_newSeason_strict'), ensure_ascii=False)[:400])
    c = cks.get('T2b-browser-mgr')
    if not c: unv.append('ブラウザの監督の新しいゲームの確かめが無い')
    elif c['st'] != 'PASS': bad.append('ブラウザ（監督）：' + json.dumps(c.get('v'), ensure_ascii=False)[:400])
    c = cks.get('T2b-browser-player')
    if not c: unv.append('ブラウザの選手の新しいゲームの確かめが無い')
    elif c['st'] == 'FAIL': bad.append('ブラウザ（選手）：' + json.dumps(c.get('v'), ensure_ascii=False)[:300])
    elif c['st'] == 'UNVERIFIED': unv.append('ブラウザ（選手）：始めた時点でリーグが無い（未確認）')
    ticks = [cks.get(f'T7-tick[{w}]') for w in (320, 360, 390, 412)]
    if any(x is None for x in ticks): unv.append('「プレーの設定」の項目の右の確かめ（T7-tick）が無い幅がある')
    elif any(x['st'] != 'PASS' for x in ticks): bad.append('「プレーの設定」の CI4 の項目の右が strict でない幅がある')
    put('T2', 'FAIL' if bad else ('UNVERIFIED' if unv else 'PASS'), '；'.join(bad + unv) or 'ヘッドレス4つの設定・ブラウザの新しいゲーム（監督2つ・選手）で最初の試合の前に strict・inSave 真、「プレーの設定」の項目の右が strict',
        {'headless': (h.get('why') or {}).get('T2_newSeason_strict'), 'browserMgr': (cks.get('T2b-browser-mgr') or {}).get('v'), 'browserPlayer': (cks.get('T2b-browser-player') or {}).get('st')})

# ---- T6 strict（既定）で自動の中央 0 ----
def gsel(o, sel): return (((o.get('last') or {}).get('guard')) or {}).get(sel)
t6n = ['t6_2004_601.json', 't6_2011_602.json']; t6 = {n: J(n) for n in t6n}
if any(v is None for v in t6.values()): miss('T6', [n for n, v in t6.items() if v is None])
else:
    bad, info = [], {}
    for n, o in t6.items():
        if o.get('hd') != HD: bad.append(f'{n}：版が {HD} でない')
        if o.get('mode') != 'default' or o.get('modeSeen') != 'strict' or o.get('modeInSave') is not True: bad.append(f'{n}：既定のモードが strict でない（mode {o.get("mode")}・modeSeen {o.get("modeSeen")}・inSave {o.get("modeInSave")}）')
        if o.get('errors'): bad.append(f'{n}：誤り {len(o["errors"])}')
        G = gsel(o, 'strict'); GA = gsel(o, 'all')
        if not G or not G.get('ok'): bad.append(f'{n}：getCi4Guard（strict）が読めない'); continue
        if (G.get('ver') or {}).get('guard') != VER: bad.append(f'{n}：ガードの版が {VER} でない')
        A = G.get('auto') or {}
        if not A.get('n'): bad.append(f'{n}：strict の自動の判断が 0 件')
        for k in AUTO0 + ['planEndCenter', 'planRouteCenter']:
            if A.get(k) != 0: bad.append(f'{n}：自動の {k} が {A.get(k)}')
        oth = (G.get('modes') or {}).get('other')
        if oth: bad.append(f'{n}：strict でない試合 {oth}')
        if GA and (GA.get('modes') or {}).get('other'): bad.append(f'{n}：全部の集計で strict でない試合 {GA["modes"]["other"]}')
        info[n] = {'autoN': A.get('n'), 'reqRate': (A.get('reqCenter') or 0) / A['n'] if A.get('n') else None, 'agrRate': (A.get('agrCenter') or 0) / A['n'] if A.get('n') else None,
                   'planN': A.get('planN'), 'planRouteN': A.get('planRouteN'), 'actCenter（実際の中央の失投・自動の判断の球）': A.get('actCenter'), 'actN': A.get('actN'),
                   'manual（手動の指定。別に数える）': G.get('manual'), 'games': G.get('games'), 'modes': G.get('modes')}
    put('T6', 'FAIL' if bad else 'PASS', '；'.join(bad) or '既定（setCi4Mode を呼ばない）の2シーズンで strict の自動の要求・合意・対案・計画の終わり・分岐の候補の中央 0（0.000%）・strict でない試合 0。手動と実際の中央の失投は別に出す', info)

# ---- T7 ブラウザ ----
if u is None: miss('T7', ['ui.json'])
else:
    want = [f'T7-{k}[{w}]' for w in (320, 360, 390, 412) for k in ('text', 'tick', 'orphan', 'day')]
    lack = [k for k in want if k not in cks]; badk = [k for k in want if k in cks and cks[k]['st'] != 'PASS']
    if lack: put('T7', 'UNVERIFIED' if not badk else 'FAIL', '確かめが無い：' + '・'.join(lack) + (('；通らない：' + '・'.join(badk)) if badk else ''))
    else: put('T7', 'FAIL' if badk else 'PASS', ('通らない：' + '・'.join(badk)) if badk else '縦 320・360・390・412 で、モードの窓の写真・説明（legacy に「初期値」なし・strict が「新しいゲームの初期値」）・1文字だけの行 0・1日進めて誤り 0',
              {'shots': u.get('shots')})

# ---- T9 性能（静かな時間） ----
qj = J('quiet.json', QD)
if qj is None: miss('T9', ['quiet.json'])
elif qj.get('quiet') != 1: put('T9', 'UNVERIFIED', f'静かな時間にならなかったので測っていない（待った {qj.get("waited")} 秒）', qj)
else:
    grp = collections.defaultdict(list); bad = []
    for k in (1, 2, 3):
        for hd, m in ((HD, 'default'), (BHD, 'strict'), (BHD, 'legacy')):
            o = J(f'perf_{m}_{hd}_{k}.json', QD)
            if o is None: bad.append(f'perf_{m}_{hd}_{k}.json が無い'); continue
            exp = 'strict' if m in ('default', 'strict') else 'legacy'
            if o.get('modeSeen') != exp: bad.append(f'perf_{m}_{hd}_{k}：モードが {exp} でない（{o.get("modeSeen")}）')
            grp[(hd, m)].append(o['cpuMs'])
    if bad: put('T9', 'UNVERIFIED', '；'.join(bad))
    else:
        md = {f'{hd}_{m}': statistics.median(v) for (hd, m), v in grp.items()}
        r = md[f'{HD}_default'] / md[f'{BHD}_strict']; ref = md[f'{HD}_default'] / md[f'{BHD}_legacy']
        put('T9', 'PASS' if r <= 1.02 else 'FAIL', f'新版の既定／土台の strict の CPU 時間の中央値の比 {r:.4f}（基準 1.02 以下）。参考：新版の既定／土台の既定（legacy）{ref:.4f}（strict そのものの重さ）',
            {'ratio': r, 'refRatioVsLegacy': ref, 'median': md, 'runs': {f'{a}_{b}': v for (a, b), v in grp.items()}})

# ---- T10 全体の回帰試験（r133 を r132 とくらべる） ----
t10 = T('t10_reg.txt')
if t10 is None: miss('T10', ['t10_reg.txt'])
else:
    rows = {m.group(1): (int(m.group(2)), int(m.group(3)), bool(m.group(4))) for m in re.finditer(r'^比べ\s+(\S+)\s+比べた項目\s*(\d+)\s+新しく不合格\s*(\d+)[^\n]*?(消えた項目で未確認)?$', t10, re.M)}
    want = [k for k in rows if k.startswith('r132')]
    if not want: put('T10', 'UNVERIFIED', f'r132 との比べの行が無い：{sorted(rows)}')
    elif any(rows[k][0] == 0 for k in want): put('T10', 'UNVERIFIED', '比べた項目が 0：' + str(rows))
    elif sum(rows[k][1] for k in want) == 0 and any(rows[k][2] for k in want): put('T10', 'UNVERIFIED', '新しく不合格は 0 だが消えた項目がある（確かめられない）', rows)
    else:
        nf = sum(rows[k][1] for k in want)
        put('T10', 'PASS' if nf == 0 else 'FAIL', '；'.join(f'{k}：新しく不合格 {rows[k][1]}（比べた項目 {rows[k][0]}）' for k in want) + '（基準 0）', rows)

# ---- T11 独立した審査 ----
t11 = T('t11_review.txt')
if t11 is None: miss('T11', ['t11_review.txt'])
else:
    m = re.search(r'^判定\s*[:：]\s*(ship|fix|rebuild)\b', t11, re.M); c = re.search(r'^重大\s*(\d+)\s*・\s*中\s*(\d+)\s*・\s*軽\s*(\d+)', t11, re.M)
    if not m or not c: put('T11', 'UNVERIFIED', '行頭の「判定：」の行、または行頭の「重大 N・中 N・軽 N」の行が無い')
    else:
        ok = m.group(1) == 'ship' and c.group(1) == '0' and c.group(2) == '0'
        put('T11', 'PASS' if ok else 'FAIL', f'判定：{m.group(1)}・重大 {c.group(1)}・中 {c.group(2)}・軽 {c.group(3)}（基準 ship・重大 0・中 0）')

# ---- T12 PRG2 の配球の理由（PRG-1 の strict のシーズンと同じ基準：prg1_judge.py P5 の1シーズンの確かめを写した） ----
o = J('t12.json')
if o is None: miss('T12', ['t12.json'])
else:
    a = o.get('agg') or {}; e = []
    if o.get('hd') != HD or o.get('mode') != 'default' or o.get('modeSeen') != 'strict' or o.get('modeInSave') is not True: e.append(f'版・モードがちがう（hd {o.get("hd")}・mode {o.get("mode")}・modeSeen {o.get("modeSeen")}・inSave {o.get("modeInSave")}）')
    for k in ('games', 'reasons', 'noOut', 'a', 'b', 'bN', 'c', 'center', 'cls', 'A', 'rep', 'd', 'p9', 'nw', 'ia', 'fired', 'skipSel'):
        if k not in a: e.append(f'数 {k} が無い（道具の版がちがう）')
    if not a.get('games'): e.append('試合 0')
    if not a.get('reasons'): e.append('理由 0')
    if o.get('errors'): e.append(f'誤り {len(o["errors"])}')
    if a.get('noOut'): e.append(f'出力の無い理由 {a["noOut"]}')
    if a.get('a'): e.append(f'(a) {a["a"]}')
    if a.get('b'): e.append(f'(b) {a["b"]}')
    c = a.get('c') or {}; cm = sum((c.get(k) or [0, 0])[1] for k in ('pitch', 'zone', 'pitcher'))
    if cm: e.append(f'(c) {cm}')
    d = a.get('d') or {}; dd = []
    for k, v in (d.get('prg2') or {}).items():
        ov = (d.get('orig') or {}).get(k, [0, 0, 0])
        if v[1] > ov[1]: dd.append(f'{k}:{v[1]}>{ov[1]}')
    for k, v in (d.get('prg2Cond') or {}).items():
        ov = (d.get('origCond') or {}).get(k, [0, 0, 0, 0, 0, 0])
        if v[1] > ov[1] or (len(v) > 4 and v[4] > ov[4]): dd.append(f'cond {k}')
    if not d.get('prg2'): e.append('(d) の数が無い')
    if dd: e.append('(d) ' + ','.join(dd[:6]))
    cen = a.get('center') or {}
    if cen.get('slot') or cen.get('words'): e.append(f'中央 slot {cen.get("slot")}・words {cen.get("words")}')
    cl = a.get('cls') or {}
    for k in ('exc', 'phase', 'actorBad', 'tacticBad'):
        if cl.get(k): e.append(f'分類 {k} {cl[k]}')
    if 'tacticBad' not in cl: e.append('分類 tacticBad の数が無い（道具が古い）')
    nw = a.get('nw') or {}
    for k in ('reqBad', 'ruleBad', 'anchorBad', 'phaseBad', 'mReqBad', 'fbBad', 'onceBad', 'mutexBad', 'unknown', 'center'):
        if nw.get(k): e.append(f'新しい文面 {k} {nw[k]}')
    for k in ('slotT', 'slotRow'):
        if (nw.get(k) or [0, 0])[1]: e.append(f'新しい文面の差し込みの不一致 {k} {nw[k][1]}/{nw[k][0]}')
    if sum((nw.get('badV') or {}).values()): e.append(f'新しい文面の確かめの不成立 badV {sum(nw["badV"].values())}')
    ia = a.get('ia') or {}
    if ia.get('engOnlyRows'): e.append(f'原子：エンジンだけにある原子の行 {ia["engOnlyRows"]}')
    if ia.get('err'): e.append(f'原子の照らしの誤り {ia["err"]}')
    if not ia.get('rows'): e.append('原子を照らした行 0')
    if a.get('skipSel'): e.append(f'選ばない既存の文面が選ばれた {a["skipSel"]}')
    dc = o.get('dictChk') or {}
    if not dc: e.append('辞書の照らし（dictChk）が無い')
    elif dc.get('variantBad') or dc.get('meaningBad'): e.append(f'辞書の TSV とエンジンの辞書がちがう：文面 {dc.get("variantBad")}・意味 {dc.get("meaningBad")}')
    e1 = o.get('e1')
    if not e1: e.append('E1 が無い')
    elif not e1.get('rows') or e1.get('noSnap') or e1.get('bad') or e1.get('err'): e.append(f'E1：行 {e1.get("rows")}・写しなし {e1.get("noSnap")}・不一致 {e1.get("bad")}・誤り {e1.get("err")}')
    put('T12', 'FAIL' if e else 'PASS', '；'.join(e) or '既定（strict）の1シーズンで PRG-1 の strict のシーズンと同じ確かめがすべて通る（新しい文面の確かめの不成立 0・中央の名前 0・記録の文とちがう 0）',
        {'games': a.get('games'), 'lost': a.get('lost'), 'rows': a.get('rows'), 'reasons': a.get('reasons'), 'new': {k: nw.get(k) for k in ('n', 'nR', 'nM', 'keptInView')}, 'center': cen, 'e1rows': (e1 or {}).get('rows')})

order = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12', 'U']
R.sort(key=lambda r: order.index(r['id']) if r['id'] in order else 99)
for r in R: print(f"{r['id']}\t{r['st']}\t{r['why']}")
cc = collections.Counter(r['st'] for r in R)
print(f"B2A4_JUDGE 合格 {cc.get('PASS', 0)}・不合格 {cc.get('FAIL', 0)}・未確認 {cc.get('UNVERIFIED', 0)}")
with open(os.path.join(D, 'b2a4_judge.json'), 'w', encoding='utf-8') as f: json.dump(R, f, ensure_ascii=False, indent=1)
