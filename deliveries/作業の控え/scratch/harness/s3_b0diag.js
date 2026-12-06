// S3：s3_browser の B-0（試験の前提：同じページでセーブを開きなおして同じ乱数で1日進めると、2回とも同じ）が成り立たない原因を調べる（診断だけ。判定はしない）
// node s3_b0diag.js <html...> -- <physics-v1 の状態.json> <out.json>
//   各 html で legacy の土台のセーブを2回（同じページで開きなおし）1日進め、ちがう所を深いパスで全部出す。
//   (a) すぐ取る（s3_browser と同じ）　(b) 1035 の詳しい記録の一覧（ai1035Arc.g[].st）の保存が終わるのを待ってから取る（最大 8 秒）
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const { deepPaths } = require('./s3_lib.js');
const ix = process.argv.indexOf('--'), htmls = process.argv.slice(2, ix), [physF, outF] = process.argv.slice(ix + 1);
const src = fs.readFileSync(path.join(__dirname, 's3_browser.js'), 'utf8'), PAGE = src.slice(src.indexOf('const PAGE = `') + 14, src.indexOf('};`;', src.indexOf('const PAGE = `')) + 2);
const physJ = fs.readFileSync(physF, 'utf8'), o = JSON.parse(physJ), N0 = (o.state || o).npb; delete N0.bpMode; delete N0.bpModeVer; delete N0.bpExtras; const LEG = JSON.stringify(o.state || o);
const R = {};
(async () => {
  for (const html of htmls) {
    const b = await chromium.launch({ args: ['--js-flags=--max-old-space-size=6144'] }), p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage();
    await p.addInitScript(() => { let x = 1; window.__rcnt = 0; window.__rthrow = 0; window.__reseed = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } x = h || 1; }; window.__rget = () => x; window.__rset = v => { x = (v >>> 0) || 1; }; window.__reseed('boot61');
      Math.random = () => { window.__rcnt++; x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { }; });
    await p.goto('file://' + path.resolve(html), { waitUntil: 'load', timeout: 180000 }); await p.waitForTimeout(1200); await p.evaluate(PAGE);
    const one = async (wait) => { await p.evaluate(j => window.__s3.open(j), LEG); const r = await p.evaluate(() => window.__s3.day('b1', 0));
      let waited = 0, arc0 = await p.evaluate(() => { const A = window.__game.state.npb.ai1035Arc; return A && A.g ? A.g.map(e => [e.k, e.st]) : null; });
      if (wait) { const t0 = Date.now(); while (Date.now() - t0 < 8000) { const busy = await p.evaluate(() => { const A = window.__game.state.npb.ai1035Arc; return !!(A && A.g && A.g.some(e => e && e.st === 'saving')); }); if (!busy) break; await p.waitForTimeout(100); } waited = Date.now() - t0; }
      const s = await p.evaluate(() => window.__s3.snap()); const arc1 = await p.evaluate(() => { const A = window.__game.state.npb.ai1035Arc; return A && A.g ? A.g.map(e => [e.k, e.st]) : null; });
      return { r: { draws: r.draws, rng: r.rngEnd }, s, arc0, arc1, waited }; };
    const out = R[path.basename(html)] = {};
    for (const [tag, wait] of [['a_immediate', false], ['b_waitArc', true]]) {
      const x = await one(wait), y = await one(wait), A = JSON.parse(x.s.json), B = JSON.parse(y.s.json);
      const all = deepPaths(A, B, 80), hm = deepPaths(A.npb && A.npb.__hm, B.npb && B.npb.__hm, 40), vol = x.s.vol === y.s.vol;
      out[tag] = { draws: [x.r.draws, y.r.draws], rng: [x.r.rng, y.r.rng], waited: [x.waited, y.waited], arcBefore: [x.arc0, y.arc0], arcAfter: [x.arc1, y.arc1], deep: all, hmDeep: hm, volSame: vol };
      console.log(path.basename(html), tag, 'draws', x.r.draws, y.r.draws, 'deep', all.length, JSON.stringify(all.slice(0, 12)), 'hm', JSON.stringify(hm.slice(0, 10)), 'arc', JSON.stringify([x.arc1, y.arc1]));
      fs.writeFileSync(outF, JSON.stringify(R, null, 1));
    }
    await b.close();
  }
  console.log('DONE');
})().catch(e => { console.error('ERR', e.stack); fs.writeFileSync(outF, JSON.stringify({ ...R, err: String(e.stack) }, null, 1)); process.exit(1); });
