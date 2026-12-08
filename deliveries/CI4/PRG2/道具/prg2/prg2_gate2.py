# CI4 PRG2 PRG-2：組み立ての門（prg2_build.gate）に PRG-2 の足し（計画 §10 D22 の「門の足し」）をかける。
#  prg2_build.py は変えない（PRG-1 の試験が使う）。この門は厳しくする向きだけ：PRG-1 の門に落ちる物はここでも落ちる。
#  足し：(1) 原子 cStyle=k（記録の行の style[0]＝捕手の主の型）は S. の意味の requires だけ。S. の意味は cStyle=k がちょうど1つ、anchor はすべて型 k の規則。
#        (2) S. の文面は型の名前（LEAD_STYLE_MSG[k]）を文に入れる。(3) 根拠の無い語（代打・両打ち・疲労・盗塁・送球・ブロック・逸球・審判・フェンス・風・前進守備・km）は、
#        むすんだ規則の既存の文面がその語を使うときだけ使える。(4) O. の意味は状況の原子を requires に持つか、anchor の規則がすべて状況の条件を持つ。
#  版2（2026-12-08。S2 担当の下書きの報告の指摘。厳しくする向きだけ。計画 §10 D23）：(5) O. の状況の条件の表から tie（有力候補の期待損失に差がない。同点ではない）を外した。
#        (6) 新しい意味の文面を、むすんだ規則（anchor）の既存の文面とも重複の門で比べる（今までは意味の ID ごとの比べで、既存の文面と比べていなかった）。
#  版3（2026-12-08。O.・R. 担当の下書きの報告の指摘。厳しくする向きだけ。計画 §10 D25）：(7) 前の球の語に「直前の」「ひとつ前」「前の投球」などを足す
#        （PRG-1 の門の PREV_RX は「前の球・前球・直前の球・1球前・ひとつ前の球」だけで、「直前の投球」「直前のファウル」「ひとつ前とは」が当たらなかった）。
#        prg2_build.py は変えず、この門を読みこんだ処理の中だけで B.PREV_RX と事実の語の表の前の球の行を広げる（PRG-1 の試験には効かない）。
#        (8) O. の意味は、むすんだ規則（anchor）のどれについても、その規則の条件から決まらない状況の原子を requires に持つ
#        （O.・R. の審査の指摘：requires が anchor の規則の条件そのもの〔prevHigh の規則に prevHigh など〕の O. の意味は、規則の言いかえを新しい意味に数えていた）。
#        requires が空で anchor の規則の条件だけで通る道（4 の後半）もなくした。条件から決まる原子は COND2ATOM と OCOND_IMPLIES の和。
#  書いた時刻はファイルの保存の時刻（git の commit）を見ること。
import sys, os, re, collections
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..'))
import prg2_lib as L, prg2_build as B

# 版3（D25）：前の球の語を広げる（厳しくする向き：前の物はすべて当たる）
PREV_RX3 = r'前の球|前球|直前の|直前に|1球前|一球前|ひとつ前|一つ前|1つ前|前の投球|前の1球|前の一球|さっきの球|先ほどの球'
_PREV_OLD = B.PREV_RX
assert sum(1 for rx, _ in B.FACT_WORDS if rx == _PREV_OLD) == 1, '事実の語の表に前の球の行がちょうど1つない'
B.PREV_RX = PREV_RX3
B.FACT_WORDS = [(PREV_RX3, need) if rx == _PREV_OLD else (rx, need) for rx, need in B.FACT_WORDS]

STYLE_NAMES = ['投手の感覚', '早めの勝負', '前球の伏線', '弱点分析', '失投幅を見て勝負', '状況適応', '事前スカウト',
               '投手の立て直し', '次打席への布石', '有効球の反復', '守備の活用', 'アウトから逆算', '仮説の更新', '決め球の活用']   # エンジンの LEAD_STYLE_MSG と同じ順（selftest で照らす）
