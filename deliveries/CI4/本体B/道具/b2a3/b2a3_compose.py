# CI4 本体B-2a-3：B-2a-2 の b2a2_compose.py を写して、t11 に計画 §2 T11 の2つのキー（optNoOrphan4：縦 412・390・360・320 の4つの幅で T11a-orphan が合格、analysisWordingShots：T11d-wording が合格）を足した。
# （B-2a-2 の版：B-2a の b2a_compose.py を写して、t11 に計画 §2 T11 の3つのキー（optBottomShot・analysisFullShots・guardPlan0）を足した。state・t12 は同じ。）
# CI4 本体B-2a：試験の出力を、判定の台本 b2a_judge.py が読む形にまとめる（計画 deliveries/CI4/本体B/CI4_BODY_B2a_PLAN.md §4・§6）。
# 判定はしない（数を写すだけ）。基準は b2a_judge.py にある。試験の前に書いた。書いた時刻はファイルの保存の時刻を見ること。
#  python3 -I b2a_compose.py state <土台の出力のフォルダ> <土台の名前> <B-2a の出力のフォルダ> <B-2a の名前> <t2_state.json>
#     state_hash（6日、描く d1・描かない d0）の sh_<名前>_d1.log・d0.log の最後の "hash" の行をくらべる。
#     same＝d1・d0 の両方で、ハッシュ・試合の乱数（simRandPerDay）が同じで、誤りが両方 0。画面の乱数（uiRandPerDay）はくらべない（参考に書く）。
#  python3 -I b2a_compose.py t11 <b2a_ui の出力 json> <qa_diff の出力 txt> <t11_browser.json>
#     b2a_ui.js の確かめ（T11a〜T11d）と qa_diff の結果を、判定が読む 10 のキーにする。どれも、もとの確かめが PASS のときだけ真。
#  python3 -I b2a_compose.py t12 <性能の出力のフォルダ> <t12_perf.json>
#     perf_legacy_<周>.json・perf_strict_<周>.json（b2a_perf.js time。3周）と mem.json（b2a_perf.js mem）から、
#     ratioMedian3＝strict の CPU 時間の中央値／legacy の CPU 時間の中央値、guardMemMB＝mem.json の guardMemMB。周がそろわなければ null（判定は不合格になる）。
import json, os, re, sys, statistics

def last_hash(p):
    if not os.path.exists(p): return None
    x = None
    for ln in open(p, encoding='utf-8', errors='replace'):
        ln = ln.strip()
        if ln.startswith('{') and '"hash"' in ln:
            try: x = json.loads(ln)
            except Exception: pass
    return x

def state(bdir, bname, ndir, nname, outF):
    diff, info, same = [], {}, True
    for d in (1, 0):
        x, y = last_hash(os.path.join(bdir, f'sh_{bname}_d{d}.log')), last_hash(os.path.join(ndir, f'sh_{nname}_d{d}.log'))
        if not x or not y:
            same = False; diff.append({'d': d, 'why': '出力が無い', 'base': bool(x), 'new': bool(y)}); continue
        ok = x['hash'] == y['hash'] and x['simRandPerDay'] == y['simRandPerDay'] and len(x.get('errors') or []) == 0 and len(y.get('errors') or []) == 0
        info[f'd{d}'] = {'hash': [x['hash'], y['hash']], 'simSame': x['simRandPerDay'] == y['simRandPerDay'], 'errors': [len(x.get('errors') or []), len(y.get('errors') or [])],
                         'uiRand（くらべない・参考）': [sum(x.get('uiRandPerDay') or []), sum(y.get('uiRandPerDay') or [])]}
        if not ok: same = False; diff.append({'d': d, **info[f'd{d}']})
    o = {'base': bname, 'new': nname, 'same': same, 'diff': diff, 'info': info}
    json.dump(o, open(outF, 'w', encoding='utf-8'), ensure_ascii=False, indent=1); print('B2A_COMPOSE state', json.dumps({'same': same, 'diff': len(diff)}))

