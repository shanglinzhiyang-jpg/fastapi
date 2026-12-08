# CI4 PRG2：辞書の組み立てと門（計画 §2.1・§3・§4。CI-229・230・232・233）。
#  python3 -I prg2_build.py <engine.js> <辞書の dir> <モジュール tm_O53_99_zzci4r.js> <出力の dir> [--dict prg2-dN]
#  python3 -I prg2_build.py --selftest            （P3：ID の重複・知らない差し込み・言いかえだけ・名前だけちがう・語順だけちがう を止める／落とすかを試す）
#  ・既存：<辞書>/移行表_R.tsv（415 行）と <辞書>/既存の文面.tsv（1,035 行）が engine.js の FINAL_RULES と1字も同じか確かめる（ちがえば止める）。
#  ・新しい物：<辞書>/新/意味_*.tsv と <辞書>/新/文面_*.tsv（PRG-1 から）。門を通った物だけをモジュールのデータの区間（PRG2-DATA-BEGIN〜END）に書く。
#    落ちた物は理由つきで <出力>/門に落ちた文面.tsv。数は <出力>/build.json。
#  ・門：ID の重複なし（既存とも）・意味が登録されている・知らない差し込みなし・requires の原子が §3.3 の語彙にある・字数が段に合う・禁止の語なし・助詞の重ねなし・
#    「着目点：」「選択方針：」の型なし・重複の門（同じ意味の文面すべてと、ほかの意味の新しい文面に対して：完全一致・差し込みだけちがう・語順だけちがう・2-gram Jaccard 0.75 以上）。
#    1つの意味・1つの段に足す新しい文面は最大 6。
#  書いた時刻はファイルの保存の時刻（git の commit）を見ること。
import sys, os, json, glob, re, collections
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import prg2_lib as L

ATOMS = {'first', 'two', 'three', 'ahead', 'behind', 'r1', 'r2', 'r3', 'loaded', 'dpPossible', 'close', 'big', 'late', 'tie', 'prevHigh', 'prevLow', 'prevOuter', 'prevInner',
         'prevMissed', 'samePrevTake2', 'newBatter', 'newPitcher', 'switchSide', 'pitchOnly', 'zoneOnly', 'kept', 'maxRounds', 'manual', 'ibb', 'hasAlt', 'smallDelta', 'noEvidence'}
ATOM_PREFIX = ('cnt=', 'outs=', 'prevType=', 'prevResult=', 'prevVelDiff>=', 'reject=', 'src=', 'style=', 'ruleStyle=')
MAX_PER_TIER = 6
# PRG-1（計画 §10 D11 と D11 の直し）：記録に欄が無いので使わない原子・差し込み、使ってよい表示の長さ
UNAVAILABLE_ATOMS = {'hasAlt', 'smallDelta', 'noEvidence', 'switchSide'}
UNAVAILABLE_PREFIX = ('prevVelDiff>=',)
UNAVAILABLE_SLOTS = {'velDiff'}
ALLOWED_TIERS = ('standard',)
NEW_FAMILIES = ('C.', 'S.', 'O.', 'G.', 'F.')
# 規則の条件（ci4Facts の名前）→ 原子（事実の語の門で、R. の文面と anchor の規則の条件を根拠に数える。行の欄から決まるカウント・走者・アウト・点差だけ。
#   前の球の事実は 1035 の学習の履歴なので根拠に数えない：前の球の語は文面か意味の requires に原子が要る）
COND2ATOM = {'first': ['first'], 'two': ['two'], 'three': ['three'], 'full': ['cnt=3-2', 'two', 'three'], 'ahead': ['ahead'], 'ballsAhead': ['behind'],
             'c00': ['cnt=0-0'], 'c01': ['cnt=0-1'], 'c02': ['cnt=0-2', 'two'], 'c10': ['cnt=1-0'], 'c11': ['cnt=1-1'], 'c12': ['cnt=1-2', 'two'],
             'c20': ['cnt=2-0'], 'c21': ['cnt=2-1'], 'c22': ['cnt=2-2', 'two'], 'c30': ['cnt=3-0', 'three'], 'c31': ['cnt=3-1', 'three'], 'c32': ['cnt=3-2', 'two', 'three'],
             'firstBase': ['r1'], 'second': ['r2'], 'third': ['r3'], 'loaded': ['loaded', 'r1', 'r2', 'r3'], 'dp': ['dpPossible', 'r1'], 'firstThird': ['r1', 'r3'], 'secondOnly': ['r2'],
             'noneOut': ['outs=0'], 'oneOut': ['outs=1'], 'twoOut': ['outs=2'], 'close': ['close', 'late'], 'big': ['big'], 'tieLate': ['tie', 'late'], 'newPitcher': ['newPitcher']}
