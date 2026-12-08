#!/usr/bin/env python3
# CI4 PRG2：直前8球の「同じ文」と「近い文」の反復を、シーズンの記録（<名前>.games.jsonl.gz）から数える（計画 §10 D18。PRG-0 の P15 の指摘3・4）。
#  近い文＝組み立ての重複の門と同じ定義（prg2_lib.dup_kind：完全一致・差し込みだけちがう・語順だけちがう・2-gram Jaccard 0.75 以上）を、画面に出た文どうしに当てる。
#  窓＝同じ試合・同じ守備の球団の、記録の順で前の8行（理由の無い行もふくむ）。gz に seq（全部の行の [id, 球団, 例外の行の記録の文 or 0]）があればそれで窓を作る（PRG-1 から）。
#  seq の無い gz（PRG-0）は、理由のある行だけで窓を作る（およそ。approx が真）。
#  数える物：選べる文面が2つ以上の理由（cand ≧ 2。P6 の分母と同じ）と、全部の理由。PRG2 の文（画面の文）と 1035 の記録の文のそれぞれ。
#  python3 -I prg2_near.py <gz> [<gz> ...]   → 1行ずつ JSON
#  書いた時刻はファイルの保存の時刻（git の commit）を見ること。
import gzip, json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import prg2_lib as L


class Near:
    """prg2_lib.dup_kind と同じ判定を、文ごとの下ごしらえを控えて速くした物（selftest で dup_kind と照らす）"""
    def __init__(self):
        self.c = {}

    def feat(self, t):
        f = self.c.get(t)
        if f is None:
            f = (L.norm_slot(t), L.clauses(t), frozenset(L.bigrams(L.core(t))))
            if len(self.c) < 500000: self.c[t] = f
        return f

    def dup(self, a, b):
        if a == b: return True
        fa, fb = self.feat(a), self.feat(b)
        if fa[0] == fb[0] or fa[1] == fb[1]: return True
        A, B = fa[2], fb[2]
        if not A and not B: return True
        return len(A & B) / len(A | B) >= 0.75


def selftest(texts):
    nr, bad = Near(), 0
    for i in range(len(texts)):
        for j in range(i + 1, min(len(texts), i + 25)):
            if nr.dup(texts[i], texts[j]) != (L.dup_kind(texts[i], texts[j]) is not None): bad += 1
    return bad


def season(path, win=8, nr=None):
    nr = nr or Near()
    st = {'file': os.path.basename(path), 'approx': False, 'games': 0, 'n': 0, 'exactP': 0, 'exactO': 0, 'nearP': 0, 'nearO': 0,
          'all': 0, 'allExactP': 0, 'allExactO': 0, 'allNearP': 0, 'allNearO': 0, 'ex': []}
    with gzip.open(path, 'rt', encoding='utf-8') as f:
        for ln in f:
            if not ln.strip(): continue
            g = json.loads(ln); st['games'] += 1
            rows = g['rows']; byid = {x[0]: x for x in rows}
            seq = g.get('seq')
            if seq is None: st['approx'] = True; seq = [[x[0], x[1], 0] for x in rows]
            wins = {}
            for sid, team, exc in seq:
                w = wins.setdefault(team, {'p': [], 'o': []})
                hp = [t for s in w['p'] for t in s]; ho = [t for s in w['o'] for t in s]; sp, so = set(hp), set(ho)
                x = byid.get(sid)
                if x is not None:
                    rs = x[10]
                    for y in rs:
                        full, orig, cand = y[4], y[5], y[8]
                        eP = full in sp; nP = eP or any(nr.dup(full, h) for h in hp)
                        eO = orig in so; nO = eO or any(nr.dup(orig, h) for h in ho)
                        st['all'] += 1; st['allExactP'] += eP; st['allExactO'] += eO; st['allNearP'] += nP; st['allNearO'] += nO
                        if cand is not None and cand >= 2:
                            st['n'] += 1; st['exactP'] += eP; st['exactO'] += eO; st['nearP'] += nP; st['nearO'] += nO
                            if nP and not eP and len(st['ex']) < 8:
                                h = next(h for h in hp if nr.dup(full, h)); st['ex'].append({'id': sid, 'text': full[:60], 'nearTo': h[:60]})
                    w['p'].append([y[4] for y in rs]); w['o'].append([y[5] for y in rs])
                elif exc:
                    w['p'].append(list(exc)); w['o'].append(list(exc))
                else:
                    w['p'].append([]); w['o'].append([])
                if len(w['p']) > win: w['p'].pop(0); w['o'].pop(0)
    n, a = st['n'], st['all']
    st['rate'] = {k: (st[k] / n if n else None) for k in ('exactP', 'exactO', 'nearP', 'nearO')}
    st['rateAll'] = {k: (st[k] / a if a else None) for k in ('allExactP', 'allExactO', 'allNearP', 'allNearO')}
    return st


if __name__ == '__main__':
    nr = Near()
    for p in sys.argv[1:]:
        print(json.dumps(season(p, nr=nr), ensure_ascii=False))
    sys.exit(0)
