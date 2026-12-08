#!/usr/bin/env python3
# CI4 合わせ版 O57zg6 の判定（計画 deliveries/CI4/合わせ版_O57zg6/計画.md §2。試験の前に書いた）。出力が無い項目は「UNVERIFIED」。使い方：python3 -I m6_judge.py
# 版2（M-T1 の結果を見たあとの道具の直し。基準は変えない）：版1 は「-- diff mods_O57zg4」から「EXIT rbc」までの全部の行をモジュールの差として数えたので、
#   rbc.sh の中の patch_hl.js が出す「ALREADY」（雛形にもう CI4 の命令がある、の印。第3段.4・本体B-1-2 の組み立ての記録にも同じ行がある）を差に数えて FAIL にした。
#   版2 は diff -rq の出す行（「Files 」「Only in 」で始まる行）だけを数える。版1 の出力は 結果/m6_judge_v1_途中_道具の誤り.txt に残した。
import json, os, re
S = '/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad'; H = S + '/out/m6/t'
res = []
def put(name, ok, detail):
    v = ok if isinstance(ok, str) else ('PASS' if ok else 'FAIL'); res.append(v); print(f'{v}\t{name}\t{json.dumps(detail, ensure_ascii=False)[:900]}')
def txt(p):
    try: return open(p, encoding='utf-8', errors='replace').read()
    except OSError: return None
def J(p):
    try: return json.load(open(p, encoding='utf-8'))
    except Exception: return None
def lastjson(p, key='"hash"'):
    t = txt(p)
    if not t: return None
    L = [l for l in t.splitlines() if key in l and l.strip().startswith('{')]
    return json.loads(L[-1]) if L else None

# ---- M-T1
b = txt(H + '/build.log'); c = txt(H + '/compose.txt')
if b and c:
    rc0 = 'EXIT rbc 0' in b and 'BUILD_M6_DONE' in b
    rw = re.search(r'refused/WARNING (\d+)', b); rw = int(rw.group(1)) if rw else None
    seg = lambda a, z: b.split(a, 1)[1].split(z, 1)[0] if a in b and z in b else None
    d3, d4 = seg('-- diff mods_O57zg3', '-- diff mods_O57zg4'), seg('-- diff mods_O57zg4', 'EXIT rbc')
    dq = lambda t: [l for l in (t or '').splitlines() if l.startswith('Files ') or l.startswith('Only in ')]   # diff -rq の出す行だけ（版2）
    L3, L4 = dq(d3), dq(d4)
    mods = len(L3) == 1 and 'tm_O53_99_zplog.js' in L3[0] and len(L4) == 1 and 'tm_O53_99_zzci4b.js' in L4[0]
    cmpok = 'CMP_ZPLOG_ZG4 same' in c and 'CMP_ZZCI4B_ZG3 same' in c
    files = not re.search(r'^(DIFF_FILE|EXTRA_FILE) ', b, re.M)
    rng = txt(S + '/out/m6/build/rng_O57zg3_O57zg6.txt') or ''
    rngok = '乱数の関数の数がちがう所 0' in rng
    comp = {}
    for l in c.splitlines():
        if l.startswith('COMPOSE '): j = json.loads(l[8:]); comp[j['name']] = j
    compok = len(comp) == 4 and all(v['same'] for v in comp.values())
    put('M-T1 組み立て（exit 0・refused/WARNING 0・モジュールの差・ヘッドレスの差は engine.js だけ・乱数の関数の数・合わせの確かめ4つ）', rc0 and rw == 0 and mods and cmpok and files and rngok and compok,
        {'rbc': rc0, 'refused/WARNING': rw, 'mods_O57zg3 との差': L3, 'mods_O57zg4 との差': L4, 'バイト単位で同じ（zplog=zg4・zzci4b=zg3）': cmpok, 'engine.js のほかの差なし': files, '乱数': rngok,
         '合わせ': {k: [v['same'], v['removed'], v['added'], v['skipped']] for k, v in comp.items()}})
else: put('M-T1', 'UNVERIFIED', {'build.log': bool(b), 'compose.txt': bool(c)})

