// 区切り4・5：チームの設定・育成の設定（重点育成・二軍の方針など）が入ったセーブで、
// ブラウザ版（通常の画面）とヘッドレス版の試合がまったく同じか。設定はセーブ（N.mgr.hlT）に入っていて、どちらも同じエンジンのつなぎ口で使われる。
// node off_addev_eq.js <html> <headlessDir> <save.json（設定ずみ）> <out.json> [days] [seed]
const { boot, days } = require('./lib'); const fs = require('fs'), crypto = require('crypto');
const hash = s => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16);
const SNAP = N => ({ ratings: JSON.stringify(Object.keys(N.L.players).sort().map(id => { const p = N.L.players[id]; return [id, p.con, p.pow, p.eye, p.spd, p.fld, p.arm, p.ctl, p.brk, p.sta, p.vel]; })), hlD: JSON.stringify(N.mgr.hlD || null), farm: JSON.stringify(N.S.farm || null), st: JSON.stringify(N.S.st), bs: JSON.stringify(N.S.bs), ps: JSON.stringify(N.S.ps), log: JSON.stringify((N.S.log || []).map(e => [e.r, e.s, e.ls, e.w, e.l, e.sv, e.bx && e.bx.p])), pen: JSON.stringify(N.S.tm && N.S.tm.pen), hlT: JSON.stringify(N.mgr.hlT || null) });
(async () => {
  const [html, hdir, save, out, ndA, seedA] = process.argv.slice(2); const n = +(ndA || 6), seed = seedA ? +seedA : 7; const raw = JSON.parse(fs.readFileSync(save, 'utf8')); const j = JSON.stringify(raw.state || raw);
  const B = await boot(html, { seed, det: true });
  await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, j);
  await B.p.evaluate(() => window.__TM_DET_RESET());
  await days(B.p, n);
  const b = await B.p.evaluate(src => (new Function('N', 'return (' + src + ')(N)'))(window.__game.state.npb), SNAP.toString()); const errsB = B.errs.slice(0, 3); await B.b.close();
  const { DotHeadless } = require(hdir + '/headless-api.js');
  const H = new DotHeadless({ seed, det: true }); H.G.state = JSON.parse(j); H.G.stack = []; H.G.morningNotes = []; H.API.openNPB(H.G); H.resetRng();
  for (let i = 0; i < n; i++) H._day();
  const h = SNAP(H._N()); const keys = Object.keys(h), diff = keys.filter(k => String(b[k]) !== String(h[k]));
  const R = { same: diff.length === 0, diff, days: n, settings: JSON.parse(h.hlT), browser: Object.fromEntries(keys.map(k => [k, hash(b[k])])), headless: Object.fromEntries(keys.map(k => [k, hash(h[k])])), browserErrors: errsB, headlessErrors: H.errors.slice(0, 5) };
  console.log(JSON.stringify(R)); fs.writeFileSync(out, JSON.stringify(R, null, 1)); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
