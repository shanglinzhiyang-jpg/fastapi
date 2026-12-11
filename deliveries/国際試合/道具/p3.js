const path = require('path'); const [HD] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(HD, 'headless-api.js'));
const h = new DotHeadless({ enginePath: path.resolve(HD, 'engine.js'), seed: 7 });
const v = h.API.kmVersions(); const sets = v.map(x => new Set(x.versions.map(z => z.y)));
const all = [...sets[0]].filter(y => sets.every(s => s.has(y))).sort();
console.log('teams', v.length, 'common years', all.join(','));
process.exit(0);
