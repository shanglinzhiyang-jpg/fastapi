# CI4 PRG2 PRG-2.5：門 版9（計画 deliveries/CI4/PRG2/CI4_PRG2_PLAN.md §10 D46）。版8（prg2_gate4.gate4）の前に決まりを足す（厳しくする向きだけ）。
#  書いた時刻はファイルの保存の時刻（git の commit）を見ること。prg2_gate4.py は変えない（O57zh4g の組み立ての門のまま）。
#  ・原子 relFirst を原子の語彙に足す（D46 の (A)。いまの投手がこの試合でこの守備の球団の 2 人目以降の投手で、いまの打席がその投手の最初の打者の打席。
#    表示の層 zzci4r の prg2Cx が作る）。新しい文面・意味の requires・forbids で使える。足し方は prg2_gate2.py の PREV_RX と同じく、
#    この門を読みこんだ処理の中だけで prg2_build の ATOMS・ATOM_WORDS を広げる（prg2_build.py は変えない）。文が言い表す語は「救援・交代・継投」など。
#    事実の語の表（FACT_WORDS の「投手が代わ・代わったばかり・交代したばかり・継投」→ newPitcher）は変えない（relFirst を根拠に足すとゆるめる向きになるので）。
#  ・(g5) 条件から必ず真の原子の表（COND_IMPLIES5）を置く。作り方：prg2_build.COND2ATOM と prg2_gate2 の OCOND_IMPLIES・AGREE_IMPLIES・SIG_COND_IMPLIES の和に、
#         1035 の finalFacts・finalNegotiate の式を読んで（読むだけ）確かめた物を足した（EXTRA5：reached→two など）。OCOND_IMPLIES のうち「必ず真」でない 2 つは
#         使わない：edgeTake（見送った境界の球で、ball か strike のどちらか。どちらか 1 つは必ず真でない）と reliever→newPitcher（先発でないことで、交代の直後とはかぎらない）。
#         lastFork は prevType=fk だけ（1035 の式は l.t==='fk'）。複合の決まり：条件 rejectedRisk で requires に reject=1 があれば kept（D45 の追記の finalNegotiate の読み）。
#         これに版8 (g2) の目的→原子の表（prg2_gate4.goal_atoms）を合わせ、prg2_gate2.sig_closure で閉じる（cnt=0-2→two・ahead など）。
#         新しい文面の requires（新しい意味の文面は、意味の requires もふくめる。捕手の型の原子 cStyle=k は数えない）が空でなく、その原子が全部、
#         むすんだ規則の条件か目的から必ず真なら「足した事実なし」として落とす（落とす理由の文字は「版9(g5)」）。新しい意味の文面は、むすんだ規則の全部で必ず真のときだけ落とす。
#         PRG-1 の数え方の意味（C.*・O.*）も対象にふくめる（D45 の追記で (g2) から外した物。ゆるめない）。落ちた物の一覧は組み立て（prg2_build5.py）が出力に書く。
#  ・(g6) 前の球の語（prg2_gate2.PREV_RX3 の語と、直前・見せたあと・見せた後・見せておいた・続いている・続けて）のある新しい文面は、requires（意味の requires もふくめる）に
#         前の球の原子（prevType=・prevHigh・prevLow・prevInner・prevOuter・prevResult=・prevMissed・samePrevTake2）のどれかを持たなければ落とす（「版9(g6)」）。
#  ・(g7) 「まだ観測できていない／まだ見えない／まだ分からない（まだわからない）」と言う新しい文面は、この打席の球のあとを意味する原子
#         （two・three・ahead・behind・cnt=0-0 でない cnt=・前の球の原子）を持てば落とす（「版9(g7)」）。見るのは requires（意味の requires もふくめる）と、
#         むすんだ規則の条件から必ず真の原子（COND_IMPLIES5）と、規則の条件が前の球（1035 の h.last・h.prev）を読むか（LAST_CONDS5。zzci4r の PRG2_LAST_CONDS と同じ 52 条件。
#         1035 は打席が変わると h.last を消すので、この条件が立つのは打席の 2 球目から）。requires だけでなく条件も見るのは厳しくする向き。
#         救援・交代の語と「今日の状態・当日の状態（今日・当日・この日の 状態・調子・出来）」と「まだ」を言う新しい文面は、requires に relFirst を持たなければ落とす（「版9(g7)」）。
import re, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE); sys.path.insert(0, os.path.join(HERE, '..'))
import prg2_build as B, prg2_gate2 as G2, prg2_gate3 as G3, prg2_gate4 as G4

