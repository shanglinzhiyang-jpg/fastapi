# HTML の中の CI4 本体モジュールの区間を探し、モジュールのファイルと行ごとに比べる（読むだけ）
import sys
html, mod = sys.argv[1], sys.argv[2]
M = open(mod, encoding='utf-8').read().split('\n')
if M and M[-1] == '': M = M[:-1]
first = M[0]
with open(html, encoding='utf-8') as f:
    L = None; start = None
    for i, line in enumerate(f, 1):
        s = line.rstrip('\n')
        if start is None and s == first:
            start = i; L = [s]; continue
        if start is not None:
            L.append(s)
            if len(L) >= len(M) + 3: break
print('start', start)
diff = [k for k in range(len(M)) if k >= len(L) or L[k] != M[k]]
print('modlines', len(M), 'difflines', len(diff), diff[:10])
print('after:', [x[:80] for x in L[len(M):len(M)+3]])
