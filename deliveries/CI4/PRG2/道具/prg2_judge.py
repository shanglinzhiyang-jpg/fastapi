#!/usr/bin/env python3
# CI4 PRG2 判定の台本（計画 deliveries/CI4/PRG2/CI4_PRG2_PLAN.md §6 P1〜P16・U、§10 D7〜D9）。基準は計画 §6 をそのまま写す。基準を試験のあとで変えない。
# PRG-0 の正式の試験の前に commit する（計画 §6 の見出し）。書いた時刻はファイルの保存の時刻（git の commit）を見ること。
#  python3 -I prg2_judge.py <出力のフォルダ $H>                 → 各試験の PASS／FAIL／UNVERIFIED／PARTIAL と理由。<H>/prg2_judge.json に書く。
#  python3 -I prg2_judge.py --sample <出力のフォルダ $H>        → P8 の審査に渡す文の見本（層に分けた 200 文＋無作為の 100 文、記録の写しつき）を <H>/p8_sample.json・p8_sample.md に書く。
# 入力（すべて <H> の中。列の台本 道具/prg0/prg0_lane_*.sh・prg0_quiet.sh が書く）：
#  p1_build.json・build.json・p3_selftest.log・unit.json・h0_ai1.json・h1〜h8.json（＋.games.jsonl.gz）・p2_nocall_new.json・p2_nocall_base.json・p2_same_hl.log・
#  t2_state.json・qa_diff.txt・ui.json・save.json・save_ui.json・sizes.json・p12_perf.json、審査と台帳：p8_review.json・p15_review.txt・p16_ledger.tsv、回帰試験：p14_regcmp.json。
# 判定の決め（計画 §6・§10 D8・D9 の読み方。試験の前に書いた）：
#  ・P1：モジュールの差は tm_O37_10_alog.js・tm_O53_99_zzci4a.js・tm_O53_99_zzci4r.js、ヘッドレスの差は README.md・engine.js・headless-api.js。足した包み 0。
#        zzci4r の乱数の関数・N/S/V への書きこみ 0（組み立ての grep）。zzci4r が 1035 の区間（`const AI1035 = Object.freeze(` から `function simGameGen(` の前まで）で
#        宣言された関数を呼ぶ数 0、`FINAL_RULES` への書きこみ 0（この台本が HTML と道具/prg0/tm_O53_99_zzci4r.js を読んで数える）。
#  ・P3：既存 415・1,035 が入り（build.json）、移行表 415 行・既存の文面 1,035 行、門の試し（prg2_build.py --selftest）が PASS、新しく登録した文面の禁止の語・助詞の重ね 0。
#        既存の文面の禁止の語・助詞の重ねの数は別に出す（PRG2 が変えない物。合否に使わない。隠さない）。
#  ・P4：PRG-0 の場面は単体の試験の F1〜F12 だけ。全部 PASS なら PARTIAL（§6.1 の残りの CI は PRG-1 から）。1つでも落ちたら FAIL。
#  ・P5：8 シーズン（h1〜h8）が全部あること。各シーズン：試合 > 0・理由 > 0・誤り 0・出力の無い理由（noOut）0（確かめられない理由が残ると「0」と言えないため）・
#        (a) 0・(b) 0・(c) の不一致 0・(d) 確かめと条件の全部で PRG2 の通らない数 ≦ 1035 の記録の文の通らない数（cond は deepFail も）・中央（slot・words）0・
#        分類（exc・phase・actorBad・forcedNotM）0。AI の設定の組が4つ（AI2〜AI5）あること。h0（AI1・10 試合）：理由 0・誤り 0・進めた試合 10。
#  ・D7：A（文面を記録の文面に固定）で記録の文と同じでない数 0（数えた理由 > 0）。
#  ・P6：h1〜h8 の合計で Repeat-8＝prg2／n ≦ 0.02、かつ prg2／n ＜ orig／n（n > 0）。
#  ・P7：§4 の数を出せたら PASS（目標の 95% は新しい文面にかかる。PRG-0 は新しい文面 0）。発火確認済み＝記録の試合で1回以上選ばれ、照らし ok かつ確かめの不成立 0 の文面 ID。
#        作った場面だけで発火＝単体の試験の出力に出た登録ずみの文面 ID のうち、記録の試合で発火しなかった物。
#  ・P8：p8_review.json：verdict ship・factualErrors 0・unnatural／n ≦ 0.03・dupVariants 0・n ≧ 300。
#  ・P9：ヘッドレス（各シーズンの p9：checked > 0・sameBad 0・tierBad 0）＋ブラウザ（P9-live-before-after・P9-live-after-tab・P9-redraw）＋単体 F9・F12。
#  ・P10：save.json の9つが全部真＋save_ui.json の4つが PASS。
#  ・P11：ブラウザの P11-browser-headless が PASS。
#  ・P12：p12_perf.json が quiet 1・complete で、CPU 時間の比 (a)(b) ≦ 1.05、1行の文の p99 ≦ 2 ms、辞書とメモ judgeMB ≦ 8、9回のセーブの大きさが同じ。
#        あわせて h1（呼ぶ）と p2_nocall_base（土台）のセーブの大きさが同じ。HTML の増えた大きさを出す。quiet 0・無い → UNVERIFIED。
#  ・P13：ブラウザの P13-trk-lines・D5-alog-page が PASS、qa_diff.txt が QA-DIFF PASS（新しい A・B 0。tap_overlap・text_clip をふくむ live_trk の測り＝ボタンが隠れない）。
#  ・P14：p14_regcmp.json（新しい不合格 0・消えた項目 0）。無ければ UNVERIFIED。
#  ・P15：p15_review.txt に「判定：ship」と「重大 0・中 0・軽 N」の行。
#  ・P16：p16_ledger.tsv に CI-229〜284 の 56 項目、各行の状態が PASS／FAIL／未実施／条件つき、欠け・重なり 0。
#  ・U：単体の U1〜U5 が PASS＋門の試し PASS。原子の式は PRG-0 に無い（新しい意味 0）ので対象なしと書く。
# 版2（計画 §10 D18。PRG-0 の P15 の審査〔fix・中5・軽4〕のあと・判定の最後の回の前に書いた。厳しくする向きだけ。版1の出力 judge_pre1〜3 は残す）：
#  ・AOK：確かめの結果が無い（None）は「通った」に数えない（空の並び・0 だけ）。確かめなかった条件（skip）のある物は別に数える（P15 指摘5）。
#  ・P3：新しい文面の禁止の語・助詞の重ねは数えていないので 0 と書かず「対象なし（PRG-0 は新しい文面 0）」と書く（P15 指摘8）。
#  ・P5：forced で理由のある行の主体が M（監督の指定）の理由の数を gz から数え、0 でなければ不合格（監督の指定〔MANAGER・MANUAL〕の行は理由が無いので、
#        理由のある行は捕手・投手の判断。主体は段で決まる：要求 C・合意 P。P15 指摘1。版1の forcedNotM〔forced なら M〕は定義の誤りで、数は参考に出す）。
#  ・P6：シーズンごとに Repeat-8＝prg2／n ≦ 0.02 かつ prg2／n ＜ orig／n（合算で薄めない。P15 指摘3）。近い文（prg2_near.py：組み立ての重複の門と同じ定義）の
#        反復も出す。PRG-0 の gz には窓の全部の行（seq）が無く、理由のある行だけで窓を作る「およそ」の数なので、近い文は合否に使わず参考に書く（PRG-1 から合否）。
#        版1の参考の「節の集まり」（clPrg2・clOrig）は計画 §4 の定義どおりでない（P15 指摘4）ので、参考から外して近い文の数に置きかえる。
#  ・P7：発火確認済み＝記録の試合で選ばれ、照らし ok・不成立の欄が空の並びか 0。そのうち確かめなかった条件の無い物（全部確かめた）を別に出す。
import json, os, sys, re, gzip, glob, random, collections
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
SCR = '/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad'
HTML_NEW = os.path.join(SCR, 'out', 'dot-npb.O57zh2a.html')
MOD = os.path.join(HERE, 'prg0', 'tm_O53_99_zzci4r.js')
DIC = os.path.join(os.path.dirname(HERE), '辞書')
SEASONS = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'h7', 'h8']

