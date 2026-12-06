// 乱数の呼ばれ方を、ブラウザ版とヘッドレス版で比べて、最初に違うところを探す
const { boot, days } = require('./lib'); const fs = require('fs');
const INSTR = `(()=>{ window.__RL = []; const L = window.__RL; const fr = () => { const s = new Error().stack.split('\\n').slice(3, 7).map(x => (x.match(/at (\\S+)/) || [])[1] || '?').join('<'); return s; };
  const o = baseballRandom, base = o || baseRandom; baseballRandom = () => { const v = base(); if (L.length < 400000) L.push('R:' + fr()); return v; };
  const M = window.Math.random; window.Math.random = function () { const v = M(); if (L.length < 400000) L.push('M:' + fr()); return v; }; return 1; })()`;
(async () => {
  const [html, hdir, st] = process.argv.slice(2), j = fs.readFileSync(st, 'utf8');
  const B = await boot(html, { seed: 7, det: true });
  await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, j);
  await B.p.evaluate(() => window.__TM_DET_RESET()); await B.p.evaluate(s => window.__tmEval(s), INSTR);
  await days(B.p, 1); const LB = await B.p.evaluate(() => window.__RL); await B.b.close();
  const { DotHeadless } = require(hdir + '/headless-api.js'); const H = new DotHeadless({ seed: 7, det: true });
  H.G.state = JSON.parse(j); H.G.stack = []; H.G.morningNotes = []; H.API.openNPB(H.G); H.resetRng(); H.ev(INSTR.replace(/window\.Math/g, 'Math')); H._day(); const LH = H.w.__RL;
  let i = 0; while (i < LB.length && i < LH.length && LB[i] === LH[i]) i++;
  console.log('browser', LB.length, 'headless', LH.length, 'first diff at', i);
  console.log('B:', LB.slice(Math.max(0, i - 3), i + 4).join('\n   '));
  console.log('H:', LH.slice(Math.max(0, i - 3), i + 4).join('\n   '));
  process.exit(0);
})();
