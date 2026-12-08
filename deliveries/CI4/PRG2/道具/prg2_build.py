# CI4 PRG2：辞書の組み立てと門（計画 §2.1・§3・§4。CI-229・230・232・233）。
#  python3 -I prg2_build.py <engine.js> <辞書の dir> <モジュール tm_O53_99_zzci4r.js> <出力の dir> [--dict prg2-dN]
#  python3 -I prg2_build.py --selftest            （P3：ID の重複・知らない差し込み・言いかえだけ・名前だけちがう・語順だけちがう を止める／落とすかを試す）
#  ・既存：<辞書>/移行表_R.tsv（415 行）と <辞書>/既存の文面.tsv（1,035 行）が engine.js の FINAL_RULES と1字も同じか確かめる（ちがえば止める）。
#  ・新しい物：<辞書>/新/意味_*.tsv と <辞書>/新/文面_*.tsv（PRG-1 から）。門を通った物だけをモジュールのデータの区間（PRG2-DATA-BEGIN〜END）に書く。
#    落ちた物は理由つきで <出力>/門に落ちた文面.tsv。数は <出力>/build.json。
#  ・門：ID の重複なし（既存とも）・意味が登録されている・知らない差し込みなし・requires の原子が §3.3 の語彙にある・字数が段に合う・禁止の語なし・助詞の重ねなし・
#    「着目点：」「選択方針：」の型なし・重複の門（同じ意味の文面すべてと、ほかの意味の新しい文面に対して：完全一致・差し込みだけちがう・語順だけちがう・2-gram Jaccard 0.75 以上）。
#    1つの意味・1つの段に足す新しい文面は最大 6。
#  ・近い文の組（計画 §10 D18。PRG-1 の O57zh3b から）：重複の門に当たる文面どうしの組の代表を PRG2_NEAR に書く（選ぶときに、直前8球に出た文と近い文を避けるため）。
#    既存の文面どうしの組の数が棚卸し（prg0/inventory.json の existingDup.withinRule）とちがえば止める。
#  書いた時刻はファイルの保存の時刻（git の commit）を見ること。
import sys, os, json, glob, re, collections
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import prg2_lib as L

ATOMS = {'first', 'two', 'three', 'ahead', 'behind', 'r1', 'r2', 'r3', 'loaded', 'dpPossible', 'close', 'big', 'late', 'tie', 'prevHigh', 'prevLow', 'prevOuter', 'prevInner',
         'prevMissed', 'samePrevTake2', 'newBatter', 'newPitcher', 'switchSide', 'pitchOnly', 'zoneOnly', 'kept', 'maxRounds', 'manual', 'ibb', 'hasAlt', 'smallDelta', 'noEvidence'}
