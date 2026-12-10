# 審査 8 回目（読むだけ）：chk7.js の書き出し（g10・g11 の同じ試合）を数える。7 回目の ana7.py・stkany7.py を写し、集まりを追記 11 の 36 文面にした
# 使い方：python3 -I ana8.py <chk7 g11.json> <chk7 g10.json> <out.json>
import json, sys, collections, re, os
W = os.path.dirname(os.path.abspath(__file__))
ids36 = [l.strip() for l in open(W + '/../d46a11/ids11.txt') if l.strip()]; S36 = set(ids36)
NINE = {'R.change_to_break/331', 'R.slow_again/331', 'R.fast_to_fork/331', 'R.fork_to_fast/331', 'R.slider_to_fast/331', 'R.inside_to_outside/331', 'R.high_to_low/333', 'R.curve_to_fast/331', 'R.high_to_low/331'}
FINL = re.compile('打ち取りにいく|打ち取りに行|打ち取る|打ち取れ|仕留めにいく|仕留める|決めにいく|決めに行|決めにかか|決着をつけ|勝負を決め|早期決着|早めに決着|早めの決着|早い決着|決着を狙')
FINNEG = re.compile('(打ち取る|仕留める|決めにいく|決めに行く)のは難しい')
FIN_RULES = set('abe_01_finish_shortcut abe_02_edge_attack abe_32_attack_control abe_finish aik_count_switch_02 big_lead count_02_edge_finish fatigue_count joh_02_no_center low_ground no_out_efficiency outside_contact run_first_twoouts sat_probe_value_limit score_lead_three_empty seq_setup_no_extra_pitch tan_finish tan_no_setup_high_leverage two_out_batter yan_twoout_no_dp'.split())
NAGE_RX = re.compile('投げ(る|て)')
def clause(t):
    m = re.search('[、。]', t); return t if not m else t[:m.start()]
def ending(t):
    t2 = t.rstrip('。'); i = max(t2.rfind('、'), t2.rfind('。'))
    return t2[i + 1:]
def bg(s): return {s[i:i + 2] for i in range(len(s) - 1)}
def jac(a, b):
    A, B = bg(re.sub('[、。]', '', a)), bg(re.sub('[、。]', '', b)); return len(A & B) / max(1, len(A | B))
def lowz(z): return z == 10 or 6 <= z <= 8
def highz(z): return z == 9 or 0 <= z <= 2
def outer(z, s): return (z == 12 or (z < 9 and z % 3 == 2)) if s == 'R' else (z == 11 or (z < 9 and z % 3 == 0))
def inner(z, s): return (z == 11 or (z < 9 and z % 3 == 0)) if s == 'R' else (z == 12 or (z < 9 and z % 3 == 2))
def edge(z): return z < 9 and z != 4
PTM = {'st': 0, 'sl': -12, 'cv': -26, 'fk': -8, 'ch': -16, 'sh': -4, 'ct': -5, 'sk': -10}
# 1035 の目的（finalFeatureValues）のうち、要求の [球種, コース] と前の行で決まる物だけ
GOAL = {'fork_to_fast': lambda p, s, q: p[0] == 'st', 'slider_to_fast': lambda p, s, q: p[0] == 'st', 'high_to_low': lambda p, s, q: lowz(p[1]),
        'recv_frame_side': lambda p, s, q: edge(p[1]) and (inner(p[1], s) or outer(p[1], s)), 'inside_jam': lambda p, s, q: inner(p[1], s) and p[1] < 9 and p[0] == 'st',
        'read_take': lambda p, s, q: p[1] < 9, 'best_ground': lambda p, s, q: lowz(p[1]), 'command_good': lambda p, s, q: edge(p[1]), 'ump_tight': lambda p, s, q: p[1] < 9,
        'setup_slow': lambda p, s, q: PTM.get(p[0], 0) <= -8, 'recv_ump_high': lambda p, s, q: highz(p[1]) and edge(p[1]), 'weak_high': lambda p, s, q: highz(p[1]),
        'recv_frame_low': lambda p, s, q: lowz(p[1]) and edge(p[1]), 'two_strike_chase': lambda p, s, q: p[1] >= 9, 'low_ground': lambda p, s, q: lowz(p[1]),
        'recv_block_good': lambda p, s, q: p[0] in ('fk', 'sk', 'ch') and lowz(p[1]), 'abe_02_edge_attack': lambda p, s, q: edge(p[1]),
        'seq_same_zone_new_shape': lambda p, s, q: bool(q) and p[0] != q[0] and p[1] == q[1], 'react_foul_pull': lambda p, s, q: bool(q) and PTM.get(p[0], 0) != PTM.get(q[0], 0)}
