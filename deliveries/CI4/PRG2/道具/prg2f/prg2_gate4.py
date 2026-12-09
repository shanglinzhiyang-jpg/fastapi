# CI4 PRG2 PRG-2.4：門 版8（計画 deliveries/CI4/PRG2/CI4_PRG2_PLAN.md §10 D45）。版7（prg2_gate3.gate3）の前に決まりを足す（厳しくする向きだけ）。
#  書いた時刻はファイルの保存の時刻（git の commit）を見ること。prg2_gate3.py は変えない（O57zh4e の組み立ての門のまま）。
#  ・(g1) 「ボール先行」（ボールが先行・ボール球が先行をふくむ）の語のある文面：requires か規則の条件が b>s を要さなければ落とす。
#         b>s を要す（behind、または b>s のカウントの原子だけ）のに、forbids に two が無く、3-2 を外す原子（cnt=… で 3-2 でない物）も無ければ落とす。
#  ・(g2) 目的→原子の表：1035 の目的（high・above・fly→reqHigh、low・below→reqLow、inner・jam→reqInner、outer→reqOuter。1035 の finalHigh・finalLow・
#         finalInner・finalOuter は表示の層の PRG2_ZN と同じ区画）から必ず真になる原子だけを requires に持つ文面を落とす（足した事実なし）。
#         計画 D45 の (g2) の文のとおり、見るのは規則の目的だけ（条件は見ない。条件から必ず真の requires は PRG-1 の数え方の意味 C.*・O.* などにあり、版8 の線の外。報告に書く）。
#         R. の文面は文面の requires で、新しい意味はその意味の requires（S. の cStyle=k は除く）で、むすんだ規則のどれか 1 つについて見る。requires が空の文面は見ない。
#  ・(g3) 前の球（前の球・直前の球・1球前・ひとつ前の球・その球）と軌道や変化の向きを比べる主張の文面を落とす
#         （1035 の目的 tunnel・setupShape は主武器と比べる。前の球と軌道を比べる規則は無い。O57zh4e の P15 の事実の誤り）。「異なる変化方向」も落とす。
#  ・(g4)（D45 の追記 2 で足した。O57zh4g の組み立ての前。厳しくする向きだけ。落とす理由の文字は「版8(g4)」）：新しい文面の差し込み（{…}）が、選ぶときに埋まらなければ落とす。
#         選ぶとき（表示の層 zzci4r の prg2Reason）、新しい文面の差し込みの値は、記録の文面（規則の文面のうち記録の文に使われた 1 つ）から取り出した値と、
#         行の差し込み（prg2RowSlots：count・outs・runners・inning・agPitch・agZone）だけから来る。そこで、規則の文面のどれか 1 つについて
#         「文面の差し込み ⊆ その文面の差し込み ∪ 行の差し込み」でなければ、その文面はどの行でも選ばれない（登録だけされて発火しない）。
#         R. の文面はその規則で、新しい意味の文面はむすんだ規則のどれか 1 つで見る。O57zh4f の試しの組み立ての U の G2 で、read_low（文面 READ-05 に差し込みが無い）の
#         D45b の文面 5 件の {pitch} が埋まらず、記録の文にもどっていたので足した。
import re, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE); sys.path.insert(0, os.path.join(HERE, '..'))
import prg2_build as B, prg2_gate3 as G3

GOAL2ATOM = {'high': 'reqHigh', 'above': 'reqHigh', 'fly': 'reqHigh', 'low': 'reqLow', 'below': 'reqLow',
             'inner': 'reqInner', 'jam': 'reqInner', 'outer': 'reqOuter'}
BALL_AHEAD_RX = re.compile(r'ボール(?:が|球が)?先行')
BEHIND_CNT = {'cnt=1-0', 'cnt=2-0', 'cnt=3-0', 'cnt=2-1', 'cnt=3-1', 'cnt=3-2'}
PREV_RX = r'(?:前の球|直前の球|直前|1球前|一球前|ひとつ前の球|一つ前の球|その球)'
TRAJ_RX = re.compile(PREV_RX + r'[^。]*?(?:似た軌道|同じような軌道|同じ軌道|軌道が[^。]*?重な|軌道を途中まで|途中まで[^。]*?軌道)|'
                     r'(?:似た軌道|同じような軌道|同じ軌道|軌道が[^。]*?重な|途中まで[^。]*?軌道)[^。]*?' + PREV_RX)
