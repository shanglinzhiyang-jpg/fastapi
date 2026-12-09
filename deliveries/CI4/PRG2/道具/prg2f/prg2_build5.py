# CI4 PRG2 PRG-2.5：prg2_build4.py の写し（計画 §10 D46）。prg2_build4.py は変えない（O57zh4g の組み立てのまま）。書いた時刻は commit を見ること。変えたのは次だけ：
#  (1) 門を prg2_gate5.gate5（版9＝版8 の前に g5〜g7 を足し、原子 relFirst を語彙に足した）にした。
#  (2) 上書きの表の action に requires を足した（value の原子を文面の requires の後ろに足す。もうある原子は足さない）。原子は門の語彙（relFirst をふくむ）に
#      無ければ止める。辞書に無い文面の ID は drop・forbids と同じく止める。
#  (3) 上書きの表だけの dir（辞書/新6 は 上書き_D46.tsv だけ）を読めるようにした（意味_・文面_・上書き_ のどれも無い dir だけ止める）。--dict・--new の既定を prg2-d2.7・新〜新6 にした。
#  (4) 出力に 門_版9で落ちた文面.tsv（g5・g6・g7 で落ちた文面の一覧。審査役が見る。「版8では登録」の欄は、同じ入力を門 版8 に通したときに登録されたか）と
#      上書きの記録.tsv（上書きの表の行ごとに、当てたか・当てたあとの requires・forbids・門の結果）を書く。build.json に gate9（g5・g6・g7 の数）を足した。
#  (5) 自己試験に prg2_gate5 の自己試験と、上書きの requires の確かめを足した。
#  python3 -I prg2_build5.py --selftest <engine.js>
#  python3 -I prg2_build5.py <engine.js> <辞書の dir> <モジュール> <出力の dir> --dict prg2-d2.7 --new 新,新2,新3,新4,新5,新6
# --- 以下は prg2_build4.py の説明 ---
# CI4 PRG2 PRG-2.4：prg2_build3.py の写し（計画 §10 D45）。変えたのは門を prg2_gate4.gate4（版8＝版7 の前に g1〜g3 を足した）にしたことと、上書きの記録の文字だけ。prg2_build3.py は変えない。
# --- 以下は prg2_build3.py の説明 ---
# CI4 PRG2 PRG-2.2：辞書の組み立て（計画 deliveries/CI4/PRG2/CI4_PRG2_PLAN.md §10 D40）。prg2_build2.py の写しに、
#  (1) 門を prg2_gate3.gate3（版7）にする、(2) 上書きの表（<辞書>/<dir>/上書き_*.tsv：variantId・action〔drop|forbids〕・value・why）を門の前に当てる、
#  (3) 文面の forbids をモジュールのデータ（PRG2_NEW_VARIANTS）に書く、を足した。prg2_build.py・prg2_build2.py は変えない。
#  python3 -I prg2_build3.py <engine.js> <辞書の dir> <モジュール> <出力の dir> [--dict prg2-d2.2] [--new 新,新2,新3]
#  python3 -I prg2_build3.py --selftest <engine.js>     （prg2_build・gate2・gate3 の自己試験）
#  書いた時刻はファイルの保存の時刻（git の commit）を見ること。
import sys, os, json, glob, collections
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE); sys.path.insert(0, os.path.join(HERE, '..'))
import prg2_lib as L, prg2_build as B, prg2_gate2 as G2, prg2_gate3 as G3, prg2_gate4 as G4, prg2_gate5 as G5


def write_module3(mod, dictver, build, okM, okV, near=None):
    s = open(mod, encoding='utf-8').read()
    a, b = s.find('/* PRG2-DATA-BEGIN'), s.find('/* PRG2-DATA-END */')
    if a < 0 or b < 0: raise SystemExit('STOP モジュールにデータの区間の印が無い')
    line_end = s.find('\n', a)
    keyM = ('meaningId', 'family', 'phase', 'actor', 'anchor', 'requires', 'forbids', 'claimKind', 'mutex')
    keyV = ('variantId', 'meaningId', 'text', 'tier', 'form', 'tone', 'requires', 'forbids')
    M = [{k: m.get(k, '') for k in keyM} for m in okM]; V = [{k: v.get(k, '') for k in keyV} for v in okV]
    body = (f"const PRG2_DICT = {B.js(dictver)};\n"
            f"const PRG2_BUILD = Object.freeze({B.js(build)});\n"
            f"const PRG2_NEW_MEANINGS = Object.freeze({B.js(M)});\n"
            f"const PRG2_NEW_VARIANTS = Object.freeze({B.js(V)});\n"
            f"const PRG2_NEAR = Object.freeze({B.js(near or {})});\n")
    s = s[:line_end + 1] + body + s[b:]
    open(mod, 'w', encoding='utf-8').write(s)


