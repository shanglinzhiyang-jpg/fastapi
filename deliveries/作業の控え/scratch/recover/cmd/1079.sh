kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cat > $S/harness/s3_g4diag.js <<'EOF'
// S3：G-4（開幕を待つ日の朝の処理のエラー→やりなおし）の「セーブ全体」と、G-5b（shadow）の「物理の記録（状態の外）」のちがいの場所を調べる（診断だけ。判定はしない）
// node s3_g4diag.js <html> <シーズン中の状態.json> <開幕を待つ日の状態.json> <out.json> [modes=legacy,shadow]
//   すぐ取った写しと、1035 の詳しい記録の一覧の保存が終わるのを待ってから取った写しの両方で、深いパスを出す。
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const { deepPaths, dropMsKeys, dropArcAt, normMark } = require('./s3_lib.js');
const [html, physF, holdF, outF, modesA] = process.argv.slice(2);
const MODES = (modesA || 'legacy,shadow').split(',');
const src = fs.readFileSync(path.join(__dirname, 's3_review_br.js'), 'utf8');
const PAGE = src.slice(src.indexOf('const PAGE = `') + 14, src.indexOf('};`;', src.indexOf('const PAGE = `')) + 2);
const R = {}; const put = () => fs.writeFileSync(outF, JSON.stringify(R, null, 1));
const variant = (j, f) => { const o = JSON.parse(j); const N = (o.state || o).npb; f(N); return JSON.stringify(o.state || o); };
const norm = j => { let st = JSON.parse(j); if (st.npb && st.npb.__hm) st.npb.__hm = dropMsKeys(st.npb.__hm); if (st.npb) st.npb = dropArcAt(st.npb); return st; };
const cmpDeep = (a, b) => ({ state: deepPaths(norm(a.json), norm(b.json), 40), vol: a.vol === b.vol, bpm: deepPaths(normMark(a.bpm ? JSON.parse(a.bpm) : null), normMark(b.bpm ? JSON.parse(b.bpm) : null), 40), k68: a.k68 === b.k68, arcId: [JSON.parse(a.json).npb.ai1035Arc && JSON.parse(a.json).npb.ai1035Arc.id, JSON.parse(b.json).npb.ai1035Arc && JSON.parse(b.json).npb.ai1035Arc.id] });
(async () => {
  const physJ = fs.readFileSync(physF, 'utf8'), holdJ = fs.readFileSync(holdF, 'utf8');
  const b = await chromium.launch({ args: ['--js-flags=--max-old-space-size=6144'] }), p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  await p.addInitScript(() => { let x = 1; window.__rcnt = 0; window.__reseed = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } x = h || 1; }; window.__rget = () => x; window.__reseed('boot61');
    Math.random = () => { window.__rcnt++; x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { }; });
  await p.goto('file://' + path.resolve(html), { waitUntil: 'load', timeout: 180000 }); await p.waitForTimeout(1200); await p.evaluate(PAGE);
  const E = (f, a) => p.evaluate(f, a);
  const ver = await E(() => ({ bp2: window.__tmEval('BP2_VER').model, bp4: window.__tmEval('BP4_VER').model }));
  const waitArc = async () => { const t0 = Date.now(); while (Date.now() - t0 < 8000) { const busy = await E(() => { const A = window.__game.state.npb.ai1035Arc; return !!(A && A.g && A.g.some(e => e && e.st === 'saving')); }); if (!busy) break; await p.waitForTimeout(100); } return Date.now() - t0; };
  for (const M of MODES) {
    const mk = j => variant(j, N => { delete N.bpExtras; if (M === 'legacy') { delete N.bpMode; delete N.bpModeVer; } else { N.bpMode = M; N.bpModeVer = M === 'physics-v1' ? ver.bp4 : ver.bp2; } });
    const HS = mk(holdJ), ST = mk(physJ), out = R[M] = {};
    // G-4 processDay：対照（エラーなしで押す）とエラー→やりなおし
    await E(j => window.__g.open(j, true), HS); await E(() => window.__g.press('g4', 1, false)); const sC = await E(() => window.__g.snap()); const wC = await waitArc(); const sCw = await E(() => window.__g.snap());
    await E(j => window.__g.open(j, true), HS); await E(x => window.__g.inject(x[0], x[1]), ['processDay', 1]); await E(() => window.__g.press('g4', 1, false)); const f = await E(() => window.__g.injEnd());
    await E(() => window.__g.press('g4', 1, false)); const s2 = await E(() => window.__g.snap()); const w2 = await waitArc(); const s2w = await E(() => window.__g.snap());
    out.g4 = { fired: f, immediate: cmpDeep(s2, sC), waited: cmpDeep(s2w, sCw), waitMs: [w2, wC] };
    console.log(M, 'G-4 immediate', JSON.stringify(out.g4.immediate).slice(0, 1500)); console.log(M, 'G-4 waited', JSON.stringify(out.g4.waited).slice(0, 1500)); put();
    // G-5b：1日（対照）と、記事の候補のあとのエラー→やりなおし
    await E(j => window.__g.open(j), ST); await E(() => window.__g.day('g5')); const tC = await E(() => window.__g.snap()); await waitArc(); const tCw = await E(() => window.__g.snap());
    await E(j => window.__g.open(j), ST); await E(() => window.__g.injK68()); await E(() => window.__g.day('g5')); const f5 = await E(() => window.__g.injEnd()); await E(() => window.__g.day('g5')); const t2 = await E(() => window.__g.snap()); await waitArc(); const t2w = await E(() => window.__g.snap());
    out.g5 = { fired: f5, immediate: cmpDeep(t2, tC), waited: cmpDeep(t2w, tCw) };
    console.log(M, 'G-5b immediate', JSON.stringify(out.g5.immediate).slice(0, 1500)); console.log(M, 'G-5b waited', JSON.stringify(out.g5.waited).slice(0, 1500)); put();
  }
  await b.close(); console.log('DONE');
})().catch(e => { console.error('ERR', e.stack); R.err = String(e.stack); put(); process.exit(1); });
EOF
node --check $S/harness/s3_g4diag.js && echo ok; grep -o "hold.browser.json" $S/out/r101z3/laneB6.sh