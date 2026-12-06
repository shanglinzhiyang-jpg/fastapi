kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; python3 - <<'EOF'
p='s2_u4diag.js'; s=open(p).read()
s=s.replace("const N = G.state.npb; const snap = {};","const N = G.state.npb; const deep0 = JSON.parse(JSON.stringify({ L: N.L, tm: N.tm, S: N.S })); const snap = {};")
s=s.replace("return { sameObj: N1 === N, diff,","const paths = []; const walk = (a, c, pth) => { if (paths.length >= 30) return; if (JSON.stringify(a) === JSON.stringify(c)) return; if (a && c && typeof a === 'object' && typeof c === 'object') { const ks = new Set([...Object.keys(a), ...Object.keys(c)]); let n = 0; for (const k of ks) { if (JSON.stringify(a[k]) !== JSON.stringify(c[k])) { n++; walk(a[k], c[k], pth + '.' + k); } } if (!n) paths.push({ p: pth, order: true }); return; } paths.push({ p: pth, before: JSON.stringify(a === undefined ? '(なし)' : a).slice(0, 160), after: JSON.stringify(c === undefined ? '(なし)' : c).slice(0, 160) }); };\n    walk(deep0, JSON.parse(JSON.stringify({ L: N1.L, tm: N1.tm, S: N1.S })), 'N');\n    return { sameObj: N1 === N, paths, diffKeys: diff.map(d => d.k),")
open(p,'w').write(s)
EOF
timeout 600 node s2_u4diag.js ../out/dot-npb.O57x.html ../out/r98/p61/three/s0.browser.json 2>&1 | python3 -c "
import json,sys;r=json.load(sys.stdin);print(r['diffKeys'],r['topDiff']);[print(x) for x in r['paths']]" | cut -c1-420