# 文をまたぐ主張（「直前の球は直球。途中まで似た軌道から…」）も落とす：前の球の語と、軌道が似る・重なる語が同じ文面にあれば落とす（厳しい側）
PREV_ANY_RX = re.compile(PREV_RX)
TRAJ_ANY_RX = re.compile(r'似た軌道|同じような軌道|同じ軌道|軌道が[^。]*?重な|軌道を途中まで|途中まで[^。]*?軌道')
DIR_RX = re.compile(r'異なる変化方向|変化の向きが(?:違|異|ちが)|変化方向の(?:違|異|ちが)')
split = G3.split
ROW_SLOTS = frozenset({'count', 'outs', 'runners', 'inning', 'agPitch', 'agZone'})   # zzci4r の prg2RowSlots と同じ（D45 の追記 2）
SLOT_RX = re.compile(r'\{(\w+)\}')


def fillable(text, rule):
    need = set(SLOT_RX.findall(text)) - ROW_SLOTS
    if not need: return True
    return any(need <= set(SLOT_RX.findall(tt)) for _, tt in (rule[6] if rule else []))


def goal_atoms(goals):
    return {GOAL2ATOM[g] for g in goals or [] if g in GOAL2ATOM}


def gate4(R, newM, newV, tiers=B.ALLOWED_TIERS):
    rules = {r[0]: r for r in R}
    mean = {m['meaningId']: m for m in newM}
    rej = []
    # (g2) 新しい意味：requires（cStyle=k を除く）が、むすんだ規則のどれか 1 つの目的から必ず真なら落とす
    badM = set()
    for m in newM:
        req = [a for a in split(m.get('requires')) if not a.startswith('cStyle=')]
        if not req: continue
        for a in split(m.get('anchor')):
            r = rules.get(a)
            if not r: continue
            imp = goal_atoms(r[5])
            if set(req) <= imp:
                rej.append((m['meaningId'], f'版8(g2)：意味の requires が、むすんだ規則 {a} の目的から必ず真（足した事実なし）：' + ','.join(req))); badM.add(m['meaningId']); break
    newM2 = [m for m in newM if m['meaningId'] not in badM]
    pre = []
    for v in newV:
        vid, mid, text = v['variantId'], v['meaningId'], v.get('text', '')
        if mid in badM: rej.append((vid, '版8(g2)：意味が落ちた')); continue
        req, fb = split(v.get('requires')), split(v.get('forbids'))
        if mid.startswith('R.'):
            r = rules.get(mid[2:]); conds = set(B.cond_atoms(r[4])) if r else set(); imp = goal_atoms(r[5]) if r else set()
        else:
            M = mean.get(mid); conds = set(split(M.get('requires'))) if M else set(); imp = None
            for a in (split(M.get('anchor')) if M else []):
                if a in rules: conds |= set(B.cond_atoms(rules[a][4]))
        known = set(req) | conds
        # (g4)
        rs = [rules.get(mid[2:])] if mid.startswith('R.') else [rules.get(a) for a in (split(M.get('anchor')) if M else []) if a in rules]
        if not any(fillable(text, r) for r in rs if r): rej.append((vid, '版8(g4)：差し込みが、規則の文面の差し込みと行の差し込み（count・outs・runners・inning・agPitch・agZone）で埋まらない（選ばれない）')); continue
        # (g3)
        if TRAJ_RX.search(text) or (PREV_ANY_RX.search(text) and TRAJ_ANY_RX.search(text)): rej.append((vid, '版8(g3)：前の球と軌道を比べる主張（1035 は主武器と比べる）')); continue
        if DIR_RX.search(text): rej.append((vid, '版8(g3)：変化の向きのちがいの主張（照らせない）')); continue
        # (g1)
        if BALL_AHEAD_RX.search(text):
            behind = 'behind' in known or (bool(known & BEHIND_CNT) and not (known & {'cnt=0-0', 'cnt=0-1', 'cnt=0-2', 'cnt=1-1', 'cnt=1-2', 'cnt=2-2'}))
            if not behind: rej.append((vid, '版8(g1)：「ボール先行」と言うが、requires と規則の条件が b>s を要さない')); continue
            only32 = known & BEHIND_CNT
            no32 = 'two' in fb or 'cnt=3-2' in fb or (only32 and 'cnt=3-2' not in only32)
            if not no32: rej.append((vid, '版8(g1)：「ボール先行」と言うが、3-2（2 ストライク）を外していない（forbids に two が要る）')); continue
        # (g2) R. の文面：requires が規則の目的から必ず真
        if imp is not None and req and set(req) <= imp:
            rej.append((vid, '版8(g2)：requires が規則の目的から必ず真（足した事実なし）：' + ','.join(req))); continue
        pre.append(v)
    okM, okV, rej3, dup = G3.gate3(R, newM2, pre, tiers)
    return okM, okV, rej + rej3, dup