ATOM_PREFIX = ('cnt=', 'outs=', 'prevType=', 'prevResult=', 'prevVelDiff>=', 'reject=', 'src=', 'style=', 'ruleStyle=')
MAX_PER_TIER = 6
# PRG-1（計画 §10 D11 と D11 の直し）：記録に欄が無いので使わない原子・差し込み、使ってよい表示の長さ
UNAVAILABLE_ATOMS = {'hasAlt', 'smallDelta', 'noEvidence', 'switchSide', 'ibb', 'manual'}   # ibb：exception に申告敬遠の値が無い（MANUAL・MANAGER・CENTER-02・FORK-HIGH だけ）。manual：生中継の投げる前には監督の指定（forced）が分からない（投げる前と投げたあとの文を同じに保つ。D13）
UNAVAILABLE_PREFIX = ('prevVelDiff>=', 'style=', 'ruleStyle=')                      # 型の原子は型の家族 S.（PRG-2 から）で使う
UNAVAILABLE_SLOTS = {'velDiff', 'finishPitch'}                                        # 決め球は記録に無い（既存の文面だけが使う）
# 合意の段だけで使える原子・差し込み（要求の判断のときには、首振り・合意はまだ無い。§1 #3）
AGREEMENT_ONLY_ATOMS = {'kept', 'pitchOnly', 'zoneOnly', 'maxRounds'}
AGREEMENT_ONLY_PREFIX = ('reject=', 'src=')
AGREEMENT_ONLY_SLOTS = {'agPitch', 'agZone'}
PHASES_PRG1 = ('request', 'agreement')   # 記録の理由の段は request・agreement だけ（manual の段の理由は記録に無いので、監督の指定は requires の manual で表す）
ALLOWED_TIERS = ('standard',)
NEW_FAMILIES = ('C.', 'S.', 'O.', 'G.', 'F.')
# 規則の条件（ci4Facts の名前）→ 原子（事実の語の門で、R. の文面と anchor の規則の条件を根拠に数える。行の欄から決まるカウント・走者・アウト・点差だけ。
#   前の球の事実は 1035 の学習の履歴なので根拠に数えない：前の球の語は文面か意味の requires に原子が要る）
COND2ATOM = {'first': ['first'], 'two': ['two'], 'three': ['three'], 'full': ['cnt=3-2', 'two', 'three'], 'ahead': ['ahead'], 'ballsAhead': ['behind'],
             'c00': ['cnt=0-0'], 'c01': ['cnt=0-1'], 'c02': ['cnt=0-2', 'two'], 'c10': ['cnt=1-0'], 'c11': ['cnt=1-1'], 'c12': ['cnt=1-2', 'two'],
             'c20': ['cnt=2-0'], 'c21': ['cnt=2-1'], 'c22': ['cnt=2-2', 'two'], 'c30': ['cnt=3-0', 'three'], 'c31': ['cnt=3-1', 'three'], 'c32': ['cnt=3-2', 'two', 'three'],
             'firstBase': ['r1'], 'second': ['r2'], 'third': ['r3'], 'loaded': ['loaded', 'r1', 'r2', 'r3'], 'dp': ['dpPossible', 'r1'], 'firstThird': ['r1', 'r3'], 'secondOnly': ['r2'],
             'noneOut': ['outs=0'], 'oneOut': ['outs=1'], 'twoOut': ['outs=2'], 'close': ['close', 'late'], 'big': ['big'], 'tieLate': ['tie', 'late']}