# 事実の語の門：新しい文面にこの語があれば、どれかの原子が根拠（文面・意味の requires、R. の規則の条件、anchor の規則に共通の条件）に要る。
#   原子の集まりが空の語は、PRG-1 では記録で確かめられないので使えない
FACT_WORDS = [
    (r'2ストライク|ツーストライク|追い込|追いこ', {'two', 'cnt=0-2', 'cnt=1-2', 'cnt=2-2', 'cnt=3-2'}),
    (r'3ボール|スリーボール', {'three', 'cnt=3-0', 'cnt=3-1', 'cnt=3-2'}),
    (r'フルカウント', {'cnt=3-2'}),
    (r'初球|打席の1球目', {'first', 'cnt=0-0'}),
    (r'ボール先行|ボールが先行|カウントを悪く|カウントが悪', {'behind', 'cnt=1-0', 'cnt=2-0', 'cnt=3-0', 'cnt=2-1', 'cnt=3-1'}),
    (r'ストライク先行|ストライクが先行', {'ahead', 'cnt=0-1', 'cnt=0-2', 'cnt=1-2'}),
    (r'有利|優位', set()),
    (r'満塁', {'loaded'}),
    (r'一塁|1塁', {'r1', 'dpPossible', 'loaded'}),
    (r'二塁|2塁', {'r2', 'loaded'}),
    (r'三塁|3塁', {'r3', 'loaded'}),
    (r'得点圏', {'r2', 'r3', 'loaded'}),
    (r'走者なし|ランナーなし|無走者', set()),
    (r'併殺|ゲッツー|ダブルプレー', {'dpPossible'}),
    (r'無死|ノーアウト|0アウト', {'outs=0'}),
    (r'1アウト|一死|ワンアウト', {'outs=1'}),
    (r'2アウト|二死|ツーアウト', {'outs=2'}),
    (r'同点', {'tie'}),
    (r'終盤', {'late'}),
    (r'僅差|接戦', {'close'}),
    (r'大量リード|リードが大き|点差が大き', {'big'}),
    (r'前の球|前球|直前の球|1球前|ひとつ前の球', {'prevHigh', 'prevLow', 'prevOuter', 'prevInner', 'prevMissed', 'samePrevTake2', 'prevType=*', 'prevResult=*'}),
    (r'投手が代わ|代わったばかり|交代したばかり|継投', {'newPitcher'}),
    (r'代打|左打者|右打者|左打ち|右打ち|スイッチ', set()),
    (r'首を振|首振り|サインに首', {'reject=1', 'reject=2', 'kept', 'pitchOnly', 'zoneOnly', 'maxRounds'}),
    (r'監督の指示|ベンチの指示|監督が指定|監督の指定', {'manual'}),
]


def atom_usable(a):
    return a not in UNAVAILABLE_ATOMS and not any(a.startswith(p) for p in UNAVAILABLE_PREFIX)


def fact_word_problems(text, grounds):
    """事実の語の門。grounds＝根拠の原子の集まり。足りない語の一覧を返す"""
    bad = []
    for rx, need in FACT_WORDS:
        if not re.search(rx, text): continue
        ok = False
        for a in need:
            if a.endswith('*'):
                if any(g.startswith(a[:-1]) for g in grounds): ok = True
            elif a in grounds: ok = True
        if not ok: bad.append(rx.split('|')[0])
    return bad


def cond_atoms(conds):
    out = set()
    for c in conds or []: out.update(COND2ATOM.get(c, []))
    return out


def atom_ok(a):
    return a in ATOMS or any(a.startswith(p) and len(a) > len(p) for p in ATOM_PREFIX)


def read_tsv(p):
    with open(p, encoding='utf-8') as f:
        head = f.readline().rstrip('\n').split('\t')
        return [dict(zip(head, ln.rstrip('\n').split('\t'))) for ln in f if ln.strip()]


