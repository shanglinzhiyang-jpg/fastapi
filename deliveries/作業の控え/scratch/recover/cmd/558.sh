kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; python3 - <<'EOF'
p='s3_lib.js'; s=open(p).read()
s=s.replace("module.exports = { h, items, diffKeys, sameItems, dropMsKeys };",
"""// 物理の記録（BP2.mark）を比べる形に：中の JSON の文字列（agg・b4・b5）もひらき、壁時計で計った時間（キー ms）を除く（計画 L3。ヘッドレスも物理の時間は生の時計 __rawNow で計る）
function normMark(m) { const f = v => { if (typeof v === 'string' && /^[\\[{]/.test(v)) { try { return f(JSON.parse(v)); } catch (e) { return v; } } if (v && typeof v === 'object') { const o = Array.isArray(v) ? [] : {}; for (const k of Object.keys(v)) { if (k === 'ms' && typeof v[k] === 'number') continue; o[k] = f(v[k]); } return o; } return v; }; return f(m === undefined ? null : m); }
module.exports = { h, items, diffKeys, sameItems, dropMsKeys, normMark };""")
open(p,'w').write(s)
p='s3_fault_hl.js'; s=open(p).read()
s=s.replace("const { items, diffKeys, sameItems, h } = require('./s3_lib.js');","const { items, diffKeys, sameItems, h, normMark } = require('./s3_lib.js');")
s=s.replace("return h(dropMs(B.mark()));","return h(normMark(B.mark()));")
open(p,'w').write(s)
for p in ['s3_browser.js','s3_b30.js']:
    s=open(p).read()
    s=s.replace("const { items, sameItems, h } = require('./s3_lib.js');","const { items, sameItems, h, normMark } = require('./s3_lib.js');\nconst hb = s => h(normMark(s ? JSON.parse(s) : null));")
    s=s.replace("bpm: h(a.bpm) }","bpm: hb(a.bpm) }").replace("bpm: h(b.bpm) }","bpm: hb(b.bpm) }").replace("bpm: h(s.bpm),","bpm: hb(s.bpm),").replace("bpm: h(r.bpm),","bpm: hb(r.bpm),")
    open(p,'w').write(s)
EOF
grep -n "hb(" s3_browser.js s3_b30.js | cut -c1-160; node --check s3_lib.js && node --check s3_fault_hl.js && node --check s3_browser.js && node --check s3_b30.js && echo OK; node -e 'const {normMark}=require("./s3_lib.js");console.log(JSON.stringify(normMark({ms:3,agg:JSON.stringify({n:1,play:{ms:9,ok:2}}),b5:null})))'