#   newPitcher の条件は 1035 の lastArm（試合をまたいで残りうる）で決まるので根拠に数えない：投手の交代の語は文面か意味の requires の newPitcher（記録の行で決める）が要る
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
    # PRG-1 の足し（計画 §10 D13）
    (r'リードして|リードを守|勝ち越して|3点以上', {'big'}),
    (r'ビハインド|負けている|追う展開|追いかける展開|劣勢', set()),
    (r'[0-9０-９]+回|[一二三四五六七八九十]+回(表|裏)|延長', set()),   # 回の数は差し込み {inning} で出す（「一回外す」のような回数の語はよい）
    (r'[01０１]ストライク|[0-2０-２]ボール', set()),                           # カウントの数は差し込み {count} で出す（2ストライク・3ボールは上の語）
    (r'先頭打者|先頭の打者|左投手|右投手|サウスポー|初対戦|代走|盗塁|牽制|けん制|エンドラン|バント', set()),
    (r'打者が代わ|新しい打者|打席に入ったばかり|打者が替わ', {'newBatter'}),
    (r'合意|サインが決ま', None),   # 段の語：合意の段の文面だけ（下の phase_word_problems）
]
# 前の球の語のあとの、前の球を言い表す語（前の球の語がある文面だけ）。どれかの原子が根拠に要る
PREV_WORDS = [
    (r'高め|高い', {'prevHigh'}), (r'低め|低い', {'prevLow'}), (r'外角|外寄り|アウトコース', {'prevOuter'}), (r'内角|内寄り|インコース', {'prevInner'}),
    (r'空振り', {'prevResult=swing'}), (r'見逃し', {'prevResult=strike'}), (r'ファウル', {'prevResult=foul'}), (r'ボール球|ボールにな|ボールだった|見送', {'prevResult=ball', 'samePrevTake2'}),
    (r'狙いから外れ|狙いを外れ|狙ったところに行か|ずれ|逆球|抜け', {'prevMissed'}),
    (r'直球|ストレート|速球', {'prevType=st'}), (r'スライダー', {'prevType=sl'}), (r'カーブ', {'prevType=cv'}), (r'フォーク', {'prevType=fk'}), (r'チェンジアップ', {'prevType=ch'}),
    (r'シュート', {'prevType=sh'}), (r'シンカー', {'prevType=sk'}), (r'カット', {'prevType=ct'}), (r'スプリット', {'prevType=sp'}),
]
PREV_RX = r'前の球|前球|直前の球|1球前|ひとつ前の球'
# 原子を文が言い表しているか（計画 §10 D13 の足し：requires に書いた事実が文に無い文面は、印だけ変えて「言いかえだけ」の門をすり抜ける水増しなので落とす）。
#   値：(語の正規表現, 言い表す差し込みの集まり)。前の球の原子は「前の球の語」のあとの同じ文に語があること
COUNT_SLOT = {'count'}
ATOM_WORDS = {
    'first': (r'初球|打席の1球目|1球目', set()), 'two': (r'2ストライク|ツーストライク|追い込|追いこ', COUNT_SLOT), 'three': (r'3ボール|スリーボール|フルカウント', COUNT_SLOT),
    'ahead': (r'ストライク先行|ストライクが先行|追い込|追いこ', COUNT_SLOT), 'behind': (r'ボール先行|ボールが先行|カウントを悪く|カウントが悪', COUNT_SLOT),
    'r1': (r'一塁|1塁', {'runners'}), 'r2': (r'二塁|2塁|得点圏', {'runners'}), 'r3': (r'三塁|3塁|得点圏', {'runners'}), 'loaded': (r'満塁', {'runners'}),
    'dpPossible': (r'併殺|ゲッツー|ダブルプレー', set()),
    'outs=0': (r'無死|ノーアウト|0アウト', {'outs'}), 'outs=1': (r'一死|1アウト|ワンアウト', {'outs'}), 'outs=2': (r'二死|2アウト|ツーアウト', {'outs'}),
    'late': (r'終盤', {'inning'}), 'close': (r'僅差|接戦|点差が小さ|競った', set()), 'tie': (r'同点', set()), 'big': (r'リード|点差|3点以上', set()),
    'samePrevTake2': (r'2球続けて|二球続けて|2球つづけて|二球つづけて|続けて見送|つづけて見送', set()),
    'newBatter': (r'打者が代わ|新しい打者|打席に入ったばかり|打者が替わ', set()), 'newPitcher': (r'投手が代わ|代わったばかり|交代したばかり|継投|マウンドに上がったばかり', set()),
    'kept': (r'要求のまま|要求どおり|要求通り|要求を通|最初のサインのまま', set()), 'pitchOnly': (r'球種だけ|球種を変え|球種を入れかえ|球種を入れ替え', set()),
    'zoneOnly': (r'コースだけ|コースを変え|区画だけ|コースを動か', set()), 'maxRounds': (r'上限|これ以上|2度|二度|2回|二回', set()),
    'reject=1': (r'首を振|首振り|一度', set()), 'reject=2': (r'2度|二度|2回|二回', set()),
    'src=C': (r'捕手', set()), 'src=P': (r'投手', set()), 'src=M': (r'監督|ベンチ', set()), 'manual': (r'監督|ベンチ|指示|指定', set()),
}
PREV_ATOM_WORDS = {'prevHigh': r'高め|高い', 'prevLow': r'低め|低い', 'prevOuter': r'外角|外寄り|アウトコース', 'prevInner': r'内角|内寄り|インコース',
                   'prevMissed': r'狙いから外れ|狙いを外れ|狙ったところに行か|ずれ|逆球|抜け'}
PREV_PREFIX_WORDS = {'prevType=': {'st': r'直球|ストレート|速球', 'sl': r'スライダー', 'cv': r'カーブ', 'fk': r'フォーク', 'ch': r'チェンジアップ', 'sh': r'シュート', 'sk': r'シンカー', 'ct': r'カット', 'sp': r'スプリット'},
                     'prevResult=': {'swing': r'空振り', 'strike': r'見逃し', 'foul': r'ファウル', 'ball': r'ボール球|ボールにな|ボールだった|見送'}}