def check_existing(R, dic):
    """移行表・既存の文面の表が FINAL_RULES と同じか（ちがえば止める）"""
    mig = read_tsv(os.path.join(dic, '移行表_R.tsv')); ex = read_tsv(os.path.join(dic, '既存の文面.tsv'))
    if len(mig) != len(R): raise SystemExit(f'STOP 移行表の行 {len(mig)} が規則 {len(R)} とちがう')
    want = {}
    for i, r in enumerate(R):
        m = mig[i]
        if m['meaningId'] != 'R.' + r[0] or m['code'] != r[0] or int(m['ruleIndex']) != i or m['templateIds'] != ','.join(t[0] for t in r[6]):
            raise SystemExit(f'STOP 移行表の {i} 行が FINAL_RULES とちがう：{m["meaningId"]}')
        for tid, t in r[6]: want[tid] = ('R.' + r[0], t)
    if len(ex) != len(want): raise SystemExit(f'STOP 既存の文面 {len(ex)} が {len(want)} とちがう')
    for e in ex:
        w = want.get(e['variantId'])
        if not w or w != (e['meaningId'], e['text']): raise SystemExit(f'STOP 既存の文面 {e["variantId"]} が FINAL_RULES とちがう')
    return mig, ex


def gate(R, newM, newV, tiers=ALLOWED_TIERS):
    """新しい意味・文面に門を当てる。返り値 (通った意味, 通った文面, 落ちた [(id, 理由)], 重複の数)"""
    exist_ids = {t[0] for r in R for t in r[6]} | {'R.' + r[0] for r in R}
    codes = {r[0]: r for r in R}
    meanings = {'R.' + r[0]: {'id': 'R.' + r[0]} for r in R}
    sigs = collections.defaultdict(list)   # 意味 → 文面の印（文面だけの requires の集まり, 差し込みの種類の集まり）。言いかえだけの門
    for r in R:
        for tid, t in r[6]: sigs['R.' + r[0]].append((frozenset(), frozenset(L.slots_of(t))))
    by_meaning = collections.defaultdict(list)
    for r in R:
        for tid, t in r[6]: by_meaning['R.' + r[0]].append(t)
    rej, okM, okV, dup = [], [], [], collections.Counter()
    seenM = set()
    for m in newM:
        mid = m.get('meaningId', '')
        if not mid or mid in exist_ids or mid in seenM: raise SystemExit(f'STOP 意味の ID の重複・空：{mid}')
        if not re.match(r'^[CSOGF]\.[A-Za-z0-9_.]+$', mid): rej.append((mid, '意味の ID の形')); continue
        req = [a for a in m.get('requires', '').split(',') if a]; fb = [a for a in m.get('forbids', '').split(',') if a]
        bad = [a for a in req + fb if not atom_ok(a)]
        if bad: rej.append((mid, '知らない原子：' + ','.join(bad))); continue
        bad = [a for a in req + fb if not atom_usable(a)]
        if bad: rej.append((mid, '記録に欄が無い原子：' + ','.join(bad))); continue
        anc = [a for a in m.get('anchor', '').split(',') if a]
        if not anc: rej.append((mid, 'anchor（むすぶ規則）が無い')); continue
        badA = [a for a in anc if a not in codes]
        if badA: rej.append((mid, '知らない anchor の規則：' + ','.join(badA))); continue
        if m.get('phase') not in ('request', 'agreement', 'manual'): rej.append((mid, '段が request・agreement・manual でない')); continue
        badP = [a for a in anc if codes[a][3] != m.get('phase')]
        if badP: rej.append((mid, 'anchor の規則と段がちがう：' + ','.join(badP))); continue
        seenM.add(mid); meanings[mid] = m; okM.append(m)
    seenV = set(); new_texts = []   # (meaningId, text) 通った新しい文面
    per = collections.Counter()
    for v in newV:
        vid, mid, text, tier = v.get('variantId', ''), v.get('meaningId', ''), v.get('text', ''), v.get('tier', '')
        if not vid or vid in exist_ids or vid in seenV: raise SystemExit(f'STOP 文面の ID の重複・空：{vid}')
        seenV.add(vid)
        if mid not in meanings: rej.append((vid, '登録されていない意味')); continue
        sl = L.slots_of(text); unk = [s for s in sl if s not in L.SLOTS_PRG2]
        if unk: rej.append((vid, '知らない差し込み：' + ','.join(unk))); continue
        us = [s for s in sl if s in UNAVAILABLE_SLOTS]
        if us: rej.append((vid, '記録に欄が無い差し込み：' + ','.join(us))); continue
        req = [a for a in v.get('requires', '').split(',') if a]; bad = [a for a in req if not atom_ok(a)]
        if bad: rej.append((vid, '知らない原子：' + ','.join(bad))); continue
        bad = [a for a in req if not atom_usable(a)]
        if bad: rej.append((vid, '記録に欄が無い原子：' + ','.join(bad))); continue
        if tier not in L.TIERS: rej.append((vid, '表示の長さの段が無い')); continue
        if tier not in tiers: rej.append((vid, f'この段で使う表示の長さは {"・".join(tiers)} だけ')); continue
        cw = [w for w in L.CENTER_WORDS if w in text]
        if cw: rej.append((vid, '中央の語：' + ','.join(cw))); continue
        M_ = meanings[mid]
        if mid.startswith('R.'): grounds = set(req) | cond_atoms(codes[mid[2:]][4])
        else:
            anc = [a for a in M_.get('anchor', '').split(',') if a]; common = None
            for a in anc: common = cond_atoms(codes[a][4]) if common is None else common & cond_atoms(codes[a][4])
            grounds = set(req) | set(a for a in M_.get('requires', '').split(',') if a) | (common or set())
        fw = fact_word_problems(L.filled(text), grounds)
        if fw: rej.append((vid, '事実の語に根拠の原子が無い：' + ','.join(fw))); continue
        n = len(L.filled(text)); lo, hi = L.TIERS[tier]
        if not lo <= n <= hi: rej.append((vid, f'字数 {n} が {tier}（{lo}〜{hi}）に合わない')); continue
        w = [b for b in L.BANNED if b in text]
        if w: rej.append((vid, '禁止の語：' + ','.join(w))); continue
        if L.DOUBLE_PARTICLE.search(L.filled(text)): rej.append((vid, '助詞の重ね')); continue
        if any(f in text for f in L.FRAME_NEW_BANNED): rej.append((vid, '「着目点：」「選択方針：」の型')); continue
        if mid.startswith(('C.', 'S.', 'O.', 'G.', 'F.')) is False and mid.startswith('R.') is False: rej.append((vid, '家族が分からない')); continue
        k = None
        for t in by_meaning[mid]:
            k = L.dup_kind(text, t)
            if k: break
        if not k:
            for m2, t in new_texts:
                k = L.dup_kind(text, t)
                if k: break
        if k: dup[k] += 1; rej.append((vid, '重複の門：' + k)); continue
        sig = (frozenset(req), frozenset(sl))
        if sig in sigs[mid]: rej.append((vid, '言いかえだけ（同じ意味の文面と、文面だけの事実も差し込みの種類も同じ）')); continue
        if per[(mid, tier)] >= MAX_PER_TIER: rej.append((vid, f'1つの意味・段に足す文面が {MAX_PER_TIER} をこえる')); continue
        per[(mid, tier)] += 1; by_meaning[mid].append(text); new_texts.append((mid, text)); sigs[mid].append(sig); okV.append(v)
    return okM, okV, rej, dup


