const path = require('path');
const [hdir, save] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js');
const mk = () => new DotHeadless({ seed: 7, quiet: true });
const A = mk(); A.loadSave(save); A._day(); const tmp = path.join(path.dirname(path.resolve(save)), 'sai2_mid.json'); A.exportSave(tmp);
const B = mk(); B.loadSave(tmp);
const keys = H => H.ev(`Object.keys(SAI).filter(k => typeof SAI[k] !== 'function').map(k => [k, JSON.stringify(SAI[k], (kk, v) => typeof v === 'function' ? 'fn' : v).length])`);
console.log('A', JSON.stringify(keys(A))); console.log('B', JSON.stringify(keys(B)));
process.exit(0);
