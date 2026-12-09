# CI4 PRG2 PRG-2：prg1_compose.py の写し（版の名前だけ変えた。prg1_compose.py は変えない）。
# CI4 PRG2 PRG-1：静かな時間の測りのまとめ（計画 deliveries/CI4/PRG2/CI4_PRG2_PLAN.md §6 P12・§10 D8・D9）。書いた時刻はファイルの保存の時刻を見ること。
#  python3 -I prg0_compose.py p12 <性能の出力のフォルダ $Q> <p12_perf.json> <quiet 0|1>
#  ・時間：prg0_perf.js time の出力 perf_<headless>_<nocall|call>_<1..3>.json。比は3回の中央値どうし。
#    判定に使う値は CPU 時間（user＋system。本体B-2a の T12 と同じ）の比。実時間の比も同じ形で出す（参考）。
#    (a) 新の呼ばない／土台の呼ばない、(b) 新の呼ぶ／土台の呼ばない（計画 §10 D8 の P12：両方 1.05 以下）。
#  ・セーブの大きさ：同じ種・同じ進め方の9回の saveBytes が全部同じ（新しいキーなし）。
#  ・1球の文を作る時間：row.json（p50・p95・p99・最大。p99 ≦ 2 ms）。
#  ・辞書とメモのメモリ：mem.json（道具の版2。judgeMB ≦ 8 MB）。
#  合否はここでは決めない（prg1_judge.py が決める）。ここは数をまとめるだけ。
import json, os, statistics, sys

def load(p):
    try: return json.load(open(p, encoding='utf-8'))
    except Exception: return None

def p12(qdir, outF, quiet):
    hd = {'new': os.environ.get('PRG2_HD', 'headless172'), 'base': 'headless171f'}   # 計画 §10 D36 の追記：版のヘッドレスは prg2_env.sh の値（headless172b）。無ければ headless172
    # 前の行の土台：計画 §10 D31（前は headless171e＝D29、headless171c＝D28）   # PRG-2（計画 §10 D22：O57zh4。土台 PRG-1 の O57zh3b）
    runs = {}
    K = int(os.environ.get('PRG2_P12_K', '3'))   # D45：回数（prg2_quiet.sh が 5 を渡す。前の版は 3）
    for tag, h, m in (('base_nocall', hd['base'], 'nocall'), ('new_nocall', hd['new'], 'nocall'), ('new_call', hd['new'], 'call')):
        runs[tag] = [load(os.path.join(qdir, f'perf_{h}_{m}_{k}.json')) for k in range(1, K + 1)]
    ok = all(all(v) for v in runs.values())
    med = lambda tag, key: statistics.median([x[key] for x in runs[tag]]) if ok else None
    o = {'quiet': int(quiet), 'complete': ok, 'k': K}
    for tag in runs:
        o[tag] = {'cpuMs': [x and x.get('cpuMs') for x in runs[tag]], 'ms': [x and x.get('ms') for x in runs[tag]],
                  'games': [x and x.get('games') for x in runs[tag]], 'calls': [x and x.get('calls') for x in runs[tag]],
                  'callMs': [x and x.get('callMs') for x in runs[tag]], 'saveBytes': [x and x.get('saveBytes') for x in runs[tag]]}
    if ok and int(quiet) == 1:
        bc, bm = med('base_nocall', 'cpuMs'), med('base_nocall', 'ms')
        o['ratioCpu'] = {'a_nocall': med('new_nocall', 'cpuMs') / bc, 'b_call': med('new_call', 'cpuMs') / bc}
        o['ratioWall'] = {'a_nocall': med('new_nocall', 'ms') / bm, 'b_call': med('new_call', 'ms') / bm}
    else:
        o['ratioCpu'] = None; o['ratioWall'] = None
    sb = [x.get('saveBytes') for v in runs.values() for x in v if x]
    o['saveBytesAllSame'] = (len(sb) == 3 * K and len(set(sb)) == 1) if sb else None
    o['saveBytes'] = sorted(set(sb)) if sb else None
    gm = [x.get('games') for v in runs.values() for x in v if x]
    o['gamesAllSame'] = (len(gm) == 3 * K and len(set(gm)) == 1) if gm else None
    row, mem = load(os.path.join(qdir, 'row.json')), load(os.path.join(qdir, 'mem.json'))
    o['row'] = row; o['mem'] = mem
    o['rowP99Ms'] = row['rowMs']['p99'] if row and row.get('rowMs') else None
    o['memJudgeMB'] = mem.get('judgeMB') if mem else None
    o['note'] = ('時間は新しいシーズン（巨人・strict・種 601・2004）を自分の試合1試合ずつシーズンの終わりまで。1回ごとに別のプロセス、順を周ごとに入れかえて K 周（D45 は 5 組のラテン方格）。'
                 '比は K 回の中央値どうし。判定は CPU 時間の比（ratioCpu）、実時間の比（ratioWall）は参考。quiet=0（静かにならず測らない）のとき比は null')
    json.dump(o, open(outF, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('PRG2_COMPOSE p12', json.dumps({'quiet': o['quiet'], 'ratioCpu': o['ratioCpu'], 'ratioWall': o['ratioWall'], 'saveBytesAllSame': o['saveBytesAllSame'],
                                          'rowP99Ms': o['rowP99Ms'], 'memJudgeMB': o['memJudgeMB']}, ensure_ascii=False))

if __name__ == '__main__':
    c = sys.argv[1]
    if c == 'p12': p12(*sys.argv[2:5])
    else: raise SystemExit('p12')
