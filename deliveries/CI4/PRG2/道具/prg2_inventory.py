# CI4 PRG2 PRG-0：既存の辞書（1035 FINAL の FINAL_RULES）の棚卸しと移行表（CI-229・230）。読むだけ。
# python3 -I prg2_inventory.py <engine.js> <出力の dir> <辞書の dir>
#  出力：<出力>/inventory.json（数）・<出力>/既存の重複.tsv（既存の文面どうしの重複の組）
#        <辞書>/移行表_R.tsv（意味 R.<規則コード> 415 行）・<辞書>/既存の文面.tsv（1,035 行）
#  既存の文面は、重複の門に当たっても**消さずにそのまま登録する**（ユーザーの指示：既存の 415 規則・1,035 文面を保持）。
#  門に当たる既存の組の数は、新しい文面の数とは別に、そのまま報告する（隠さない）。
# 書いた時刻はファイルの保存の時刻（git の commit）を見ること。
import sys, os, json, collections
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import prg2_lib as L

eng, out, dic = sys.argv[1], sys.argv[2], sys.argv[3]
os.makedirs(out, exist_ok=True); os.makedirs(dic, exist_ok=True)
R = L.load_final_rules(eng)


def form_of(t):
    if '着目点：' in t: return 'focus'
    if '判断材料は' in t: return 'material'
    if t.startswith('状況：'): return 'labelled'
    if '根拠：' in t: return 'goal-first'
    if 'そこで' in t: return 'cause-then'
    return 'plain'


rows, trows = [], []
phase, style, tper, groups, conds, slots = collections.Counter(), collections.Counter(), collections.Counter(), set(), set(), collections.Counter()
banned, frames, center_rules, forms = collections.Counter(), 0, [], collections.Counter()
codes, tids = collections.Counter(), collections.Counter()
for i, r in enumerate(R):
    code, grp, sty, ph, cnd, goals, tps = r
    codes[code] += 1; groups.add(grp); conds.update(cnd); phase[ph] += 1; style['common' if sty < 0 else 'style%d' % sty] += 1; tper[len(tps)] += 1
    sl = sorted({s for _, t in tps for s in L.slots_of(t)})
    center = 'center' in goals or any(any(w in t for w in L.CENTER_WORDS) for _, t in tps)
    if center: center_rules.append({'code': code, 'goals': goals, 'conds': cnd, 'centerGoal': 'center' in goals, 'text': tps[0][1]})
    rows.append(['R.' + code, code, i, grp, sty, ph, ','.join(cnd), ','.join(goals), len(tps), ','.join(t[0] for t in tps), int('center' in goals), ','.join(sl)])
    for tid, t in tps:
        tids[tid] += 1
        for s in L.slots_of(t): slots[s] += 1
        for w in L.BANNED:
            if w in t: banned[w] += 1
        if any(f in t for f in L.FRAME_NEW_BANNED): frames += 1
        n = len(L.filled(t)); fit = [k for k, (a, b) in L.TIERS.items() if a <= n <= b]
        f = form_of(t); forms[f] += 1
        trows.append([tid, 'R.' + code, t, ','.join(L.slots_of(t)), n, ','.join(fit), f, ph])

# 既存の文面どうしの重複（同じ規則の中・ちがう規則のあいだを分けて）
T = [(x[0], x[1], x[2]) for x in trows]
pairs, within, across = [], collections.Counter(), collections.Counter()
for a in range(len(T)):
    for b in range(a + 1, len(T)):
        k = L.dup_kind(T[a][2], T[b][2])
        if k:
            same = T[a][1] == T[b][1]
            (within if same else across)[k] += 1
            pairs.append([T[a][0], T[b][0], T[a][1], T[b][1], 'same-rule' if same else 'cross-rule', k, round(L.jaccard(T[a][2], T[b][2]), 3)])
# 意味のちがう文の数の目安：同じ規則の中で、重複でない文面を1つずつ数える（貪欲。規則の中の代表）
distinct_in_rule = 0
by_rule = collections.defaultdict(list)
for tid, mid, t in T: by_rule[mid].append(t)
for mid, ts in by_rule.items():
    keep = []
    for t in ts:
        if not any(L.dup_kind(t, k) for k in keep): keep.append(t)
    distinct_in_rule += len(keep)
lens = sorted(x[4] for x in trows)
inv = {
    'source': os.path.basename(eng), 'rules': len(R), 'templates': len(trows), 'groups': len(groups), 'conds': len(conds),
    'phase': dict(phase), 'style': dict(sorted(style.items())), 'templatesPerRule': {str(k): v for k, v in sorted(tper.items())},
    'slots': dict(slots), 'dupCodes': sum(1 for v in codes.values() if v > 1), 'dupTemplateIds': sum(1 for v in tids.values() if v > 1),
    'forms': dict(forms), 'bannedWordsInExisting': dict(banned), 'focusFrameTemplates': frames,
    'centerRules': center_rules, 'lengthFilled': {'min': lens[0], 'p50': lens[len(lens) // 2], 'max': lens[-1]},
    'existingDup': {'withinRule': dict(within), 'crossRule': dict(across), 'pairs': len(pairs)},
    'distinctTemplatesWithinRule': distinct_in_rule,
    'note': '既存の文面は重複の門に当たっても消さずに登録する（保持の指示）。distinctTemplatesWithinRule は、同じ規則の中で重複の門に当たらない文面を1つずつ数えた目安（意味のちがう文の数の上限の見積もり）',
}
with open(os.path.join(out, 'inventory.json'), 'w', encoding='utf-8') as f: json.dump(inv, f, ensure_ascii=False, indent=1)
with open(os.path.join(out, '既存の重複.tsv'), 'w', encoding='utf-8') as f:
    f.write('variantA\tvariantB\tmeaningA\tmeaningB\tscope\tkind\tjaccard\n')
    for p in pairs: f.write('\t'.join(map(str, p)) + '\n')
with open(os.path.join(dic, '移行表_R.tsv'), 'w', encoding='utf-8') as f:
    f.write('meaningId\tcode\truleIndex\tgroup\tstyle\tphase\tconds\tgoals\tnTemplates\ttemplateIds\tcenterGoal\tslots\n')
    for r in rows: f.write('\t'.join(map(str, r)) + '\n')
with open(os.path.join(dic, '既存の文面.tsv'), 'w', encoding='utf-8') as f:
    f.write('variantId\tmeaningId\ttext\tslots\tlenFilled\ttiers\tform\tphase\n')
    for r in trows: f.write('\t'.join(map(str, r)) + '\n')
print('PRG2_INVENTORY', json.dumps({k: inv[k] for k in ('rules', 'templates', 'groups', 'conds', 'phase', 'templatesPerRule', 'existingDup', 'distinctTemplatesWithinRule', 'focusFrameTemplates', 'bannedWordsInExisting')}, ensure_ascii=False))
print('PRG2_CENTER_RULES', [c['code'] for c in center_rules])