def analyze(d, nageIds):
    o = {'rows': len(d['rows']), 'shown': 0, 'hidden': collections.Counter(), 'S36': {}, 'nage': collections.Counter(), 'nageAg': collections.Counter(), 'nageAll': collections.Counter(), 'all': collections.Counter(),
         'pairs': collections.Counter(), 'pairsEx': {}, 'nine': collections.Counter(), 'fin': [0, 0], 'finEx': [], 'win': collections.Counter(), 'winEx': {}, 'texts': {}}
    last = collections.defaultdict(list); prevRow = {}
    for x in d['rows']:
        sh = [y for y in x['sh'] if not y['h']]; o['shown'] += len(sh)
        for y in x['sh']:
            if y['h']: o['hidden'][y['h']] += 1
        bf = '-'.join(map(str, x['bf'])) if x['bf'] else '?'; pl = x['plan'] or 'none'
        req, ag, act, side = x['req'], x['ag'], x['act'], x['side']
        pk = (x['g'], x['team'], x['pa']); pv = prevRow.get(pk); q = pv['act'] if pv else None
        agc = bool(req and ag and (req[0] != ag[0] or req[1] != ag[1])); agt = bool(req and ag and req[0] != ag[0])
        for y in sh:
            v, t, code, ph = y['v'], y['t'], y['code'], y['ph']
            if y['n']:
                ts = FINNEG.sub('', t)
                if FINL.search(ts):
                    o['fin'][0] += 1
                    if pl == '布石' and code not in FIN_RULES: o['fin'][1] += 1; o['finEx'].append((v, t, bf))
            if ph == 'request' and NAGE_RX.search(t): o['nageAll']['shown'] += 1; o['nageAll']['agChg'] += agc
            if v in nageIds:
                o['nage'][v] += 1
                if agc: o['nageAg'][v] += 1
            if v in S36:
                s = o['S36'].setdefault(v, collections.Counter()); s['n'] += 1; s['bf ' + bf] += 1; s['plan ' + pl] += 1; s['ph ' + ph] += 1
                if agc: s['ag!=req'] += 1
                if agt: s['agT!=reqT'] += 1
                if act and req and (act[0] != req[0] or act[1] != req[1]): s['act!=req'] += 1
                gf = GOAL.get(code)
                if gf and req and not gf(req, side, q): s['req!goal'] += 1
                if x['rj']: s['reject>0'] += 1
                if pv is None: s['prev none'] += 1
                elif pv['ex']: s['prev ex'] += 1
                else: s['prev ' + str(q[0] if q else None)] += 1
                o['texts'][v] = t
        if len(sh) >= 2:
            o['all']['rows2'] += 1
            if sum(1 for y in sh if y['t'].endswith('要求する。')) >= 2: o['all']['endReq2'] += 1
            if sum(1 for y in sh if y['t'].endswith('を使う。')) >= 2: o['all']['endUse2'] += 1
            if sum(1 for y in sh if y['t'].endswith('を選ぶ。')) >= 2: o['all']['endSel2'] += 1
            cl = collections.Counter(clause(y['t']) for y in sh)
            if max(cl.values()) >= 2: o['all']['clause2'] += 1
            op = collections.Counter(y['t'][:6] for y in sh)
            if max(op.values()) >= 2: o['all']['op6_2'] += 1
            if sum(1 for y in sh if re.search('ストライクが?先行', clause(y['t']))) >= 2: o['all']['stk2'] += 1
            if sum(1 for y in sh if re.search('ストライクが?先行', y['t'])) >= 2: o['all']['stkAny2'] += 1
            if sum(1 for y in sh if '要求' in y['t']) >= 2: o['all']['req2'] += 1
            en = collections.Counter(ending(y['t']) for y in sh)
            if max(en.values()) >= 2: o['all']['ending2'] += 1
        nin = [y for y in sh if y['v'] in NINE]
        if nin:
            o['nine']['rowsA'] += 1
            if any(re.search('ストライクが?先行', clause(a['t'])) and re.search('ストライクが?先行', clause(b['t'])) for i, a in enumerate(sh) for b in sh[i + 1:] if a['v'] in NINE or b['v'] in NINE): o['nine']['stkRows'] += 1
            if sum(1 for y in sh if '要求する。' in y['t']) >= 2: o['nine']['endReqRows'] += 1
            if any(clause(a['t']) == clause(b['t']) for i, a in enumerate(sh) for b in sh[i + 1:] if a['v'] in NINE or b['v'] in NINE): o['nine']['clauseRows'] += 1
        s36 = [y for y in sh if y['v'] in S36]
        if s36:
            o['all']['rowsS36'] += 1; flags = set()
            for i, a in enumerate(sh):
                for b in sh[i + 1:]:
                    if a['v'] not in S36 and b['v'] not in S36: continue
                    k = ' + '.join(sorted([a['v'], b['v']]))
                    if clause(a['t']) == clause(b['t']): o['pairs']['clause|' + k] += 1; flags.add('clause'); o['pairsEx'].setdefault('clause|' + k, [a['t'], b['t']])
                    if a['t'][:6] == b['t'][:6]: o['pairs']['op6|' + k] += 1; flags.add('op6'); o['pairsEx'].setdefault('op6|' + k, [a['t'], b['t']])
                    if ending(a['t']) == ending(b['t']): o['pairs']['end|' + k] += 1; flags.add('end'); o['pairsEx'].setdefault('end|' + k, [a['t'], b['t']])
                    for w, nm in (('要求する。', 'req'), ('を使う。', 'use'), ('を選ぶ。', 'sel')):
                        if a['t'].endswith(w) and b['t'].endswith(w): o['pairs'][nm + '|' + k] += 1; flags.add(nm)
                    if re.search('ストライクが?先行', a['t']) and re.search('ストライクが?先行', b['t']): o['pairs']['stkAny|' + k] += 1; flags.add('stkAny')
                    j = jac(a['t'], b['t'])
                    if j >= 0.5: o['pairs']['jac>=.5|' + k] += 1; flags.add('jac'); o['pairsEx'].setdefault('jac>=.5|' + k, [round(j, 2), a['t'], b['t']])
            for f in flags: o['all']['rowsS36_' + f] += 1
        key = (x['g'], x['team'])
        for y in s36:
            for (pvv, pt, pc) in [z for r in last[key] for z in r]:
                if pc == y['code']: continue
                j = jac(y['t'], pt)
                if j >= 0.6: kk = y['v'] + ' ~ ' + pvv; o['win'][kk] += 1; o['winEx'].setdefault(kk, [round(j, 2), y['t'], pt])
        last[key].append([(y['v'], y['t'], y['code']) for y in sh]); last[key] = last[key][-8:]
        prevRow[pk] = x
    return o
