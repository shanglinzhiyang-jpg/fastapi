// 写真用のセーブを作る：node mkstate.js <headless dir> <seed> <team> <out state.json>
const path = require('path'), fs = require('fs');
const [HD, seed, team, out] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(HD, 'headless-api.js'));
const h = new DotHeadless({ enginePath: path.resolve(HD, 'engine.js'), seed: +seed });
h.newSeason({ team }); h.advanceMonth(); h.advanceMonth();
fs.writeFileSync(out, JSON.stringify(h.G.state)); console.log('written', fs.statSync(out).size, h.G.state && Object.keys(h.G.state)); process.exit(0);
