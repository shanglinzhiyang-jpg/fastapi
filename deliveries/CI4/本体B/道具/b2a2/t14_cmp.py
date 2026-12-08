# CI4 本体B-2a・B-2a-2 の T14（全体の回帰試験を、土台の回（1つ以上）とくらべる）の道具。読むだけ。ゲームのコードは変えない。
# 計画：deliveries/CI4/本体B/CI4_BODY_B2a2_PLAN.md §2 T14（r129 を r128 と r126 の両方とくらべる）・CI4_BODY_B2a_PLAN.md §4 T14（r128 を r127 と r126 の両方とくらべる）。
# python3 -I t14_cmp.py <t14_reg.txt> <t14_reg.json> <新しい回のフォルダ B> <くらべる回のフォルダ A1> [A2 ...]
#   くらべかたは全体の回帰試験の道具 harness/regcmp.py（試験の ID ごとの合否・ログの最後の EXIT）をそのまま使う（--out の JSON を読む）。
#   比べた項目 N：A と B の両方に合否がある項目の数（同じ＋合否が変わった）。
#   新しく不合格 M（3つの和）：
#     (1) A で不合格でなかった項目が B で不合格（FAIL）になった
#     (2) B だけにある項目で、不合格（FAIL）のもの
#     (3) ログの最後の EXIT が、A で 0（または A にそのログが無い）なのに B で 0 でない
#   あわせて書くもの（M には足さない。報告に1件ずつ書く）：合否が変わった項目の全部・B の不合格の全部。
#   消えた項目 K（A にあって B に無い）：直し（2026-12-08。独立した審査 B2A2-T15 の指摘5「消えた項目があっても合格になる」による。r128・r129 をくらべる前に入れた。保存の時刻を見ること）。
#     消えた項目は M には足さないが、K が 0 でなければ「確かめられない（未確認）」とする。行の終わりに「消えた項目で未確認」と書き、JSON の vanishedUnverified を真にする。
#     判定の台本は、M が 0 でも K が 0 でない比べを合格としない（b2a2_judge.py の T14 はこの行を読む）。
#   行の形（判定 b2a2_judge.py／b2a_judge.py が読む）：「比べ rA→rB 比べた項目 N 新しく不合格 M 消えた項目 K 変わった項目 C」
# 書いた時刻はファイルの保存の時刻を見ること。
import json, os, subprocess, sys, tempfile

REGCMP = '/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/harness/regcmp.py'
outT, outJ, B = sys.argv[1], sys.argv[2], sys.argv[3]
As = sys.argv[4:]
if not As: raise SystemExit('くらべる回のフォルダが要る')
if not os.path.isdir(B): raise SystemExit('B が無い ' + B)


def one(A):
    if not os.path.isdir(A): return {'A': A, 'err': 'A が無い'}
    fd, tmp = tempfile.mkstemp(suffix='.json'); os.close(fd)
    try:
        p = subprocess.run([sys.executable, '-I', REGCMP, A, B, '--out', tmp], capture_output=True, text=True, timeout=1800)
        if p.returncode != 0: return {'A': A, 'err': 'regcmp の誤り ' + p.stderr[-400:]}
        r = json.load(open(tmp, encoding='utf8'))['main']
    finally:
        os.unlink(tmp)
    it = r['items']
    n = it['same'] + len(it['changed'])
    f1 = [c for c in it['changed'] if c[2] == 'FAIL' and c[1] != 'FAIL']
    f2 = [c for c in it['onlyB'] if c[1] == 'FAIL']
    f3 = [e for e in r['exit']['changed'] if e[2] not in (None, '0') and e[1] in (None, '0')]
    lab = os.path.basename(A.rstrip('/')) + '→' + os.path.basename(B.rstrip('/'))
    return {'label': lab, 'A': A, 'B': B, 'compared': n, 'newFail': len(f1) + len(f2) + len(f3),
            'newFailChanged': f1, 'newFailOnlyB': f2, 'newFailExit': f3,
            'vanished': it['onlyA'], 'changed': it['changed'], 'onlyB': it['onlyB'], 'exitChanged': r['exit']['changed'],
            'countA': r['countA'], 'countB': r['countB'], 'failB': r['failB'], 'vanishedUnverified': len(it['onlyA']) > 0}


res = [one(A) for A in As]
L = []
for x in res:
    if 'err' in x:
        L.append('誤り ' + x['A'] + ' ' + x['err']); continue
    L.append('比べ %s 比べた項目 %d 新しく不合格 %d 消えた項目 %d 変わった項目 %d%s' % (x['label'], x['compared'], x['newFail'], len(x['vanished']), len(x['changed']), ' 消えた項目で未確認' if x['vanishedUnverified'] else ''))
    L.append('  A の合否の数 %s・B の合否の数 %s・B の不合格 %d' % (json.dumps(x['countA'], ensure_ascii=False), json.dumps(x['countB'], ensure_ascii=False), len(x['failB'])))
    for c in x['newFailChanged']: L.append('  新しく不合格（合否が変わった） %s %s→%s' % (c[0], c[1], c[2]))
    for c in x['newFailOnlyB']: L.append('  新しく不合格（B だけ） %s %s' % (c[0], c[1]))
    for e in x['newFailExit']: L.append('  新しく不合格（EXIT） %s %s→%s' % (e[0], e[1], e[2]))
    for c in x['changed']:
        if c not in x['newFailChanged']: L.append('  合否が変わった（新しい不合格ではない） %s %s→%s' % (c[0], c[1], c[2]))
    for c in x['vanished']: L.append('  消えた項目（A だけ） %s %s' % (c[0], c[1]))
    for e in x['exitChanged']:
        if e not in x['newFailExit']: L.append('  EXIT が変わった（新しい不合格ではない） %s %s→%s' % (e[0], e[1], e[2]))
    for k in x['failB']: L.append('  B の不合格 %s' % k)
open(outT, 'w', encoding='utf8').write('\n'.join(L) + '\n')
json.dump(res, open(outJ, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print('\n'.join(l for l in L if l.startswith('比べ') or l.startswith('誤り')))
