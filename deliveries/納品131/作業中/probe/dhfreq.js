// ダブルヘッダーありのセーブで、エンジンの 1 歩（_stepGame）に自分の試合が 2 つ以上進む回数を、種を変えて数える。使い方: node dhfreq.js <HD> <save> <games> <seed,...>
const path = require('path'); const [HD, SAVE, NG, SEEDS] = process.argv.slice(2); const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
(async () => { const out = [];
  for (const sd of SEEDS.split(',').map(Number)) { const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave(SAVE); h._trialApplySeed(sd); const P = h; let multi = [], steps = 0;
    const g00 = h._myGames(h._N()); while (h._myGames(h._N()) - g00 < +NG && steps < 400) { const N0 = h._N(), g0 = h._myGames(N0), d0 = h._date(); let pend = null; try { pend = h.ev('kmPending')(h.G, N0); } catch (e) { } const k = h._stepGame(); steps++; const g1 = h._myGames(h._N()); if (g1 - g0 >= 2) multi.push({ d0, k, pend, n: g1 - g0, at: g0 - g00 + 1 }); }
    out.push({ seed: sd, steps, multi }); console.log(JSON.stringify(out[out.length - 1])); }
  process.exit(0); })().catch(e => { console.log('ERR', e && e.stack || e); process.exit(1); });