n8 = json.load(open(W + '/nage8.json')); g10n = set(json.load(open(W + '/../review7/nage7.json'))['g10_list'][i]['id'] for i in range(33))
NAGE27 = set(n8['g10_nageru_nagete']) | {'O.take2_zone/4', 'R.best_ground/101', 'R.seq_same_zone_new_shape/24', 'R.seq_same_zone_new_shape/301'}
a = analyze(json.load(open(sys.argv[1])), NAGE27); b = analyze(json.load(open(sys.argv[2])), NAGE27) if len(sys.argv) > 2 and sys.argv[2] else None
json.dump({'g11': a, 'g10': b}, open(sys.argv[3], 'w'), ensure_ascii=False, indent=1, default=lambda z: dict(z) if isinstance(z, collections.Counter) else str(z))
def p(name, o):
    print('==', name, 'rows', o['rows'], 'shown', o['shown'], 'hidden', dict(o['hidden']), 'fin', o['fin'], o['finEx'][:3])
    print(' all', dict(o['all'])); print(' nine', dict(o['nine']))
    print(' 27本（g10 で投げ）の出た数', sum(o['nage'].values()), '種', len(o['nage']), '合意が変わった', sum(o['nageAg'].values()), '| 要求の段で「投げる/投げて」の文', dict(o['nageAll']))
p('g11', a)
if b: p('g10', b)
print('--- S36 (g11)')
for v in ids36:
    s = a['S36'].get(v); print(v, dict(s) if s else 0)
print('--- pairs S36 (g11), top')
for k, c in sorted(a['pairs'].items(), key=lambda z: -z[1])[:40]: print(c, k, a['pairsEx'].get(k, ''))
print('--- window (g11)')
for k, c in sorted(a['win'].items(), key=lambda z: -z[1]): print(c, k, a['winEx'][k])
