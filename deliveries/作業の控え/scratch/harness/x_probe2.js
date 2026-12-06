const path = require('path'); const { DotHeadless } = require(path.resolve(process.argv[2]) + '/headless-api.js');
(async () => {
  const H = new DotHeadless({ seed: 11, quiet: true }); await H.run({ command: 'loadSave', args: { path: process.argv[3] } });
  const o = H.ev('simGameBody'), oa = H.ev('ensureAb'); let ob = null; try { ob = H.ev('buildMatchup'); } catch (e) { } let inG = 0; const per = [];
  H.w.__g = function* (...a) { const rec = { y: 0, ab: 0, bm: 0 }; per.push(rec); const it = o.apply(this, a); let x; inG = rec; try { x = it.next(); } finally { inG = 0; } while (!x.done) { rec.y++; const v = yield x.value; inG = rec; try { x = it.next(v); } finally { inG = 0; } } return x.value; };
  H.w.__a = function () { if (inG) inG.ab++; return oa.apply(this, arguments); };
  H.w.__b = function () { if (inG) inG.bm++; return ob.apply(this, arguments); };
  H.ev('simGameBody = window.__g'); H.ev('ensureAb = window.__a'); 
  H._day(); console.log(JSON.stringify(per)); process.exit(0);
})();
