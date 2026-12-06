const path = require('path');
const [hdir, save] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js');
const mk = () => new DotHeadless({ seed: 7, quiet: true });
const A = mk(); A.loadSave(save); A._day(); const tmp = path.join(path.dirname(path.resolve(save)), 'sai_mid.json'); A.exportSave(tmp);
const B = mk(); B.loadSave(tmp);
const j = H => H.ev(`JSON.stringify(SAI.cur, (k, v) => typeof v === 'function' ? 'fn:' + k : v)`);
const a = j(A), b = j(B); console.log('same', a === b, a && a.length, b && b.length);
if (a !== b) { const oa = JSON.parse(a || 'null') || {}, ob = JSON.parse(b || 'null') || {}; for (const k of new Set([...Object.keys(oa), ...Object.keys(ob)])) if (JSON.stringify(oa[k]) !== JSON.stringify(ob[k])) console.log(k, '|A', JSON.stringify(oa[k]).slice(0, 150), '|B', JSON.stringify(ob[k]).slice(0, 150)); }
process.exit(0);
