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
#  版4（2026-12-09。PRG-1 の P8・P15 の指摘。厳しくする向きだけ。計画 §10 D30）：(9) 言いかえの門（文面の印）を意味ごとでなく、むすんだ規則ごとに比べる。
#        (10) 新しい意味（C.・F.・G.・S.・O.）は、むすんだ規則のどれについても、その規則の条件から決まらない原子を requires に持つ（S. の cStyle=k は数える）。
#        (11) 状況の差し込み（{count}・{outs}・{runners}・{inning}）は、規則の条件か requires にかかわる時だけ、種類のちがいに数える。
#        (12) 1つの規則・段に足す文面は 6 まで（意味ごとの 6 は残す）。(13) 最初の文に規則の判断（選ぶ球・コースの差し込みか判断の語）がある。
#        (14) {pitch}・{agPitch} と同じ文に球種の名前を書かない（「フォークの代わりに{pitch}」）。
#  版5（2026-12-09。W13 の審査〔審査_W13_R.tsv・審査_W13_S.tsv〕の drop 5 が通っていた抜け穴。厳しくする向きだけ。計画 §10 D33）：
#        (15) 状況の差し込みの値が規則の条件か requires で一つに決まるとき（count：first・cnt=…、outs：outs=…、runners：loaded・条件 firstThird・secondOnly）は、種類のちがいに数えない。
#        (16) (13) は、最初の文から型の名前（STYLE_NAMES）を除いた文でも通ることを求める（今の (13) と両方）。
#        (17) 文面の印が、むすんだ規則にすでにある文面（既存と、先に通った文面）の印にふくまれる（同じか少ないだけ）なら言いかえとして落とす（(9) の「同じ」を「ふくまれる」に広げる）。
#  版6（2026-12-09。O57zh4 の P8〔4 人の審査〕で事実の誤り 1・不自然 5・水増し 103。厳しくする向きだけ。計画 §10 D36）：言いかえの比べの印（(9)(17)）と文の門。
#        (18) 捕手の型の原子 cStyle=k は印（足す事実）に数えない。(19) 印から除く「必ず真」の原子を足す（印の比べだけ。事実の語の根拠〔(3)〕には使わない）：
#        条件 miss・repeatedMiss・missedSetup → prevMissed、foulKnown・foulOppo・hardFoul → prevResult=foul、fastRunner → r1。原子 cnt=b-s → two・three・ahead・behind
#        （ストライク 0・ボール 1 以上なら prevResult=ball）、first → newBatter・cnt=0-0、loaded → r1・r2・r3、dpPossible → r1、close → late、reject=2 ⇔ maxRounds（D36 の追記）。
#        (20) 差し込みは種類のちがいに数えない（印は実効の原子だけ。(11)(15) はここにふくまれる）。(21) です・ます の文面は落とす。
#        (22) {pitch}・{agPitch} のある文面は、文のどこにも球種の名前を書かない（(14) を文の全体に広げる）。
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


# 版4（D30）
AGREE_IMPLIES = {'maxRounds': {'maxRounds'}, 'zoneOnly': {'zoneOnly'}, 'pitchOnly': {'pitchOnly'}, 'catcherRetain': {'kept'}}
CTX_SLOTS = {'count': ({'first', 'two', 'three', 'ahead', 'behind'}, ('cnt=',)), 'outs': ({'dpPossible'}, ('outs=',)),
             'runners': ({'r1', 'r2', 'r3', 'loaded', 'dpPossible'}, ()), 'inning': ({'late', 'close'}, ())}
CHOICE_SLOTS = ('{pitch}', '{zone}', '{agPitch}', '{agZone}')
DECIDE_RX = re.compile(r'選|狙|ねら|使|避|攻め|攻める|勝負|優先|要求|見せ|誘|外す|外し|外へ|置く|置き|置い|入れ|決め|かわ|ずら|確かめ|探|慎重|無理|急が|頼|任せ|合意|戻'
                       r'|変え|続け|重ね|散ら|揺さぶ|仕留|打ち取|防|抑え|封じ|備え|警戒|試|残す|残し|控え|捨て|投げ')
PITCH_NAMES = re.compile(r'直球|ストレート|速球|スライダー|カーブ|フォーク|チェンジアップ|シュート|シンカー|カット|スプリット|ツーシーム|ナックル|スクリュー|パーム')
MAX_PER_RULE_TIER = 6
# 版6（D36）
SIG_COND_IMPLIES = {'miss': {'prevMissed'}, 'repeatedMiss': {'prevMissed'}, 'missedSetup': {'prevMissed'},
                    'foulKnown': {'prevResult=foul'}, 'foulOppo': {'prevResult=foul'}, 'hardFoul': {'prevResult=foul'}, 'fastRunner': {'r1'}}
