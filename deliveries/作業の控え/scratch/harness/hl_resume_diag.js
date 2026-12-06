const { DotHeadless } = require('../headless/headless-api.js'); const fs = require('fs');
const diffKeys = (a, b, p = '', out = []) => { if (out.length > 40) return out; if (JSON.stringify(a) === JSON.stringify(b)) return out; if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a)) { for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) diffKeys(a[k], b[k], p + '.' + k, out); } else if (Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.length < 60) { for (let i = 0; i < a.length; i++) diffKeys(a[i], b[i], p + '[' + i + ']', out); } else out.push([p, JSON.stringify(a === undefined ? 'UNDEF' : a).slice(0, 120), JSON.stringify(b === undefined ? 'UNDEF' : b).slice(0, 120)]); return out; };
const H = new DotHeadless({ seed: 11 }); H.newSeason({ team: 'T', year: 1995, luckyZone: true, games: 130 }); for (let i = 0; i < 6; i++) H._day();
const f = __dirname + '/../out/hl/resdiag.json'; H.exportSave(f); const sA = JSON.parse(JSON.stringify(H.G.state)), rA = H._rngState(), cA = H.w.__detGet();
const H2 = new DotHeadless({ seed: 11 }); H2.loadSave(f); const sB = JSON.parse(JSON.stringify(H2.G.state)), rB = H2._rngState(), cB = H2.w.__detGet();
console.log('after load: rng', rA === rB, 'clock', cA, cB); console.log('state diffs after load:', JSON.stringify(diffKeys(sA, sB).slice(0, 20)));
H._act(); H._day(); H2._act(); H2._day();
const a = H.G.state, b = H2.G.state; console.log('rng after 1 day', H._rngState() === H2._rngState()); console.log('diffs after 1 day:', JSON.stringify(diffKeys(a, b).slice(0, 25)));
process.exit(0);
