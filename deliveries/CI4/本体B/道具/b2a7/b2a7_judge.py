# CI4 本体B-2a-7 の判定の台本（計画 deliveries/CI4/本体B/CI4_BODY_B2a7_PLAN.md §3 の T1〜T6）。T1 の組み立てのあと・ほかの試験の前に書いた。書いた時刻はファイルの保存の時刻を見ること。
# b2a6/b2a6_judge.py を写して、B-2a-7 の基準に合わせて書きなおした（基準はゆるめない）。
# python3 -I b2a7_judge.py <H（$S/out/ci4b2a7/t）> <組み立ての dir（$S/out/ci4b2a7/build_O57zh3f）> [<土台の b2a5 の結果（結果/b2a5/ui_after.json）>]
# 入力：組み立ての dir の t1_build.json・mods_diff_tm_O53_99_zzci4b.js.diff。H の hl.json（b2a6/b2a6_hl.js を新版 headless171f・土台 headless171e で回した物）・ui.json（b2a7_ui.js）・
#   t7_b2a5.json（b2a5/b2a5_ui.js をこの版で回した結果）・t8_reg.txt（r135〔O57zh3f〕を r133 とくらべた行と same_hl_legacy の行。無ければ未確認）・t9_review.txt（独立した審査。無ければ未確認）。
# 計画の T2＝hl.json の B-2a-6 の T2〜T5 の確かめ（内部では H2〜H5 として当て、まとめて T2 にする）。T5（okN）は、土台（O57zh3e）もすでに直っているので、
#   「新版が strict を置き、土台とも同じ答え」を基準にする（b2a6_hl.js の T5_okN の印は「土台は置かない」を求める B-2a-6 用なので見ない）。
# 計画の T3＝ui.json（B-2a-6 の T6 (a)〜(f)。(d) は b2a7_ui.js が新しい文と wrap の行の数 3 以下を見る）、T4＝t7_b2a5.json、T5＝t8_reg.txt、T6＝t9_review.txt。
# 書き出し：H の b2a7_judge.json。1行に1つの試験と、最後に「B2A7_JUDGE 合格 N・不合格 N・未確認 N」。性能は測らない（計画 §3 の注）。
import json, os, re, sys, collections
D = sys.argv[1]; BD = sys.argv[2] if len(sys.argv) > 2 else D
B5 = sys.argv[3] if len(sys.argv) > 3 else '/home/user/fastapi/deliveries/CI4/本体B/結果/b2a5/ui_after.json'
R = []
def put(tid, st, why, info=None): R.append({'id': tid, 'st': st, 'why': why, 'info': info})
def J(n, d=None):
    p = n if os.path.isabs(n) else os.path.join(d or D, n)
    if not os.path.exists(p): return None
    with open(p, encoding='utf-8') as f: return json.load(f)
def T(n):
    p = n if os.path.isabs(n) else os.path.join(D, n)
    if not os.path.exists(p): return None
    with open(p, encoding='utf-8', errors='replace') as f: return f.read()
def miss(tid, names): put(tid, 'UNVERIFIED', '入力が無い：' + '・'.join(names))
def js(x, n=500): return json.dumps(x, ensure_ascii=False)[:n]
NAME, BASE, HD, BHD, HTML = 'O57zh3f', 'O57zh3e', 'headless171f', 'headless171e', 'dot-npb.O57zh3f.html'
WIDTHS = (320, 360, 390, 412)