def js(o):
    return json.dumps(o, ensure_ascii=False, separators=(',', ':'))


def write_module(mod, dictver, build, okM, okV):
    s = open(mod, encoding='utf-8').read()
    a, b = s.find('/* PRG2-DATA-BEGIN'), s.find('/* PRG2-DATA-END */')
    if a < 0 or b < 0: raise SystemExit('STOP モジュールにデータの区間の印が無い')
    line_end = s.find('\n', a)
    keyM = ('meaningId', 'family', 'phase', 'actor', 'anchor', 'requires', 'forbids', 'claimKind', 'mutex')
    keyV = ('variantId', 'meaningId', 'text', 'tier', 'form', 'tone', 'requires')
    M = [{k: m.get(k, '') for k in keyM} for m in okM]; V = [{k: v.get(k, '') for k in keyV} for v in okV]
    body = (f"const PRG2_DICT = {js(dictver)};\n"
            f"const PRG2_BUILD = Object.freeze({js(build)});\n"
            f"const PRG2_NEW_MEANINGS = Object.freeze({js(M)});\n"
            f"const PRG2_NEW_VARIANTS = Object.freeze({js(V)});\n")
    s = s[:line_end + 1] + body + s[b:]
    open(mod, 'w', encoding='utf-8').write(s)


