# CI4 PRG2 PRG-2.2：門 版7（計画 deliveries/CI4/PRG2/CI4_PRG2_PLAN.md §10 D40）。版6（prg2_gate2.gate2）の前と後に決まりを足す（厳しくする向きだけ）。
#  書いた時刻はファイルの保存の時刻（git の commit）を見ること。prg2_gate2.py は変えない（O57zh4b の組み立ての門のまま）。
#  ・要求のコースの区分の原子 reqHigh・reqLow・reqInner・reqOuter を原子の語彙に足す（計画 D40 の C2）。合意の段の意味・文面では使えない。
#  ・文面の forbids（計画 D40 の C1）：原子の語彙にある物だけ。
#  ・(23) 終わりの文が「前の球は…だった。」だけの文面は落とす（足した事実が判断の理由につながっていない。O57zh4b の P15 の指摘5。D40 の「数えない」より厳しく、文面ごと落とす）。
#  ・(24) 頭にカウントの状態だけの句（「追い込んだ場面で、」「ボール先行のカウントで、」「ストライク先行のカウントで、」）で始まる文面は、意味（規則と段）ごとに 1 つまで（文面 ID の番号の小さい物を残す）。
#  ・(25) 高さを変える語のある文面は、前の球の高さの原子（requires か、むすんだ規則の条件）に合わせて reqHigh・reqLow を forbids に持つこと。
#        横の「反対側」の語のある文面も prevInner・prevOuter に合わせて reqInner・reqOuter。前の球の区分が分からない文面は落とす。
#        合意の段：「別の候補・別候補・選び直・見直した」は kept、「球種を変え・球種だけ」は kept・zoneOnly、「コースを変え・コースだけ」は kept・pitchOnly を forbids に持つこと。
import re, collections, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE); sys.path.insert(0, os.path.join(HERE, '..'))
import prg2_build as B, prg2_gate2 as G2

REQ_ATOMS = ('reqHigh', 'reqLow', 'reqInner', 'reqOuter')
B.ATOMS.update(REQ_ATOMS)
B.ATOM_WORDS.update({'reqHigh': (r'高め|高い', set()), 'reqLow': (r'低め|低い', set()),
                     'reqInner': (r'内角|内寄り|インコース', set()), 'reqOuter': (r'外角|外寄り|アウトコース', set())})
HEIGHT_RX = re.compile(r'別の高さ|高さを変え(?!ず)|高さの異なる|高さの違う|高さの違い|高さをずら(?!さ)')  # 「高さを変えずに」「高さをずらさず」は高さを変える語に数えない（計画 D41）
SIDE_RX = re.compile(r'反対側|逆側|逆サイド|反対のコース')
AG_RULES = ((re.compile(r'別の候補|別候補|選び直|見直した'), ('kept',)),
            (re.compile(r'球種を変え|球種だけ'), ('kept', 'zoneOnly')),
            (re.compile(r'コースを変え|コースだけ'), ('kept', 'pitchOnly')))
TAIL_RX = re.compile(r'前の球は[^。]*だった。$')
PREFIX_RX = re.compile(r'^(追い込んだ場面で、|ボール先行のカウントで、|ストライク先行のカウントで、)')
split = lambda s: [a.strip() for a in str(s or '').split(',') if a.strip()]


def vnum(vid):
    m = re.search(r'/(\d+)$', vid)
    return int(m.group(1)) if m else 10 ** 9