CNT_RX = re.compile(r'^cnt=(\d)-(\d)$')
POLITE = re.compile(r'です|ます')


def implied(codes, a):
    out = set()
    for c in codes[a][4] or []: out |= set(B.COND2ATOM.get(c, [])) | OCOND_IMPLIES.get(c, set()) | AGREE_IMPLIES.get(c, set())
    return out


def ctx_relevant(slot, grounds):
    at, pre = CTX_SLOTS[slot]
    return any(g in at or g.startswith(pre) for g in grounds) if pre else any(g in at for g in grounds)


FIXED_RUN_CONDS = {'firstThird', 'secondOnly'}   # 走者の形がちょうど決まる 1035 の条件（エンジンの bit === 5・bit === 2）。loaded は原子で見る


def ctx_fixed(slot, grounds, conds):
    """版5(15)：差し込みの値が規則の条件か requires で一つに決まる"""
    if slot == 'count': return 'first' in grounds or any(g.startswith('cnt=') for g in grounds)
    if slot == 'outs': return any(g.startswith('outs=') for g in grounds)
    if slot == 'runners': return 'loaded' in grounds or bool(set(conds or []) & FIXED_RUN_CONDS)
    return False


def rule_sig_v5(codes, a, req, text):
    """版5 までの印（記録のために残す。門は版6 の rule_sig を使う）"""
    imp = implied(codes, a); grounds = imp | set(req); conds = codes[a][4] or []
    sl = frozenset(x for x in L.slots_of(text) if x not in CTX_SLOTS or (ctx_relevant(x, grounds) and not ctx_fixed(x, grounds, conds)))
    return (frozenset(x for x in req if x not in imp), sl)


def sig_closure(atoms):
    """版6(19)：原子の集まりに、それから必ず真になる原子を足す（印の比べだけに使う）"""
    out = set(atoms); todo = list(out)
    while todo:
        a = todo.pop(); add = set()
        m = CNT_RX.match(a)
        if m:
            b, s = int(m.group(1)), int(m.group(2))
            if s == 2: add.add('two')
            if b == 3: add.add('three')
            if s > b: add.add('ahead')
            if b > s: add.add('behind')
            if s == 0 and b >= 1: add.add('prevResult=ball')
        elif a == 'first': add |= {'newBatter', 'cnt=0-0'}
        elif a == 'loaded': add |= {'r1', 'r2', 'r3'}
        elif a == 'dpPossible': add.add('r1')
        elif a == 'close': add.add('late')
        elif a == 'reject=2': add.add('maxRounds')
        elif a == 'maxRounds': add.add('reject=2')
        for x in add - out: out.add(x); todo.append(x)
    return out


def rule_sig(codes, a, req, text):
    """版6（(9)(17)(18)(19)(20)）：規則 a から見た文面の印＝足す事実の原子だけ。型の原子 cStyle・差し込みは数えず、規則の条件と、それから必ず真の原子を除く。
    形は版5 と同じ（原子の集まり, 差し込みの集まり）で、差し込みの集まりはいつも空。text は版5 との呼び方を合わせるために受けとるだけ"""
    base = set(implied(codes, a))
    for c in codes[a][4] or []: base |= SIG_COND_IMPLIES.get(c, set())
    bc = sig_closure(base)
    fc = sig_closure(base | {x for x in req if not x.startswith('cStyle')})
    return (frozenset(fc - bc), frozenset())


def sig_within(x, y):
    """版5(17)：印 x が印 y にふくまれる（足す事実も種類のちがいに数える差し込みも y の部分）"""
    return x[0] <= y[0] and x[1] <= y[1]


def strip_style(text):
    for n in STYLE_NAMES: text = text.replace(n, '')
    return text


def first_judges(text):
    """(13)：最初の文（最初の「。」まで）に選ぶ球・コースの差し込みか判断の語がある。前の球の語があれば判断の語はその後ろ。過去の形（〜た）なら判断と数えない"""
    f = text.split('。')[0]
    if any(c in f for c in CHOICE_SLOTS): return True
    last = None
    for m in re.finditer(PREV_RX3, f): last = m
    tail = f[last.end():] if last else f
    return bool(DECIDE_RX.search(tail)) and not f.rstrip().endswith('た')