def atom_expressed(a, text, slots):
    """原子 a を文 text（neutral で埋めた文）か差し込み slots が言い表しているか。分からない原子は False"""
    if a in ATOM_WORDS:
        rx, sl = ATOM_WORDS[a]
        return bool(re.search(rx, text)) or bool(sl & set(slots))
    if a.startswith('cnt='):
        return 'count' in slots or (a == 'cnt=3-2' and 'フルカウント' in text) or (a == 'cnt=0-0' and '初球' in text)
    if a.startswith('outs='): return False
    tails = [text[m.end():].split('。')[0] for m in re.finditer(PREV_RX, text)]
    if a in PREV_ATOM_WORDS: return any(re.search(PREV_ATOM_WORDS[a], t) for t in tails)
    for pre, mp in PREV_PREFIX_WORDS.items():
        if a.startswith(pre):
            rx = mp.get(a[len(pre):])
            return bool(rx) and any(re.search(rx, t) for t in tails)
    return False
MIND_RX = re.compile(r'(狙っ|待っ|迷っ)てい?る(。|、|ので|から|と|$)')   # 打者・投手の内心の断定（「〜の可能性」「〜に備える」の形だけ。§4）


def atom_usable(a):
    return a not in UNAVAILABLE_ATOMS and not any(a.startswith(p) for p in UNAVAILABLE_PREFIX)


def agreement_only(a):
    return a in AGREEMENT_ONLY_ATOMS or any(a.startswith(p) for p in AGREEMENT_ONLY_PREFIX)


def neutral(text):
    """事実の語の門で見る文：差し込みは行の値から作るので（数えるときの代表の値の語が門にかからないように）中立の印で埋める"""
    return L.SLOT_RE.sub('◇', text)


def ground_ok(need, grounds):
    for a in need:
        if a.endswith('*'):
            if any(g.startswith(a[:-1]) for g in grounds): return True
        elif a in grounds: return True
    return False


def prev_word_problems(text, grounds):
    """前の球の語のあとに、前の球を言い表す語があれば、その原子が根拠に要る（同じ文の中＝前の球の語から句点まで）"""
    bad = []
    for m in re.finditer(PREV_RX, text):
        tail = text[m.end():].split('。')[0]
        for rx, need in PREV_WORDS:
            if re.search(rx, tail) and not ground_ok(need, grounds): bad.append('前の球の' + rx.split('|')[0])
    return bad


def fact_word_problems(text, grounds, phase=None):
    """事実の語の門。grounds＝根拠の原子の集まり。足りない語の一覧を返す。text は neutral() で埋めた文"""
    bad = []
    for rx, need in FACT_WORDS:
        if not re.search(rx, text): continue
        if need is None:
            if phase != 'agreement': bad.append(rx.split('|')[0] + '（合意の段だけ）')
            continue
        if not ground_ok(need, grounds): bad.append(rx.split('|')[0])
    return bad + prev_word_problems(text, grounds)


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
        if m.get('phase') not in PHASES_PRG1: rej.append((mid, '段が request・agreement でない')); continue
        bad = [a for a in req if agreement_only(a)] if m.get('phase') != 'agreement' else []
        if bad: rej.append((mid, '合意の段だけの原子を要求の段で使う：' + ','.join(bad))); continue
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
        phase = codes[mid[2:]][3] if mid.startswith('R.') else M_.get('phase')
        if phase != 'agreement':
            bad = [a for a in req if agreement_only(a)] + [s for s in sl if s in AGREEMENT_ONLY_SLOTS]
            if bad: rej.append((vid, '合意の段だけの原子・差し込みを要求の段で使う：' + ','.join(bad))); continue
        if MIND_RX.search(L.filled(text)): rej.append((vid, '打者・投手の内心の断定（「〜の可能性」「〜に備える」の形にする）')); continue
        if mid.startswith('R.'): grounds = set(req) | cond_atoms(codes[mid[2:]][4])
        else:
            anc = [a for a in M_.get('anchor', '').split(',') if a]; common = None
            for a in anc: common = cond_atoms(codes[a][4]) if common is None else common & cond_atoms(codes[a][4])
            grounds = set(req) | set(a for a in M_.get('requires', '').split(',') if a) | (common or set())
        fw = fact_word_problems(neutral(text), grounds, phase)
        if fw: rej.append((vid, '事実の語に根拠の原子が無い：' + ','.join(fw))); continue
        mreq = [] if mid.startswith('R.') else [a for a in M_.get('requires', '').split(',') if a]
        ne = [a for a in req + mreq if not atom_expressed(a, neutral(text), sl)]
        if ne: rej.append((vid, 'requires の事実が文に無い（印だけの水増し）：' + ','.join(ne))); continue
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