CSTYLE = re.compile(r'^cStyle=(\d{1,2})$')
NOGROUND = [r'代打', r'両打ち|スイッチ', r'疲労|疲れ|消耗|スタミナ', r'盗塁', r'送球', r'ブロック', r'逸球|パスボール|ワイルドピッチ|暴投', r'審判', r'フェンス', r'風', r'前進守備', r'km|キロ']
O_ATOMS = {'prevHigh', 'prevLow', 'prevInner', 'prevOuter', 'prevMissed', 'samePrevTake2', 'newPitcher', 'dpPossible', 'r3', 'loaded', 'three', 'late', 'tie'}
O_PREFIX = ('prevResult=', 'prevType=')
O_CONDS = {'last', 'prevHigh', 'prevLow', 'prevInner', 'prevOuter', 'lastFast', 'lastSlider', 'lastCurve', 'lastFork', 'lastChange', 'lastWild',
           'foul', 'foulUnknown', 'foulPull', 'takes', 'edgeTake', 'verticalMiss', 'sparse', 'reliever', 'dp', 'third', 'loaded', 'tieLate'}
# 版3（D25 の8）：1035 の条件 → その条件から決まる（と見なす）状況の原子。厳しくする向きに広めにとる（edgeTake は見送った境界の球なので prevResult の ball・strike の両方）。
#   takes（見送りを選びやすいという 1035 の推定）と sparse・last は記録の原子を決めない。状況の条件は COND2ATOM（prg2_build）もあわせて使う
OCOND_IMPLIES = {'prevHigh': {'prevHigh'}, 'prevLow': {'prevLow'}, 'prevInner': {'prevInner'}, 'prevOuter': {'prevOuter'},
                 'lastFast': {'prevType=st'}, 'lastSlider': {'prevType=sl'}, 'lastCurve': {'prevType=cv'}, 'lastFork': {'prevType=fk', 'prevType=sp'}, 'lastChange': {'prevType=ch'},
                 'lastWild': {'prevMissed'}, 'verticalMiss': {'prevMissed'}, 'foul': {'prevResult=foul'}, 'foulUnknown': {'prevResult=foul'}, 'foulPull': {'prevResult=foul'},
                 'edgeTake': {'prevResult=ball', 'prevResult=strike'}, 'reliever': {'newPitcher'}}


def o_new_atoms(codes, anchor, req):
    imp = set()
    for c in codes[anchor][4] or []: imp |= set(B.COND2ATOM.get(c, [])) | OCOND_IMPLIES.get(c, set())
    return {a for a in req if (a in O_ATOMS or a.startswith(O_PREFIX)) and a not in imp}   # 版2（S2 担当の指摘）：1035 の条件 tie は「有力候補の期待損失に大きな差がない」（safe_candidate_tie）で同点ではないので外した


def split(s):
    return [a for a in (s or '').split(',') if a]