# ---- T1 組み立て ----
b = J('t1_build.json', BD)
if b is None: miss('T1', ['t1_build.json'])
else:
    bad = []
    if b.get('name') != NAME or b.get('base') != BASE: bad.append(f'版・土台が {NAME}・{BASE} でない：{b.get("name")}・{b.get("base")}')
    if b.get('rbcExit') != 0: bad.append(f'組み立ての exit が 0 でない（{b.get("rbcExit")}）')
    if b.get('refusedOrWarning', 1) != 0: bad.append(f'refused／WARNING が {b.get("refusedOrWarning")}')
    g, gb = b.get('guards') or {}, b.get('guardsBase') or {}
    if not g or g != gb: bad.append('ガードが土台のガードと同じでない：' + js({'new': g, 'base': gb}, 400))
    if g.get('outside_factory_identical') is not True: bad.append('outside_factory_identical が真でない')
    if g.get('final1035_only_det_pow_rewrites') is not True: bad.append('final1035_only_det_pow_rewrites が真でない')
    if not g.get('final1035_sha256') or g.get('final1035_sha256') != gb.get('final1035_sha256'): bad.append('凍結区間の sha256 が土台とちがう')
    if sorted(b.get('moduleDiff') or []) != ['tm_O53_99_zzci4b.js']: bad.append('モジュールの差が zzci4b だけでない：' + str(b.get('moduleDiff')))
    if sorted(b.get('headlessDiff') or []) != ['engine.js']: bad.append('ヘッドレスの差が engine.js だけでない：' + str(b.get('headlessDiff')))
    dl = T(os.path.join(BD, 'mods_diff_tm_O53_99_zzci4b.js.diff'))
    if dl is None: bad.append('zzci4b の差のファイルが無い')
    else:
        ch = [l for l in dl.split('\n') if l[:1] in ('<', '>')]   # 空の行を数えない（試験の前に直した）
        if len(ch) != 2 or not all('const CI4G_MODE_SUB = {' in l for l in ch): bad.append(f'zzci4b の差の行が CI4G_MODE_SUB の1行だけでない（{len(ch)} 行）')
    if b.get('rngGrep', 1) != 0: bad.append('乱数を呼ぶ所が増えた：' + str(b.get('rngHits')))
    put('T1', 'FAIL' if bad else 'PASS', '；'.join(bad) or 'exit 0・refused／WARNING 0・ガードが土台と同じ（凍結区間の sha256 も同じ）・モジュールの差 zzci4b の CI4G_MODE_SUB の1行だけ・ヘッドレスの差 engine.js だけ・乱数を呼ぶ所 0',
        {k: b.get(k) for k in ('moduleDiff', 'headlessDiff', 'rngGrep', 'rbcExit', 'refusedOrWarning')} | {'sha256': g.get('final1035_sha256')})

# ---- 計画の T2（b2a6/b2a6_hl.js を新版 headless171f・土台 headless171e で回した物。B-2a-6 の T2〜T5 を H2〜H5 として当て、あとでまとめる） ----
h = J('hl.json')
if h is None:
    for t in ('H2', 'H3', 'H4', 'H5'): miss(t, ['hl.json'])