def selftest():
    R = [['code_a', 'g1', -1, 'request', ['two'], ['g'], [['A-1', '{pitcher}の{pitch}で2ストライクから勝負する。'], ['A-2', '追い込んだので{zone}へ{pitch}を投げきる。']]],
         ['code_b', 'g2', -1, 'agreement', [], ['g'], [['B-1', '投手の考えを受けて{pitch}で合意する。']]]]
    ALL = tuple(L.TIERS)
    out = []
    try: gate(R, [], [{'variantId': 'A-1', 'meaningId': 'R.code_a', 'text': 'x', 'tier': 'short'}], ALL); out.append(('dup-id-existing', False))
    except SystemExit: out.append(('dup-id-existing', True))
    try: gate(R, [], [{'variantId': 'N1', 'meaningId': 'R.code_a', 'text': '2ストライクなので{zone}の{pitch}で勝負する。', 'tier': 'short'}, {'variantId': 'N1', 'meaningId': 'R.code_a', 'text': 'べつの文で二球目を見せる形にする。', 'tier': 'short'}], ALL); out.append(('dup-id-new', False))
    except SystemExit: out.append(('dup-id-new', True))
    # PRG-0 からの試し（表示の長さの段の制限は外して、門の中身だけを見る）
    cases = [('unknown-slot', '{batterMind}を読んで{pitch}で勝負する形にした。', '', '知らない差し込み'),
             ('slot-only', '{pitch}の{pitcher}で2ストライクから勝負する。', '', '重複の門'),        # 差し込みの入れかえだけ（名前だけちがうのと同じ形）
             ('name-only', '山田の{pitch}で2ストライクから勝負する。', '', '重複の門'),             # 選手名を差しかえただけ
             ('order-only', '{zone}へ{pitch}を投げきる。追い込んだので', '', '重複の門'),          # 語順だけ
             ('banned', '2ストライクなので最適な{pitch}を選ぶ形にした。', '', '禁止の語'),
             ('ok', '追いこんでいるので、見せ球を使わず{zone}の{pitch}で決めにいく。', 'two', None),
             # PRG-1（計画 §10 D11）
             ('paraphrase-only', 'ここは{zone}を突いて{pitch}で打ち取りにいく判断をとる。', '', '言いかえだけ'),
             ('fact-word-no-atom', '一塁に走者がいるので{zone}へ{pitch}を低く集めて打たせる。', '', '事実の語に根拠の原子が無い'),
             ('fact-word-ok', '一塁に走者がいるので{zone}へ{pitch}を低く集めて打たせる。', 'r1', None),
             ('prev-word-needs-atom', '前の球の残りを使って{zone}の{pitch}で打者の目線をずらす。', '', '事実の語に根拠の原子が無い'),
             ('prev-word-ok', '前の球が高めだったので、{zone}の{pitch}で打者の目線をずらす。', 'prevHigh', None),
             ('unavailable-atom', '候補が近いので{zone}の{pitch}をえらんで様子を見る。', 'hasAlt', '記録に欄が無い原子'),
             ('unavailable-slot', '{velDiff}の差を使って{zone}の{pitch}でタイミングを外す。', '', '記録に欄が無い差し込み'),
             ('center-word', '真ん中を避けて{zone}の{pitch}で打者の手元を攻める。', 'two', '中央の語'),
             ('no-pinch-hit-word', '代打なので様子を見ながら{zone}の{pitch}から入っていく。', 'first', '事実の語に根拠の原子が無い')]
    for name, text, req, want in cases:
        _, okV, rej, _ = gate(R, [], [{'variantId': 'T-' + name, 'meaningId': 'R.code_a', 'text': text, 'tier': 'standard' if len(L.filled(text)) >= 30 else 'short', 'requires': req}], ALL)
        got = rej[0][1] if rej else None
        out.append((name, (want is None and got is None and len(okV) == 1) or (want is not None and got is not None and got.startswith(want))))
    # 表示の長さ（PRG-1 は standard だけ）
    _, okV, rej, _ = gate(R, [], [{'variantId': 'T-tier', 'meaningId': 'R.code_a', 'text': '追い込んで{zone}の{pitch}。', 'tier': 'short', 'requires': 'two,first'}])
    out.append(('tier-not-allowed', bool(rej) and rej[0][1].startswith('この段で使う表示の長さ')))
    # 新しい意味：anchor が要る・知らない anchor・段がちがう・正しい物は通り、anchor の規則の条件が事実の語の根拠になる
    mc = [('no-anchor', {'meaningId': 'C.t1', 'phase': 'request', 'anchor': ''}, 'anchor（むすぶ規則）が無い'),
          ('bad-anchor', {'meaningId': 'C.t2', 'phase': 'request', 'anchor': 'zzz'}, '知らない anchor の規則'),
          ('phase-mismatch', {'meaningId': 'G.t3', 'phase': 'agreement', 'anchor': 'code_a'}, 'anchor の規則と段がちがう'),
          ('meaning-ok', {'meaningId': 'C.t4', 'phase': 'request', 'anchor': 'code_a'}, None)]
    for name, m, want in mc:
        okM, _, rej, _ = gate(R, [m], [], ALL)
        got = rej[0][1] if rej else None
        out.append((name, (want is None and len(okM) == 1 and got is None) or (want is not None and got is not None and got.startswith(want))))
    okM, okV, rej, _ = gate(R, [{'meaningId': 'C.t5', 'phase': 'request', 'anchor': 'code_a'}], [{'variantId': 'C.t5/1', 'meaningId': 'C.t5', 'text': '2ストライクまで来たので、{zone}の{pitch}で勝負を決めにいく。', 'tier': 'standard', 'requires': ''}])
    out.append(('anchored-variant-ok', len(okV) == 1 and not rej))
    ok = all(v for _, v in out)
    print('PRG2_BUILD_SELFTEST', 'PASS' if ok else 'FAIL', json.dumps(dict(out), ensure_ascii=False))
    return ok