def gate2(R, newM, newV, tiers=B.ALLOWED_TIERS):
    codes = {r[0]: r for r in R}
    rej, keepM, styleOf = [], [], {}
    for m in newM:
        mid = m.get('meaningId', ''); req = split(m.get('requires')); anc = split(m.get('anchor'))
        cs = [a for a in req if a.startswith('cStyle')]
        if mid.startswith('S.'):
            if len(cs) != 1 or not CSTYLE.match(cs[0]) or not 0 <= int(CSTYLE.match(cs[0]).group(1)) <= 13:
                rej.append((mid, 'S. の意味は requires に cStyle=k（k は 0〜13）がちょうど1つ要る')); continue
            k = int(CSTYLE.match(cs[0]).group(1))
            bad = [a for a in anc if a not in codes or codes[a][2] != k]
            if bad or not anc: rej.append((mid, f'S. の意味の anchor は型 {k}（{STYLE_NAMES[k]}）の規則だけ：' + ','.join(bad))); continue
            styleOf[mid] = k
        elif cs:
            rej.append((mid, 'cStyle は S. の意味だけで使える')); continue
        if mid.startswith('O.'):
            okA = any(a in O_ATOMS or a.startswith(O_PREFIX) for a in req)
            if not okA: rej.append((mid, 'O. の意味は状況の原子を requires に持つ（版3：anchor の規則の条件だけでは通さない）')); continue
            same = [a for a in anc if a in codes and not o_new_atoms(codes, a, req)]
            if same: rej.append((mid, 'O. の意味の requires が、むすんだ規則の条件から決まる原子だけ（規則の言いかえ）：' + ','.join(same))); continue
        mm = dict(m); mm['requires'] = ','.join(a for a in req if not a.startswith('cStyle'))
        keepM.append((m, mm))
    byId = {mm['meaningId']: (m, mm) for m, mm in keepM}
    keepV = []; dupA = collections.Counter()
    for v in newV:
        vid, mid, text = v.get('variantId', ''), v.get('meaningId', ''), v.get('text', '')
        if any(a.startswith('cStyle') for a in split(v.get('requires'))): rej.append((vid, 'cStyle は文面の requires で使えない（S. の意味の requires だけ）')); continue
        if mid in styleOf and STYLE_NAMES[styleOf[mid]] not in text: rej.append((vid, f'S. の文面に型の名前「{STYLE_NAMES[styleOf[mid]]}」が無い')); continue
        if mid.startswith('R.'): anc = [mid[2:]] if mid[2:] in codes else []
        elif mid in byId: anc = split(byId[mid][0].get('anchor'))
        else: anc = []
        tpl = ' '.join(t for a in anc for _, t in codes[a][6])
        bad = [rx.split('|')[0] for rx in NOGROUND if re.search(rx, text) and not re.search(rx, tpl)]
        if bad: rej.append((vid, '根拠の無い語（むすんだ規則の文面に無い）：' + ','.join(bad))); continue
        # 版2（S2 担当の指摘）：新しい意味の文面を、むすんだ規則の既存の文面とも重複の門（完全一致・差し込みだけ・語順だけ・Jaccard）で比べる。
        #   B.gate は意味の ID ごとに比べるので、新しい意味の文面と anchor の規則の既存の文面は比べていなかった
        if not mid.startswith('R.'):
            k = next((kk for a in anc for _, t in codes[a][6] for kk in [L.dup_kind(text, t)] if kk), None)
            if k: dupA[k] += 1; rej.append((vid, '重複の門（むすんだ規則の既存の文面）：' + k)); continue
        keepV.append(v)
    okM2, okV, rej2, dup = B.gate(R, [mm for _, mm in keepM], keepV, tiers)
    dup = dup + dupA
    okIds = {m['meaningId'] for m in okM2}
    okM = [m for m, mm in keepM if mm['meaningId'] in okIds]
    return okM, okV, rej + rej2, dup


