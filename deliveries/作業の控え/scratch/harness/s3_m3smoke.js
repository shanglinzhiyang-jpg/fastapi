// S3 測り方の直し（M1・M2・M3）の小さな確かめ（判定の前に、直した測り方が動くかを見るだけ。合否は s3_browser.js で出す）
// node s3_m3smoke.js <html> <physics-v1 の状態.json> <out.json> [modes=legacy,shadow,physics-v1]
//   各モードで：(a) ページを読みなおして開く → 1日 → 写す、を2回（s3_browser 版4 の B-0 と同じ）
//               (b) 同じページで開きなおして2回（B-0s と同じ。参考）
//   PAGE は s3_browser.js から読む。比べ方も s3_browser.js 版4 と同じ（s3_lib の dropMs・inflight、保存が終わらない一覧）
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const { items, sameItems, h, normMark, deepPaths, dropMsKeys, dropArcAt, dropWall } = require('./s3_lib.js');
const [html, physF, outF, modesA] = process.argv.slice(2);
const MODES = (modesA || 'legacy,shadow,physics-v1').split(',');
const src = fs.readFileSync(path.join(__dirname, 's3_browser.js'), 'utf8'), PAGE = src.slice(src.indexOf('const PAGE = `') + 14, src.indexOf('};`;', src.indexOf('const PAGE = `')) + 2);
const hb = s => h(normMark(s ? JSON.parse(s) : null));
const IT = s => items(JSON.parse(s.json), { dropMs: true, inflight: s.sync ? s.fl : null });
const NJ = j => { const st = JSON.parse(j); if (st.npb) { if (st.npb.__hm) st.npb.__hm = dropMsKeys(st.npb.__hm); st.npb = dropWall(dropArcAt(st.npb)); } return st; };
const LEFT = s => (s && !s.sync && s.left) ? s.left : 0;
const cmp = (a, b) => { const d = sameItems(IT(a), IT(b)); if (h(a.vol) !== h(b.vol)) d.push('エンジンの一時記憶'); if (hb(a.bpm) !== hb(b.bpm)) d.push('物理の記録（状態の外）'); if (LEFT(a) || LEFT(b)) d.push('1035の記録の保存が終わらない'); return d; };
const variant = (j, f) => { const o = JSON.parse(j); const N = (o.state || o).npb; f(N); return JSON.stringify(o.state || o); };
const R = { html: path.basename(html), runs: {} };
const put = () => fs.writeFileSync(outF, JSON.stringify(R, null, 1));
(async () => {
  const b = await chromium.launch({ args: ['--js-flags=--max-old-space-size=6144'] }), p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(); const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + (e.stack || e.message).slice(0, 200)));
  await p.addInitScript(() => { let x = 1; window.__rcnt = 0; window.__rthrow = 0; window.__reseed = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } x = h || 1; }; window.__rget = () => x; window.__rset = v => { x = (v >>> 0) || 1; }; window.__reseed('boot61');
    Math.random = () => { window.__rcnt++; x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { }; });
  await p.goto('file://' + path.resolve(html), { waitUntil: 'load', timeout: 180000 }); await p.waitForTimeout(1200); await p.evaluate(PAGE);
  const ver = await p.evaluate(() => ({ bp2: window.__tmEval('BP2_VER').model, bp4: window.__tmEval('BP4_VER').model }));
  const physJ = fs.readFileSync(physF, 'utf8');
  const OPEN = async j => { const t0 = Date.now(); await p.reload({ waitUntil: 'load', timeout: 180000 }); await p.waitForTimeout(1200); await p.evaluate(PAGE); await p.evaluate(() => window.__s3.arm()); await p.evaluate(x => window.__s3.open(x), j); return Date.now() - t0; };
  await p.evaluate(() => window.__s3.arm());
  for (const M of MODES) {
    const ST = variant(physJ, N => { delete N.bpExtras; if (M === 'legacy') { delete N.bpMode; delete N.bpModeVer; } else { N.bpMode = M; N.bpModeVer = M === 'physics-v1' ? ver.bp4 : ver.bp2; } });
    const one = async (reload) => { const ms = reload ? await OPEN(ST) : (await p.evaluate(x => window.__s3.open(x), ST), 0); const s0 = await p.evaluate(() => window.__s3.snap()); const r = await p.evaluate(() => window.__s3.day('b1', 0)); const s1 = await p.evaluate(() => window.__s3.snap()); return { ms, s0, s1, r }; };
    const a1 = await one(true), a2 = await one(true), c1 = await one(true), c2 = await one(false);
    const out = R.runs[M] = {
      reloadMs: [a1.ms, a2.ms], draws: [a1.r.draws, a2.r.draws], rng: [a1.s1.rng === a2.s1.rng], left: [a1.s1.left, a2.s1.left], waited: [a1.s1.waited, a2.s1.waited],
      b0: { diff: cmp(a1.s1, a2.s1), deep: deepPaths(NJ(a1.s1.json), NJ(a2.s1.json), 20), bpmDeep: deepPaths(normMark(JSON.parse(a1.s1.bpm)), normMark(JSON.parse(a2.s1.bpm)), 6) },
      b0s: { diff: cmp(c1.s1, c2.s1), deep: deepPaths(NJ(c1.s1.json), NJ(c2.s1.json), 20), bpmDeep: deepPaths(normMark(JSON.parse(c1.s1.bpm)), normMark(JSON.parse(c2.s1.bpm)), 6), draws: [c1.r.draws, c2.r.draws], rng: c1.s1.rng === c2.s1.rng },
      s0same: cmp(a1.s0, a2.s0),
    };
    console.log(M, 'B-0', JSON.stringify(out.b0.diff), 'draws', out.draws, 'rng', out.rng, 'left', out.left, 'waited', out.waited, 'reloadMs', out.reloadMs, '| B-0s', JSON.stringify(out.b0s.diff), JSON.stringify(out.b0s.deep.slice(0, 4)));
    put();
  }
  R.errs = errs.slice(0, 5); put(); await b.close(); console.log('DONE');
})().catch(e => { console.error('ERR', e.stack); R.err = String(e.stack); put(); process.exit(1); });