else:
    W = h.get('why') or {}
    hd_bad = [] if (h.get('hdNew') == HD and h.get('hdBase') == BHD) else [f'版が {HD}・{BHD} でない：{h.get("hdNew")}・{h.get("hdBase")}']
    # T2：4つの別々の設定で、最初の試合の前に strict・inSave 真、年が設定どおり
    w2 = W.get('T2_newSeason_strict')
    if 'T2_newSeason_strict' not in h or not isinstance(w2, dict): miss('H2', ['hl.json の T2_newSeason_strict'])
    else:
        bad = list(hd_bad); cs = w2.get('cases') or []
        if len(cs) != 4: bad.append(f'設定の数が 4 でない（{len(cs)}）')
        if len({json.dumps(c.get('cfg'), sort_keys=True) for c in cs}) != len(cs): bad.append('同じ設定がある')
        if len({(c.get('team'), c.get('yearDate'), c.get('events')) for c in cs}) != len(cs): bad.append('できたリーグ（球団・年・イベント）が別々でない')
        if sum(1 for c in cs if c.get('wantEvents')) != 1: bad.append('custom（events on）の設定が1つでない')
        for c in cs:
            t = c.get('tag'); b0 = c.get('before') or {}; a0 = c.get('after') or {}
            if not (b0.get('mode') == 'strict' and b0.get('inSave') is True and b0.get('key') == 'strict' and b0.get('myGames') == 0): bad.append(f'{t}：最初の試合の前に strict・inSave 真でない {js(b0, 200)}')
            if c.get('yearDate') != c.get('year'): bad.append(f'{t}：dateOf の年 {c.get("yearDate")} が設定の年 {c.get("year")} でない')
            if c.get('year') != 2004 and c.get('lgYear') != c.get('year'): bad.append(f'{t}：lgYear {c.get("lgYear")} が設定の年 {c.get("year")} でない')
            if c.get('year') == 2004 and c.get('lgYear') not in (None, 2004): bad.append(f'{t}：lgYear {c.get("lgYear")}')
            if a0.get('Sy') != c.get('year'): bad.append(f'{t}：最初の試合のあとの N.S.y {a0.get("Sy")} が設定の年 {c.get("year")} でない')
            if a0.get('mode') != 'strict' or (a0.get('myGames') or 0) < 1: bad.append(f'{t}：最初の試合のあと {js(a0, 200)}')
            if c.get('warnings'): bad.append(f'{t}：newSeason の warnings {js(c.get("warnings"), 200)}')
            if bool(c.get('events')) != bool(c.get('wantEvents')): bad.append(f'{t}：イベントの設定が効いていない（opt.ev {c.get("optEv")}）')
        if h.get('T2_newSeason_strict') is not True and not bad: bad.append('道具の判定が FAIL')
        put('H2', 'FAIL' if bad else 'PASS', '；'.join(bad) or '4つの別々の設定（' + '・'.join(f'{c.get("tag")}→{c.get("date0")}' for c in cs) + '）で最初の試合の前に strict・inSave 真、dateOf・lgYear・最初の試合のあとの N.S.y が設定の年',
            [{k: c.get(k) for k in ('tag', 'year', 'lgYear', 'yearDate', 'date0', 'optEv', 'before', 'after')} for c in cs])
    # T3：新版と土台で、既定（strict）・legacy の 30 試合のセーブの文字・乱数が同じ
    w3 = W.get('T3_same_as_base')
    if 'T3_same_as_base' not in h or not isinstance(w3, list): miss('H3', ['hl.json の T3_same_as_base'])
    else:
        bad = list(hd_bad)
        if h.get('games') != 30: bad.append(f'試合の数が 30 でない（{h.get("games")}）')
        want = {(2004, 601, 'default'), (2011, 602, 'default'), (2004, 601, 'legacy'), (2011, 602, 'legacy')}
        if {(r.get('y'), r.get('seed'), r.get('mode')) for r in w3} != want or len(w3) != 4: bad.append('年・種・モードの組が計画とちがう：' + js([(r.get('y'), r.get('seed'), r.get('mode')) for r in w3], 200))
        for r in w3:
            t = f'{r.get("y")}/{r.get("seed")}/{r.get("mode")}'; em = 'strict' if r.get('mode') == 'default' else 'legacy'; ei = r.get('mode') == 'default'
            for v in ('new', 'base'):
                x = r.get(v) or {}
                if not (x.get('m0') == em and x.get('i0') is ei and x.get('m1') == em and x.get('i1') is ei): bad.append(f'{t}：{v} のモードが {em} でない（前 {x.get("m0")}/{x.get("i0")}・後 {x.get("m1")}/{x.get("i1")}）')
                if x.get('myGames') != 30: bad.append(f'{t}：{v} の試合 {x.get("myGames")}')
                if x.get('hasKey') is not ei: bad.append(f'{t}：{v} のセーブの ci4Mode のキー {x.get("hasKey")}')
            if (r.get('new') or {}).get('save') != (r.get('base') or {}).get('save'): bad.append(f'{t}：セーブの文字がちがう')
            if (r.get('new') or {}).get('rng') != (r.get('base') or {}).get('rng'): bad.append(f'{t}：乱数の状態がちがう')
        if h.get('T3_same_as_base') is not True and not bad: bad.append('道具の判定が FAIL')
        put('H3', 'FAIL' if bad else 'PASS', '；'.join(bad) or '新版と土台で、既定（strict）・setCi4Mode legacy の 30 試合（2004／601・2011／602）のセーブの文字・乱数の状態が同じ（モードも出力で確かめた）',
            [{'y': r.get('y'), 'seed': r.get('seed'), 'mode': r.get('mode'), 'save': (r.get('new') or {}).get('save'), 'rng': (r.get('new') or {}).get('rng')} for r in w3])
    # T4：土台のキーの無いセーブを新版で読むと legacy・inSave 偽、10 試合で土台と同じ・キーが増えない
    w4 = W.get('T4_old_save_legacy')
    if 'T4_old_save_legacy' not in h or not isinstance(w4, dict): miss('H4', ['hl.json の T4_old_save_legacy'])
    else:
        bad = list(hd_bad); nl = w4.get('newLoad') or {}; na = w4.get('newAfter') or {}; bl = w4.get('baseLoad') or {}
        if h.get('games4') != 10: bad.append(f'試合の数が 10 でない（{h.get("games4")}）')
        if w4.get('fileHasKey') is not False: bad.append('土台のセーブにキーがある（キーの無いセーブになっていない）')
        if not (nl.get('mode') == 'legacy' and nl.get('inSave') is False): bad.append(f'新版で読んだモード {js(nl, 120)}')
        if not (na.get('mode') == 'legacy' and na.get('inSave') is False): bad.append(f'新版で 10 試合のあとのモード {js(na, 120)}')
        if not (bl.get('mode') == 'legacy' and bl.get('inSave') is False): bad.append(f'土台で読んだモード {js(bl, 120)}')
        n, bb = w4.get('new') or {}, w4.get('base') or {}
        if not n.get('save') or n.get('save') != bb.get('save') or n.get('rng') != bb.get('rng'): bad.append('10 試合のあとのセーブの文字・乱数が土台とちがう')
        if n.get('hasKey') is not False or bb.get('hasKey') is not False: bad.append(f'10 試合のあとのセーブにキーがある（新版 {n.get("hasKey")}・土台 {bb.get("hasKey")}）')
        if n.get('myGames') != (w4.get('games0') or 0) + 10 or bb.get('myGames') != n.get('myGames'): bad.append(f'試合の数 {n.get("myGames")}・{bb.get("myGames")}')
        if h.get('T4_old_save_legacy') is not True and not bad: bad.append('道具の判定が FAIL')
        put('H4', 'FAIL' if bad else 'PASS', '；'.join(bad) or '土台のキーの無いセーブを新版で読むと legacy・inSave 偽、10 試合のあとも legacy で、セーブの文字・乱数が土台と同じ・キーが増えない',
            {'newLoad': nl, 'save': n.get('save'), 'rng': n.get('rng')})
    # T5：okN の単体（N.L.players が配列）＋ B-2a-4 の U1〜U5
    w5 = W.get('T5_okN')
    us = ['U1_new_league_strict', 'U2_existing_keyless_stays', 'U3_create_false_untouched', 'U4_shadow_stays', 'U5_no_league_create_false']
    if 'T5_okN' not in h or not isinstance(w5, dict): miss('H5', ['hl.json の T5_okN'])
    else:
        bad = list(hd_bad); nw, bs = w5.get('new') or {}, w5.get('base') or {}
        for v, x, ek, em, ei in (('新版', nw, 'strict', 'strict', True), ('土台', bs, 'strict', 'strict', True)):   # B-2a-7：土台 O57zh3e もすでに直っている
            iT, iF = x.get('createTrue') or {}, x.get('createFalse') or {}
            if not (iT.get('rebuilt') is True and iT.get('playersObj') is True and (iT.get('nPlayers') or 0) > 100): bad.append(f'{v}：元の getN がリーグを作りなおしていない {js(iT, 200)}')
            if iT.get('key') != ek: bad.append(f'{v}：作りなおしたリーグの ci4Mode が {iT.get("key")}（基準 {ek}）')
            g = iT.get('getCi4Mode') or {}
            if not (g.get('mode') == em and g.get('inSave') is ei): bad.append(f'{v}：getCi4Mode {js(g, 120)}（基準 {em}・{ei}）')
            if not (iF.get('ret') is None and iF.get('same') is True and iF.get('key') is None and iF.get('arr') is True): bad.append(f'{v}：create 偽で何かが変わった {js(iF, 200)}')
        badU = [k for k in us if h.get(k) is not True]
        if badU: bad.append('新版で U が通らない：' + '・'.join(badU))
        if json.dumps(nw, sort_keys=True) != json.dumps(bs, sort_keys=True): bad.append('新版と土台の答えがちがう')   # B-2a-7（道具の T5_okN の印は B-2a-6 用なので見ない）
        put('H5', 'FAIL' if bad else 'PASS', '；'.join(bad) or 'N.L.players が配列のリーグ（create 真）：元の getN が作りなおし、新版は strict を置き、土台 O57zh3e と同じ答え。create 偽は両方とも null で何も変えない。新版で U1〜U5 が全部通る',
            {'new': nw, 'base': bs, 'U': {k: h.get(k) for k in us}})

