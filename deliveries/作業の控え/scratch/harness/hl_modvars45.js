const { DotHeadless } = require('../headless45/headless-api.js'); const fs = require('fs'); const crypto = require('crypto');
const src = fs.readFileSync(__dirname + '/../headless45/engine.js', 'utf8'); const s0 = src.indexOf('function NPB_factory(E)');
const names = new Set(); const re = /^\s*(?:let|var|const)\s+([A-Za-z_$][A-Za-z0-9_$]*)\s*=\s*([^;\n]{0,40})/gm; let m; while ((m = re.exec(src))) { if (m.index < s0) continue; const v = m[2].trim(); if (m[0].trimStart().startsWith('const') && !/^(\{|\[|new (Map|Set|WeakMap))/.test(v)) continue; names.add(m[1]); }
const H = new DotHeadless({ seed: 11 }); H.newSeason({ team: 'T', year: 1995, luckyZone: true, games: 130 }); for (let i = 0; i < 6; i++) H._day();
const f = __dirname + '/../out/hl/resdiag.json'; H.exportSave(f); const H2 = new DotHeadless({ seed: 11 }); H2.loadSave(f);
const dump = X => { const o = {}; for (const n of names) { try { const v = X.ev(n); let j; if (v instanceof Map) j = JSON.stringify([...v.entries()]); else if (v instanceof Set) j = JSON.stringify([...v]); else if (v instanceof WeakMap) j = 'weakmap'; else if (typeof v === 'function') continue; else j = JSON.stringify(v); o[n] = j === undefined ? 'undef' : j.length > 200 ? crypto.createHash('md5').update(j).digest('hex') + ':' + j.length : j; } catch (e) { } } return o; };
const a = dump(H), b = dump(H2); const diff = Object.keys(a).filter(k => a[k] !== b[k]);
console.log('vars', names.size, 'compared', Object.keys(a).length); for (const k of diff) console.log(k, String(a[k]).slice(0, 150), ' | ', String(b[k]).slice(0, 150));
process.exit(0);