def selftest(engine_js):
    src = open(engine_js, encoding='utf-8').read()
    i = src.index('LEAD_STYLE_MSG=['); j = src.index('];', i)
    names = re.findall(r"'([^']+)'", src[i:j])
    assert names == STYLE_NAMES, ('LEAD_STYLE_MSG とちがう', names)
    R = L.load_final_rules(engine_js)
    k0 = [r[0] for r in R if r[2] == 0][:2]; k1 = [r[0] for r in R if r[2] == 1][:1]
    M = [{'meaningId': 'S.t_ok', 'family': 'S', 'phase': 'request', 'actor': 'C', 'anchor': ','.join(k0), 'requires': 'cStyle=0', 'forbids': '', 'claimKind': '状況', 'mutex': ''},
         {'meaningId': 'S.t_mix', 'family': 'S', 'phase': 'request', 'actor': 'C', 'anchor': ','.join(k0 + k1), 'requires': 'cStyle=0', 'forbids': '', 'claimKind': '状況', 'mutex': ''},
         {'meaningId': 'S.t_none', 'family': 'S', 'phase': 'request', 'actor': 'C', 'anchor': ','.join(k0), 'requires': '', 'forbids': '', 'claimKind': '状況', 'mutex': ''},
         {'meaningId': 'C.t_cs', 'family': 'C', 'phase': 'request', 'actor': 'C', 'anchor': ','.join(k0), 'requires': 'cStyle=0', 'forbids': '', 'claimKind': '状況', 'mutex': ''}]
    ph = {r[0]: r[3] for r in R}
    M = [m for m in M if all(ph[a] == 'request' for a in split(m['anchor']))]
    okM, okV, rej, _ = gate2(R, M, [])
    got = {i for i, _ in rej}
    assert 'S.t_mix' in got and 'S.t_none' in got and 'C.t_cs' in got, rej
    # 版2：O. の意味を tie の条件だけの規則にむすぶと落ちる。新しい意味の文面が anchor の規則の既存の文面と同じなら落ちる
    tieR = [r for r in R if list(r[4] or []) == ['tie'] and r[3] == 'request'][:1]
    if tieR:
        _, _, rj, _ = gate2(R, [{'meaningId': 'O.t_tie', 'family': 'O', 'phase': 'request', 'actor': 'C', 'anchor': tieR[0][0], 'requires': '', 'forbids': '', 'claimKind': '状況', 'mutex': ''}], [])
        assert 'O.t_tie' in {i for i, _ in rj}, rj
    a0 = R[[r[2] for r in R].index(0)]
    _, okV2, rj2, _ = gate2(R, [{'meaningId': 'S.t_same', 'family': 'S', 'phase': a0[3], 'actor': 'C', 'anchor': a0[0], 'requires': 'cStyle=0', 'forbids': '', 'claimKind': '状況', 'mutex': ''}],
                            [{'variantId': 'S.t_same/1', 'meaningId': 'S.t_same', 'text': STYLE_NAMES[0] + '。' + a0[6][0][1], 'tier': 'standard', 'requires': ''}])
    assert any(i == 'S.t_same/1' and '重複の門' in w for i, w in rj2), rj2
    got |= {'O.t_tie', 'S.t_same/1'}
    # 版3：「直前の投球」「ひとつ前とは」も前の球の語。原子なしで前の球の高さ・結果を言えば落ちる（条件に前の球の無い型なしの規則で試す）
    for _old in ('前の球', '前球', '直前の球', '1球前', 'ひとつ前の球'): assert re.search(B.PREV_RX, _old), _old
    r3 = [r for r in R if r[2] == -1 and r[3] == 'request' and not (set(r[4] or []) & O_CONDS)][0]
    for vid, txt in (('R.' + r3[0] + '/29', '直前の投球が高めに浮いたので、ここは確かめから入る。'), ('R.' + r3[0] + '/28', 'ひとつ前とはちがって空振りを取れたので、同じ考えで選ぶ。')):
        _, okV3, rj3, _ = gate2(R, [], [{'variantId': vid, 'meaningId': 'R.' + r3[0], 'text': txt, 'tier': 'standard', 'requires': ''}])
        assert vid in {i for i, _ in rj3} and not okV3, (vid, rj3)
        got.add(vid.split('.')[0] + '.直前/' + vid.split('/')[-1])
    # 版3（8）：O. の requires が anchor の規則の条件そのものなら落ちる。条件から決まらない原子があれば通る。どれか1つの anchor で決まれば落ちる
    hl = [r for r in R if list(r[4] or []) == ['prevHigh'] and r[3] == 'request'][0]
    dpR = [r for r in R if 'dp' in (r[4] or []) and r[3] == 'request'][0]
    OM = [{'meaningId': 'O.t_same', 'family': 'O', 'phase': 'request', 'actor': 'C', 'anchor': hl[0], 'requires': 'prevHigh', 'forbids': '', 'claimKind': '状況', 'mutex': ''},
          {'meaningId': 'O.t_new', 'family': 'O', 'phase': 'request', 'actor': 'C', 'anchor': hl[0], 'requires': 'prevHigh,prevResult=swing', 'forbids': '', 'claimKind': '状況', 'mutex': ''},
          {'meaningId': 'O.t_dp', 'family': 'O', 'phase': 'request', 'actor': 'C', 'anchor': dpR[0], 'requires': 'dpPossible', 'forbids': '', 'claimKind': '状況', 'mutex': ''},
          {'meaningId': 'O.t_mixanc', 'family': 'O', 'phase': 'request', 'actor': 'C', 'anchor': hl[0] + ',' + dpR[0], 'requires': 'dpPossible', 'forbids': '', 'claimKind': '状況', 'mutex': ''},
          {'meaningId': 'O.t_empty', 'family': 'O', 'phase': 'request', 'actor': 'C', 'anchor': hl[0], 'requires': '', 'forbids': '', 'claimKind': '状況', 'mutex': ''}]
    okM4, _, rj4, _ = gate2(R, OM, [])
    g4 = {i for i, _ in rj4}; ok4 = {m['meaningId'] for m in okM4}
    assert {'O.t_same', 'O.t_dp', 'O.t_mixanc', 'O.t_empty'} <= g4 and 'O.t_new' in ok4, (rj4, ok4)
    got |= {'O.t_same', 'O.t_dp', 'O.t_mixanc', 'O.t_empty'}
    print('SELFTEST_OK', len(okM), sorted(got), 'O.t_new 通過')


if __name__ == '__main__':
    if sys.argv[1:2] == ['--selftest']: selftest(sys.argv[2]); sys.exit(0)