def apply_overlay(dic, dirs, newM, newV, rec=None):
    """上書きの表を当てる。返り値：(新しい文面の一覧, 上書きの記録の一覧〔(ID, 理由)〕, 数)。rec に list を渡すと、行ごとの記録（出力の 上書きの記録.tsv）を足す"""
    rows = []
    for d in dirs:
        for p in sorted(glob.glob(os.path.join(dic, d, '上書き_*.tsv'))): rows += [dict(r, file=os.path.join(d, os.path.basename(p))) for r in B.read_tsv(p)]
    return apply_overlay_rows(rows, newV, rec)


def apply_overlay_rows(rows, newV, rec=None):
    byId = {v['variantId']: v for v in newV}
    log, cnt, drop = [], collections.Counter(), set()
    for r in rows:
        vid, act, val, why = r.get('variantId', ''), r.get('action', ''), r.get('value', ''), r.get('why', '')
        if vid not in byId: raise SystemExit(f'STOP 上書きの表の文面 {vid} が辞書に無い')
        changed = True
        if act == 'drop':
            drop.add(vid); cnt['drop'] += 1; log.append((vid, f'上書き：drop（{why}）'))
        elif act == 'forbids':
            v = byId[vid]; old = [a for a in str(v.get('forbids', '')).split(',') if a]
            add = [a for a in val.split(',') if a and a not in old]
            v['forbids'] = ','.join(old + add); cnt['forbids'] += 1; changed = bool(add)
        elif act == 'requires':   # D46：文面の requires に原子を足す（門の語彙に無い原子は止める）
            atoms = [a for a in val.split(',') if a]
            if not atoms: raise SystemExit(f'STOP 上書きの表の requires の値が空：{vid}')
            bad = [a for a in atoms if not B.atom_ok(a)]
            if bad: raise SystemExit(f'STOP 上書きの表の requires の原子が門の語彙に無い：{vid} {",".join(bad)}')
            v = byId[vid]; old = [a for a in str(v.get('requires', '')).split(',') if a]
            add = [a for a in atoms if a not in old]
            v['requires'] = ','.join(old + add); cnt['requires'] += 1; changed = bool(add)
        else: raise SystemExit(f'STOP 上書きの表の action が分からない：{act}')
        if rec is not None: rec.append({'file': r.get('file', ''), 'variantId': vid, 'action': act, 'value': val, 'changed': changed})
    return [v for v in newV if v['variantId'] not in drop], log, dict(cnt)


def selftest_overlay():
    """D46：上書きの requires の確かめ（足す・重ねない・語彙に無い原子と辞書に無い ID で止める）"""
    V = lambda: [{'variantId': 'R.x/1', 'meaningId': 'R.x', 'text': 't', 'requires': 'two', 'forbids': ''}, {'variantId': 'R.x/2', 'meaningId': 'R.x', 'text': 't', 'requires': '', 'forbids': ''}]
    v1 = V(); out, log, cnt = apply_overlay_rows([{'variantId': 'R.x/1', 'action': 'requires', 'value': 'prevHigh,two'}, {'variantId': 'R.x/2', 'action': 'requires', 'value': 'relFirst'},
                                                   {'variantId': 'R.x/2', 'action': 'forbids', 'value': 'two'}], v1)
    ok = [v['requires'] for v in out] == ['two,prevHigh', 'relFirst'] and out[1]['forbids'] == 'two' and cnt == {'requires': 2, 'forbids': 1} and not log
    for rows in ([{'variantId': 'R.x/1', 'action': 'requires', 'value': 'noSuchAtom'}], [{'variantId': 'R.x/9', 'action': 'requires', 'value': 'two'}],
                 [{'variantId': 'R.x/1', 'action': 'requires', 'value': ''}]):
        try:
            apply_overlay_rows(rows, V()); ok = False
        except SystemExit as e:
            ok = ok and str(e).startswith('STOP')
    print('BUILD5_SELFTEST', 'PASS' if ok else 'FAIL', 'overlay-requires')
    if not ok: raise SystemExit('STOP 上書きの requires の自己試験が通らない')
    return ok


