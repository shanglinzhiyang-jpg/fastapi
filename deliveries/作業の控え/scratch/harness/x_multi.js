const path = require('path'); const [hd, file, fb, nd = '20'] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js'); const H = new DotHeadless({ seed: 7, quiet: true }); H.loadSave(file);
H.w.__fb = fb;
H.ev(`(()=>{ window.__ML = []; const p0 = hlPullHook; hlPullHook = function (ctx, F, Bt, inn, mid, cur, isSt, L, lead, pull, p) { const x = p0.apply(this, arguments); try { if (cur === window.__fb) window.__ML.push([inn, mid ? 1 : 0, p ? p.outs : null, pull, x, F.pc]); } catch (e) {} return x; };
  })()`);
for (let i = 0; i < +nd; i++) H._day();
const L = H.ev('window.__ML'); require('fs').writeSync(1, JSON.stringify(L.filter(r => r[2] >= 1 && !r[1])) + '\n'); process.exit(0);