def t11(uiF, qaF, outF):
    u = json.load(open(uiF, encoding='utf-8')) if os.path.exists(uiF) else {'checks': []}
    st = {c['id']: c['st'] for c in u.get('checks', [])}
    def allp(prefix):
        ks = [k for k in st if k.startswith(prefix)]
        return bool(ks) and all(st[k] == 'PASS' for k in ks)
    qa = open(qaF, encoding='utf-8', errors='replace').read() if os.path.exists(qaF) else ''
    m = re.search(r'新しい A・B（許可なし）:\s*(\d+)', qa)
    o = {'menuItem': allp('T11a-item['), 'pickStrict': allp('T11a-strict['),
         'qaNewAB0': 'QA-DIFF PASS' in qa and m is not None and int(m.group(1)) == 0,
         'hashSameDrawNoDraw': st.get('T11b-draw') == 'PASS', 'sameAsHeadless': st.get('T11b-headless') == 'PASS', 'guardAuto0': st.get('T11b-guard') == 'PASS',
         'liveAutoNoCenter': st.get('T11c-auto') == 'PASS', 'liveSignCenterThrown': st.get('T11c-sign') == 'PASS', 'liveSignCenterManual': st.get('T11c-manual') == 'PASS',
         'analysisPanel': st.get('T11d-panel') == 'PASS',
         'optBottomShot': allp('T11a-bottom['), 'analysisFullShots': st.get('T11d-full') == 'PASS', 'guardPlan0': st.get('T11b-plan') == 'PASS',
         'optNoOrphan4': sorted(k for k in st if k.startswith('T11a-orphan[')) == sorted(f'T11a-orphan[{w}]' for w in (412, 390, 360, 320)) and allp('T11a-orphan['), 'analysisWordingShots': st.get('T11d-wording') == 'PASS',
         'checks': st, 'qaNewAB': int(m.group(1)) if m else None, 'shots': u.get('shots'),
         'note': '設定の窓は canvas_qa の画面に無いので、(a) は写真（t11a_*）と審査で見る。qaNewAB0 は canvas_qa のいつもの画面（土台とくらべる）。生中継は自動 20 球・中央の配球サイン 5 球に届かなければ UNVERIFIED（その確かめは偽）'}
    json.dump(o, open(outF, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('B2A_COMPOSE t11', json.dumps({k: v for k, v in o.items() if isinstance(v, bool)}, ensure_ascii=False))

def t12(qdir, outF):
    def load(p):
        try: return json.load(open(p, encoding='utf-8'))
        except Exception: return None
    L = [load(os.path.join(qdir, f'perf_legacy_{k}.json')) for k in (1, 2, 3)]
    S_ = [load(os.path.join(qdir, f'perf_strict_{k}.json')) for k in (1, 2, 3)]
    mem = load(os.path.join(qdir, 'mem.json'))
    ok = all(L) and all(S_)
    lc, sc = ([x['cpuMs'] for x in L], [x['cpuMs'] for x in S_]) if ok else (None, None)
    o = {'ratioMedian3': (statistics.median(sc) / statistics.median(lc)) if ok else None, 'legacyCpuMs': lc, 'strictCpuMs': sc,
         'legacyMs': [x['ms'] for x in L] if ok else None, 'strictMs': [x['ms'] for x in S_] if ok else None,
         'games': [x.get('games') for x in S_] if ok else None, 'guardMemMB': mem and mem.get('guardMemMB'), 'mem': mem,
         'note': '時間は advanceGames 20 試合の CPU 時間（user＋system）。1回ごとに別のプロセス、legacy と strict の順を周ごとに入れかえて3周。比は中央値どうし'}
    json.dump(o, open(outF, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('B2A_COMPOSE t12', json.dumps({'ratioMedian3': o['ratioMedian3'], 'guardMemMB': o['guardMemMB']}))

if __name__ == '__main__':
    c = sys.argv[1]
    if c == 'state': state(*sys.argv[2:7])
    elif c == 't11': t11(*sys.argv[2:5])
    elif c == 't12': t12(*sys.argv[2:4])
    else: raise SystemExit('state・t11・t12')
