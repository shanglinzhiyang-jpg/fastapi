kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; python3 - <<'EOF'
p='/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/harness/s3_g4diag.js'
s=open(p).read()
s=s.replace("// S3 の診断（判定はしない）","// 版2（18:45）：キーの順番だけのちがいかを見る（並べかえたハッシュ・順番がちがう所）。\n// S3 の診断（判定はしない）",1)
a="(async () => {\n  const holdJ"
assert s.count(a)==1
s=s.replace(a,"""const { dropArcAt: _dA, dropWall: _dW, dropMsKeys: _dM } = require('./s3_lib.js');
const norm = j => { let st = JSON.parse(j); if (st.npb && st.npb.__hm) st = { ...st, npb: { ...st.npb, __hm: _dM(st.npb.__hm) } }; if (st.npb) st = { ...st, npb: _dW(_dA(st.npb)) }; return st; };
const canon = o => Array.isArray(o) ? o.map(canon) : (o && typeof o === 'object') ? Object.keys(o).sort().reduce((r, k) => (r[k] = canon(o[k]), r), {}) : o;
const orderDiff = (a, b, p, out) => { if (out.length >= 12) return; if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a)) { const ka = Object.keys(a), kb = Object.keys(b); if (ka.join('\\u0001') !== kb.join('\\u0001') && ka.slice().sort().join('\\u0001') === kb.slice().sort().join('\\u0001')) { const i = ka.findIndex((k, j) => k !== kb[j]); out.push(p + ' 順番：' + JSON.stringify(ka.slice(Math.max(0, i - 1), i + 4)) + ' | ' + JSON.stringify(kb.slice(Math.max(0, i - 1), i + 4))); } for (const k of ka) if (k in b) orderDiff(a[k], b[k], p + '.' + k, out); } else if (Array.isArray(a) && Array.isArray(b)) { for (let i = 0; i < Math.min(a.length, b.length); i++) orderDiff(a[i], b[i], p + '[' + i + ']', out); } };
const why = (x, y) => { const A = norm(x.json), B = norm(y.json); const raw = h(A) === h(B), can = h(canon(A)) === h(canon(B)), od = []; orderDiff(A, B, 'state', od); return { rawSame: raw, canonSame: can, order: od, valuePaths: deepPaths(A, B, 10) }; };
"""+a)
b="resumePaths: deepPaths(JSON.parse(s2.json), JSON.parse(ctl[0].json), 30) });"
assert s.count(b)==1
s=s.replace(b,"resumePaths: deepPaths(JSON.parse(s2.json), JSON.parse(ctl[0].json), 30), whyResume: why(s2, ctl[0]), whyRb: why(s1, s0) });")
c="const rec = { M, ctlSelf: dk(ctl[0], ctl[1]),"
assert s.count(c)==1
s=s.replace(c,"const rec = { M, ctlWhy: why(ctl[0], ctl[1]), ctlSelf: dk(ctl[0], ctl[1]),")
open(p,'w').write(s)
EOF
node --check s3_g4diag.js && echo OK; F=$S/out/r101f; sed -i 's#s3_g4diag.json shadow,legacy > $F/attr/s3_g4diag.log#s3_g4diag2.json shadow,legacy > '$F'/attr/s3_g4diag2.log#; s#echo "EXIT s3_g4diag #echo "EXIT s3_g4diag2 #; s#LANE_G4_DONE#LANE_G4B_DONE#' $F/laneG4.sh; grep -n 'g4diag' $F/laneG4.sh | cut -c1-250