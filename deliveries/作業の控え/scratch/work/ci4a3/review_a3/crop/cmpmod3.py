# HTML の中の CI4 モジュールの区間と、モジュールのファイルを行ごとに比べる（読むだけ）
import sys
html, mod = sys.argv[1], sys.argv[2]
M = open(mod, encoding='utf-8').read().split('\n')
if M and M[-1] == '': M = M[:-1]
start = None
with open(html, encoding='utf-8') as f:
    lines = []
    for i, l in enumerate(f, 1):
        if start is None and l.rstrip('\n') == M[0]:
            start = i
        if start is not None:
            lines.append(l.rstrip('\n'))
            if len(lines) >= len(M) + 2: break
print('start', start, 'modlines', len(M))
bad = [k for k in range(len(M)) if lines[k] != M[k]]
print('diff lines', len(bad), bad[:5])
print('next lines after module:', repr(lines[len(M)][:120]) if len(lines) > len(M) else None)