# 原子 relFirst（D46 の (A)）：prg2_gate2 の PREV_RX と同じく、読みこんだ処理の中だけで広げる
assert 'relFirst' not in B.ATOMS and 'relFirst' not in B.ATOM_WORDS, 'relFirst がもう原子の語彙にある'
REL_WORDS = r'救援|交代|代わったばかり|継投|リリーフ|マウンドに上がったばかり'
B.ATOMS.add('relFirst')
B.ATOM_WORDS['relFirst'] = (REL_WORDS, set())

# (g5) 条件から必ず真の原子の表
_OC5 = {c: set(a) for c, a in G2.OCOND_IMPLIES.items() if c not in ('edgeTake', 'reliever')}
_OC5['lastFork'] = {'prevType=fk'}
# 1035 の式を読んで足した物（finalFacts の new FinalFacts( の引数。読むだけ）
EXTRA5 = {
    'reached': {'two'},                         # reach=!!l&&l.ok&&l.hyp==='布石'&&s===2
    'countAdapt': {'two'},                      # s===2&&h.twoN>=3&&…
    'adapted': {'two'},                         # 前の前の球が空振りか見逃し・前の球がファウル（打席の中）→ 判断のときは必ず 2 ストライク（D45 の審査と G3 の CNDC の adapted と同じ）
    'slowRunner': {'r1'},                       # !!(bit&1)&&…
    'walkoff': {'late'},                        # st.bottom&&st.inn>=9&&…（表示の late は inn>=7）
    'whiff': {'prevResult=swing'},              # l?.k==='swing'
    'missedWhiff': {'prevResult=swing', 'prevMissed'},   # whiff&&miss
    'lastCalled': {'prevResult=strike'},        # l?.k==='strike'
    'lateFast': {'prevType=st'},                # lastFast&&l.motion==='late'
    'runFast': {'prevType=st'},                 # lastFast&&v?.t==='st'
    'armMiss': {'prevMissed'}, 'gloveMiss': {'prevMissed'}, 'directional': {'prevMissed'}, 'driftCenter': {'prevMissed'},   # miss&&…（SIG_COND_IMPLIES の miss と同じ読み）
    'chaseRecovered': {'prevLow'},              # !!v&&l.z===10&&…（コース 10 は PRG2_ZN の low）
}
COND_IMPLIES5 = {}
for _tbl in (B.COND2ATOM, _OC5, G2.AGREE_IMPLIES, G2.SIG_COND_IMPLIES, EXTRA5):
    for _c, _a in _tbl.items(): COND_IMPLIES5.setdefault(_c, set()).update(_a)
COMPOUND5 = (('rejectedRisk', 'reject=1', 'kept'),)   # (条件, requires の原子, 必ず真になる原子)