def main():
    if '--selftest' in sys.argv: sys.exit(0 if selftest() else 1)
    eng, dic, mod, out = sys.argv[1:5]
    dictver = sys.argv[sys.argv.index('--dict') + 1] if '--dict' in sys.argv else 'prg2-d0'
    os.makedirs(out, exist_ok=True)
    R = L.load_final_rules(eng); check_existing(R, dic)
    newM = [m for p in sorted(glob.glob(os.path.join(dic, '新', '意味_*.tsv'))) for m in read_tsv(p)]
    newV = [v for p in sorted(glob.glob(os.path.join(dic, '新', '文面_*.tsv'))) for v in read_tsv(p)]
    okM, okV, rej, dup = gate(R, newM, newV)
    inv = json.load(open(os.path.join(out, '..', 'prg0', 'inventory.json'), encoding='utf-8')) if os.path.exists(os.path.join(out, '..', 'prg0', 'inventory.json')) else None
    exdup = inv['existingDup'] if inv else {'withinRule': {}, 'crossRule': {}}
    build = {'dict': dictver, 'existing': {'meanings': len(R), 'variants': sum(len(r[6]) for r in R)}, 'added': {'meanings': len(okM), 'variants': len(okV)},
             'invalid': sum(1 for _, w in rej if w.startswith('無効')), 'dupRejected': {k: dup.get(k, 0) for k in ('exact', 'slot', 'order', 'jaccard')},
             'existingDupPairs': {'withinRule': sum(exdup['withinRule'].values()), 'crossRule': sum(exdup['crossRule'].values())}}
    write_module(mod, dictver, build, okM, okV)
    with open(os.path.join(out, '門に落ちた文面.tsv'), 'w', encoding='utf-8') as f:
        f.write('id\treason\n')
        for i, w in rej: f.write(f'{i}\t{w}\n')
    rep = {**build, 'rejected': len(rej), 'proposed': {'meanings': len(newM), 'variants': len(newV)},
           'registered': build['existing']['variants'] + len(okV), 'meaningCodes': len(R) + len(okM),
           'byFamily': dict(collections.Counter(v['meaningId'].split('.')[0] for v in okV))}
    json.dump(rep, open(os.path.join(out, 'build.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('PRG2_BUILD', json.dumps(rep, ensure_ascii=False))


if __name__ == '__main__':
    main()
