const { DotHeadless } = require('../headless/headless-api.js'); const fs = require('fs'); const crypto = require('crypto');
const src = fs.readFileSync(__dirname + '/../headless/engine.js', 'utf8'); const s0 = src.indexOf('function NPB_factory(E)');
const names = new Set(); const re = /^\s*(?:let|var|const)\s+([A-Za-z_$][A-Za-z0-9_$]*)\s*=\s*([^;\n]{0,40})/gm; let m; while ((m = re.exec(src))) { if (m.index < s0) continue; const v = m[2].trim(); if (m[0].trimStart().startsWith('const') && !/^(\{|\[|new (Map|Set))/.test(v)) continue; names.add(m[1]); }
const isConst = n => new RegExp('^\\s*const\\s+' + n.replace('$', '\\$') + '\\s*=', 'm').test(src.slice(s0));
const H = new DotHeadless({ seed: 11 }); H.newSeason({ team: 'T', year: 1995, luckyZone: true, games: 130 }); for (let i = 0; i < 6; i++) H._day();
const f = __dirname + '/../out/hl/resdiag.json'; H.exportSave(f);
const get = (X, n) => { try { const v = X.ev(n); if (typeof v === 'function' || v instanceof WeakMap) return undefined; if (v instanceof Map) return { __map: [...v.entries()] }; if (v instanceof Set) return { __set: [...v] }; return v; } catch (e) { return undefined; } };
const snapA = {}; for (const n of names) { if (['CUR_N', 'CUR_G', 'CUR_OUT'].includes(n)) continue; const v = get(H, n); if (v === undefined) continue; try { snapA[n] = JSON.stringify(v); } catch (e) { } }
const H2probe = new DotHeadless({ seed: 11 }); H2probe.loadSave(f); const diff = Object.keys(snapA).filter(n => { const v = get(H2probe, n); let j; try { j = JSON.stringify(v); } catch (e) { return false; } return j !== snapA[n]; });
H._act(); H._day(); const target = JSON.stringify([H._N().S.st, H._N().S.log.map(e => e.s)]);
console.log('diff vars', diff.length, diff.join(','));
const trial = list => { const X = new DotHeadless({ seed: 11 }); X.loadSave(f); for (const n of list) { X.w.__cpy = snapA[n]; const conv = 'const v = JSON.parse(window.__cpy); const o = v && v.__map ? new Map(v.__map) : v && v.__set ? new Set(v.__set) : v;'; try { if (isConst(n)) X.ev(`{ ${conv} const t = ${n}; if (t instanceof Map) { t.clear(); for (const [k, w] of o) t.set(k, w); } else if (t instanceof Set) { t.clear(); for (const w of o) t.add(w); } else if (Array.isArray(t)) { t.length = 0; t.push(...o); } else { for (const k of Object.keys(t)) delete t[k]; Object.assign(t, o); } }`); else X.ev(`{ ${conv} ${n} = o; }`); } catch (e) { console.log('copy fail', n, String(e).slice(0, 100)); } } X._act(); X._day(); return JSON.stringify([X._N().S.st, X._N().S.log.map(e => e.s)]) === target; };
console.log('copy all ->', trial(diff));
process.exit(0);
console.log('minimal ->', cand.join(','));
process.exit(0);