# ---- 計画の T3 ブラウザ（b2a7_ui.js。B-2a-6 の T6 (a)〜(f) の確かめの名前のまま） ----
u = J('ui.json')
if u is None: miss('T3', ['ui.json'])
else:
    cks = {c['id']: c for c in u.get('checks', [])}
    want = [f'T6{k}[{w}]' for w in WIDTHS for k in 'abcdef']
    lack = [k for k in want if k not in cks]; badk = [k for k in want if k in cks and cks[k]['st'] != 'PASS']
    bad = []
    if u.get('html') != HTML: bad.append(f'版が {HTML} でない：{u.get("html")}')
    od = u.get('outDir') or ''
    for w in WIDTHS:
        f = ((cks.get(f'T6a[{w}]') or {}).get('v') or {}).get('file')
        if not f or not os.path.exists(os.path.join(od, f)): bad.append(f'「プレーの設定」の写真が無い（縦 {w}）')
    if u.get('err'): bad.append('道具の誤りで止まった：' + str(u.get('err'))[:200])
    if badk or bad: put('T3', 'FAIL', '；'.join((['通らない：' + '・'.join(badk)] if badk else []) + bad + (['確かめが無い：' + '・'.join(lack)] if lack else [])), {k: (cks.get(k) or {}).get('v') for k in badk[:6]})
    elif lack: put('T3', 'UNVERIFIED', '確かめが無い：' + '・'.join(lack))
    else: put('T3', 'PASS', '縦 320・360・390・412 で (a)「プレーの設定」の写真・CI4 の行の右が strict、(b) 新しいゲームのカーソル＝✓＝strict、(c) 前の版のセーブのカーソル＝✓＝legacy、(d) 新しい説明の文・1文字だけの行 0・省略 0、(e) Enter だけではモードが変わらない、(f) 1日進めて誤り 0',
              {'shots': u.get('shots'), 'ref': [c.get('v') for c in u.get('checks', []) if c['id'].startswith('REF')]})

