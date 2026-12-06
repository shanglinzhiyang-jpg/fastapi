kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; H=$S/out/dot-npb.O57z.html; python3 - <<EOF
import json,collections
line=open('$H',encoding='utf-8').readlines()[27049]
s=line[line.index('['):]
# find end of array: parse with raw_decode
dec=json.JSONDecoder(); arr,end=dec.raw_decode(s)
print(len(arr), sum(len(r[6]) for r in arr))
c=collections.Counter(x for r in arr for x in r[4]); print(len(c))
print(sorted(c.items(), key=lambda x:-x[1])[:60])
print(collections.Counter(r[3] for r in arr))
g=set(r[1] for r in arr); print('groups',len(g))
ids=[t[0] for r in arr for t in r[6]]; print('dupT',len(ids)-len(set(ids)), 'dupC', len(arr)-len(set(r[0] for r in arr)))
EOF