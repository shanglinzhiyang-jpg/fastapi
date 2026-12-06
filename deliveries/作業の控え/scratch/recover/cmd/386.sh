kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cat > $S/harness/s2_u4diag.js <<'EOF'
// 調べ（読むだけ）：U-4a の「N の中身が進める前と同じ」が不合格になった原因。止まった日の前後で N の上の段の項目ごとにくらべる
const fs = require('fs'), path = require('path'); const { chromium } = require('playwright');
const [file, physF] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ args: ['--js-flags=--max-old-space-size=6144'] }); const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  await p.addInitScript(() => { window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { }; });
  await p.goto('file://' + path.resolve(file), { waitUntil: 'load', timeout: 180000 }); await p.waitForTimeout(1200);
  const o = JSON.parse(fs.readFileSync(physF, 'utf8')); const N0 = (o.state || o).npb; N0.bpMode = 'physics-v9';
  const r = await p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G);
    const N = G.state.npb; const snap = {}; for (const k of Object.keys(N)) snap[k] = JSON.stringify(N[k]); const top0 = {}; for (const k of Object.keys(G.state)) if (k !== 'npb') top0[k] = JSON.stringify(G.state[k]);
    G.soloNextDay(); G.morningNotes = []; const N1 = G.state.npb; const diff = [];
    const keys = new Set([...Object.keys(snap), ...Object.keys(N1)]);
    for (const k of keys) { const a = snap[k], c = k in N1 ? JSON.stringify(N1[k]) : undefined; if (a !== c) diff.push({ k, before: a === undefined ? '(なし)' : a.slice(0, 200), after: c === undefined ? '(なし)' : c.slice(0, 200), lenB: a ? a.length : 0, lenA: c ? c.length : 0 }); }
    const topDiff = []; for (const k of new Set([...Object.keys(top0), ...Object.keys(G.state)])) { if (k === 'npb') continue; const a = top0[k], c = k in G.state ? JSON.stringify(G.state[k]) : undefined; if (a !== c) topDiff.push({ k, before: String(a).slice(0, 120), after: String(c).slice(0, 120) }); }
    return { sameObj: N1 === N, diff, topDiff, hooks: (() => { try { return window.__tmEval('HOOKS').length; } catch (e) { return 'n/a'; } })() }; }, JSON.stringify(o));
  console.log(JSON.stringify(r, null, 1)); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
EOF
cd $S/harness && timeout 600 node s2_u4diag.js ../out/dot-npb.O57x.html ../out/r98/p61/three/s0.browser.json 2>&1 | cut -c1-400 | head -80