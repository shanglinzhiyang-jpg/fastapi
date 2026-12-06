kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; F=$S/harness/s3_review_br.js; python3 - "$F" <<'PY'
import sys
p=sys.argv[1]; s=open(p,encoding='utf-8').read()
def rep(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:50]); s=s.replace(a,b)
rep("  mkSc() { const sc = { queue: [], picks: 0, said: null, say(t) { sc.said = t; }, toast() { }, info: async () => { }, endModal() { }, pick: async () => { sc.picks++; return 0; } }; return sc; },",
    "  mkSc() { const n0 = (window.__g.info() || {}).n; const sc = { queue: [], picks: 0, picksAfter: 0, said: null, say(t) { sc.said = t; }, toast() { }, info: async () => { }, endModal() { }, pick: async () => { sc.picks++; const i = window.__g.info(); if (i && i.n > n0) sc.picksAfter++; return 0; } }; return sc; },")
rep("return { thrown, said: sc.said, picks: sc.picks, queue:", "return { thrown, said: sc.said, picks: sc.picks, picksAfter: sc.picksAfter, queue:")
rep("        if (n === 3) { const p0 = await E(B, () => 0); }\n", "")
rep("const pass = d.length === 0 && r.picks === 0 && resume && resume.length === 0;", "const pass = d.length === 0 && r.picksAfter === 0 && resume && resume.length === 0;")
rep("{ st1, picks: r.picks, diffItems: d,", "{ st1, picks: r.picks, picksAfter: r.picksAfter, diffItems: d,")
open(p,'w',encoding='utf-8').write(s); print('ok')
PY
node --check $F && echo OK; ps -eo etimes,args | grep "s1_meas" | grep -v grep | cut -c1-120