// 使い方: node datemap.js <HD> <save> <games>  … 1試合ずつ進め、記録の md・r と日程（rdMD）を並べる
const path = require('path'); const HD = process.argv[2]; const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
const out = s => process.stdout.write(s + '\n');
(async () => {
  const h = new DotHeadless({ seed: 7, quiet: true }); h.loadSave(process.argv[3]);
  const N = () => h._N(); const rd = h.ev('rdMD'), rp = h.ev('roundPairs'); const my = N().mgr ? N().mgr.team : null;
  const myT = h.G.state.npb ? null : null;
  for (let g = 0; g < +process.argv[4]; g++) {
    const S0 = N().S, done0 = S0.done, day0 = h.G.state.day, L0 = S0.log.length;
    const r = { ok: true, v: h.advanceExactGames(1) };
    const S = N().S, e = S.log[S.log.length - 1];
    const cand = []; for (let k = done0 - 1; k <= S.done; k++) { let pr = []; try { pr = rp(S, k); } catch (x) {} for (const [hh, a] of pr || []) if ((hh === e.o || a === e.o) && (hh === (e.h ? hh : a) || 1)) { const d = rd(S, k); cand.push(k + ':' + d.m + '/' + d.d + (hh === e.o || a === e.o ? '' : '')); } }
    out(JSON.stringify({ g, ok: r.ok, done0, done1: S.done, day0, day1: h.G.state.day, logN: S.log.length - L0, md: e.md, r: e.r, o: e.o, h: e.h, s: e.s, date: h._dateOfDay(day0), cand }));
  }
  process.exit(0);
})().catch(e => { out('ERR ' + (e && e.stack || e)); process.exit(1); });