# (g6)・(g7)
PREV_ATOMS = frozenset({'prevHigh', 'prevLow', 'prevInner', 'prevOuter', 'prevMissed', 'samePrevTake2'})
# D46 の追記（試験の前・厳しくする向き）：「見せた緩い球のあとに」のように、見せた と あと の間に語をはさむ形と「見せてから」も前の球の語に数える
PREV6_RX = re.compile(G2.PREV_RX3 + r'|直前|見せたあと|見せた後|見せておいた|続いている|続けて|見せた[^。]{0,12}(?:あと|後)|見せてから|意識させた|意識させて(?:ある|おいた|いる)|意識を持たせた|見せたので|見せたから')   # D46 の追記 3：「意識させた（あと）」「意識させてある」「意識を持たせた」を足した（主張の表の審査で前の球の主張と読まれた語。SPEED-04 と同じ形）
OBS7_RX = re.compile(r'まだ(?:観測できていない|見えない|分からない|わからない)')
REL7_RX = re.compile(REL_WORDS)
TODAY7_RX = re.compile(r'(?:今日|当日|この日)の(?:状態|調子|出来)')
# zzci4r の PRG2_LAST_CONDS と同じ（prg2_lastconds.py が 1035 の FinalFacts の式から作った、前の球 h.last か前の前の球 h.prev を読む条件）
LAST_CONDS5 = frozenset(['abort', 'adapted', 'armMiss', 'chaseRecovered', 'checkSwing', 'directional', 'driftCenter', 'earlySlow', 'edgeTake', 'edgeTakeTwice', 'foul', 'foulKnown',
                         'foulOppo', 'foulPull', 'foulUnknown', 'gloveMiss', 'hardContact', 'hardFoul', 'last', 'lastCalled', 'lastChange', 'lastCurve', 'lastFast', 'lastFork', 'lastGround',
                         'lastOK', 'lastSlider', 'lastTake', 'lastWild', 'lateFast', 'lostWeak', 'miss', 'missedSetup', 'missedWhiff', 'prevHigh', 'prevInner', 'prevLow', 'prevOuter',
                         'prevWeapon', 'reached', 'recovery', 'repeatGood', 'repeatedMiss', 'runFast', 'softContact', 'speedAdapt', 'success', 'takeCenter', 'variedSuccess', 'velocityLoss',
                         'verticalMiss', 'whiff'])
split = G3.split


def is_prev(a):
    return a in PREV_ATOMS or a.startswith(('prevType=', 'prevResult='))


def in_pa(a):
    """この打席の球のあと（打席の 2 球目から）を意味する原子"""
    return a in ('two', 'three', 'ahead', 'behind') or is_prev(a) or (a.startswith('cnt=') and a != 'cnt=0-0')


def implied5(r, req=()):
    """(g5)：規則 r の条件と目的から必ず真の原子。req は複合の決まり（条件 rejectedRisk＋requires reject=1 → kept）にだけ使う"""
    conds = r[4] or []
    base = set(G4.goal_atoms(r[5]))
    for c in conds: base |= COND_IMPLIES5.get(c, set())
    out = G2.sig_closure(base)
    for c, need, add in COMPOUND5:
        if c in conds and need in (out | set(req)): out = G2.sig_closure(out | {add})
    return out


def why5(r, a, req=()):
    """(g5) の一覧に書く、原子 a が必ず真になる理由"""
    conds = r[4] or []
    for c in conds:
        if a in COND_IMPLIES5.get(c, ()): return '条件 ' + c
    for g in r[5] or []:
        if G4.GOAL2ATOM.get(g) == a: return '目的 ' + g
    for c in conds:
        for x in sorted(COND_IMPLIES5.get(c, ())):
            if a in G2.sig_closure({x}): return f'条件 {c}（{x}）'
    for c, need, add in COMPOUND5:
        if a == add and c in conds and need in set(req): return f'条件 {c}＋requires {need}'
    return '？'