args = [a for a in sys.argv[1:] if not a.startswith('--')]
D = args[0]
R = []
def put(tid, st, why, info=None): R.append({'id': tid, 'st': st, 'why': why, 'info': info})
def J(n):
    p = os.path.join(D, n)
    if not os.path.exists(p): return None
    try:
        with open(p, encoding='utf-8') as f: return json.load(f)
    except Exception: return None
def T(n):
    p = os.path.join(D, n)
    if not os.path.exists(p): return None
    with open(p, encoding='utf-8', errors='replace') as f: return f.read()
def miss(tid, names): put(tid, 'UNVERIFIED', '入力が無い：' + '・'.join(names))
def chk(o, cid):
    for c in (o or {}).get('checks', []):
        if c.get('id') == cid: return c
    return None
# 深い監査の不成立の欄（記録の行の audit.fail）は並び。空の並び・なし・0 を「通った」とする（計画 §10 D17。版1は空の並びを通らないと数えていた）
AOK = lambda f: f == 0 or (isinstance(f, list) and not f)   # 版2（D18）：None（確かめの結果が無い）は通さない
SKIP0 = lambda k: k is None or k == 0 or (isinstance(k, list) and not k)   # 確かめなかった条件が無い
def gz_rows(n):
    p = os.path.join(D, n + '.games.jsonl.gz')
    if not os.path.exists(p): return None
    out = []
    with gzip.open(p, 'rt', encoding='utf-8') as f:
        for ln in f:
            if ln.strip(): out.append(json.loads(ln))
    return out

GZC = {}
def gz_pass(n):
    """版2（D18）：gz を1回だけ読んで、P5 の主体・P7 の発火の数を作る（読みながら数え、行を持たない）"""
    if n in GZC: return GZC[n]
    p = os.path.join(D, n + '.games.jsonl.gz')
    if not os.path.exists(p): GZC[n] = None; return None
    o = {'forcedRows': 0, 'forcedReasons': 0, 'forcedM': 0, 'actorPhase': 0, 'actorPhaseEx': [], 'fired': set(), 'firedM': set(), 'conf': set(), 'confFull': set(), 'uniq': set(),
         'rowsN': 0, 'distinctM': 0, 'reasons': 0, 'auditNone': 0, 'withSkip': 0}
    want = {'request': 'C', 'agreement': 'P'}
    with gzip.open(p, 'rt', encoding='utf-8') as f:
        for ln in f:
            if not ln.strip(): continue
            g = json.loads(ln)
            for x in g['rows']:
                rs = x[10]
                if not rs: continue
                o['rowsN'] += 1; o['distinctM'] += len({y[0] for y in rs})
                if x[5]: o['forcedRows'] += 1
                for y in rs:
                    o['reasons'] += 1
                    if x[5]:
                        o['forcedReasons'] += 1
                        if y[3] == 'M': o['forcedM'] += 1
                    if want.get(y[2]) != y[3]:
                        o['actorPhase'] += 1
                        if len(o['actorPhaseEx']) < 4: o['actorPhaseEx'].append({'game': g.get('key'), 'id': x[0], 'phase': y[2], 'actor': y[3], 'forced': x[5], 'variant': y[1]})
                    o['fired'].add(y[1]); o['firedM'].add(y[0]); o['uniq'].add(y[4])
                    if y[10] is None: o['auditNone'] += 1
                    if not SKIP0(y[11]): o['withSkip'] += 1
                    if y[6] == 1 and AOK(y[10]):
                        o['conf'].add(y[1])
                        if SKIP0(y[11]): o['confFull'].add(y[1])
    GZC[n] = o
    return o


