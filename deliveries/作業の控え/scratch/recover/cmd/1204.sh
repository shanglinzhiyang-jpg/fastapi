kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/work/ci4/src && cp -p core_ci4.js core_ci4.js.bak_p1 && python3 - <<'EOF'
p='core_ci4.js'; s=open(p,encoding='utf-8').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n, (a[:70], s.count(a)); s=s.replace(a,b)
old_head = "function ci4Battery(N, kind, y) {\n  const K = ['C', 'P', 'X', 'T'].includes(kind) ? kind : 'C', S = N && N.S, book = S && S.ai1035, stat = book && isObj(book.stat) ? book.stat : {};\n  const yy = y != null ? +y : num(S && S.y), C = typeof plogCols === 'function' ? plogCols(N, yy) : null, pl = new Map();\n  if (C) { const P = C.P, A = C.A; for (let i = 0; i < C.np; i++) {"
assert s.count(old_head)==1
i0 = s.index(old_head); i1 = s.index("  const rows = [];", i0)
loop = s[i0+len(old_head):i1]
# loop text: body up to closing "} }\n"
new = ("// 要求の達成（一球の記録の部分）：C と単位 K だけで決まる（P-1 のメモの対象。memo_ci4.js）。[鍵, { n, tz, z }] の並び\n"
       "function ci4BatPlog(C, K) {\n  const pl = new Map(); if (!C) return [];\n  { const P = C.P, A = C.A; for (let i = 0; i < C.np; i++) {" + loop +
       "  return [...pl.entries()];\n}\n"
       "function ci4Battery(N, kind, y) {\n  const K = ['C', 'P', 'X', 'T'].includes(kind) ? kind : 'C', S = N && N.S, book = S && S.ai1035, stat = book && isObj(book.stat) ? book.stat : {};\n  const yy = y != null ? +y : num(S && S.y), C = typeof plogCols === 'function' ? plogCols(N, yy) : null, pl = new Map(C ? ci4BatPlog(C, K) : []);\n")
s = s[:i0] + new + s[i1:]
rep("  if (what === 'audit') { const r = ci4Audit(N, { team: A.team || null }); if (!A.detail) r.flagged = r.flagged.slice(0, 50); return ci4Clone(r); }",
    "  if (what === 'audit') { const r = ci4Clone(ci4Audit(N, { team: A.team || null })); if (!A.detail) r.flagged = r.flagged.slice(0, 50); return r; }   // P-1：写してから切る（メモの値を書きかえない）")
open(p,'w',encoding='utf-8').write(s); print('OK')
EOF
diff core_ci4.js.bak_p1 core_ci4.js | cut -c1-300