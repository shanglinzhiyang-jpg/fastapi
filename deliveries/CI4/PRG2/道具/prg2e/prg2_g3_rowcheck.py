# CI4 PRG2 PRG-2.3（計画 §10 D44 の追記 2。O57zh4d の P15 の指摘 7）：G3（prg2_g3.js）の 1035 の条件の絞り込み（CNDC）が、8 シーズンの本当の行を落とさないかの確かめ。
#  シーズンの gz の行（[id, team, pa, n, side, forced, exception, req, ag, pitcher, reasons, before, style0]）の理由（reasons の 1 つ目の欄＝R.<規則>）ごとに、
#  その規則の条件（engine.js の FINAL_RULES の 5 つ目の欄）のうち CNDC で絞る物（first・two・three・full・ahead・ballsAhead・setup・reached・adapted）が、
#  行のカウント（before＝[b, s]）と打席の何球目（n、1 から）で成り立つかを見る。成り立たない理由が 1 つでもあれば、絞り込みは本当の行を落とす（合格は 0）。
#  runner（走者）は gz の行に走者の欄が無いので確かめられない（1035 の式 runner＝!!bit を読んだだけ）。ゲームの状態・記録には触らない（gz を読むだけ）。
#  S.・G.・O. の意味の行（1 つ目の欄が表示した意味）は、辞書の意味の表（意味_*.tsv の anchor）で結んだ規則にもどし、結んだ規則のどれかの条件が成り立てばよいとする（viaAnchor に別に数える）。
#  使い方：python3 -I prg2_g3_rowcheck.py <engine.js> <出力 json> <辞書の dir（コンマ区切り）> <gz ...>。書いた時刻はファイルの保存の時刻を見ること。
import gzip, json, re, sys, collections
import os
eng, out, dirs, gzs = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4:]
ANC = {}
for d in dirs.split(','):
    for fn in sorted(os.listdir(d)):
        if fn.startswith('意味_') and fn.endswith('.tsv'):
            L = open(os.path.join(d, fn), encoding='utf-8').read().split('\n'); h = L[0].split('\t')
            for ln in L[1:]:
                if not ln.strip(): continue
                c = dict(zip(h, ln.split('\t'))); ANC[c.get('meaningId')] = [a for a in (c.get('anchor') or '').split(',') if a]
src = open(eng, encoding='utf-8').read()
i = src.index('const FINAL_RULES=['); j = src.index('];\n', i)
rules = json.loads(src[i + len('const FINAL_RULES='):j + 1])
COND = {r[0]: r[4] or [] for r in rules}
CNDC = {'first': lambda b, s, n: n == 1, 'two': lambda b, s, n: s == 2, 'three': lambda b, s, n: b == 3, 'full': lambda b, s, n: b == 3 and s == 2,
        'ahead': lambda b, s, n: s > b, 'ballsAhead': lambda b, s, n: b > s, 'setup': lambda b, s, n: s < 2 and b < 3,
        'reached': lambda b, s, n: s == 2 and b <= 1 and n > 1, 'adapted': lambda b, s, n: s == 2 and n > 2}   # D44 の追記の審査：prg2_g3.js の CNDC と同じ
res = {'files': [], 'rows': 0, 'reasons': 0, 'checked': 0, 'bad': 0, 'viaAnchor': 0, 'viaAnchorBad': 0, 'byCond': collections.Counter(), 'badByCond': collections.Counter(), 'noRule': 0, 'ex': []}
for gz in gzs:
    nr = 0
    with gzip.open(gz, 'rt', encoding='utf-8') as f:
        for line in f:
            g = json.loads(line)
            for r in g.get('rows') or []:
                if not isinstance(r, list) or len(r) < 12: continue
                res['rows'] += 1; nr += 1; n = r[3]; bf = r[11]
                if not (isinstance(bf, list) and len(bf) >= 2 and isinstance(n, int)): continue
                b, s = bf[0], bf[1]
                for x in r[10] or []:
                    res['reasons'] += 1; mid = str(x[0])
                    if not mid.startswith('R.') or mid[2:] not in COND:
                        an = [a for a in ANC.get(mid, []) if a in COND]
                        if not an: res['noRule'] += 1; continue
                        res['viaAnchor'] += 1
                        if not any(all(CNDC[c](b, s, n) for c in COND[a] if c in CNDC) for a in an):
                            res['viaAnchorBad'] += 1
                            if len(res['ex']) < 20: res['ex'].append({'file': gz.split('/')[-1], 'id': r[0], 'meaning': mid, 'anchor': an, 'before': bf, 'n': n})
                        continue
                    for c in COND[mid[2:]]:
                        if c not in CNDC: continue
                        res['checked'] += 1; res['byCond'][c] += 1
                        if not CNDC[c](b, s, n):
                            res['bad'] += 1; res['badByCond'][c] += 1
                            if len(res['ex']) < 20: res['ex'].append({'file': gz.split('/')[-1], 'id': r[0], 'rule': mid, 'cond': c, 'before': bf, 'n': n})
    res['files'].append([gz.split('/')[-1], nr])
res['byCond'] = dict(res['byCond']); res['badByCond'] = dict(res['badByCond'])
json.dump(res, open(out, 'w'), ensure_ascii=False, indent=1)
print('PRG2_G3_ROWCHECK', json.dumps({k: res[k] for k in ('rows', 'reasons', 'checked', 'bad', 'viaAnchor', 'viaAnchorBad', 'noRule', 'byCond', 'badByCond')}, ensure_ascii=False))
