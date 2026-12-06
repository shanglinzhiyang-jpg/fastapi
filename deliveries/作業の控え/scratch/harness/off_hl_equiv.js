// ヘッドレス版とブラウザ版（通常の画面）の一致：同じセーブ・同じ乱数・同じ采配で、N日進めた結果がまったく同じか
// node off_hl_equiv.js <html> <headlessDir> <state.json> <days> <out.json> [seed]
const { boot, days } = require('./lib'); const fs = require('fs'); const crypto = require('crypto');
const SNAP = `(()=>{ const N=window.__game.state.npb, S=N.S; const h=o=>JSON.stringify(o); return { day: window.__game.state.day, done:S.done, st:h(S.st), bs:h(S.bs), ps:h(S.ps), log:h((S.log||[]).map(e=>[e.r,e.s,e.ls,e.w,e.l,e.sv])), hrp:h((N.hrp&&N.hrp.y)||{}), apa:h(S.apa||{}), rng: window.Math.random.getState ? window.Math.random.getState() : null }; })()`;
const hash = s => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16);
(async () => {
  const [html, hdir, st, nd, out, seedA] = process.argv.slice(2); const seed = seedA ? +seedA : 7, n = +nd, j = fs.readFileSync(st, 'utf8');
  // ブラウザ版（決まった結果のモード）
  const B = await boot(html, { seed, det: true });
  await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, j);
  await B.p.evaluate(() => window.__TM_DET_RESET());
  const tb = Date.now(); await days(B.p, n); const msB = Date.now() - tb;
  const b = await B.p.evaluate(s => eval(s), SNAP); await B.b.close();
  // ヘッドレス版
  const { DotHeadless } = require(hdir + '/headless-api.js');
  const H = new DotHeadless({ seed, det: true }); H.G.state = JSON.parse(j); H.G.stack = []; H.G.morningNotes = []; H.API.openNPB(H.G); H.resetRng();
  const th = Date.now(); for (let i = 0; i < n; i++) H._day(); const msH = Date.now() - th;
  const N = H._N(), S = N.S, hh = o => JSON.stringify(o); const h = { day: H.G.state.day, done: S.done, st: hh(S.st), bs: hh(S.bs), ps: hh(S.ps), log: hh((S.log || []).map(e => [e.r, e.s, e.ls, e.w, e.l, e.sv])), hrp: hh((N.hrp && N.hrp.y) || {}), apa: hh(S.apa || {}) };
  const keys = ['day', 'done', 'st', 'bs', 'ps', 'log', 'hrp', 'apa'], diff = keys.filter(k => String(b[k]) !== String(h[k]));
  const R = { days: n, seed, msBrowser: msB, msHeadless: msH, same: diff.length === 0, diff, browser: Object.fromEntries(keys.map(k => [k, k === 'day' || k === 'done' ? b[k] : hash(b[k])])), headless: Object.fromEntries(keys.map(k => [k, k === 'day' || k === 'done' ? h[k] : hash(h[k])])), headlessErrors: H.errors.slice(0, 5), browserErrors: B.errs.slice(0, 3) };
  if (diff.includes('log')) { const L1 = JSON.parse(b.log), L2 = JSON.parse(h.log); const i = L1.findIndex((x, k) => JSON.stringify(x) !== JSON.stringify(L2[k])); R.firstLogDiff = { i, browser: L1[i], headless: L2[i] }; }
  console.log(JSON.stringify(R)); fs.writeFileSync(out, JSON.stringify(R, null, 1)); process.exit(0);
})();