def main():
    if sys.argv[1:2] == ['--selftest']:
        ok = B.selftest(); G2.selftest(sys.argv[2]); G5.selftest(sys.argv[2]); selftest_overlay(); sys.exit(0 if ok else 1)
    eng, dic, mod, out = sys.argv[1:5]
    dictver = sys.argv[sys.argv.index('--dict') + 1] if '--dict' in sys.argv else 'prg2-d2.7'
    dirs = (sys.argv[sys.argv.index('--new') + 1] if '--new' in sys.argv else '新,新2,新3,新4,新5,新6').split(',')
    os.makedirs(out, exist_ok=True)
    R = L.load_final_rules(eng); B.check_existing(R, dic)
    newM, newV, per = [], [], {}
    for d in dirs:
        ms = [m for p in sorted(glob.glob(os.path.join(dic, d, '意味_*.tsv'))) for m in B.read_tsv(p)]
        vs = [v for p in sorted(glob.glob(os.path.join(dic, d, '文面_*.tsv'))) for v in B.read_tsv(p)]
        if not ms and not vs and not glob.glob(os.path.join(dic, d, '上書き_*.tsv')): raise SystemExit(f'STOP {d} に TSV が無い')
        per[d] = {'meanings': len(ms), 'variants': len(vs)}; newM += ms; newV += vs
    orec = []
    newV, olog, ocnt = apply_overlay(dic, dirs, newM, newV, orec)
    okM, okV, rej, dup = G5.gate5(R, newM, newV)
    # D46：門 版9 で落ちた物の一覧（審査役が見る）。「版8では登録」は同じ入力を門 版8 に通したときに登録されたか
    _, okV8, _, _ = G4.gate4(R, newM, newV)
    ids8, idsOk, rjd = {v['variantId'] for v in okV8}, {v['variantId'] for v in okV}, dict(olog + rej)
    mreq = {m['meaningId']: m.get('requires', '') for m in newM}
    vby = {v['variantId']: v for v in newV}
    g9 = [(i, w) for i, w in rej if w.startswith('版9(')]
    with open(os.path.join(out, '門_版9で落ちた文面.tsv'), 'w', encoding='utf-8') as f:
        f.write('門\tid\tmeaningId\trequires\t意味のrequires\t版8では登録\t理由\ttext\n')
        for i, w in sorted(g9, key=lambda x: (x[1][:7], x[0])):
            v = vby.get(i, {})
            f.write(f"{w[3:5]}\t{i}\t{v.get('meaningId', '')}\t{v.get('requires', '')}\t{'' if v.get('meaningId', '').startswith('R.') else mreq.get(v.get('meaningId', ''), '')}\t"
                    f"{'はい' if i in ids8 else 'いいえ'}\t{w}\t{v.get('text', '')}\n")
    with open(os.path.join(out, '上書きの記録.tsv'), 'w', encoding='utf-8') as f:
        f.write('file\tvariantId\taction\tvalue\t変わった\t当てたあとのrequires\t当てたあとのforbids\t門の結果\n')
        for r in orec:
            v = vby.get(r['variantId'], {})
            res = '登録' if r['variantId'] in idsOk else rjd.get(r['variantId'], '？')
            f.write(f"{r['file']}\t{r['variantId']}\t{r['action']}\t{r['value']}\t{'はい' if r['changed'] else 'いいえ'}\t{v.get('requires', '')}\t{v.get('forbids', '')}\t{res}\n")
    gate9 = {k: {'dropped': sum(1 for _, w in g9 if w.startswith(f'版9({k})')), 'registeredUnderV8': sum(1 for i, w in g9 if w.startswith(f'版9({k})') and i in ids8)} for k in ('g5', 'g6', 'g7')}
    rej = olog + rej
    inv_p = os.path.join(out, '..', 'prg0', 'inventory.json')
    inv = json.load(open(inv_p, encoding='utf-8')) if os.path.exists(inv_p) else None
    exdup = inv['existingDup'] if inv else {'withinRule': {}, 'crossRule': {}}
    build = {'dict': dictver, 'existing': {'meanings': len(R), 'variants': sum(len(r[6]) for r in R)}, 'added': {'meanings': len(okM), 'variants': len(okV)},
             'invalid': sum(1 for _, w in rej if w.startswith('無効')), 'dupRejected': {k: dup.get(k, 0) for k in ('exact', 'slot', 'order', 'jaccard')},
             'existingDupPairs': {'withinRule': sum(exdup['withinRule'].values()), 'crossRule': sum(exdup['crossRule'].values())}}
    near, nstat = B.near_clusters(R, okM, okV); build['near'] = nstat
    if inv and nstat['existingPairs'] != build['existingDupPairs']['withinRule']:
        raise SystemExit(f'STOP 近い文の組の既存どうしの数 {nstat["existingPairs"]} が棚卸しの {build["existingDupPairs"]["withinRule"]} とちがう')
    write_module3(mod, dictver, build, okM, okV, near)
    with open(os.path.join(out, '門に落ちた文面.tsv'), 'w', encoding='utf-8') as f:
        f.write('id\treason\n')
        for i, w in rej: f.write(f'{i}\t{w}\n')
    fam = lambda mid: mid.split('.')[0]
    kinds = collections.Counter(w.split('：')[0] for _, w in rej)
    rep = {**build, 'rejected': len(rej), 'proposed': {'meanings': len(newM), 'variants': len(newV) + ocnt.get('drop', 0)}, 'dirs': per, 'overlay': ocnt,
           'registered': build['existing']['variants'] + len(okV), 'meaningCodes': len(R) + len(okM),
           'byFamily': dict(collections.Counter(fam(v['meaningId']) for v in okV)),
           'meaningsByFamily': dict(collections.Counter(fam(m['meaningId']) for m in okM)),
           'withForbids': sum(1 for v in okV if v.get('forbids')), 'rejectedByKind': dict(kinds), 'gateDup': dup, 'gate9': gate9}
    json.dump(rep, open(os.path.join(out, 'build.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('PRG2_BUILD3', json.dumps(rep, ensure_ascii=False))


if __name__ == '__main__':
    main()
