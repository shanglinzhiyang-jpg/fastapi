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


def gate(R, newM, newV):
    """新しい意味・文面に門を当てる。返り値 (通った意味, 通った文面, 落ちた [(id, 理由)], 重複の数)"""
    exist_ids = {t[0] for r in R for t in r[6]} | {'R.' + r[0] for r in R}
    meanings = {'R.' + r[0]: {'id': 'R.' + r[0]} for r in R}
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
        req = [a for a in v.get('requires', '').split(',') if a]; bad = [a for a in req if not atom_ok(a)]
        if bad: rej.append((vid, '知らない原子：' + ','.join(bad))); continue
        if tier not in L.TIERS: rej.append((vid, '表示の長さの段が無い')); continue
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
        if per[(mid, tier)] >= MAX_PER_TIER: rej.append((vid, f'1つの意味・段に足す文面が {MAX_PER_TIER} をこえる')); continue
        per[(mid, tier)] += 1; by_meaning[mid].append(text); new_texts.append((mid, text)); okV.append(v)
    return okM, okV, rej, dup


def js(o):
    return json.dumps(o, ensure_ascii=False, separators=(',', ':'))


def write_module(mod, dictver, build, okM, okV):
    s = open(mod, encoding='utf-8').read()
    a, b = s.find('/* PRG2-DATA-BEGIN'), s.find('/* PRG2-DATA-END */')
    if a < 0 or b < 0: raise SystemExit('STOP モジュールにデータの区間の印が無い')
    line_end = s.find('\n', a)
    keyM = ('meaningId', 'family', 'phase', 'actor', 'requires', 'forbids', 'claimKind', 'mutex')
    keyV = ('variantId', 'meaningId', 'text', 'tier', 'form', 'tone', 'requires')
    M = [{k: m.get(k, '') for k in keyM} for m in okM]; V = [{k: v.get(k, '') for k in keyV} for v in okV]
    body = (f"const PRG2_DICT = {js(dictver)};\n"
            f"const PRG2_BUILD = Object.freeze({js(build)});\n"
            f"const PRG2_NEW_MEANINGS = Object.freeze({js(M)});\n"
            f"const PRG2_NEW_VARIANTS = Object.freeze({js(V)});\n")
    s = s[:line_end + 1] + body + s[b:]
    open(mod, 'w', encoding='utf-8').write(s)


def selftest():
    R = [['code_a', 'g1', -1, 'request', ['two'], ['g'], [['A-1', '{pitcher}の{pitch}で2ストライクから勝負する。'], ['A-2', '追い込んだので{zone}へ{pitch}を投げきる。']]]]
    out = []
    try: gate(R, [], [{'variantId': 'A-1', 'meaningId': 'R.code_a', 'text': 'x', 'tier': 'short'}]); out.append(('dup-id-existing', False))
    except SystemExit: out.append(('dup-id-existing', True))
    try: gate(R, [], [{'variantId': 'N1', 'meaningId': 'R.code_a', 'text': '2ストライクなので{zone}の{pitch}で勝負する。', 'tier': 'short'}, {'variantId': 'N1', 'meaningId': 'R.code_a', 'text': 'べつの文で二球目を見せる形にする。', 'tier': 'short'}]); out.append(('dup-id-new', False))
    except SystemExit: out.append(('dup-id-new', True))
    cases = [('unknown-slot', '{batterMind}を読んで{pitch}で勝負する形にした。', '知らない差し込み'),
             ('slot-only', '{pitch}の{pitcher}で2ストライクから勝負する。', '重複の門'),        # 差し込みの入れかえだけ（名前だけちがうのと同じ形）
             ('name-only', '山田の{pitch}で2ストライクから勝負する。', '重複の門'),             # 選手名を差しかえただけ
             ('order-only', '{zone}へ{pitch}を投げきる。追い込んだので', '重複の門'),          # 語順だけ
             ('banned', '2ストライクなので最適な{pitch}を選ぶ形にした。', '禁止の語'),
             ('ok', '前の球で追いこんだので、見せ球を使わず{zone}の{pitch}で決めにいく。', None)]
    for name, text, want in cases:
        _, okV, rej, _ = gate(R, [], [{'variantId': 'T-' + name, 'meaningId': 'R.code_a', 'text': text, 'tier': 'short'}])
        got = rej[0][1] if rej else None
        out.append((name, (want is None and got is None and len(okV) == 1) or (want is not None and got is not None and got.startswith(want))))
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
