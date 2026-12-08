# CI4 PRG2（理由の生成 2.0）の道具の共通の関数。計画 deliveries/CI4/PRG2/CI4_PRG2_PLAN.md §3・§4。
# ・engine.js から 1035 FINAL の辞書 FINAL_RULES を読む（読むだけ。凍結区間は変えない）
# ・重複の門（§4）の正規化：完全一致・差し込みだけちがう・語順だけちがう・文字の 2-gram の Jaccard
# 書いた時刻はファイルの保存の時刻（git の commit）を見ること。
import json, re

SLOTS_1035 = ('pitch', 'zone', 'pitcher', 'prevPitch', 'finishPitch')
SLOTS_PRG2 = ('pitch', 'zone', 'agPitch', 'agZone', 'prevPitch', 'count', 'outs', 'runners', 'inning', 'pitcher', 'velDiff', 'finishPitch')
# 字数を数えるときの差し込みの代表の値（§3.2。いちばん長い球種名・区画名に近い物）
SLOT_REP = {'pitch': 'チェンジアップ', 'agPitch': 'チェンジアップ', 'prevPitch': 'チェンジアップ', 'finishPitch': 'チェンジアップ',
            'zone': '外角低め', 'agZone': '外角低め', 'pitcher': '投手名五字', 'count': '2ボール2ストライク', 'outs': '2アウト',
            'runners': '一・三塁', 'inning': '9回裏', 'velDiff': '12キロ'}
TIERS = {'short': (12, 45), 'standard': (30, 100), 'detail': (60, 220)}
BANNED = ('最適', '合理的', '必ず', '確実に', '完璧')
DOUBLE_PARTICLE = re.compile(r'(のの|をを|がが|にに)')
FRAME_NEW_BANNED = ('着目点：', '選択方針：')
CENTER_WORDS = ('中央', '真ん中', 'ど真ん中')

# 文の枠の言葉（語順の入れかえで出てくるつなぎ）。語順だけの重複を見るときに除く
FRAMES = ('判断材料は', '方針は', '判断根拠', '根拠', '状況', '狙い', '着目点', '選択方針', 'そこで', 'という評価', 'と評価')
PUNCT = re.compile(r'[。、・「」『』／/：:！!？?（）()\s　，,．.]')
ENDINGS = re.compile(r'(する|した|します|しました|です|ます|だ|である|を選ぶ|を選んだ)$')
SLOT_RE = re.compile(r'\{(\w+)\}')


def load_final_rules(engine_path):
    """engine.js の 1 行 `const FINAL_RULES=[...];` を JSON として読む（評価しない）"""
    with open(engine_path, encoding='utf-8') as f:
        for line in f:
            if line.startswith('const FINAL_RULES='):
                return json.loads(line[len('const FINAL_RULES='):].rstrip().rstrip(';'))
    raise SystemExit('FINAL_RULES が engine.js に無い')


def slots_of(text):
    return SLOT_RE.findall(text)


def filled(text):
    return SLOT_RE.sub(lambda m: SLOT_REP.get(m.group(1), '？？'), text)


def norm_slot(text):
    """差し込みを同じ印にし、句読点を除く（差し込みだけちがう文が同じになる）"""
    return PUNCT.sub('', SLOT_RE.sub('◇', text))


def clauses(text):
    """枠の言葉・句読点で区切った節の集まり（語順だけの入れかえが同じになる）"""
    t = SLOT_RE.sub('◇', text)
    for fr in FRAMES:
        t = t.replace(fr, '｜')
    parts = re.split(r'[。、／/：:「」『』｜\s　]+', t)
    out = []
    for p in parts:
        p = ENDINGS.sub('', PUNCT.sub('', p))
        if p:
            out.append(p)
    return tuple(sorted(out))


def core(text):
    """2-gram を数える元：差し込みを同じ印・句読点と枠の言葉を除く"""
    t = SLOT_RE.sub('◇', text)
    for fr in FRAMES:
        t = t.replace(fr, '')
    return PUNCT.sub('', t)


def bigrams(s):
    return {s[i:i + 2] for i in range(len(s) - 1)} if len(s) > 1 else {s}


def jaccard(a, b):
    A, B = bigrams(core(a)), bigrams(core(b))
    if not A and not B:
        return 1.0
    return len(A & B) / len(A | B)


def dup_kind(text, other):
    """2つの文面の重複の種類（重い物から）。重複でなければ None"""
    if text == other:
        return 'exact'
    if norm_slot(text) == norm_slot(other):
        return 'slot'
    if clauses(text) == clauses(other):
        return 'order'
    if jaccard(text, other) >= 0.75:
        return 'jaccard'
    return None
