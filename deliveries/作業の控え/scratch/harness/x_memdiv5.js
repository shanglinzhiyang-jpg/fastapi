// モジュールの変数を戻したうえで、乱数の使い方が最初にずれる所を探す
// node x_memdiv2.js <headlessDir> <saveAtStart.json> [days0] [skipVars]
const path = require('path'), fs = require('fs');
const [hdir, save, d0 = '2', skip = ''] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js');
const src = fs.readFileSync(path.resolve(hdir) + '/engine.js', 'utf8'), s0 = src.indexOf('function NPB_factory(E)');
const decl = {}; const re = /^\s*(let|var|const)\s+([A-Za-z_$][A-Za-z0-9_$]*)\s*=\s*([^;\n]{0,40})/gm; let m;
while ((m = re.exec(src))) { if (m.index < s0) continue; const v = m[3].trim(); if (m[1] === 'const' && !/^(\{|\[|new (Map|Set))/.test(v)) continue; decl[m[2]] = m[1]; }
const SKIP = new Set(['CUR_N', 'CUR_OUT', 'CRES_P', 'AWX_PA', 'AWX_G', 'CUR_G', 'TM_CUR', 'HL_LU', 'HL_SPLOG', ...skip.split(',').filter(Boolean)]);
const enc = v => { if (v instanceof Map) return { __map: [...v.entries()] }; if (v instanceof Set) return { __set: [...v] }; return v; };
function snap(H) { const o = {}; for (const n of Object.keys(decl)) { if (SKIP.has(n)) continue; try { const v = H.ev(n); if (typeof v === 'function' || v instanceof WeakMap) continue; const j = JSON.stringify(enc(v)); if (j === undefined) continue; o[n] = j; } catch (e) { } } return o; }
function restore(H, mem) { const bad = []; for (const [n, j] of Object.entries(mem)) { try { H.w.__memj = j; const r = H.ev(`(()=>{ const v = JSON.parse(window.__memj); const k = ${JSON.stringify(decl[n])};
  if (k !== 'const') { ${n} = (v && v.__map) ? new Map(v.__map) : (v && v.__set) ? new Set(v.__set) : v; return 1; }
  const t = ${n}; if (t instanceof Map) { t.clear(); for (const [a, b] of v.__map) t.set(a, b); return 1; } if (t instanceof Set) { t.clear(); for (const a of v.__set) t.add(a); return 1; }
  if (Array.isArray(t)) { t.length = 0; for (const x of v) t.push(x); return 1; } if (t && typeof t === 'object') { for (const q of Object.keys(t)) delete t[q]; Object.assign(t, v); return 1; } return 0; })()`); if (!r) bad.push(n); } catch (e) { bad.push(n + ':' + String(e).slice(0, 60)); } } return bad; }
const mk = () => new DotHeadless({ seed: 7, quiet: true });
const A = mk(); A.loadSave(save); for (let i = 0; i < +d0; i++) A._day();
const tmp = path.join(path.dirname(path.resolve(save)), 'memdiv_mid.json'); A.exportSave(tmp);
const memA = snap(A); const P = mk(); P.loadSave(tmp); const memP = snap(P); const diff = Object.keys(memA).filter(k => memA[k] !== memP[k]); const mem = Object.fromEntries(diff.map(k => [k, memA[k]]));
const B = mk(); B.loadSave(tmp); const bad = restore(B, mem);
const memB = snap(B); const still = diff.filter(k => memB[k] !== memA[k]);

const keys0 = new Set([...(A.memPdb || new Map()).keys()]);
A._day(); B._day();
const ka = [...A.memPdb.keys()].filter(k => !keys0.has(k)); let same = 0; const diffs = [];
for (const k of ka) { const a = A.memPdb.get(k), b = (B.memPdb || new Map()).get(k); if (!b) { diffs.push([k, 'missingB']); continue; } let i = 0; while (i < a.p.length && i < b.p.length && JSON.stringify(a.p[i]) === JSON.stringify(b.p[i])) i++; if (i === a.p.length && a.p.length === b.p.length) same++; else diffs.push([k, i, a.p.length, b.p.length]); }
console.log(JSON.stringify({ restored: diff.length, restoreFailed: bad, stillDifferent: still, games: ka.length, sameGames: same, diffs: diffs.slice(0, 12) }));
process.exit(0);