def near_clusters(R, okM, okV):
    """近い文の組（計画 §10 D18）。重複の門（prg2_lib.dup_kind）に当たる文面どうしを、規則ごとの集まり（その規則の既存の文面・同じ規則に足した文面・
    その規則にむすんだ新しい意味の文面）の中でつなぎ、つながった組の代表（ID の小さい物）を返す。2つ以上の組に入る文面だけを書く（{文面 ID: 代表}）。
    数：既存の文面どうしでつながった組の数（existingPairs。計画 §4 の既存の重複の組と同じになるはず）も返す"""
    par = {}
    def f(a):
        while par.setdefault(a, a) != a:
            par[a] = par.setdefault(par[a], par[a]); a = par[a]
        return a
    def u(a, b):
        ra, rb = f(a), f(b)
        if ra != rb: par[max(ra, rb)] = min(ra, rb)
    ex_ids = {t[0] for r in R for t in r[6]}
    grp = collections.defaultdict(list)
    for r in R:
        for tid, t in r[6]: grp[r[0]].append((tid, t))
    mean = {m['meaningId']: m for m in okM}
    for v in okV:
        mid = v['meaningId']
        if mid.startswith('R.'): grp[mid[2:]].append((v['variantId'], v['text']))
        elif mid in mean:
            for a in [a for a in mean[mid].get('anchor', '').split(',') if a]: grp[a].append((v['variantId'], v['text']))
    ex_pairs, all_pairs, seen = 0, 0, set()
    for code, ts in grp.items():
        for i in range(len(ts)):
            for j in range(i + 1, len(ts)):
                a, b = ts[i], ts[j]
                if a[0] == b[0] or (a[0], b[0]) in seen: continue
                seen.add((a[0], b[0])); seen.add((b[0], a[0]))
                if L.dup_kind(a[1], b[1]):
                    u(a[0], b[0]); all_pairs += 1
                    if a[0] in ex_ids and b[0] in ex_ids: ex_pairs += 1
    members = collections.defaultdict(list)
    for x in list(par): members[f(x)].append(x)
    near = {}
    for rep, ms in members.items():
        if len(ms) >= 2:
            for x in ms: near[x] = rep
    stat = {'clusters': sum(1 for ms in members.values() if len(ms) >= 2), 'members': len(near), 'pairs': all_pairs, 'existingPairs': ex_pairs,
            'newInClusters': sum(1 for x in near if x not in ex_ids)}
    return near, stat


