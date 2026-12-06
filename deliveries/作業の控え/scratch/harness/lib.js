// DOT-NPB test harness: boots a built HTML in headless Chromium and drives the real game flow.
const { chromium } = require('playwright');
const path = require('path');
async function boot(file, opt = {}) {
  const b = await chromium.launch({ args: ['--js-flags=--max-old-space-size=6144'] });
  const ctx = await b.newContext({ viewport: { width: 960, height: 540 } });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + (e.stack || e.message).slice(0, 600)));
  p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 400)); });
  if (opt.det) await p.addInitScript(() => { window.__TM_DET = 1; });
  if (opt.seed != null) await p.addInitScript(s => { window.__TM_SEED = s; let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } let x = h || 1; Math.random = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; let t = 0; window.__TM_DET_RESET = () => { x = h || 1; t = 0; }; if (window.__TM_DET) { window.requestAnimationFrame = () => 0; const t0 = 1795000000000; performance.now = () => (t += 0.01); const RD = Date; class FD extends RD { constructor(...a) { if (a.length) super(...a); else super(t0 + Math.floor(t)); } static now() { return t0 + Math.floor(t); } } window.Date = FD; } }, opt.seed);
  await p.addInitScript(() => { window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { }; });
  await p.goto('file://' + path.resolve(file), { waitUntil: 'load', timeout: 180000 });
  await p.waitForTimeout(1200);
  return { b, ctx, p, errs, ev: (src) => p.evaluate(s => { const r = window.__tmEval(s); return r === undefined ? null : JSON.parse(JSON.stringify(r)); }, src) };
}
// Same fields as the host's newState() for manager mode (solo shell, line ~116718)
async function newMgrGame(p, o) {
  return p.evaluate(o => {
    const st = { v: 1, solo: 1, name: '検証 監督', day: 1, clock: { min: 420 }, money: 1000000, fame: 0, fans: 0, stamina: 100, maxStamina: 100, life: { stress: 15, hunger: 70 },
      profile: { familyName: '検証', givenName: '監督', age: 45, gender: 'm' }, look: { hair: 'short', hairColor: 'black', skin: 'fair' }, flags: {}, route: 'mgr', evInit: o.ev || 'off', mode: 'mgr', realRoster: true, mgrTeam: o.team };
    const sp = {}; for (const [t, y] of Object.entries(o.league || {})) if (+y && +y !== 2004) sp[t] = +y; if (Object.keys(sp).length) st.special = sp;
    if (st.special) { const all = ['G', 'T', 'D', 'YB', 'C', 'S', 'H', 'L', 'F', 'M', 'Bu', 'BW'].map(t => +st.special[t] || 2004); if (all.every(y => y === all[0]) && all[0] !== 2004) { if (all[0] < 2004) { st.yOff = all[0] - 2004; st.day = 1; } else st.day = (all[0] - 2004) * 120 + 1; st.lgYear = all[0]; } }
    const G = window.__game; G.state = st; G.stack = []; G.morningNotes = [];
    window.__tmEval('openNPB')(G); // pushes the NPB scene (does not resolve until the scene closes)
    return true;
  }, o);
}
async function days(p, n) {
  return p.evaluate(n => { const G = window.__game; for (let i = 0; i < n; i++) { const N = G.state.npb; if (N && N.mgr && N.mgr.hold) N.mgr.hold = 0; G.soloNextDay(); G.morningNotes = []; } return G.state.day; }, n);
}
module.exports = { boot, newMgrGame, days };
