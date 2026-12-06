kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cat > $S/harness/s3_heap.js <<'EOF'
// S3：E-2（30 日のあとのヒープ）の切り分け（診断だけ。判定はしない）
// node s3_heap.js <html> <状態.json> <out.json> [mode=legacy] [days=30] [variants=on,off,offSnap,offJson,offHm,on,off]
//   on：S3 の包みあり。off：__DAYTX_OFF。offSnap：包みなし＋毎日 bp4TxSnap を取って捨てる。offJson：包みなし＋毎日 JSON.stringify(state) だけ。offHm：包みなし＋毎日 hmSnap だけ
//   どれも新しいブラウザで。gc のあとの usedJSHeapSize と、そのあと時間をおいて（2秒）もう一度 gc した値
const fs = require('fs'), path = require('path'); const { chromium } = require('playwright');
const [html, stF, outF, modeA, daysA, varA] = process.argv.slice(2); const M = modeA || 'legacy', D = +(daysA || 30), VARS = (varA || 'on,off,offSnap,offJson,offHm,on,off').split(',');
const o = JSON.parse(fs.readFileSync(stF, 'utf8')), st = o.state || o, N0 = st.npb; delete N0.bpExtras; if (M === 'legacy') { delete N0.bpMode; delete N0.bpModeVer; } else if (M === 'shadow') { N0.bpMode = 'shadow'; N0.bpModeVer = 'bp-1.0-p2'; } const J = JSON.stringify(st);
const R = { html: path.basename(html), mode: M, days: D, runs: [] };
(async () => {
  for (const v of VARS) {
    const b = await chromium.launch({ args: ['--js-flags=--max-old-space-size=6144 --expose-gc', '--enable-precise-memory-info'] }), p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
    await p.addInitScript(off => { let x = 1; window.__reseed = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } x = h || 1; }; window.__reseed('boot61'); Math.random = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { }; if (off) window.__DAYTX_OFF = 1; }, v !== 'on');
    await p.goto('file://' + path.resolve(html), { waitUntil: 'load', timeout: 180000 }); await p.waitForTimeout(1200);
    const r = await p.evaluate(async ({ j, D, v }) => { const G = window.__game; window.__reseed('load'); G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); const N = G.state.npb; if (N.mgr && N.mgr.hold) N.mgr.hold = 0;
      const snap = window.__tmEval('bp4TxSnap'), hmSnap = window.__tmEval('hmSnap'); window.gc(); const h0 = performance.memory.usedJSHeapSize; const t0 = performance.now();
      for (let d = 0; d < D; d++) { if (v === 'offSnap') snap(G); else if (v === 'offJson') JSON.stringify(G.state); else if (v === 'offHm') hmSnap(G.state); G.soloNextDay(); G.morningNotes = []; }
      const ms = performance.now() - t0; window.gc(); const h1 = performance.memory.usedJSHeapSize; await new Promise(r => setTimeout(r, 2000)); window.gc(); const h2 = performance.memory.usedJSHeapSize;
      return { h0, h1, h2, ms, day: G.state.day, done: G.state.npb.S.done }; }, { j: J, D, v });
    const row = { v, h0MB: +(r.h0 / 1048576).toFixed(1), h1MB: +(r.h1 / 1048576).toFixed(1), h2MB: +(r.h2 / 1048576).toFixed(1), s: Math.round(r.ms / 1000), done: r.done }; R.runs.push(row); console.log(JSON.stringify(row)); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); await b.close();
  }
  console.log('DONE');
})().catch(e => { console.error('ERR', e.stack); R.err = String(e.stack); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); process.exit(1); });
EOF
node --check $S/harness/s3_heap.js && echo ok; O=$S/out/r101z3; cat > $O/laneB10.sh <<'EOF'
#!/bin/bash
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; O=$S/out/r101z3
echo "==> s3_heap $(date +%T)"; timeout 9000 bash heavy.sh browser node s3_heap.js ../out/dot-npb.O57z3.html ../out/r98/p61/three/s0.browser.json $O/s3_heap.json legacy 30 > $O/s3_heap.log 2>&1; echo "EXIT s3_heap $?"
echo LANEB10_DONE $(date +%T)
EOF
(nohup bash $O/laneB10.sh > $O/laneB10.out 2>&1 &); echo queued