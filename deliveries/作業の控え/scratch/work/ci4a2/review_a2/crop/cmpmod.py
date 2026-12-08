import sys
html, mod, start = sys.argv[1], sys.argv[2], int(sys.argv[3])
m = open(mod, encoding='utf-8').read().split('\n')
if m and m[-1] == '': m = m[:-1]
out = []
with open(html, encoding='utf-8') as f:
    for i, line in enumerate(f, 1):
        if i >= start and i < start + len(m): out.append(line.rstrip('\n'))
        if i >= start + len(m): break
diff = [k for k in range(len(m)) if m[k] != out[k]]
print('module lines', len(m), 'differing', len(diff), diff[:5])
