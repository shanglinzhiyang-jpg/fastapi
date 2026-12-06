const path = require('path'); const [hdir, file, ...lists] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js');
const H = new DotHeadless({ seed: 7, quiet: true }); H.loadSave(file);
const N = H._N(); const st = H.ev('hlOffState')(N);
console.log(JSON.stringify({ ...st, calendar: undefined }, null, 0).slice(0, 4000));
for (const w of lists) { const r = H.ev('hlOffList')(N, w, { limit: 5 }); console.log(w, JSON.stringify(r).slice(0, 1500)); }
process.exit(0);