# ---- 計画の T4 選手カードの修正が残る（b2a5_ui.js） ----
t7 = J('t7_b2a5.json')
if t7 is None: miss('T4', ['t7_b2a5.json'])
else:
    bad = []; ck = t7.get('checks') or []
    if t7.get('html') != HTML: bad.append(f'版が {HTML} でない：{t7.get("html")}')
    base = J(B5)
    ids = [c['id'] for c in (base or {}).get('checks', [])] or ['進めた', '1 タイルの値が得点圏打率（RAB／RH）', '1b 終盤接戦の打率と取りちがえていない例がある', '2 得点圏40打数以上は「規定未満」と書かない（順位が出る）', '2b 得点圏の打数が少ない選手は「規定未満」', '3 指標タブで二軍成績をタップすると開く・もう一度でとじる', '3b 画面の二軍成績のカードをタップした（写真で開いたのを見る）', '誤り 0']
    if base and any(c['st'] != 'PASS' for c in base.get('checks', [])): bad.append('土台の結果に PASS でない項目がある（くらべられない）')
    got = {c['id']: c['st'] for c in ck}
    lack = [i for i in ids if i not in got]; nf = [i for i, s in got.items() if s != 'PASS']
    if lack: bad.append('土台にある項目が無い：' + '・'.join(lack))
    if nf: bad.append('PASS でない：' + '・'.join(nf))
    put('T4', 'FAIL' if bad else 'PASS', '；'.join(bad) or f'b2a5_ui.js の {len(ck)} 項目が全部 PASS（B-2a-5 の O57zh3d の結果と同じ項目）', {'checks': got, 'baseFile': B5 if base else None})