# ---- M-T2
t = txt(H + '/same_hl.log')
put('M-T2 same_hl headless165 headless160（SAME-ALL PASS）', ('SAME-ALL PASS' in t) if t and ('SAME-ALL' in t) else 'UNVERIFIED', {'line': [l for l in (t or '').splitlines() if 'SAME-ALL' in l][-1:]})

# ---- M-T3
u = txt(H + '/unit_zg6.txt')
put('M-T3 unit_s34（UNIT_PASS 17・FAIL 0）', ('UNIT_PASS 17' in u and not re.search(r'^FAIL', u, re.M)) if u and 'UNIT_' in u else 'UNVERIFIED', {'last': (u or '').strip().splitlines()[-1:] if u else None})
c5, c2 = J(H + '/cache_165.json'), J(S + '/out/s34/a/cache_162.json')
if c5 and c2 and not c5.get('err') and not c2.get('err'):
    af, bf = c5.get('after') or {}, c5.get('before') or {}
    keysIn = set(af.get('cacheKeys') or []) <= set(af.get('yearsInSave') or []) and '2004' not in (af.get('cacheKeys') or [])
    zero04 = af.get('bytes04') == 0 and af.get('yChars04') == 0 and not af.get('cached04')
    r = [bf.get('rows05'), af.get('rows05cached'), af.get('rows05rebuilt'), (c2.get('before') or {}).get('rows05'), (c2.get('after') or {}).get('rows05cached'), (c2.get('after') or {}).get('rows05rebuilt')]
    rows = r[0] is not None and len(set(r)) == 1
    pre = bf.get('np04') and bf.get('np05') and '2004' in (bf.get('cacheKeys') or [])
    put('M-T3 s34_cache headless165（S34-T4 と同じ条件・2005 の列のハッシュが headless162 と同じ）', (keysIn and zero04 and rows) if pre else 'UNVERIFIED',
        {'前提': bool(pre), '鍵': af.get('cacheKeys'), 'セーブの年': af.get('yearsInSave'), '2004 のバイト・文字': [af.get('bytes04'), af.get('yChars04')], '2005 の列（165 前・あり・作りなおし、162 前・あり・作りなおし）': r,
         'ヒープ MB（参考）165 前・後': [bf.get('heapMB'), af.get('heapMB')]})
else: put('M-T3 s34_cache', 'UNVERIFIED', {'165': (c5 or {}).get('err', bool(c5)), '162': (c2 or {}).get('err', bool(c2))})

# ---- M-T4
t = txt(H + '/idcmp.log'); j = None
if t:
    L = [l for l in t.splitlines() if l.startswith('IDENT_LG_CMP ')]; j = json.loads(L[-1][13:]) if L else None
put('M-T4 shadow の評価（lg をそのまま渡して headless160 と同じ。200 場面）', (j['same'] is True and j['diff'] == 0 and j['hadLgA'] == j['hadLgB'] == j['nA'] == j['nB'] == 200) if j else 'UNVERIFIED', j or {})

# ---- M-T5
for d in ('1', '0'):
    x, y = lastjson(f'{S}/out/ci4b12/t/b/sh_O57zg3_d{d}.log'), lastjson(f'{H}/sh_O57zg6_d{d}.log')
    if x and y: put(f'M-T5 state_hash d{d}（ハッシュ・試合の乱数・誤り 0 が O57zg3 と同じ）', x['hash'] == y['hash'] and x['simRandPerDay'] == y['simRandPerDay'] and len(x['errors']) == len(y['errors']) == 0,
                    {'hash': [x['hash'], y['hash']], 'sim': x['simRandPerDay'] == y['simRandPerDay'], '誤り': [len(x['errors']), len(y['errors'])], '画面の乱数（比べない・参考）': [sum(x['uiRandPerDay']), sum(y['uiRandPerDay'])]})
    else: put(f'M-T5 state_hash d{d}', 'UNVERIFIED', {'O57zg3': bool(x), 'O57zg6': bool(y)})
print('M6_SUMMARY', json.dumps({k: res.count(k) for k in ('PASS', 'FAIL', 'UNVERIFIED')}))
