# CI4 PRG2 PRG-2：辞書の組み立て（計画 §10 D22）。prg2_build.py（PRG-0・PRG-1 の門と組み立て。変えない）を読みこみ、門を prg2_gate2.gate2（S.・O. の決まり・根拠の無い語）にして組み立てる。
#  python3 -I prg2_build2.py <engine.js> <辞書の dir> <モジュール tm_O53_99_zzci4r.js> <出力の dir> [--dict prg2-d2] [--new 新,新2]
#  python3 -I prg2_build2.py --selftest <engine.js>     （prg2_build の自己試験と gate2 の自己試験の両方）
#  ・既存：prg2_build.check_existing で 415 規則・1,035 文面が engine.js の FINAL_RULES と同じか確かめる（ちがえば止める）。
#  ・新しい物：<辞書>/<--new の dir ごと>/意味_*.tsv・文面_*.tsv（既定は 新 と 新2。PRG-1 の 新 も同じ門をもう一度通す）。
#  ・出力は prg2_build.main と同じ形（build.json・門に落ちた文面.tsv）。build.json に dirs（読んだ dir と数）・byFamily を足す。
#  書いた時刻はファイルの保存の時刻（git の commit）を見ること。
import sys, os, json, glob, collections
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE); sys.path.insert(0, os.path.join(HERE, '..'))
import prg2_lib as L, prg2_build as B, prg2_gate2 as G


def main():
    if sys.argv[1:2] == ['--selftest']:
        ok = B.selftest(); G.selftest(sys.argv[2]); sys.exit(0 if ok else 1)
    eng, dic, mod, out = sys.argv[1:5]
    dictver = sys.argv[sys.argv.index('--dict') + 1] if '--dict' in sys.argv else 'prg2-d2'
    dirs = (sys.argv[sys.argv.index('--new') + 1] if '--new' in sys.argv else '新,新2').split(',')
    os.makedirs(out, exist_ok=True)
    R = L.load_final_rules(eng); B.check_existing(R, dic)
    newM, newV, per = [], [], {}
    for d in dirs:
        ms = [m for p in sorted(glob.glob(os.path.join(dic, d, '意味_*.tsv'))) for m in B.read_tsv(p)]
        vs = [v for p in sorted(glob.glob(os.path.join(dic, d, '文面_*.tsv'))) for v in B.read_tsv(p)]
        if not ms and not vs: raise SystemExit(f'STOP {d} に TSV が無い')
        per[d] = {'meanings': len(ms), 'variants': len(vs)}; newM += ms; newV += vs
    okM, okV, rej, dup = G.gate2(R, newM, newV)
    inv_p = os.path.join(out, '..', 'prg0', 'inventory.json')
    inv = json.load(open(inv_p, encoding='utf-8')) if os.path.exists(inv_p) else None
    exdup = inv['existingDup'] if inv else {'withinRule': {}, 'crossRule': {}}
    build = {'dict': dictver, 'existing': {'meanings': len(R), 'variants': sum(len(r[6]) for r in R)}, 'added': {'meanings': len(okM), 'variants': len(okV)},
             'invalid': sum(1 for _, w in rej if w.startswith('無効')), 'dupRejected': {k: dup.get(k, 0) for k in ('exact', 'slot', 'order', 'jaccard')},
             'existingDupPairs': {'withinRule': sum(exdup['withinRule'].values()), 'crossRule': sum(exdup['crossRule'].values())}}
    near, nstat = B.near_clusters(R, okM, okV); build['near'] = nstat
    if inv and nstat['existingPairs'] != build['existingDupPairs']['withinRule']:
        raise SystemExit(f'STOP 近い文の組の既存どうしの数 {nstat["existingPairs"]} が棚卸しの {build["existingDupPairs"]["withinRule"]} とちがう')
    B.write_module(mod, dictver, build, okM, okV, near)
    with open(os.path.join(out, '門に落ちた文面.tsv'), 'w', encoding='utf-8') as f:
        f.write('id\treason\n')
        for i, w in rej: f.write(f'{i}\t{w}\n')
    fam = lambda mid: mid.split('.')[0]
    rep = {**build, 'rejected': len(rej), 'proposed': {'meanings': len(newM), 'variants': len(newV)}, 'dirs': per,
           'registered': build['existing']['variants'] + len(okV), 'meaningCodes': len(R) + len(okM),
           'byFamily': dict(collections.Counter(fam(v['meaningId']) for v in okV)),
           'meaningsByFamily': dict(collections.Counter(fam(m['meaningId']) for m in okM))}
    json.dump(rep, open(os.path.join(out, 'build.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('PRG2_BUILD2', json.dumps(rep, ensure_ascii=False))


if __name__ == '__main__':
    main()
