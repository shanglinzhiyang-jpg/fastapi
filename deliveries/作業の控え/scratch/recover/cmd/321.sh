kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cat > $S/harness/s2_probe.js <<'EOF'
// 調べ：ブラウザでセーブ（G.state）を開いたとき、物理の包みが入るか（読むだけ）
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const [file, stateF] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  await p.addInitScript(() => { window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { }; });
  await p.goto('file://' + path.resolve(file), { waitUntil: 'load', timeout: 180000 }); await p.waitForTimeout(1200);
  const before = await p.evaluate(() => ({ inst: window.__bp2.installed() }));
  await p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, fs.readFileSync(stateF, 'utf8'));
  await p.waitForTimeout(800);
  const after = await p.evaluate(() => { const N = window.__game.state.npb; return { mode: N.bpMode, ver: N.bpModeVer, inst: window.__bp2.installed(), modeOf: window.__bp2.modeOf(N), txOn: window.__bp4tx.info().on }; });
  console.log(JSON.stringify({ before, after })); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
EOF
cd $S/harness && timeout 600 node s2_probe.js ../out/dot-npb.O57w.html ../out/r98/p61/three/s0.browser.json