def sample_mode():
    rng = random.Random(20261208)
    items = []
    for s in SEASONS:
        G = gz_rows(s); H = J(s + '.json')
        if G is None or H is None: continue
        for g in G:
            for x in g['rows']:
                for j, y in enumerate(x[10]):
                    items.append({'season': s, 'mode': H.get('mode'), 'year': H.get('year'), 'game': g['key'], 'id': x[0], 'team': x[1], 'pa': x[2], 'n': x[3], 'side': x[4], 'forced': x[5], 'exception': x[6],
                                  'req': x[7], 'ag': x[8], 'pitcher': x[9], 'j': j, 'meaningId': y[0], 'variantId': y[1], 'phase': y[2], 'actor': y[3], 'text': y[4], 'record': y[5], 'ok': y[6], 'cand': y[8]})
    if not items: print('PRG2_SAMPLE 入力が無い'); sys.exit(2)
    by = collections.defaultdict(list)
    for it in items:
        fam = it['meaningId'].split('.')[0]; ln = len(it['text']); lb = 'S' if ln <= 30 else 'M' if ln <= 60 else 'L'
        by[(fam, it['phase'], lb)].append(it)
    keys = sorted(by); strat = []; i = 0
    while len(strat) < 200 and any(by[k] for k in keys):
        k = keys[i % len(keys)]; i += 1
        if by[k]: strat.append(by[k].pop(rng.randrange(len(by[k]))))
    rest = [it for k in keys for it in by[k]]
    rnd = rng.sample(rest, min(100, len(rest)))
    o = {'seed': 20261208, 'total': len(items), 'strata': {f'{a}|{b}|{c}': len(v) for (a, b, c), v in by.items()}, 'stratified': strat, 'random': rnd,
         'note': '層＝家族×段×表示の長さ（〜30・〜60・61〜字）。層を順にまわして 200 文、残りから無作為に 100 文。record は 1035 の記録の文（記録の写し）'}
    json.dump(o, open(os.path.join(D, 'p8_sample.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    with open(os.path.join(D, 'p8_sample.md'), 'w', encoding='utf-8') as f:
        f.write('# P8 の審査の見本（層に分けた 200 文＋無作為の 100 文）\n\n')
        for name, arr in (('層', strat), ('無作為', rnd)):
            for k, it in enumerate(arr, 1):
                f.write(f"## {name}-{k}　{it['meaningId']}／{it['variantId']}（{it['phase']}・主体 {it['actor']}・候補の文面 {it['cand']}）\n- 場面：{it['year']} {it['mode']} {it['game']} 行 {it['id']}・打席 {it['pa']}・{it['n']}球目・打者 {it['side']}・要求 {it['req']}・合意 {it['ag']}・投手 {it['pitcher']}・forced {it['forced']}・exception {it['exception']}\n- 文：{it['text']}\n- 記録の文：{it['record']}\n\n")
    print('PRG2_SAMPLE', len(strat), len(rnd), 'of', len(items))
    sys.exit(0)

if '--sample' in sys.argv: sample_mode()

# ---- P1 組み立て ----
b = J('p1_build.json')
if b is None: miss('P1', ['p1_build.json'])
else:
    bad = []
    if b.get('rbcExit') != 0: bad.append('rbc の exit が 0 でない')
    if b.get('refusedOrWarning', 1) != 0: bad.append('refused／WARNING がある')
    g, gb = b.get('guards') or {}, b.get('guardsBase') or {}
    if g.get('outside_factory_identical') is not True: bad.append('outside_factory_identical が真でない')
    if g.get('final1035_only_det_pow_rewrites') is not True and g.get('final1035_identical') is not True: bad.append('1035 の区間が決まった書きかえ以外で変わった')
    if not g.get('final1035_sha256') or g.get('final1035_sha256') != gb.get('final1035_sha256'): bad.append('凍結区間の sha256 が土台とちがう')
    if b.get('base') != 'O57zh1': bad.append(f'土台が O57zh1 でない：{b.get("base")}')
    if sorted(b.get('moduleDiff', [])) != sorted(['tm_O37_10_alog.js', 'tm_O53_99_zzci4a.js', 'tm_O53_99_zzci4r.js']): bad.append('モジュールの差が alog・zzci4a・zzci4r でない：' + str(b.get('moduleDiff')))
    if sorted(b.get('headlessDiff', [])) != sorted(['README.md', 'engine.js', 'headless-api.js']): bad.append('ヘッドレスの差が README.md・engine.js・headless-api.js でない：' + str(b.get('headlessDiff')))
    if b.get('wrapped'): bad.append('包みを足した：' + str(b.get('wrapped')))
    if b.get('rngGrep', 1) != 0: bad.append('zzci4r に乱数の関数の呼び出し：' + str(b.get('rngHits')))
    if b.get('stateWriteGrep', 1) != 0: bad.append('zzci4r に N/S/V への書きこみ：' + str(b.get('stateWriteHits')))
    fc = None
    try:
        h = open(HTML_NEW, encoding='utf-8').read(); m = open(MOD, encoding='utf-8').read()
        reg = h[h.index('const AI1035 = Object.freeze('): h.index('function simGameGen(ctx, home, away, opt = {}) {')]
        names = set(re.findall(r'\bfunction\s+([A-Za-z_$][\w$]*)\s*\(', reg)) | set(re.findall(r'\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:\([^)]*\)|[A-Za-z_$][\w$]*)\s*=>', reg))
        code = re.sub(r'//[^\n]*', '', m)
        calls = sorted({n for n in names if re.search(r'(?<![\w$.])' + re.escape(n) + r'\s*\(', code)})
        frw = re.findall(r'FINAL_RULES\s*(?:\[[^\]]*\]|\.[\w$]+)*\s*=(?!=)', code)
        fc = {'regionFuncs': len(names), 'calls': calls, 'finalRulesWrites': len(frw), 'html': os.path.basename(HTML_NEW)}
        if calls: bad.append('zzci4r が 1035 の区間の関数を呼ぶ：' + ','.join(calls))
        if frw: bad.append('zzci4r が FINAL_RULES に書く')
        if not names: bad.append('1035 の区間の関数が見つからない（数えられない）')
    except Exception as e:
        bad.append('1035 の区間の呼び出しを数えられない：' + str(e)[:120])
    put('P1', 'FAIL' if bad else 'PASS', '；'.join(bad) or 'exit 0・refused／WARNING 0・凍結区間の sha256 が土台と同じ・差は alog・zzci4a・zzci4r／README・engine・headless-api だけ・包み 0・乱数 0・N/S/V への書きこみ 0・1035 の区間の関数の呼び出し 0・FINAL_RULES は読むだけ', fc)

# ---- 共通：記録のシーズン ----
HS = {s: J(s + '.json') for s in SEASONS}
h0 = J('h0_ai1.json')
SAME_HL, ST2, UI, SV, SVU, SZ, P12 = T('p2_same_hl.log'), J('t2_state.json'), J('ui.json'), J('save.json'), J('save_ui.json'), J('sizes.json'), J('p12_perf.json')
UN = J('unit.json')

# ---- P2 判断が変わらない ----
n1, nn, nb = HS['h1'], J('p2_nocall_new.json'), J('p2_nocall_base.json')
need = [('p2_same_hl.log', SAME_HL), ('t2_state.json', ST2), ('ui.json', UI), ('h1.json', n1), ('p2_nocall_new.json', nn), ('p2_nocall_base.json', nb)]
if any(x is None for _, x in need): miss('P2', [n for n, x in need if x is None])
else:
    bad = []
    if 'SAME-ALL PASS' not in SAME_HL: bad.append('same_hl が SAME-ALL PASS でない')
    if ST2.get('same') is not True: bad.append('state_hash（描く・描かない）が土台とちがう：' + json.dumps(ST2.get('diff'), ensure_ascii=False)[:200])
    c = chk(UI, 'P2-display-onoff')
    if not c or c.get('st') != 'PASS': bad.append('ブラウザの表示の入り切りが PASS でない：' + str(c and c.get('st')))
    if not (n1.get('agg') or {}).get('games'): bad.append('h1 で命令を呼んだ試合が 0')
    for nm, o in (('p2_nocall_new', nn), ('p2_nocall_base', nb)):
        if o.get('fp') != n1.get('fp'): bad.append(f'{nm} の状態の指紋（セーブの文字・乱数・大きさ）が h1 とちがう：{o.get("fp")} / {n1.get("fp")}')
        if o.get('lg') != n1.get('lg'): bad.append(f'{nm} のリーグの成績が h1 とちがう')
    put('P2', 'FAIL' if bad else 'PASS', '；'.join(bad) or 'same_hl SAME-ALL PASS・state_hash（6日・描く／描かない）が土台と同じ・ブラウザの表示の入り切り（生中継・3日）が同じ・1シーズンの呼ぶ／呼ばない／土台でセーブの文字・乱数の状態・リーグの成績が同じ',
        {'fp': n1.get('fp'), 'lg': n1.get('lg'), 'h1games': (n1.get('agg') or {}).get('games')})

# ---- P3 辞書の門 ----
bj, st = J('build.json'), T('p3_selftest.log')
if bj is None or st is None: miss('P3', [n for n, x in [('build.json', bj), ('p3_selftest.log', st)] if x is None])
else:
    import prg2_lib as L
    bad = []
    ex = bj.get('existing') or {}
    if ex.get('meanings') != 415 or ex.get('variants') != 1035: bad.append(f'既存の数が 415・1,035 でない：{ex}')
    if bj.get('registered') != 1035 + (bj.get('added') or {}).get('variants', 0): bad.append('登録数が既存＋足した数とちがう')
    if bj.get('invalid', 1) != 0 and (bj.get('added') or {}).get('variants', 0) == 0: bad.append('無効の数が 0 でない')
    def cnt(p):
        with open(p, encoding='utf-8') as f: return sum(1 for i, ln in enumerate(f) if i > 0 and ln.strip())
    mig, exv = cnt(os.path.join(DIC, '移行表_R.tsv')), cnt(os.path.join(DIC, '既存の文面.tsv'))
    if mig != 415: bad.append(f'移行表が 415 行でない：{mig}')
    if exv != 1035: bad.append(f'既存の文面が 1,035 行でない：{exv}')
    if 'PRG2_BUILD_SELFTEST PASS' not in st: bad.append('門の試し（ID の重複・知らない差し込み・言いかえだけ・名前だけ・語順だけ・禁止の語）が PASS でない')
    exBan, exDbl = 0, 0
    with open(os.path.join(DIC, '既存の文面.tsv'), encoding='utf-8') as f:
        head = f.readline().rstrip('\n').split('\t'); ti = head.index('text') if 'text' in head else len(head) - 1
        for ln in f:
            if not ln.strip(): continue
            t = ln.rstrip('\n').split('\t')[ti]
            if any(w in t for w in L.BANNED): exBan += 1
            if L.DOUBLE_PARTICLE.search(L.filled(t)): exDbl += 1
    newBan = newDbl = '対象なし（PRG-0 は新しい文面 0。数えていない。PRG-1 は prg1_judge.py が数える）'   # 版2（D18・P15 指摘8）
    info = {'registered': bj.get('registered'), 'existing': ex, 'added': bj.get('added'), 'meaningCodes': bj.get('meaningCodes'), 'dupRejected': bj.get('dupRejected'), 'invalid': bj.get('invalid'),
            'existingDupPairs（参考）': bj.get('existingDupPairs'), 'existingBannedWord（参考・合否に使わない）': exBan, 'existingDoubleParticle（参考・合否に使わない）': exDbl, 'newBanned': newBan, 'newDoubleParticle': newDbl,
            'migrationRows': mig, 'existingRows': exv}
    put('P3', 'FAIL' if bad else 'PASS', '；'.join(bad) or '既存 415 規則・1,035 文面が元の ID と文のまま（移行表 415 行）・門の試しが止める／落とす・新しい文面は 0（禁止の語・助詞の重ねは対象なし）・§4 の数を出した', info)

# ---- P4 場面・U 単体 ----
if UN is None: miss('P4', ['unit.json']); miss('U', ['unit.json'])
else:
    res = UN.get('res') or {}
    F = {k: v for k, v in res.items() if re.match(r'^F\d+_', k)}; U = {k: v for k, v in res.items() if re.match(r'^U\d+_', k)}
    fb = [k for k, v in F.items() if not v.get('pass')]
    cov = ['CI-234（F5）', 'CI-264〜267 の主体（F7 forced＝M）', 'CI-268 申告敬遠（F8）', 'CI-272（F1）', 'CI-273（F2）', 'CI-274・275（F9 投げる前＝投げたあと・F12 表示の量）']
    if len(F) < 12: put('P4', 'FAIL', f'単体の場面が 12 個そろわない：{sorted(F)}')
    elif fb: put('P4', 'FAIL', '落ちた場面：' + ','.join(fb))
    else: put('P4', 'PARTIAL', 'PRG-0 の場面 F1〜F12 は全部 PASS。§6.1 の残りの CI（235〜263・269〜271 など、新しい家族の意味が要る物）は PRG-1 から', {'covered': cov, 'F': sorted(F)})
    ub = [k for k, v in U.items() if not v.get('pass')]
    st = T('p3_selftest.log') or ''
    if len(U) < 5: put('U', 'FAIL', f'U1〜U5 がそろわない：{sorted(U)}')
    elif ub or 'PRG2_BUILD_SELFTEST PASS' not in st: put('U', 'FAIL', '；'.join((['落ちた単体：' + ','.join(ub)] if ub else []) + ([] if 'PRG2_BUILD_SELFTEST PASS' in st else ['門の試しが PASS でない'])))
    else: put('U', 'PASS', '選び方（FNV-1a の決まった答え）・つなぎ（文面と記録の読みもどし・作りなおし）・別のインスタンスで同じ・メモの上限・重複の門の試し（言いかえだけ・名前だけ・語順だけ）が全部 PASS。原子の式は PRG-0 に無い（新しい意味 0）ので対象なし', {'U': sorted(U)})

# ---- P5 事実の確かめ・D7・P6・P9（ヘッドレス）・P7 ----
missS = [s + '.json' for s in SEASONS if HS[s] is None]
if missS:
    for t in ('P5', 'D7', 'P6'): miss(t, missS)
else:
    bad, per, ais = [], {}, set()
    tot = collections.Counter(); A = [0, 0]; rep = collections.Counter()
    for s in SEASONS:
        o = HS[s]; a = o.get('agg') or {}; e = []
        ais.add(json.dumps(o.get('opts'), sort_keys=True))
        for k in ('games', 'reasons', 'noOut', 'a', 'b', 'bN', 'c', 'center', 'cls', 'A', 'rep', 'd', 'p9'):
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
            if v[1] > ov[1] or (len(v) > 4 and v[4] > ov[4]): dd.append(f'cond {k}:{v[1]}/{v[4] if len(v) > 4 else "-"}>{ov[1]}/{ov[4] if len(ov) > 4 else "-"}')
        if not d.get('prg2'): e.append('(d) の数が無い')
        if dd: e.append('(d) ' + ','.join(dd[:6]))
        cen = a.get('center') or {}
        if cen.get('slot') or cen.get('words'): e.append(f'中央 slot {cen.get("slot")}・words {cen.get("words")}')
        cl = a.get('cls') or {}
        for k in ('exc', 'phase', 'actorBad', 'forcedNotM'):
            if cl.get(k): e.append(f'分類 {k} {cl[k]}')
        gs = gz_pass(s)   # 版2（D18・P15 指摘1）：主体を段で決めて照らす（要求 C・合意 P）。forced の行の理由も捕手・投手の判断
        if gs is None: e.append('gz が無い（主体を数えなおせない）')
        elif gs['actorPhase']: e.append(f'主体が段で決まる物（要求 C・合意 P）とちがう理由 {gs["actorPhase"]}（うち forced の行で主体 M {gs["forcedM"]}・forced で理由のある行 {gs["forcedRows"]}）')
        origFail = {k: v[1] for k, v in (d.get('orig') or {}).items() if v[1]}
        per[s] = {'mode': o.get('mode'), 'year': o.get('year'), 'seed': o.get('seed'), 'opts': o.get('opts'), 'games': a.get('games'), 'lost': a.get('lost'), 'rows': a.get('rows'), 'reasons': a.get('reasons'),
                  'a': a.get('a'), 'b': f'{a.get("b")}/{a.get("bN")}', 'c': c, 'center': cen, 'cls': cl, 'actorByPhase（版2）': None if gs is None else {k: gs[k] for k in ('forcedRows', 'forcedReasons', 'forcedM', 'actorPhase', 'actorPhaseEx')},
                  'origAuditFail（参考：1035 の記録の文そのもの）': origFail, 'bad': e}
        if e: bad.append(f'{s}：' + '・'.join(e))
        A[0] += (a.get('A') or [0, 0])[0]; A[1] += (a.get('A') or [0, 0])[1]
        for k, v in (a.get('rep') or {}).items():
            if k != 'ex' and isinstance(v, (int, float)): rep[k] += v
    if len(ais) < 4: bad.append(f'AI の設定の組が4つない：{sorted(ais)}')
    if h0 is None: bad.append('h0_ai1.json が無い（AI1 の確かめ）')
    else:
        a0 = h0.get('agg') or {}
        if a0.get('reasons') or h0.get('errors') or (a0.get('lost', 0) + a0.get('games', 0)) < 10: bad.append(f'h0（AI1）：理由 {a0.get("reasons")}・誤り {len(h0.get("errors") or [])}・進めた試合 {a0.get("lost", 0) + a0.get("games", 0)}')
    put('P5', 'FAIL' if bad else 'PASS', '；'.join(bad) or '8 シーズンで (a)(b)(c) 0・(d) PRG2 の通らない数 ≦ 1035 の記録の文・出力の無い理由 0・誤り 0・strict の自動の中央の主張 0・分類のまちがい 0・AI の設定の組 4 つ・AI1 は理由 0（1035 が動かない）', {'seasons': per})
    put('D7', 'FAIL' if A[1] or not A[0] else 'PASS', f'A（記録の文面に固定）：数えた理由 {A[0]}・記録の文と同じでない {A[1]}', {'A': A})
    # 版2（D18・P15 指摘3・4）：シーズンごとに判定する。近い文は prg2_near.py（およそ。合否に使わない）
    import prg2_near as NR
    nr = NR.Near(); p6bad, p6per = [], {}
    for s in SEASONS:
        r = (HS[s].get('agg') or {}).get('rep') or {}; n = r.get('n') or 0
        if not n: p6bad.append(f'{s}：分母 0'); continue
        rp, ro = r.get('prg2', 0) / n, r.get('orig', 0) / n
        gzp = os.path.join(D, s + '.games.jsonl.gz')
        nst = NR.season(gzp, nr=nr) if os.path.exists(gzp) else None
        if nst: nst.pop('ex', None)
        ok = rp <= 0.02 and rp < ro
        if not ok: p6bad.append(f'{s}（{HS[s].get("year")} {HS[s].get("mode")} AI {json.dumps(HS[s].get("opts"), sort_keys=True)}）PRG2 {rp:.2%}（{r.get("prg2")}/{n}）・1035 {ro:.2%}')
        p6per[s] = {'prg2': r.get('prg2'), 'orig': r.get('orig'), 'n': n, 'ratePrg2': rp, 'rateOrig': ro, 'excluded': r.get('excluded'), 'pass': ok,
                    'near（参考・およそ）': None if nst is None else {'approx': nst['approx'], 'n': nst['n'], 'rate': nst['rate'], 'rateAll': nst['rateAll']}}
    nearTxt = '；'.join(f'{s} 近い文 PRG2 {v["near（参考・およそ）"]["rate"]["nearP"]:.2%}・1035 {v["near（参考・およそ）"]["rate"]["nearO"]:.2%}' for s, v in p6per.items() if v.get('near（参考・およそ）'))
    put('P6', 'FAIL' if p6bad else 'PASS', ('シーズンごとの基準（≦ 2% かつ 1035 より小さい）を満たさない：' + '；'.join(p6bad) if p6bad else '8 シーズンの全部で Repeat-8（文字の完全一致）≦ 2% かつ 1035 より小さい')
        + (f'。合算（参考）PRG2 {rep["prg2"] / rep["n"]:.2%}・1035 {rep["orig"] / rep["n"]:.2%}' if rep['n'] else '') + '。近い文（組み立ての重複の門と同じ定義・理由のある行だけの窓のおよその数。合否に使わない）：' + nearTxt,
        {'perSeason': p6per, 'sumRep（参考）': {k: v for k, v in rep.items() if k not in ('clPrg2', 'clOrig')}, 'note': '版1の参考 clPrg2・clOrig は計画 §4 の節の定義どおりでない（P15 指摘4）ので外した'})

# P7 数の報告
bj = J('build.json')
if missS or bj is None: miss('P7', missS + ([] if bj else ['build.json']))
else:
    fired, firedM, conf, confFull, uniq, rowsN, distinctM, nReasons, auditNone, withSkip = set(), set(), set(), set(), set(), 0, 0, 0, 0, 0
    gzMiss = []
    for s in SEASONS:
        G = gz_pass(s)   # 版2（D18）：1回だけ読む
        if G is None: gzMiss.append(s + '.games.jsonl.gz'); continue
        fired |= G['fired']; firedM |= G['firedM']; conf |= G['conf']; confFull |= G['confFull']; uniq |= G['uniq']
        rowsN += G['rowsN']; distinctM += G['distinctM']; nReasons += G['reasons']; auditNone += G['auditNone']; withSkip += G['withSkip']
    if gzMiss: miss('P7', gzMiss)
    else:
        reg = set()
        with open(os.path.join(DIC, '既存の文面.tsv'), encoding='utf-8') as f:
            head = f.readline().rstrip('\n').split('\t'); vi = 0
            for k in ('variantId', 'id', 'template'):
                if k in head: vi = head.index(k); break
            for ln in f:
                if ln.strip(): reg.add(ln.rstrip('\n').split('\t')[vi])
        fx = set()
        def walk(v):
            if isinstance(v, str) and v in reg: fx.add(v)
            elif isinstance(v, dict): [walk(w) for w in v.values()]
            elif isinstance(v, list): [walk(w) for w in v]
        walk((UN or {}).get('res'))
        confR = conf & reg
        info = {'registered': {'existing': (bj.get('existing') or {}).get('variants'), 'new': (bj.get('added') or {}).get('variants'), 'total': bj.get('registered'), 'denominatorRows（既存の文面.tsv）': len(reg)},
                'firedConfirmed': {'realGames': len(confR), 'realGamesRate': len(confR) / len(reg) if reg else None,
                                   'realGamesAllConditionsChecked（版2：確かめなかった条件なし）': len(confFull & reg), 'reasons': nReasons, 'reasonsAuditNone（確かめの結果なし）': auditNone,
                                   'reasonsWithSkip（確かめなかった条件あり）': withSkip, 'fixtureOnly': len((fx & reg) - confR), 'firedAnyRealGames': len(fired & reg), 'denominator': len(reg)},
                'meaningCodes': {'R': (bj.get('existing') or {}).get('meanings'), 'new': (bj.get('added') or {}).get('meanings'), 'firedMeanings': len(firedM)},
                'dupRejected': bj.get('dupRejected'), 'invalid': bj.get('invalid'), 'uniqueDisplayedSentences': len(uniq),
                'diversity': {'rowsWithReasons': rowsN, 'meanDistinctMeaningsPerRow_PRG2': distinctM / rowsN if rowsN else None,
                              'note': 'PRG-0 は (a) 0 のとき理由ごとに意味＝記録の規則なので、1035 の記録の文の独立の根拠の数と同じ'},
                'target95（新しい文面にかかる。PRG-0 は新しい文面 0）': None}
        put('P7', 'PASS', '§4 の数を全部出した（分母つき。目標の 95% は新しい文面にかかり、PRG-0 は新しい文面 0）', info)

# ---- P8 文の質 ----
p8 = J('p8_review.json')
if p8 is None: miss('P8', ['p8_review.json'])
else:
    n = p8.get('n') or 0; bad = []
    if n < 300: bad.append(f'読んだ文が 300 未満：{n}')
    if p8.get('verdict') != 'ship': bad.append(f'判定が ship でない：{p8.get("verdict")}')
    if p8.get('factualErrors', 1) != 0: bad.append(f'事実と合わない文 {p8.get("factualErrors")}')
    if n and (p8.get('unnatural', n) / n) > 0.03: bad.append(f'不自然な日本語 {p8.get("unnatural")}/{n}')
    if p8.get('dupVariants', 1) != 0: bad.append(f'意味の重複（水増し）の文面 {p8.get("dupVariants")}')
    put('P8', 'FAIL' if bad else 'PASS', '；'.join(bad) or f'独立した審査：{n} 文・事実の誤り 0・不自然 {p8.get("unnatural")}・水増し 0・ship', {k: p8.get(k) for k in ('reviewer', 'n', 'verdict', 'factualErrors', 'unnatural', 'dupVariants')})

# ---- P9 ----
if missS or UI is None or UN is None: miss('P9', missS + ([] if UI else ['ui.json']) + ([] if UN else ['unit.json']))
else:
    bad = []; ck = 0
    for s in SEASONS:
        p9 = (HS[s].get('agg') or {}).get('p9') or {}
        ck += p9.get('checked', 0)
        if not p9.get('checked'): bad.append(f'{s}：P9 を確かめた試合 0')
        if p9.get('sameBad') or p9.get('tierBad'): bad.append(f'{s}：10回 {p9.get("sameBad")}・表示の量 {p9.get("tierBad")}')
    for cid in ('P9-live-before-after', 'P9-live-after-tab', 'P9-redraw'):
        c = chk(UI, cid)
        if not c or c.get('st') != 'PASS': bad.append(f'{cid} が PASS でない：{c and c.get("st")}')
    res = UN.get('res') or {}
    for k in ('F9_before_equals_after_all_rows', 'F12_tiers'):
        if not (res.get(k) or {}).get('pass'): bad.append(f'単体 {k} が PASS でない')
    put('P9', 'FAIL' if bad else 'PASS', '；'.join(bad) or f'ヘッドレス {ck} 試合で10回同じ・表示の量で意味と段が同じ・ブラウザの生中継の投げる前＝投げたあと（全部の球）・再描画で同じ・単体 F9・F12', {'headlessChecked': ck})

# ---- P10 ----
if SV is None or SVU is None: miss('P10', [n for n, x in [('save.json', SV), ('save_ui.json', SVU)] if x is None])
else:
    keys = ['dayEndSame', 'callNoSaveChange', 'noPrg2Key', 'detailDict', 'midGameSame', 'oldSaveLoads', 'oldSaveOrigKept', 'oldSaveDictShown', 'oldSaveSameAsNative']
    bad = [k for k in keys if SV.get(k) is not True]
    ui4 = ['P10-ui-midgame-resume', 'P10-ui-midgame-full', 'P10-ui-dayend', 'P10-ui-nokey']
    bad += [k for k in ui4 if (chk(SVU, k) or {}).get('st') != 'PASS']
    put('P10', 'FAIL' if bad else 'PASS', ('通らない：' + ','.join(bad)) if bad else 'ヘッドレス（日の終わり・試合の途中・前の版のセーブ）とブラウザ（試合の途中のセーブ・日の終わり・新しいキーなし）で全部の球の文と辞書の版が同じ')

# ---- P11 ----
if UI is None: miss('P11', ['ui.json'])
else:
    c = chk(UI, 'P11-browser-headless')
    put('P11', 'PASS' if c and c.get('st') == 'PASS' else 'FAIL', 'ブラウザのモジュールとヘッドレスの命令が同じ試合の記録で同じ意味 ID・文面 ID・文' if c and c.get('st') == 'PASS' else f'P11-browser-headless：{c and c.get("st")}', c and c.get('v'))

# ---- P12 ----
if P12 is None: miss('P12', ['p12_perf.json'])
elif P12.get('quiet') != 1 or not P12.get('complete'): put('P12', 'UNVERIFIED', f'静かな時間に測れなかった（quiet {P12.get("quiet")}・complete {P12.get("complete")}）。時間・1行の時間・メモリは未確認', P12)
else:
    bad = []
    rc, rw = P12.get('ratioCpu') or {}, P12.get('ratioWall') or {}
    for k in ('a_nocall', 'b_call'):
        if rc.get(k) is None or rc[k] > 1.05: bad.append(f'CPU 時間の比 {k} {rc.get(k)}')
    if P12.get('rowP99Ms') is None or P12['rowP99Ms'] > 2: bad.append(f'1行の文の p99 {P12.get("rowP99Ms")} ms')
    if P12.get('memJudgeMB') is None or P12['memJudgeMB'] > 8: bad.append(f'辞書とメモ {P12.get("memJudgeMB")} MB')
    if P12.get('saveBytesAllSame') is not True: bad.append(f'9回のセーブの大きさが同じでない：{P12.get("saveBytes")}')
    if n1 and nb and (n1.get('fp') or {}).get('saveBytes') != (nb.get('fp') or {}).get('saveBytes'): bad.append('h1 と土台のセーブの大きさがちがう')
    put('P12', 'FAIL' if bad else 'PASS', '；'.join(bad) or f'CPU 時間の比 (a) {rc.get("a_nocall"):.4f}・(b) {rc.get("b_call"):.4f}（実時間 {rw.get("a_nocall"):.4f}・{rw.get("b_call"):.4f} は参考）・p99 {P12.get("rowP99Ms"):.4f} ms・辞書とメモ {P12.get("memJudgeMB")} MB・セーブの大きさが同じ',
        {'ratioCpu': rc, 'ratioWall': rw, 'row': (P12.get('row') or {}).get('rowMs'), 'mem': P12.get('mem'), 'saveBytes': P12.get('saveBytes'), 'sizes': SZ})

# ---- P13 ----
qd = T('qa_diff.txt')
if UI is None or qd is None: miss('P13', [n for n, x in [('ui.json', UI), ('qa_diff.txt', qd)] if x is None])
else:
    bad = []
    for cid in ('P13-trk-lines', 'D5-alog-page'):
        c = chk(UI, cid)
        if not c or c.get('st') != 'PASS': bad.append(f'{cid} が PASS でない：{c and c.get("st")}')
    if 'QA-DIFF PASS' not in qd: bad.append('canvas_qa の新しい A・B が 0 でない：' + (re.findall(r'TOTAL.*', qd) or [''])[-1][:200])
    # 直し（2026-12-08。計画 §10 D10。1回目の列 C の結果〔FAIL〕のあと・測りなおしの前に入れた。厳しくする向きだけ）：
    #   土台と新の測り（qa_pair.json が指す2つの report.json）に、空（見えているキャンバスなし・フレームが記録できなかった）・誤り・「縦画面で表示中」のままの画面があれば未確認。
    unv = []
    pair = J('qa_pair.json')
    if pair is None: unv.append('qa_pair.json が無い（土台と新の測りが分からない）')
    else:
        for side in ('before', 'after'):
            try: rep = json.load(open(pair[side], encoding='utf-8'))
            except Exception as e: unv.append(f'{side} の report.json が読めない：{e}'); continue
            L = rep if isinstance(rep, list) else (rep.get('records') or rep.get('results') or [])
            for x in L:
                if not isinstance(x, dict): continue
                note = str((x.get('stats') or {}).get('note') or '')
                if x.get('error') or '見えているキャンバスなし' in note or 'フレームが記録できなかった' in note or any('縦画面で表示中' in str(i.get('msg') or '') for i in (x.get('issues') or [])):
                    unv.append(f'{side} {x.get("tag")}：' + (x.get('error') or note or '縦画面で表示中')[:60])
    if bad: put('P13', 'FAIL', '；'.join(bad + unv))
    elif unv: put('P13', 'UNVERIFIED', '測りが空・誤り・重なりの画面がある：' + '；'.join(unv))
    else: put('P13', 'PASS', '；'.join(bad) or '球跡タブの文（4つの幅×3つの表示の量）に1文字だけの行・省略・はみ出し 0・詳細ログの一球の頁（390・320）・canvas_qa の新しい A・B 0（live_trk の押せる所の重なり・文字の切れをふくむ）')

# ---- P14 ----
p14 = J('p14_regcmp.json')
if p14 is None: put('P14', 'UNVERIFIED', '全体の回帰試験はまだ（r116〜r125 の再開のあとに回す）')
else:
    bad = []
    if p14.get('newFail', 1) != 0: bad.append(f'新しい不合格 {p14.get("newFail")}')
    if p14.get('gone', 1) != 0: bad.append(f'消えた項目 {p14.get("gone")}（未確認）')
    put('P14', ('UNVERIFIED' if p14.get('newFail') == 0 else 'FAIL') if bad else 'PASS', '；'.join(bad) or '前の版の回帰試験と比べて新しい不合格 0・消えた項目 0', p14)

# ---- P15 ----
p15 = T('p15_review.txt')
if p15 is None: miss('P15', ['p15_review.txt'])
else:
    ok = bool(re.search(r'判定[：:]\s*ship', p15)) and bool(re.search(r'重大\s*0\s*・\s*中\s*0\s*・\s*軽\s*\d+', p15))
    put('P15', 'PASS' if ok else 'FAIL', '判定：ship・重大 0・中 0' if ok else '「判定：ship」と「重大 0・中 0・軽 N」の行がそろわない', (re.findall(r'.*判定.*', p15) or [''])[0][:200])

# ---- P16 ----
p16 = T('p16_ledger.tsv')
if p16 is None: miss('P16', ['p16_ledger.tsv'])
else:
    want = [f'CI-{i}' for i in range(229, 285)]; got = []; badSt = []
    for ln in p16.splitlines()[1:]:
        if not ln.strip(): continue
        c = ln.split('\t'); got.append(c[0].strip())
        if len(c) < 2 or c[1].strip() not in ('PASS', 'FAIL', '未実施', '条件つき'): badSt.append(c[0])
    dupl = [k for k, v in collections.Counter(got).items() if v > 1]; lack = [k for k in want if k not in got]; extra = [k for k in got if k not in want]
    bad = ([f'欠け {lack}'] if lack else []) + ([f'重なり {dupl}'] if dupl else []) + ([f'範囲の外 {extra}'] if extra else []) + ([f'状態の書き方 {badSt}'] if badSt else [])
    cnt = collections.Counter(ln.split('\t')[1].strip() for ln in p16.splitlines()[1:] if ln.strip() and len(ln.split('\t')) > 1)
    put('P16', 'FAIL' if bad else 'PASS', '；'.join(bad) or f'CI-229〜284 の 56 項目に状態を付けた：{dict(cnt)}', dict(cnt))

order = ['P1', 'P2', 'P3', 'P4', 'P5', 'D7', 'P6', 'P7', 'P8', 'P9', 'P10', 'P11', 'P12', 'P13', 'P14', 'P15', 'P16', 'U']
R.sort(key=lambda r: order.index(r['id']) if r['id'] in order else 99)
cnt = collections.Counter(r['st'] for r in R)
out = {'judge': 'prg2_judge.py', 'dir': D, 'results': R, 'summary': dict(cnt)}
json.dump(out, open(os.path.join(D, 'prg2_judge.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
for r in R: print(f"{r['st']} {r['id']} {r['why']}"[:400])
print('SUMMARY', json.dumps(dict(cnt), ensure_ascii=False))
