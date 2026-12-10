# 追記 9 の下調べ（読むだけ）：季節の道具の線 fin の語の表を厳しくした時（FINL を広げ・FINO を狭め・3 つの 1035 の文面を支えから除く）、
# 登録される新しい文面のうち「終わりの語があり、規則の 1035 の文面に支えが無く、requires が計画『決着』を保証しない」物を数える（線 fin の 2 つ目になりうる物）。
import csv, json, os, re, sys
mod, dict_dir = sys.argv[1], sys.argv[2]
FINL_OLD = re.compile(r'打ち取りにいく|打ち取りに行|打ち取る[。、]|仕留めにいく|仕留める[。、]|決めにいく|決めに行|決めにかか|決着をつけ|勝負を決め|早期決着')
FINL_NEW = re.compile(r'打ち取りにいく|打ち取りに行|打ち取る|打ち取れ|仕留めにいく|仕留める|決めにいく|決めに行|決めにかか|決着をつけ|勝負を決め|早期決着|早めに決着|早めの決着|早い決着|決着を狙')
FINO_OLD = re.compile(r'打ち取|仕留め|決めにいく|決着|アウトを狙|アウトにしやすい|アウトが重要|で勝負する|へ移行する')
FINO_NEW = re.compile(r'打ち取|仕留め|決めにいく|決着|アウトを狙|アウトにしやすい|アウトが重要')
FINO_EX = re.compile(r'^(NIS-01|NIS-10|XBAT-01(-\d+)?)$')
# 追記 9 で採った形：規則ごとの表（1035 の文面がこの球で打ち取る・決める・アウトを取ると言う規則だけ）と、打ち消しの句（〜のは難しい）を FINL の前に取りのぞく
FIN_RULES = set('abe_01_finish_shortcut abe_02_edge_attack abe_32_attack_control abe_finish aik_count_switch_02 big_lead count_02_edge_finish fatigue_count joh_02_no_center low_ground no_out_efficiency outside_contact run_first_twoouts sat_probe_value_limit score_lead_three_empty seq_setup_no_extra_pitch tan_finish tan_no_setup_high_leverage two_out_batter yan_twoout_no_dp'.split())
FINNEG = re.compile(r'(打ち取る|仕留める|決めにいく|決めに行く)のは難しい')
src = open(mod, encoding='utf-8').read()
def lit(name):
    i = src.index(name + ' = Object.freeze('); j = src.index('[', i); d = 0
    for k in range(j, len(src)):
        c = src[k]
        if c == '[': d += 1
        elif c == ']':
            d -= 1
            if d == 0: return json.loads(src[j:k + 1])
V = lit('PRG2_NEW_VARIANTS'); M = {m['meaningId']: m for m in lit('PRG2_NEW_MEANINGS')}
old = {}
for r in csv.DictReader(open(os.path.join(dict_dir, '既存の文面.tsv'), encoding='utf-8'), delimiter='\t'): old.setdefault(r['meaningId'][2:], []).append((r['variantId'], r['text']))
def sup(rule, rx, ex):
    return any(rx.search(t) for vid, t in old.get(rule, []) if not (ex and ex.match(vid)))
res = {}
for tag, FL, FO, EX in [('old', FINL_OLD, FINO_OLD, None), ('new', FINL_NEW, FINO_NEW, FINO_EX), ('table', FINL_NEW, None, None)]:
    hit = []; bad = []
    for v in V:
        tv = FINNEG.sub('', v['text']) if tag == 'table' else v['text']
        if not FL.search(tv): continue
        mid = v['meaningId']; m = M.get(mid, {}); rule = mid[2:] if mid.startswith('R.') else m.get('anchor', '')
        req = [x for x in ((v.get('requires') or '') + ',' + (m.get('requires') or '')).split(',') if x]
        safe = any(x == 'two' or re.fullmatch(r'cnt=\d-2', x) or re.fullmatch(r'cnt=[23]-\d', x) for x in req)
        s = (rule in FIN_RULES) if tag == 'table' else sup(rule, FO, EX); hit.append(v['variantId'])
        if not s and not safe: bad.append({'v': v['variantId'], 'rule': rule, 'req': ','.join(req), 'text': v['text']})
        if tag == 'table' and not s: res.setdefault('tableSafeOnly', []).append({'v': v['variantId'], 'rule': rule, 'req': ','.join(req), 'safe': safe, 'text': v['text']})
    res[tag] = {'hit': len(hit), 'bad': bad}
    if tag == 'table': print('FIN_RULES', len(FIN_RULES), 'の外の 1035 の規則で FINO_OLD に当たる物', sorted(r for r in old if any(FINO_OLD.search(t) for _, t in old[r]) and r not in FIN_RULES))
    print(tag, 'FINL に当たる登録文面', len(hit), '支え無し・決着の保証無し', len(bad))
    for b in bad: print('\t', b['v'], b['req'] or '-', b['text'])
newOnly = sorted(set(v['variantId'] for v in V if FINL_NEW.search(v['text'])) - set(v['variantId'] for v in V if FINL_OLD.search(v['text'])))
print('表の外で requires の保証だけの物', [(b['v'], b['req']) for b in res.get('tableSafeOnly', [])])
print('広げた FINL で新しく当たる物', len(newOnly), newOnly)
json.dump({'res': res, 'newOnly': newOnly}, open(sys.argv[3], 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