# ---- 計画の T5 全体の回帰試験（r135〔O57zh3f〕を r133 とくらべる・same_hl_legacy） ----
t8 = T('t8_reg.txt')
if t8 is None: miss('T5', ['t8_reg.txt'])
else:
    rows = {m.group(1): (int(m.group(2)), int(m.group(3)), int(m.group(4))) for m in re.finditer(r'^比べ\s+(\S+)\s+比べた項目\s*(\d+)\s+新しく不合格\s*(\d+)\s+消えた項目\s*(\d+)', t8, re.M)}
    want = [k for k in rows if k.startswith('r133') and k.endswith('r135')]
    sl = re.findall(r'^same_hl_legacy\b.*?SAME-ALL\s+(PASS|FAIL)', t8, re.M)
    if not want: put('T5', 'UNVERIFIED', f'r133→r135 の比べの行が無い：{sorted(rows)}')
    else:
        k = want[0]; n, nf, nv = rows[k]; bad, unv = [], []
        if n == 0: unv.append('比べた項目が 0')
        if nf: bad.append(f'新しく不合格 {nf}')
        if nv: (bad if nf else unv).append(f'消えた項目 {nv}')
        if not sl: unv.append('same_hl_legacy の SAME-ALL の行が無い')
        elif sl[-1] != 'PASS': bad.append('same_hl_legacy が SAME-ALL FAIL')
        put('T5', 'FAIL' if bad else ('UNVERIFIED' if unv else 'PASS'), '；'.join(bad + unv) or f'{k}：比べた項目 {n}・新しく不合格 0・消えた項目 0、same_hl_legacy SAME-ALL PASS（same_hl は FAIL でもよい）',
            {'rows': rows, 'same_hl_legacy': sl})

# ---- 計画の T6 独立した審査（B-2a-6 と B-2a-7 を合わせて） ----
t9 = T('t9_review.txt')
if t9 is None: miss('T6', ['t9_review.txt'])
else:
    m = re.search(r'^判定\s*[:：]\s*(ship|fix|rebuild)\b', t9, re.M); c = re.search(r'^重大\s*(\d+)\s*・\s*中\s*(\d+)\s*・\s*軽\s*(\d+)', t9, re.M)
    if not m or not c: put('T6', 'UNVERIFIED', '行頭の「判定：」の行、または行頭の「重大 N・中 N・軽 N」の行が無い')
    else:
        ok = m.group(1) == 'ship' and c.group(1) == '0' and c.group(2) == '0'
        put('T6', 'PASS' if ok else 'FAIL', f'判定：{m.group(1)}・重大 {c.group(1)}・中 {c.group(2)}・軽 {c.group(3)}（基準 ship・重大 0・中 0）')

Hs = [r for r in R if r['id'] in ('H2', 'H3', 'H4', 'H5')]; R = [r for r in R if r['id'] not in ('H2', 'H3', 'H4', 'H5')]
sts = [r['st'] for r in Hs]
st2 = 'FAIL' if 'FAIL' in sts else ('UNVERIFIED' if ('UNVERIFIED' in sts or len(Hs) != 4) else 'PASS')
put('T2', st2, ' ／ '.join(f"{ {'H2': 'B-2a-6 の T2', 'H3': 'B-2a-6 の T3', 'H4': 'B-2a-6 の T4', 'H5': 'B-2a-6 の T5（B-2a-7 の基準）'}[r['id']]} {r['st']}：{r['why']}" for r in Hs) or '入力が無い：hl.json', {r['id']: r['info'] for r in Hs})
order = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6']
R.sort(key=lambda r: order.index(r['id']) if r['id'] in order else 99)
for r in R: print(f"{r['id']}\t{r['st']}\t{r['why']}")
cc = collections.Counter(r['st'] for r in R)
print(f"B2A7_JUDGE 合格 {cc.get('PASS', 0)}・不合格 {cc.get('FAIL', 0)}・未確認 {cc.get('UNVERIFIED', 0)}")
with open(os.path.join(D, 'b2a7_judge.json'), 'w', encoding='utf-8') as f: json.dump(R, f, ensure_ascii=False, indent=1)