def gate5(R, newM, newV, tiers=B.ALLOWED_TIERS):
    rules = {r[0]: r for r in R}
    mean = {m['meaningId']: m for m in newM}
    rej, pre = [], []
    for v in newV:
        vid, mid, text = v['variantId'], v['meaningId'], v.get('text', '')
        req = split(v.get('requires'))
        if mid.startswith('R.'):
            M = None; rs = [rules[mid[2:]]] if mid[2:] in rules else []
        else:
            M = mean.get(mid); rs = [rules[a] for a in (split(M.get('anchor')) if M else []) if a in rules]
        allreq = req + (split(M.get('requires')) if M else [])
        ereq = [a for a in dict.fromkeys(allreq) if not a.startswith('cStyle=')]
        # (g6)
        m6 = PREV6_RX.search(text)
        if m6 and not any(is_prev(a) for a in allreq):
            rej.append((vid, f'版9(g6)：前の球の語「{m6.group(0)}」があるが、requires に前の球の原子（prevType=・prevHigh・prevLow・prevInner・prevOuter・prevResult=・prevMissed・samePrevTake2）が無い')); continue
        # (g7)
        m7 = OBS7_RX.search(text)
        if m7:
            bad = sorted({a for a in ereq if in_pa(a)} | {a for r in rs for a in implied5(r, ereq) if in_pa(a)})
            lc = sorted({c for r in rs for c in (r[4] or []) if c in LAST_CONDS5})
            if bad or lc:
                rej.append((vid, f'版9(g7)：「{m7.group(0)}」と言うが、この打席の球のあと：' + ','.join(bad + ['条件 ' + c for c in lc]))); continue
        if 'まだ' in text and REL7_RX.search(text) and TODAY7_RX.search(text) and 'relFirst' not in allreq:
            rej.append((vid, '版9(g7)：救援の投手の「' + TODAY7_RX.search(text).group(0) + '」が「まだ」と言うが、requires に relFirst が無い')); continue
        # (g5)
        if ereq and rs:
            imps = [implied5(r, ereq) for r in rs]
            if all(set(ereq) <= imp for imp in imps):
                why = '；'.join(r[0] + '：' + '・'.join(f'{a}←{why5(r, a, ereq)}' for a in ereq) for r in rs)
                rej.append((vid, f'版9(g5)：requires が、むすんだ規則の条件か目的から必ず真（足した事実なし）：{",".join(ereq)}（{why}）')); continue
        pre.append(v)
    okM, okV, rej4, dup = G4.gate4(R, newM, pre, tiers)
    return okM, okV, rej + rej4, dup


