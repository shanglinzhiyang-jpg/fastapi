kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; cp s3_lib.js ../work/s3/s3_lib.v1.bak; cp s3_browser.js ../work/s3/s3_browser.v2.bak
python3 - <<'EOF'
import re
S='/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/harness/'
L=open(S+'s3_lib.js',encoding='utf8').read()
L=L.replace("const sameItems = (x, y) =>", "// どこがちがうか（深いパス。報告用。判定には使わない）\nfunction deepPaths(a, b, lim) { const out = [], f = (x, y, p) => { if (out.length >= (lim || 30)) return; if (JSON.stringify(x) === JSON.stringify(y)) return; if (x && y && typeof x === 'object' && typeof y === 'object') { for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) f(x[k], y[k], p + '.' + k); return; } out.push(p + ' ' + JSON.stringify(x === undefined ? null : x).slice(0, 40) + ' | ' + JSON.stringify(y === undefined ? null : y).slice(0, 40)); }; f(a, b, 'state'); return out; }\nconst sameItems = (x, y) =>",1)
L=L.replace("module.exports = { h, items, diffKeys, sameItems, dropMsKeys, normMark };","module.exports = { h, items, diffKeys, deepPaths, sameItems, dropMsKeys, normMark };")
open(S+'s3_lib.js','w',encoding='utf8').write(L)
B=open(S+'s3_browser.js',encoding='utf8').read()
B=B.replace("const { items, sameItems, h, normMark, diffKeys, dropMsKeys } = require('./s3_lib.js');","const { items, sameItems, h, normMark, diffKeys, deepPaths, dropMsKeys } = require('./s3_lib.js');",1)
B=B.replace("keys: cmp(c1.s1, c2.s1).length ? diffKeys(JSON.parse(c1.s1.json), JSON.parse(c2.s1.json)) : [],","keys: cmp(c1.s1, c2.s1).length ? diffKeys(JSON.parse(c1.s1.json), JSON.parse(c2.s1.json)) : [], deep: cmp(c1.s1, c2.s1).length ? deepPaths(dropMsKeys(JSON.parse(c1.s1.json)), dropMsKeys(JSON.parse(c2.s1.json)), 30) : [],",1)
open(S+'s3_browser.js','w',encoding='utf8').write(B)
EOF
node -e "require('./s3_lib.js'); new Function(require('fs').readFileSync('s3_browser.js','utf8').replace(/^#!.*/,''))" 2>&1 | head -3; grep -c "deepPaths" s3_browser.js s3_lib.js