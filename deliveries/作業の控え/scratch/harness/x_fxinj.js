const path = require('path');
const [hdir, save, d0 = '3', pid = 'p387'] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js');
const run = fx => { const H = new DotHeadless({ seed: 7, quiet: true }); H.loadSave(save); H._N().fxr = fx; for (let d = 0; d < +d0; d++) H._day(); const p = H._N().L.players[pid]; let v = p.inj; const log = []; Object.defineProperty(p, 'inj', { configurable: true, enumerable: true, get: () => v, set: x => { if (num(x) > num(v)) log.push([x, String(new Error().stack).split('\n').slice(2, 9).map(s => s.trim().replace(/\(.*[\/\\]/, '(').replace(/^at /, '')).join(' < ')]); v = x; } }); H._day(); return log; };
const num = x => Number(x) || 0;
console.log(JSON.stringify({ A: run(987654321), B: run(123456789) }, null, 1).slice(0, 3000));
process.exit(0);
