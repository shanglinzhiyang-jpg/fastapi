const path = require('path');
const [hdir, save, d0 = '2'] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js');
const mk = () => new DotHeadless({ seed: 7, quiet: true });
const A = mk(); A.loadSave(save); for (let i = 0; i < +d0; i++) A._day();
const tmp = path.join(path.dirname(path.resolve(save)), 'memtp_mid.json'); A.exportSave(tmp);
const B = mk(); B.loadSave(tmp);
console.log('A', JSON.stringify(A.ev('KM_TPACE')).slice(0, 400)); console.log('B', JSON.stringify(B.ev('KM_TPACE')).slice(0, 400));
process.exit(0);