def write_module(mod, dictver, build, okM, okV, near=None):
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
            f"const PRG2_NEW_VARIANTS = Object.freeze({js(V)});\n"
            f"const PRG2_NEAR = Object.freeze({js(near or {})});\n")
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
    # PRG-1 の門の足し（計画 §10 D13）
    R3 = R + [['code_c', 'g3', -1, 'request', ['newPitcher'], ['g'], [['C-1', '{pitcher}の{pitch}で入る。']]]]
    c3 = [('slot-count-neutral', 'R.code_a', '{count}から{zone}の{pitch}を使って勝負を決めにいく形をとる。', '', None),
          ('agree-slot-in-request', 'R.code_a', '{agZone}の{agPitch}に落ち着くので、そこから組み立てて勝負する。', '', '合意の段だけの原子・差し込み'),
          ('agree-atom-in-request', 'R.code_a', '要求を通したので、{zone}の{pitch}でそのまま勝負を決めにいく。', 'kept', '合意の段だけの原子・差し込み'),
          ('agree-word-in-request', 'R.code_a', '捕手と投手が合意しやすい{zone}の{pitch}で勝負を決めにいく。', 'two', '事実の語に根拠の原子が無い'),
          ('agree-ok', 'R.code_b', '首を振られたが、{agZone}の{agPitch}で合意する形にまとめた。', 'reject=1', None),
          ('mind-assertion', 'R.code_a', '打者は直球を待っている。だから{zone}の{pitch}で外して勝負する。', 'two', '打者・投手の内心の断定'),
          ('prev-descriptor-mismatch', 'R.code_a', '前の球が低めだったので、{zone}の{pitch}で目線を上げて勝負する。', 'prevHigh', '事実の語に根拠の原子が無い'),
          ('prev-descriptor-ok', 'R.code_a', '前の球が低めだったので、{zone}の{pitch}で目線を上げて勝負する。', 'prevLow', None),
          ('inning-digits', 'R.code_a', '9回なので、追い込んでから{zone}の{pitch}で慎重に勝負を決める。', 'two', '事実の語に根拠の原子が無い'),
          ('count-digits', 'R.code_a', '1ボールからでも、追い込んで{zone}の{pitch}で勝負を決めにいく。', 'two', '事実の語に根拠の原子が無い'),
          ('newpitcher-cond-not-ground', 'R.code_c', '投手が代わったばかりなので、{zone}の{pitch}で様子を見ながら入る。', '', '事実の語に根拠の原子が無い'),
          ('newpitcher-atom-ok', 'R.code_c', '投手が代わったばかりなので、{zone}の{pitch}で様子を見ながら入る。', 'newPitcher', None),
          ('style-atom', 'R.code_a', '追い込んだので、この捕手らしく{zone}の{pitch}で勝負を決めにいく。', 'style=3', '記録に欄が無い原子'),
          ('finish-slot', 'R.code_a', '追い込んだので、最後の{finishPitch}につなぐ{zone}の{pitch}を投げる。', '', '記録に欄が無い差し込み')]
    for name, mid, text, req, want in c3:
        _, okV, rej, _ = gate(R3, [], [{'variantId': 'T3-' + name, 'meaningId': mid, 'text': text, 'tier': 'standard', 'requires': req}])
        got = rej[0][1] if rej else None
        out.append((name, (want is None and got is None and len(okV) == 1) or (want is not None and got is not None and got.startswith(want))))
    c4 = [('requires-not-expressed', 'R.code_a', '追い込んだので、{zone}の{pitch}で勝負をそのまま決めにいく。', 'r1', 'requires の事実が文に無い'),
          ('requires-expressed-by-slot', 'R.code_a', '走者{runners}で追い込んだので、{zone}の{pitch}で勝負を決めにいく。', 'r1', None),
          ('prev-requires-not-expressed', 'R.code_a', '追い込んだので、{zone}の{pitch}で勝負をそのまま決めにいく形にした。', 'prevHigh', 'requires の事実が文に無い'),
          ('prevtype-expressed', 'R.code_a', '前の球がスライダーだったので、追い込んだ今は{zone}の{pitch}で勝負する。', 'prevType=sl', None),
          ('prevtype-wrong-word', 'R.code_a', '前の球がカーブだったので、追い込んだ今は{zone}の{pitch}で勝負する。', 'prevType=sl', '事実の語に根拠の原子が無い')]
    for name, mid, text, req, want in c4:
        _, okV, rej, _ = gate(R3, [], [{'variantId': 'T4-' + name, 'meaningId': mid, 'text': text, 'tier': 'standard', 'requires': req}])
        got = rej[0][1] if rej else None
        out.append((name, (want is None and got is None and len(okV) == 1) or (want is not None and got is not None and got.startswith(want))))
    okM, okV, rej, _ = gate(R3, [{'meaningId': 'C.t7', 'phase': 'request', 'anchor': 'code_a', 'requires': 'three'}], [{'variantId': 'C.t7/1', 'meaningId': 'C.t7', 'text': '追い込んだ場面なので、{zone}の{pitch}で勝負を決めにいく形をとる。', 'tier': 'standard', 'requires': ''}])
    out.append(('meaning-requires-not-expressed', len(okM) == 1 and not okV and bool(rej) and rej[0][1].startswith('requires の事実が文に無い')))
    okM, _, rej, _ = gate(R3, [{'meaningId': 'G.t6', 'phase': 'request', 'anchor': 'code_a', 'requires': 'kept'}], [])
    out.append(('meaning-agree-atom-in-request', not okM and bool(rej) and rej[0][1].startswith('合意の段だけの原子')))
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
    near, nstat = near_clusters(R, okM, okV); build['near'] = nstat
    if nstat['existingPairs'] != build['existingDupPairs']['withinRule'] and inv: raise SystemExit(f'STOP 近い文の組の既存どうしの数 {nstat["existingPairs"]} が棚卸しの {build["existingDupPairs"]["withinRule"]} とちがう')
    write_module(mod, dictver, build, okM, okV, near)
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
