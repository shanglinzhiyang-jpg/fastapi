// S1 Z-9（ブラウザ）：試合の画面が先に zoneHot を呼んだとき・呼ばないときで、試合の結果が同じか
// state_hash.js（dot-npb-design）と同じ起動・同じ「1日ごとに種を入れなおす」。pre：
//   none … 呼ばない
//   ui   … 1日目の前に、試合の画面と同じ関数（lvZoneHotOf と同じ zoneHot(id, 選手)）で全選手の値を先に作る
//   old  … 1日目の前に、少し前の能力（pow・con を -3）で全選手の値を先に作る（画面が能力の変わる前に呼んだ場合）
// node s1_z9.js <html> <state.json> <days> <pre>
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { chromium } = (() => { for (const t of ['playwright', process.env.DOTNPB_PLAYWRIGHT, '/opt/node-tools/node_modules/playwright'].filter(Boolean)) { try { return require(t); } catch (e) { } } throw new Error('playwright'); })();
const [file, stateF, dS, pre] = process.argv.slice(2), DAYS = +(dS || 6);
(async () => {
  const b = await chromium.launch({ args: ['--js-flags=--max-old-space-size=6144'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + (e.stack || e.message).slice(0, 400)));
  await p.addInitScript(() => {
    let x = 1; window.__rcnt = 0;
    window.__reseed = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } x = h || 1; };
    window.__reseed('boot61');
    Math.random = () => { window.__rcnt++; x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
    window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { };
  });
  await p.goto('file://' + path.resolve(file), { waitUntil: 'load', timeout: 180000 }); await p.waitForTimeout(1200);
  await p.evaluate(j => { window.__reseed('load'); const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, fs.readFileSync(stateF, 'utf8'));
  await p.waitForTimeout(800);
  const nPre = await p.evaluate(pre => { if (pre === 'none') return 0; const zh = window.__tmEval('zoneHot'), N = window.__game.state.npb; let n = 0;
    for (const [id, pl] of Object.entries(N.L.players)) { if (!pl) continue; const b = pre === 'old' ? Object.assign({}, pl, { pow: Math.max(0, Number(pl.pow) - 3), con: Math.max(0, Number(pl.con) - 3) }) : pl; try { zh(id, b); n++; } catch (e) { } } return n; }, pre);
  const out = [], sim = [];
  for (let d = 0; d < DAYS; d++) {
    sim.push(await p.evaluate(d => { const G = window.__game, N = G.state.npb; if (N && N.mgr && N.mgr.hold) N.mgr.hold = 0; window.__reseed('day' + d); const c0 = window.__rcnt; G.soloNextDay(); G.morningNotes = []; return window.__rcnt - c0; }, d));
    out.push(await p.evaluate(() => { const N = window.__game.state.npb, S = N.S; return JSON.stringify([S.st, S.bs, S.ps, S.done, Object.values(N.L.players).map(p => [p.n, p.con, p.pow, p.ctl, p.team, p.inj, p.tr])]); }));
  }
  const h = crypto.createHash('sha256').update(out.join('|')).digest('hex').slice(0, 16);
  console.log(JSON.stringify({ file: path.basename(file), days: DAYS, pre, nPre, hash: h, simRandPerDay: sim, errors: errs.slice(0, 5) }));
  await b.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
