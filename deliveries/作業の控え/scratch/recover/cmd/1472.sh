kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; head -n 60 s3_b30.js > s3_e2diag.js; sed -i '1s#.*#// S3 の診断（判定はしない）：E-2[shadow] の不合格（30日のあとのヒープ +15.8%）が、S3 あり／なしの決まったちがいか、測るたびのゆれか。2026-12-06 18:35。s3_b30.js の道具（run30）をそのまま使い、shadow で あり・なし を交互に3回ずつ（毎回新しいブラウザ）。#' s3_e2diag.js
python3 - <<'EOF'
p='/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/harness/s3_e2diag.js'
s=open(p).read()
a="    const s = window.__tmEval('bp4TxSnap')(G);"
assert s.count(a)==1
s=s.replace(a,"""    await new Promise(r => setTimeout(r, 3000)); if (window.gc) { window.gc(); window.gc(); } const heap3 = performance.memory ? performance.memory.usedJSHeapSize : null;
    const ev = n => { try { return window.__tmEval(n); } catch (e) { return undefined; } }, len = x => x && typeof x.length === 'number' ? x.length : (x && x.size != null ? x.size : null), jl = x => { try { return JSON.stringify(x).length; } catch (e) { return -1; } };
    const sizes = { daytxLog: len((ev('DAYTX') || {}).log), daytxPre: !!(ev('DAYTX') || {}).pre, bp4txLog: len((ev('BP4TXF') || {}).log), bp4txCur: !!(ev('BP4TXF') || {}).cur, bp2Log: len((ev('BP2_S') || {}).log), bp2AggJ: jl((ev('BP2_S') || {}).agg), bp5Log: len((ev('BP5_S') || {}).log), k68: len(ev('K68_BUF')), kmb: len((ev('KM_BATCH') || {}).games), arc: len(((G.state.npb || {}).ai1035Arc || {}).g), stJ: jl(G.state), mn: len(G.morningNotes) };
"""+a)
b="heap2: r.heap2,"
assert s.count(b)==1
s=s.replace(b,"heap2: r.heap2, heap3: r.heap3, sizes: r.sizes,")
c="return { json: s.json,"
assert s.count(c)==1
s=s.replace(c,"return { heap3, sizes, json: s.json,")
s+="""
const variant = (j, f) => { const o = JSON.parse(j); const N = (o.state || o).npb; f(N); return JSON.stringify(o.state || o); };
(async () => {
  const physJ = fs.readFileSync(physF, 'utf8'), REP = 3, M = (modesA || 'shadow').split(',')[0];
  const STJ = M === 'shadow' ? variant(physJ, N => { N.bpMode = 'shadow'; N.bpModeVer = 'bp-1.0-p2'; delete N.bpExtras; }) : M === 'legacy' ? variant(physJ, N => { delete N.bpMode; delete N.bpModeVer; delete N.bpExtras; }) : variant(physJ, N => { delete N.bpExtras; });
  const out = { html: path.basename(htmlB), mode: M, days: DAYS, runs: [] };
  for (let i = 0; i < REP; i++) for (const off of (i % 2 ? [true, false] : [false, true])) {
    const r = await run30(htmlB, off, M, STJ); const MB = x => x == null ? null : +(x / 1048576).toFixed(1);
    const v = { i, s3: off ? 'なし（__DAYTX_OFF）' : 'あり', heap0: MB(r.heap0), heap1: MB(r.heap1), heap2: MB(r.heap2), heap3: MB(r.heap3), sizes: r.sizes, msMed: r.msMed, draws: r.draws, done: r.done };
    out.runs.push(v); console.log(JSON.stringify(v)); fs.writeFileSync(outF, JSON.stringify(out, null, 1)); }
  const g = k => out.runs.filter(x => x.s3 === k).map(x => x.heap2); out.heap2 = { on: g('あり'), off: g('なし（__DAYTX_OFF）') }; console.log('HEAP2', JSON.stringify(out.heap2)); fs.writeFileSync(outF, JSON.stringify(out, null, 1));
  console.log('DONE'); process.exit(0);
})().catch(e => { console.error('ERR', e.stack); process.exit(1); });
"""
open(p,'w').write(s)
EOF
node --check s3_e2diag.js && echo OK; grep -n "const \[htmlA" s3_e2diag.js