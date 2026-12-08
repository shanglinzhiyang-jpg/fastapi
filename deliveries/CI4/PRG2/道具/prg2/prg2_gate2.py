# CI4 PRG2 PRG-2：組み立ての門（prg2_build.gate）に PRG-2 の足し（計画 §10 D22 の「門の足し」）をかける。
#  prg2_build.py は変えない（PRG-1 の試験が使う）。この門は厳しくする向きだけ：PRG-1 の門に落ちる物はここでも落ちる。
#  足し：(1) 原子 cStyle=k（記録の行の style[0]＝捕手の主の型）は S. の意味の requires だけ。S. の意味は cStyle=k がちょうど1つ、anchor はすべて型 k の規則。
#        (2) S. の文面は型の名前（LEAD_STYLE_MSG[k]）を文に入れる。(3) 根拠の無い語（代打・両打ち・疲労・盗塁・送球・ブロック・逸球・審判・フェンス・風・前進守備・km）は、
#        むすんだ規則の既存の文面がその語を使うときだけ使える。(4) O. の意味は状況の原子を requires に持つか、anchor の規則がすべて状況の条件を持つ。
#  書いた時刻はファイルの保存の時刻（git の commit）を見ること。
import sys, os, re
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..'))
import prg2_lib as L, prg2_build as B

STYLE_NAMES = ['投手の感覚', '早めの勝負', '前球の伏線', '弱点分析', '失投幅を見て勝負', '状況適応', '事前スカウト',
               '投手の立て直し', '次打席への布石', '有効球の反復', '守備の活用', 'アウトから逆算', '仮説の更新', '決め球の活用']   # エンジンの LEAD_STYLE_MSG と同じ順（selftest で照らす）
CSTYLE = re.compile(r'^cStyle=(\d{1,2})$')
NOGROUND = [r'代打', r'両打ち|スイッチ', r'疲労|疲れ|消耗|スタミナ', r'盗塁', r'送球', r'ブロック', r'逸球|パスボール|ワイルドピッチ|暴投', r'審判', r'フェンス', r'風', r'前進守備', r'km|キロ']
O_ATOMS = {'prevHigh', 'prevLow', 'prevInner', 'prevOuter', 'prevMissed', 'samePrevTake2', 'newPitcher', 'dpPossible', 'r3', 'loaded', 'three', 'late', 'tie'}
O_PREFIX = ('prevResult=', 'prevType=')
O_CONDS = {'last', 'prevHigh', 'prevLow', 'prevInner', 'prevOuter', 'lastFast', 'lastSlider', 'lastCurve', 'lastFork', 'lastChange', 'lastWild',
           'foul', 'foulUnknown', 'foulPull', 'takes', 'edgeTake', 'verticalMiss', 'sparse', 'reliever', 'dp', 'third', 'loaded', 'tieLate', 'tie'}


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
            okC = bool(anc) and all(a in codes and set(codes[a][4] or []) & O_CONDS for a in anc)
            if not (okA or okC): rej.append((mid, 'O. の意味は状況の原子を requires に持つか、anchor の規則がすべて状況の条件を持つ')); continue
        mm = dict(m); mm['requires'] = ','.join(a for a in req if not a.startswith('cStyle'))
        keepM.append((m, mm))
    byId = {mm['meaningId']: (m, mm) for m, mm in keepM}
    keepV = []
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
        keepV.append(v)
    okM2, okV, rej2, dup = B.gate(R, [mm for _, mm in keepM], keepV, tiers)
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
    print('SELFTEST_OK', len(okM), sorted(got))


if __name__ == '__main__':
    if sys.argv[1:2] == ['--selftest']: selftest(sys.argv[2]); sys.exit(0)