def pitch_name_clash(text):
    """(14)：{pitch}・{agPitch} と同じ文に球種の名前"""
    return [s for s in text.split('。') if ('{pitch}' in s or '{agPitch}' in s) and PITCH_NAMES.search(s)]


def pitch_name_clash_all(text):
    """版6(22)：{pitch}・{agPitch} のある文面の、文のどこかに球種の名前"""
    if '{pitch}' not in text and '{agPitch}' not in text: return None
    m = PITCH_NAMES.search(text)
    return m.group(0) if m else None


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
        # 版4（D30 の10）：どの家族の新しい意味も、むすんだ規則のどれについても、その規則の条件から決まらない原子を requires に持つ（S. の cStyle=k は数える）
        noNew = [a for a in anc if a in codes and not (set(req) - implied(codes, a))]
        if noNew: rej.append((mid, '版4(10)：requires が、むすんだ規則の条件から決まる原子だけ（新しい事実が無い）：' + ','.join(noNew))); continue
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
        # 版4（D30 の13・14）
        if not first_judges(text): rej.append((vid, '版4(13)：最初の文に規則の判断が無い（短文の表示は最初の文だけ）')); continue
        if not first_judges(strip_style(text)): rej.append((vid, '版5(16)：最初の文の判断の語が型の名前の中だけ（型の名前を除くと判断が無い）')); continue
        pc = pitch_name_clash(text)
        if pc: rej.append((vid, '版4(14)：{pitch}・{agPitch} と同じ文に球種の名前：' + pc[0])); continue
        if POLITE.search(text): rej.append((vid, '版6(21)：です・ます の文面（口調がまじる）')); continue
        pa = pitch_name_clash_all(text)
        if pa: rej.append((vid, '版6(22)：{pitch}・{agPitch} のある文面に球種の名前：' + pa)); continue
        keepV.append(v)
    okM2, okV, rej2, dup = B.gate(R, [mm for _, mm in keepM], keepV, tiers)
    dup = dup + dupA
    okIds = {m['meaningId'] for m in okM2}
    # 版4（D30 の9・11・12）：版3 までを通った文面に、規則ごとの言いかえの門と規則ごとの上限を、入力の順に当てる
    mreq = {m.get('meaningId'): split(m.get('requires')) for m, _ in keepM}
    manc = {m.get('meaningId'): split(m.get('anchor')) for m, _ in keepM}
    rsig = collections.defaultdict(set); per = collections.Counter(); fin = []; rej3 = []
    for r in R:
        for _, t in r[6]: rsig[r[0]].add(rule_sig(codes, r[0], [], t))
    for v in okV:
        vid, mid, text, tier = v.get('variantId', ''), v.get('meaningId', ''), v.get('text', ''), v.get('tier', '')
        anc = [mid[2:]] if mid.startswith('R.') else manc.get(mid, [])
        req = split(v.get('requires')) + ([] if mid.startswith('R.') else mreq.get(mid, []))
        sg = {a: rule_sig(codes, a, req, text) for a in anc}
        hit = [a for a in anc if sg[a] in rsig[a]]
        if hit: dup['言いかえ（規則ごと）'] += 1; rej3.append((vid, '版4(9)・版6：言いかえだけ（むすんだ規則 ' + ','.join(hit) + ' の文面と、足す事実が同じ。型の名前・差し込み・条件から必ず真の原子は数えない）')); continue
        sub = [a for a in anc if any(sig_within(sg[a], y) for y in rsig[a])]
        if sub: dup['言いかえ（ふくまれる）'] += 1; rej3.append((vid, '版5(17)・版6：言いかえだけ（むすんだ規則 ' + ','.join(sub) + ' にある文面の足す事実に、この文面の足す事実がふくまれる）')); continue
        full = [a for a in anc if per[(a, tier)] >= MAX_PER_RULE_TIER]
        if full: rej3.append((vid, f'版4(12)：1つの規則・段に足す文面が {MAX_PER_RULE_TIER} をこえる：' + ','.join(full))); continue
        for a in anc: rsig[a].add(sg[a]); per[(a, tier)] += 1
        fin.append(v)
    used = {v['meaningId'] for v in fin}
    for m, mm in keepM:
        if mm['meaningId'] in okIds and mm['meaningId'] not in used: rej3.append((mm['meaningId'], '版4：門を通った文面が無い意味（意味コードに数えない）'))
    useM = [(m, mm) for m, mm in keepM if mm['meaningId'] in okIds and mm['meaningId'] in used]
    okM3, okV3, rej4, _ = B.gate(R, [mm for _, mm in useM], fin, tiers)
    if rej4 or len(okV3) != len(fin) or len(okM3) != len(useM): raise SystemExit('STOP 版4の残りがもう一度 prg2_build.gate を通らない：' + repr(rej4[:3]))
    return [m for m, _ in useM], fin, rej + rej2 + rej3, dup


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
    TNEW = '前の球は高めで空振りだったので、続けて目線を変える{pitch}を選ぶ。'   # 版4：文面の無い意味は数えないので、O.t_new に文面を1つ付ける
    okM4, _, rj4, _ = gate2(R, OM, [{'variantId': 'O.t_new/1', 'meaningId': 'O.t_new', 'text': TNEW, 'tier': 'standard', 'requires': ''}])
    g4 = {i for i, _ in rj4}; ok4 = {m['meaningId'] for m in okM4}
    assert {'O.t_same', 'O.t_dp', 'O.t_mixanc', 'O.t_empty'} <= g4 and 'O.t_new' in ok4, (rj4, ok4)
    got |= {'O.t_same', 'O.t_dp', 'O.t_mixanc', 'O.t_empty'}
    # 版4（D30）
    def MM(mid, anc, req, phase='request'): return {'meaningId': mid, 'family': mid[0], 'phase': phase, 'actor': 'C', 'anchor': anc, 'requires': req, 'forbids': '', 'claimKind': '状況', 'mutex': ''}
    def VV(vid, mid, text, req=''): return {'variantId': vid, 'meaningId': mid, 'text': text, 'tier': 'standard', 'requires': req}
    codes = {r[0]: r for r in R}
    wp = [r for r in R if r[2] == -1 and r[3] == 'request' and not implied(codes, r[0]) and any(L.slots_of(t) == ['pitch'] for _, t in r[6])][0][0]
    # (9)：別の意味の名前で同じ印（足す事実 prevResult=swing・差し込み {pitch}）は落ちる。(12) とは別の印の R. は通る
    m9 = [MM('O.t_new', hl[0], 'prevHigh,prevResult=swing'), MM('C.t_para', hl[0], 'prevResult=swing')]
    v9 = [VV('O.t_new/1', 'O.t_new', TNEW), VV('C.t_para/1', 'C.t_para', '前の球の空振りを生かして、目線を変える{pitch}をここで選んでいく。'),
          VV('R.' + hl[0] + '/91', 'R.' + hl[0], 'ボール先行でも{zone}へ目線を変えて、打者の見え方をずらしていく。高めのあとの組み立て。', 'behind')]   # 版6：差し込みだけのちがいは数えないので、条件から決まらない原子 behind を足した
    okM9, okV9, rj9, dup9 = gate2(R, m9, v9); r9 = dict(rj9)
    assert '版4(9)' in r9.get('C.t_para/1', '') and 'C.t_para' in r9 and {v['variantId'] for v in okV9} == {'O.t_new/1', 'R.' + hl[0] + '/91'} and dup9['言いかえ（規則ごと）'] == 1, (rj9, okV9)
    # (11)：状況の差し込み {count} だけのちがい（規則の条件に count が無い）は言いかえ。(13)：最初の文が状況だけ。(14)：フォークの代わりに{pitch}
    for vid, txt, w in (('R.' + wp + '/91', '{count}でも考えは変えず、打者が合っていない{pitch}を軸にして攻めていく。', '版4(9)'),
                        ('R.' + wp + '/92', '{count}。打者が合っていない{pitch}を軸にして、ここも攻めていく。', '版4(13)'),
                        ('R.' + wp + '/93', 'フォークの代わりに{pitch}を選び、打者が合っていない球種で攻める。', '版4(14)')):
        _, okVx, rjx, _ = gate2(R, [], [VV(vid, 'R.' + wp, txt)])
        assert not okVx and w in dict(rjx).get(vid, ''), (vid, rjx)
        got.add(vid)
    # (12)：上限を 1 にすると、同じ規則の2つ目（別の印）が落ちる
    global MAX_PER_RULE_TIER
    keep, MAX_PER_RULE_TIER = MAX_PER_RULE_TIER, 1
    try:
        _, okV12, rj12, _ = gate2(R, m9[:1], [v9[0], v9[2]])
    finally:
        MAX_PER_RULE_TIER = keep
    assert [v['variantId'] for v in okV12] == ['O.t_new/1'] and '版4(12)' in dict(rj12).get('R.' + hl[0] + '/91', ''), rj12
    # (10)：規則の条件から決まる原子だけの C.・G.・F. は落ちる。S. の cStyle=k は (10) では落ちない
    two = [r for r in R if list(r[4] or []) == ['two'] and r[3] == 'request'][0][0]
    s0 = [r[0] for r in R if r[2] == 0 and r[3] == 'request'][0]
    _, _, rj10, _ = gate2(R, [MM('C.t_impl', two, 'two'), MM('G.t_impl', 'agree_limit_fallback', 'maxRounds', 'agreement'), MM('F.t_empty', 'bat_zone_sample_sparse', ''), MM('S.t_cs', s0, 'cStyle=0')], [])
    r10 = dict(rj10)
    assert all('版4(10)' in r10.get(k, '') for k in ('C.t_impl', 'G.t_impl', 'F.t_empty')) and '版4(10)' not in r10.get('S.t_cs', ''), rj10
    got |= {'C.t_para/1', 'R.12cap', 'C.t_impl', 'G.t_impl', 'F.t_empty'}
    # 版5（D33）
    # (15)：条件 c02 の規則では {count} の値が決まるので、印に入らない。cnt の決まらない規則（wp）では入る。走者の形が決まる条件では {runners} も入らない
    c02 = 'count_02_edge_finish'; assert 'c02' in codes[c02][4], codes[c02][4]
    assert rule_sig(codes, c02, [], '{count}で{pitch}を選ぶ。') == rule_sig(codes, c02, [], '{pitch}を選ぶ。')
    assert rule_sig(codes, wp, ['two'], '{count}で{pitch}を選ぶ。') == rule_sig(codes, wp, ['two'], '{pitch}を選ぶ。')   # 版6(20)：差し込みは数えない（版5 では != だった）
    assert rule_sig_v5(codes, wp, ['two'], '{count}で{pitch}を選ぶ。') != rule_sig_v5(codes, wp, ['two'], '{pitch}を選ぶ。')
    assert rule_sig(codes, 'runner_loaded', [], '走者{runners}で選ぶ。') == rule_sig(codes, 'runner_loaded', [], '選ぶ。')
    v15 = 'R.' + c02 + '/91'
    _, okV15, rj15, _ = gate2(R, [], [VV(v15, 'R.' + c02, '{count}でも考えは変えず、{pitch}で外の際を攻めていく。')])
    assert not okV15 and '版4(9)' in dict(rj15).get(v15, ''), rj15
    # (16)：最初の文の判断の語が型の名前（早めの勝負）の中だけなら落ちる。型の名前の外に判断の語があれば通る
    k1r = [r[0] for r in R if r[2] == 1 and r[3] == 'request'][0]
    m16 = [MM('S.t_name', k1r, 'cStyle=1,prevResult=swing')]
    v16 = [VV('S.t_name/1', 'S.t_name', '早めの勝負を重んじるリード。前の球の空振りを見て、{zone}へ{pitch}を投げこむ。'),
           VV('S.t_name/2', 'S.t_name', '早めの勝負を重んじるリードで、前の球の空振りを見て{pitch}で攻める。')]
    _, okV16, rj16, _ = gate2(R, m16, v16)
    assert '版5(16)' in dict(rj16).get('S.t_name/1', '') and 'S.t_name/2' in {v['variantId'] for v in okV16}, (rj16, okV16)
    # (17)：既存の文面の差し込み {finishPitch} を言葉に開いただけ（印が既存の印にふくまれる）なら落ちる。条件から決まらない原子（behind）を足せば通る
    #   版6：/91 は差し込みを開いただけで足す事実が無い（印が空＝既存と同じ）ので (9) で落ちる。ふくまれるの (17) は、先に通った /94（behind・r1）にふくまれる /95（r1）で確かめる
    sf = 'setup_fast'; assert all(L.slots_of(t) == ['finishPitch'] for _, t in codes[sf][6])
    _, okV17, rj17, dup17 = gate2(R, [], [VV('R.' + sf + '/91', 'R.' + sf, '最後は遅い球で仕留める組み立てなので、いまは直球を見せておく。'),
                                         VV('R.' + sf + '/92', 'R.' + sf, 'ボール先行のカウントで、遅い球を決め球の候補に据えたうえで、ここは直球を見せる。', 'behind'),
                                         VV('R.' + sf + '/94', 'R.' + sf, '一塁に走者がいてボール先行でも、最後の遅い球のために、いまは速い球を見せておく。', 'behind,r1'),
                                         VV('R.' + sf + '/95', 'R.' + sf, '一塁に走者を置いた場面で、決め球の遅い球を生かすため、先に速い球を見せておく判断。', 'r1')])
    r17 = dict(rj17)
    assert '版4(9)' in r17.get('R.' + sf + '/91', '') and '版5(17)' in r17.get('R.' + sf + '/95', '') and [v['variantId'] for v in okV17] == ['R.' + sf + '/92', 'R.' + sf + '/94'] \
        and dup17['言いかえ（ふくまれる）'] == 1, (rj17, okV17)
    got |= {v15, 'S.t_name/1', 'R.' + sf + '/91', 'R.' + sf + '/95'}
    # 版6（D36）
    for c in SIG_COND_IMPLIES: assert any(c in (r[4] or []) for r in R), ('1035 の条件に無い', c)
    # (18)：S. の文面の足す事実が型の原子 cStyle=k だけなら落ち、意味も数えない
    okM18, okV18, rj18, _ = gate2(R, [MM('S.t_only', s0, 'cStyle=0')], [VV('S.t_only/1', 'S.t_only', '投手の感覚を重んじて、投手が自信を持つ{pitch}をここで選ぶ。')])
    r18 = dict(rj18); assert not okV18 and '版4(9)' in r18.get('S.t_only/1', '') and 'S.t_only' in r18 and not okM18, rj18
    # (19)：条件 c02 の規則に ahead（cnt=0-2 から必ず真）を足しても事実は増えない。条件 miss の規則に prevMissed、first の規則に newBatter も同じ。版5 の印では足す事実に数えていた
    mi = [r[0] for r in R if list(r[4] or []) == ['miss'] and r[3] == 'request'][0]
    fr = [r[0] for r in R if 'first' in (r[4] or []) and r[3] == 'request'][0]
    for a, rq in ((c02, ['ahead']), (mi, ['prevMissed']), (fr, ['newBatter']), (c02, ['cnt=0-2', 'two', 'ahead'])):
        assert rule_sig(codes, a, rq, '')[0] == frozenset() and rule_sig_v5(codes, a, rq, '')[0] != frozenset() or rq == ['cnt=0-2', 'two', 'ahead'], (a, rq)
    assert rule_sig(codes, wp, ['cnt=1-2'], '') == rule_sig(codes, wp, ['cnt=1-2', 'two', 'ahead'], '') and rule_sig(codes, wp, ['cnt=2-0'], '')[0] >= {'behind', 'prevResult=ball'}
    v19 = 'R.' + c02 + '/95'
    _, okV19, rj19, _ = gate2(R, [], [VV(v19, 'R.' + c02, 'ストライク先行のカウントなので、{pitch}で外の際を攻めていく。', 'ahead')])
    assert not okV19 and '版4(9)' in dict(rj19).get(v19, ''), rj19
    # (20)：既存と差し込みの組がちがうだけ（{zone}）で足す事実の無い文面は落ちる
    v20 = 'R.' + hl[0] + '/95'
    _, okV20, rj20, _ = gate2(R, [], [VV(v20, 'R.' + hl[0], '{zone}へ目線を変えて、打者の見え方をずらしていく。高めのあとの組み立て。')])
    assert not okV20 and '版4(9)' in dict(rj20).get(v20, ''), rj20
    # (21)：です・ます。(22)：別の文に球種の名前（前の球は直球だった）と {pitch}
    for vid, txt, rq, w in (('R.' + wp + '/96', '打者が合っていない{pitch}を軸にして攻めます。ボール先行でも考えは変えません。', 'behind', '版6(21)'),
                            ('R.' + wp + '/97', '打者が合っていない{pitch}を軸にして攻める。前の球は直球だった。', 'prevType=st', '版6(22)')):
        _, okVx, rjx, _ = gate2(R, [], [VV(vid, 'R.' + wp, txt, rq)])
        assert not okVx and w in dict(rjx).get(vid, ''), (vid, rjx)
        got.add(vid)
    got |= {'S.t_only/1', v19, v20}
    print('SELFTEST_OK', len(okM), sorted(got), 'O.t_new 通過', 'S.t_cs は (10) を通る', 'S.t_name/2・R.setup_fast/92・/94 は版6を通る')


if __name__ == '__main__':
    if sys.argv[1:2] == ['--selftest']: selftest(sys.argv[2]); sys.exit(0)