def selftest(engine_js):
    import prg2_lib as L
    R = L.load_final_rules(engine_js)
    G4.selftest(engine_js)
    rules = {r[0]: r for r in R}
    tf, c02, arr, rel, pin = (rules[k] for k in ('tan_finish', 'count_02_edge_finish', 'agree_reject_risky', 'pitch_new_reliever_unknown', 'bat_pinch_hitter'))
    assert 'reached' in tf[4] and 'c02' in c02[4] and 'rejectedRisk' in arr[4] and 'reliever' in rel[4] and 'pinch' in pin[4], '1035 の規則の条件が想定とちがう'
    used = {c for r in R for c in (r[4] or [])}
    for c in EXTRA5: assert c in used, ('1035 の規則の条件に無い', c)
    # 表の確かめ：reached→two、c02→ahead（閉じる）、rejectedRisk は reject=1 があるときだけ kept、reliever は newPitcher を決めない、edgeTake はどちらの結果も決めない
    assert 'two' in implied5(tf) and 'ahead' in implied5(c02) and 'kept' in implied5(arr, ['reject=1']) and 'kept' not in implied5(arr), '版9(g5) の表'
    assert 'newPitcher' not in implied5(rel) and not ({'prevResult=ball', 'prevResult=strike'} & COND_IMPLIES5.get('edgeTake', set())), '版9(g5) の表（必ず真でない物）'
    assert B.atom_ok('relFirst') and B.atom_usable('relFirst') and not B.agreement_only('relFirst'), 'relFirst が使える原子でない'
    # 前の球も 2 ストライクも目的も決めない要求の規則（(g6) の試しに使う）
    free = [r for r in R if r[3] == 'request' and not (set(r[4] or []) & LAST_CONDS5) and not ({'two', 'prevHigh'} & implied5(r))
            and not (set(r[5]) & set(G4.GOAL2ATOM))][0]
    mk = lambda vid, mid, text, req='', fb='': {'variantId': vid, 'meaningId': mid, 'text': text, 'tier': 'standard', 'form': '状況から', 'tone': '状況重視', 'requires': req, 'forbids': fb}
    MM = lambda mid, anc, req: {'meaningId': mid, 'family': mid[0], 'phase': 'request', 'actor': 'C', 'anchor': anc, 'requires': req, 'forbids': '', 'claimKind': '状況', 'mutex': ''}
    T6 = '高めを見せておいたので、低めの{pitch}で打者の目線をずらしにいく。'
    T7 = 'この打者の今日の反応はまだ観測できていないので、事前の評価で有効とされた{pitch}を使う。'
    T7R = '救援の投手は今日の状態がまだ見えないので、この打者への初球は制球しやすい{pitch}で状態を確かめる。'
    drop = [
        ('g5-reached', [], mk('R.tan_finish/971', 'R.tan_finish', '追い込んだので、ここまでの布石を受けて{pitch}で勝負する。', 'two'), '版9(g5)'),
        ('g5-c02-closure', [], mk('R.count_02_edge_finish/972', 'R.count_02_edge_finish', 'ストライク先行なので、{pitch}で外の際を攻めていく。', 'ahead'), '版9(g5)'),
        ('g5-meaning-C', [MM('C.t_g5', 'tan_finish', 'two')], mk('C.t_g5/1', 'C.t_g5', '追い込んだので、ここまでの布石を受けて{pitch}で勝負する。'), '版9(g5)'),
        ('g6-prev', [], mk('R.' + free[0] + '/973', 'R.' + free[0], T6, 'two'), '版9(g6)'),
        ('g6-ishiki', [], mk('R.' + free[0] + '/976', 'R.' + free[0], '内角を意識させたあとなので、外角の{pitch}で打ち取りにいく。', 'two'), '版9(g6)'),   # D46 の追記 3
        ('g6-miseta-node', [], mk('R.' + free[0] + '/975', 'R.' + free[0], '緩い球を見せたので、追い込んだここは速い{pitch}で勝負する。', 'two'), '版9(g6)'),   # D46 の追記 4：「見せたので」も前の球の語
        ('g7-obs', [], mk('R.bat_pinch_hitter/974', 'R.bat_pinch_hitter', '追い込んではいるが、' + T7, 'two'), '版9(g7)'),
        ('g7-reliever', [], mk('R.pitch_new_reliever_unknown/975', 'R.pitch_new_reliever_unknown', T7R), '版9(g7)'),
    ]
    keep = [
        ('g5-ok', [], mk('R.tan_finish/981', 'R.tan_finish', '一塁に走者を置いて追い込んだので、ここまでの布石を受けて投手の主武器で勝負する。', 'two,r1')),
        ('g5-compound-ok', [], mk('R.agree_reject_risky/982', 'R.agree_reject_risky', '一度首を振られたが、投手の案は危険が大きいので、要求のまま{pitch}で合意する。', 'reject=1,kept')),
        ('g5-meaning-ok', [MM('C.t_g5b', 'tan_finish', 'two,r1')], mk('C.t_g5b/1', 'C.t_g5b', '一塁に走者を置いて追い込んだので、ここまでの布石を受けて投手の主武器で勝負する。')),
        ('g6-ok', [], mk('R.' + free[0] + '/983', 'R.' + free[0], '追い込んだので、前の球で高めを見せておいた流れを使って目線を変える。次は低めの{pitch}で勝負する。', 'two,prevHigh')),
        ('g6-ishiki-ok', [], mk('R.' + free[0] + '/986', 'R.' + free[0], '追い込んだので、打者に低めを意識させるために低めの{pitch}を選ぶ。', 'two')),   # D46 の追記 3：これから意識させる（前の球の主張でない）は落とさない
        ('g7-obs-ok', [], mk('R.bat_pinch_hitter/984', 'R.bat_pinch_hitter', '打席の1球目で、' + T7, 'first')),
        ('g7-reliever-ok', [], mk('R.pitch_new_reliever_unknown/985', 'R.pitch_new_reliever_unknown', T7R, 'relFirst')),
    ]
    out = []
    for name, M, v, want in drop:
        _, okV, rj, _ = gate5(R, M, [v])
        r = dict(rj).get(v['variantId'], '')
        out.append((name, r.startswith(want) and not okV, r))
    for name, M, v in keep:
        _, okV, rj, _ = gate5(R, M, [v])
        r = dict(rj).get(v['variantId'], '')
        out.append((name, '版9' not in r and '知らない原子' not in r, r or '通った'))
    ok = all(x[1] for x in out)
    for name, good, r in out: print('GATE5_SELFTEST', 'PASS' if good else 'FAIL', name, str(r)[:200])
    if not ok: raise SystemExit('STOP 門 版9 の自己試験が通らない')
    return ok
