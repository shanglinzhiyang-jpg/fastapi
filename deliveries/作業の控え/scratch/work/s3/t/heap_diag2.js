// 診断2（E-2）：包みなしで数日進めたあと、1日の写し（bp4TxSnap）の部品を1つずつ1回呼んで、gc のあとのヒープがどれで増えて残るかを見る
// node heap_diag2.js <html> <physics-v1 の状態.json> <mode> <out.json> [days=5]
const fs = require('fs'), path = require('path'); const { chromium } = require('playwright');
const [html, physF, MODE, outF, dA] = process.argv.slice(2); const D = +(dA || 5);
(async () => {
  const o = JSON.parse(fs.readFileSync(physF, 'utf8')), st = o.state || o, N0 = st.npb; delete N0.bpExtras;
  if (MODE === 'shadow') { N0.bpMode = 'shadow'; N0.bpModeVer = 'bp-1.0-p2'; } else if (MODE === 'legacy') { delete N0.bpMode; delete N0.bpModeVer; }
  const b = await chromium.launch({ args: ['--js-flags=--max-old-space-size=6144 --expose-gc', '--enable-precise-memory-info'] });
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  await p.addInitScript(() => { let x = 1; Math.random = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { }; window.__DAYTX_OFF = 1; });
  await p.goto('file://' + path.resolve(html), { waitUntil: 'load', timeout: 180000 }); await p.waitForTimeout(1200);
  const cdp = await p.context().newCDPSession(p);
  const heap = async () => { await p.waitForTimeout(200); for (let i = 0; i < 3; i++) await cdp.send('HeapProfiler.collectGarbage'); const u = await cdp.send('Runtime.getHeapUsage'); return Math.round(u.usedSize / 1048576 * 10) / 10; };
  await p.evaluate(({ j, D }) => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); const N = G.state.npb; if (N.mgr && N.mgr.hold) N.mgr.hold = 0; for (let d = 0; d < D; d++) { G.soloNextDay(); G.morningNotes = []; } }, { j: JSON.stringify(st), D });
  const R = { mode: MODE, days: D, steps: [] }; const put = () => fs.writeFileSync(outF, JSON.stringify(R, null, 1));
  const step = async (nm, code) => { const v = await p.evaluate(c => { const ev = window.__tmEval, G = window.__game, st = G.state; let n = null; try { n = (new Function('ev', 'G', 'st', c))(ev, G, st); } catch (e) { n = 'ERR ' + e.message; } return n; }, code); const hp = await heap(); R.steps.push({ step: nm, ret: v, heap: hp }); console.log(nm, JSON.stringify(v), hp); put(); };
  await step('はじめ（包みなしで ' + D + ' 日）', 'return JSON.stringify(st).length');
  await step('もう一度（変化なしの確認）', 'return 0');
  await step('JSON.stringify(状態) だけ', 'return JSON.stringify(st).length');
  await step('svBefore→stringify→svAfter（セーブと同じ中身）', 'const sb = ev("svBefore"), sa = ev("svAfter"); let n; try { sb(st); n = JSON.stringify(st).length; } finally { sa(st); } return n');
  await step('svBefore→svAfter をもう一度', 'const sb = ev("svBefore"), sa = ev("svAfter"); let n; try { sb(st); n = JSON.stringify(st).length; } finally { sa(st); } return n');
  await step('hmVolatile()', 'const v = ev("hmVolatile")(); return Object.keys(v).length');
  await step('BP2.mark()', 'const m = ev("BP2").mark(); return JSON.stringify(m).length');
  await step('bp4TxSnap(G)', 'const s = ev("bp4TxSnap")(G); return s.json.length');
  await step('bp4TxSnap(G) ×3', 'let n = 0; for (let i = 0; i < 3; i++) n = ev("bp4TxSnap")(G).json.length; return n');
  await step('1日（包みなし）', 'window.__DAYTX_OFF = 1; G.soloNextDay(); G.morningNotes = []; return G.state.day');
  await step('1日（包みあり）', 'window.__DAYTX_OFF = 0; G.soloNextDay(); G.morningNotes = []; return G.state.day');
  await step('1日（包みあり）もう一度', 'window.__DAYTX_OFF = 0; G.soloNextDay(); G.morningNotes = []; return G.state.day');
  await b.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