def gate3(R, newM, newV, tiers=B.ALLOWED_TIERS):
    rules = {r[0]: r for r in R}
    mean = {m['meaningId']: m for m in newM}
    rej, pre = [], []
    for m in newM:
        bad = [a for a in split(m.get('requires')) + split(m.get('forbids')) if a in REQ_ATOMS]
        if bad and m.get('phase') == 'agreement':
            rej.append((m['meaningId'], '版7(C2)：合意の段の意味に要求のコースの区分の原子：' + ','.join(bad)))
    badM = {i for i, _ in rej}
    newM2 = [m for m in newM if m['meaningId'] not in badM]
    for v in newV:
        vid, mid, text = v['variantId'], v['meaningId'], v.get('text', '')
        req, fb = split(v.get('requires')), split(v.get('forbids'))
        if mid.startswith('R.'):
            r = rules.get(mid[2:]); phase = r[3] if r else None; conds = set(B.cond_atoms(r[4] if r else []))
        else:
            M = mean.get(mid); phase = M.get('phase') if M else None
            conds = set(split(M.get('requires'))) if M else set()
            for a in (split(M.get('anchor')) if M else []):
                if a in rules: conds |= set(B.cond_atoms(rules[a][4]))
        known = set(req) | conds
        nf = [a for a in fb if not B.atom_ok(a)]
        if nf: rej.append((vid, '版7(C1)：forbids の原子が語彙に無い：' + ','.join(nf))); continue
        if phase == 'agreement' and any(a in REQ_ATOMS for a in req + fb):
            rej.append((vid, '版7(C2)：合意の段の文面に要求のコースの区分の原子')); continue
        if TAIL_RX.search(text):
            rej.append((vid, '版7(23)：終わりの文が「前の球は…だった。」だけ')); continue
        miss = []
        if HEIGHT_RX.search(text):
            need = [n for p, n in (('prevHigh', 'reqHigh'), ('prevLow', 'reqLow')) if p in known]
            if not need: rej.append((vid, '版7(25)：高さを変える語があるが、前の球の高さの区分が分からない')); continue
            miss += [n for n in need if n not in fb]
        if SIDE_RX.search(text):
            need = [n for p, n in (('prevInner', 'reqInner'), ('prevOuter', 'reqOuter')) if p in known]
            if not need: rej.append((vid, '版7(25)：反対側の語があるが、前の球の横の区分が分からない')); continue
            miss += [n for n in need if n not in fb]
        if phase == 'agreement':
            for rx, need in AG_RULES:
                if rx.search(text): miss += [n for n in need if n not in fb]
        if miss:
            rej.append((vid, '版7(25)：forbids が足りない：' + ','.join(sorted(set(miss))))); continue
        pre.append(v)
    okM, okV, rej2, dup = G2.gate2(R, newM2, pre, tiers)
    rej += rej2
    # (24)：頭にカウントの状態だけの句の文面は、意味ごとに 1 つまで
    grp = collections.defaultdict(list)
    for v in okV:
        if PREFIX_RX.search(v.get('text', '')): grp[v['meaningId']].append(v)
    drop = set()
    for mid, L in grp.items():
        L.sort(key=lambda v: (vnum(v['variantId']), v['variantId']))
        for v in L[1:]: drop.add(v['variantId']); rej.append((v['variantId'], '版7(24)：頭にカウントの状態だけの句の文面が、意味 ' + mid + ' に 2 つ以上（残すのは ' + L[0]['variantId'] + '）'))
    okV = [v for v in okV if v['variantId'] not in drop]
    used = {v['meaningId'] for v in okV}
    lost = [m for m in okM if m['meaningId'] not in used]
    for m in lost: rej.append((m['meaningId'], '版7(24)：門を通った文面が残らない意味'))
    okM = [m for m in okM if m['meaningId'] in used]
    dup = dict(dup); dup['版7(24)'] = len(drop)
    return okM, okV, rej, dup


