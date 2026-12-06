const { DotHeadless } = require('../headless/headless-api.js'); const fs = require('fs'); const crypto = require('crypto');
const f = __dirname + '/../out/hl/rt2.json', mode = process.argv[2];
const res = H => crypto.createHash('md5').update(JSON.stringify([H._N().S.st, H._N().S.log.map(e => e.s)])).digest('hex');
if (mode === 'make') { const H = new DotHeadless({ seed: 11 }); H.newSeason({ team: 'T', year: 1995, luckyZone: true, games: 130 }); for (let i = 0; i < 6; i++) H._day(); H.exportSave(f); H._day(); console.log('continuous', res(H)); }
if (mode === 'load') { const H = new DotHeadless({ seed: 11 }); H.loadSave(f); H._day(); console.log('fresh-process load', res(H)); }
if (mode === 'load2') { const X = new DotHeadless({ seed: 11 }); X.loadSave(f); X._day(); X._day(); const H = new DotHeadless({ seed: 11 }); H.loadSave(f); H._day(); console.log('second instance in process', res(H)); }
if (mode === 'loadA') { const H = new DotHeadless({ seed: 11 }); H.loadSave(f); const r = H._rngState(), c = H.w.__detGet(); H.G.state = JSON.parse(fs.readFileSync(f, 'utf8')).state; H.G.stack = []; H.API.openNPB(H.G); H.w.__rng.setState(r); H.w.__detSet(c); H._day(); console.log('load twice', res(H)); }
process.exit(0);