def selftest(engine_js):
    import prg2_lib as L
    R = L.load_final_rules(engine_js)
    G3.selftest(engine_js)
    byG = lambda g: [r for r in R if r[3] == 'request' and g in r[5]][0]
    hp = byG('high'); lw = byG('low'); tn = [r for r in R if r[0] == 'seq_tunnel_pair'][0]
    any_req = [r for r in R if r[3] == 'request' and not (set(r[5]) & set(GOAL2ATOM))][0]
    nos = [r for r in R if r[0] == 'read_low'][0]   # D45 の追記 2：文面 READ-05 に差し込みが無い規則
    assert not any(SLOT_RX.findall(tt) for _, tt in nos[6]), 'read_low の文面に差し込みがある'
    mk = lambda vid, mid, text, req='', fb='': {'variantId': vid, 'meaningId': mid, 'text': text, 'tier': 'standard', 'form': '状況から', 'tone': '状況重視', 'requires': req, 'forbids': fb}
    cases = [
        ('g1-no-two', mk('R.' + any_req[0] + '/951', 'R.' + any_req[0], 'ボール先行のカウントで、満塁なので{pitch}でストライクを取りにいく。', 'behind,loaded'), '版8(g1)：「ボール先行」と言うが、3-2'),
        ('g1-no-behind', mk('R.' + any_req[0] + '/952', 'R.' + any_req[0], '前の球がボール球でボールが先行しているので、{pitch}でストライクを取りにいく。', 'prevResult=ball'), '版8(g1)：「ボール先行」と言うが、requires'),
        ('g2-high', mk('R.' + hp[0] + '/953', 'R.' + hp[0], '高めに{pitch}を要求して、打者の目線を上げる。', 'reqHigh'), '版8(g2)'),
        ('g2-low', mk('R.' + lw[0] + '/954', 'R.' + lw[0], '{pitch}は低めへ要求する。', 'reqLow'), '版8(g2)'),
        ('g3-traj', mk('R.' + tn[0] + '/955', 'R.' + tn[0], '1球前は低めで、その球と途中まで同じような軌道で入る{pitch}で打者の判断を難しくする。', 'prevLow'), '版8(g3)'),
        ('g3-traj2', mk('R.' + tn[0] + '/957', 'R.' + tn[0], '直前の球は直球。途中まで似た軌道から別の位置へ変化する{pitch}で、打者の見極めを難しくする。', 'prevType=st'), '版8(g3)'),
        ('g3-dir', mk('R.' + any_req[0] + '/956', 'R.' + any_req[0], '緩い球を見せたあとなので、異なる変化方向の{pitch}を使う。', 'two'), '版8(g3)'),
        ('g4-slot', mk('R.' + nos[0] + '/958', 'R.' + nos[0], '{count}から、高めの{pitch}を使う。', 'behind'), '版8(g4)'),
    ]
    out = []
    for name, v, want in cases:
        _, okV, rj, _ = gate4(R, [], [v])
        r = dict(rj).get(v['variantId'], '')
        out.append((name, (want in r) and not okV, r))
    # 落ちてはいけない（版8 の理由で）：forbids two を持つボール先行の文面、目的に無い原子を足した文面、主武器と比べる tunnel の文面
    keep = [
        ('g1-ok', mk('R.' + any_req[0] + '/961', 'R.' + any_req[0], 'ボール先行のカウントで、満塁なので{pitch}でストライクを取りにいく。', 'behind,loaded', 'two')),
        ('g2-ok', mk('R.' + hp[0] + '/962', 'R.' + hp[0], '追い込んだので、高めに{pitch}を要求して空振りを狙う。', 'reqHigh,two')),
        ('g3-ok', mk('R.' + tn[0] + '/963', 'R.' + tn[0], '主武器ではない{pitch}で、主武器と横の曲がりは近く落ち方の異なる球を選び、見極めを難しくする。')),
        ('g4-ok', mk('R.' + nos[0] + '/964', 'R.' + nos[0], '{count}から、打者が低めの変化球を警戒している可能性を考え、高めで攻める。', 'reqHigh,behind')),
    ]
    for name, v in keep:
        _, okV, rj, _ = gate4(R, [], [v])
        r = dict(rj).get(v['variantId'], '')
        out.append((name, '版8' not in r, r))
    ok = all(x[1] for x in out)
    for name, good, r in out: print('GATE4_SELFTEST', 'PASS' if good else 'FAIL', name, str(r)[:160])
    if not ok: raise SystemExit('STOP 門 版8 の自己試験が通らない')
    return ok