def selftest(engine_js):
    import prg2_lib as L
    R = L.load_final_rules(engine_js)
    hp = [r for r in R if r[3] == 'request' and not B.cond_atoms(r[4])][0]  # 条件の原子が無い要求のルール（FINAL_RULES の要求は全部に条件の名前がある）
    ag = [r for r in R if r[3] == 'agreement'][0]
    mk = lambda vid, mid, text, req='', fb='': {'variantId': vid, 'meaningId': mid, 'text': text, 'tier': 'standard', 'form': '状況から', 'tone': '状況重視', 'requires': req, 'forbids': fb}
    base = 'R.' + hp[0]
    cases = [
        ('height-no-fb', mk(base + '/901', base, '前の球は高めだったので、球種は変えずに{pitch}を別の高さに要求して目線を動かす。', 'prevHigh'), '版7(25)：forbids が足りない'),
        ('height-unknown', mk(base + '/902', base, '{pitch}を別の高さに要求して、打者の目線を動かしにいく形にする。', 'two'), '版7(25)：高さを変える語があるが'),
        ('side-no-fb', mk(base + '/903', base, '反対側の{zone}へ投げる。前の球が外角だったので、高さは保ったまま打点を変えにいく。', 'prevOuter'), '版7(25)：forbids が足りない'),
        ('tail', mk(base + '/904', base, '追い込んだので、{pitch}で勝負を決めにいく。前の球は外角だった。', 'two,prevOuter'), '版7(23)'),
        ('fb-unknown', mk(base + '/905', base, '追い込んだので、{pitch}で勝負を決めにいく形をとる。', 'two', 'reqMiddle'), '版7(C1)'),
        ('ag-reqatom', mk('R.' + ag[0] + '/906', 'R.' + ag[0], '追い込んだ場面で首振りが続いたので、{pitch}で合意する。', 'two', 'reqHigh'), '版7(C2)'),
        ('ag-rechoose', mk('R.' + ag[0] + '/907', 'R.' + ag[0], '投手が一度首を振って出した代案は危険が大きいと見て、別の候補の{pitch}で合意する。', 'reject=1'), '版7(25)：forbids が足りない'),
    ]
    out = []
    for name, v, want in cases:
        _, okV, rj, _ = gate3(R, [], [v])
        r = dict(rj).get(v['variantId'], '')
        out.append((name, (want in r) and not okV, r))
    # 落ちてはいけない：forbids を持つ高さの文面は (25) を通る（ほかの門で落ちても (25)・(23)・(C1)・(C2) の理由でないこと）
    v = mk(base + '/908', base, '前の球は高めだったので、球種は変えずに{pitch}を別の高さに要求して目線を動かす。', 'prevHigh', 'reqHigh')
    _, okV, rj, _ = gate3(R, [], [v]); r = dict(rj).get(v['variantId'], '')
    out.append(('height-with-fb-not-v7', not any(k in r for k in ('版7(25)', '版7(23)', '版7(C1)', '版7(C2)')), r))
    # 落ちてはいけない：「高さを変えずに」は高さを変える語でない。横の反対側は reqInner を forbids に持てば (25) を通る（計画 D41）
    v = mk(base + '/909', base, '前の球は内角だったので、高さを変えずに打点をずらせる反対側の{zone}を使う。', 'prevInner', 'reqInner')
    _, okV, rj, _ = gate3(R, [], [v]); r = dict(rj).get(v['variantId'], '')
    out.append(('no-change-height-not-v7', not any(k in r for k in ('版7(25)', '版7(23)', '版7(C1)', '版7(C2)')), r))
    # (24)：頭にカウントの句の文面が 2 つ → 1 つだけ残る（どちらも版6 を通る形にする）
    v1 = mk(base + '/911', base, '追い込んだ場面で、満塁なので{pitch}で勝負を決めにいく。', 'two,loaded')
    v2 = mk(base + '/912', base, '追い込んだ場面で、二死なので大きな当たりを避けつつ打者のバットを止めにいく形で{pitch}を選ぶ。', 'two,outs=2')
    _, okV, rj, _ = gate3(R, [], [v1, v2]); ids = {x['variantId'] for x in okV}; r = dict(rj)
    out.append(('prefix-one', (base + '/912') not in ids and '版7(24)' in r.get(base + '/912', '') if (base + '/911') in ids else ('版7(24)' not in r.get(base + '/911', '')), (sorted(ids), r)))
    ok = all(x[1] for x in out)
    for name, good, r in out: print('GATE3_SELFTEST', 'PASS' if good else 'FAIL', name, str(r)[:160])
    if not ok: raise SystemExit('STOP 門 版7 の自己試験が通らない')
    return ok
