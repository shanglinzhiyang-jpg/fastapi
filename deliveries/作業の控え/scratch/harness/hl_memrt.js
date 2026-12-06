// ゲームの中の一時的な記憶（モジュールの変数）をセーブの横に残して戻すと、再開＝続けた結果になるか
// node hl_memrt.js <headlessDir> <daysBefore> <daysAfter>
const path = require('path'), fs = require('fs'), crypto = require('crypto');
const [hdir, d0 = '6', d1 = '6'] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js');
const src = fs.readFileSync(path.resolve(hdir) + '/engine.js', 'utf8'), s0 = src.indexOf('function NPB_factory(E)');
const decl = {}; const re = /^\s*(let|var|const)\s+([A-Za-z_$][A-Za-z0-9_$]*)\s*=\s*([^;\n]{0,40})/gm; let m;
while ((m = re.exec(src))) { if (m.index < s0) continue; const v = m[3].trim(); if (m[1] === 'const' && !/^(\{|\[|new (Map|Set))/.test(v)) continue; decl[m[2]] = m[1]; }
const SKIP = new Set(['CUR_N', 'CUR_OUT', 'CRES_P', 'AWX_PA', 'AWX_G', 'CUR_G', 'TM_CUR', 'HL_LU', 'HL_SPLOG']);
const enc = v => { if (v instanceof Map) return { __map: [...v.entries()] }; if (v instanceof Set) return { __set: [...v] }; return v; };
function snap(H) { const o = {}; for (const n of Object.keys(decl)) { if (SKIP.has(n)) continue; try { const v = H.ev(n); if (typeof v === 'function' || v instanceof WeakMap) continue; const j = JSON.stringify(enc(v)); if (j === undefined) continue; o[n] = j; } catch (e) { } } return o; }
function restore(H, mem) { let ok = 0, bad = []; for (const [n, j] of Object.entries(mem)) { try { H.w.__memj = j; const r = H.ev(`(()=>{ const v = JSON.parse(window.__memj); const k = ${JSON.stringify(decl[n])};
  if (k !== 'const') { ${n} = (v && v.__map) ? new Map(v.__map) : (v && v.__set) ? new Set(v.__set) : v; return 1; }
  const t = ${n}; if (t instanceof Map) { t.clear(); for (const [a, b] of v.__map) t.set(a, b); return 1; } if (t instanceof Set) { t.clear(); for (const a of v.__set) t.add(a); return 1; }
  if (Array.isArray(t)) { t.length = 0; for (const x of v) t.push(x); return 1; } if (t && typeof t === 'object') { for (const q of Object.keys(t)) delete t[q]; Object.assign(t, v); return 1; } return 0; })()`); if (r) ok++; else bad.push(n); } catch (e) { bad.push(n + ':' + String(e).slice(0, 60)); } } return { ok, bad }; }
const hash = o => crypto.createHash('sha256').update(JSON.stringify(o)).digest('hex').slice(0, 16);
const H = new DotHeadless({ seed: 11 }); H.newSeason({ team: 'T', year: 1995, luckyZone: true, games: 130 }); for (let i = 0; i < +d0; i++) H._day();
const f = path.resolve(__dirname, '../out/hl/memrt.json'); H.exportSave(f); const mem = snap(H);
const runB = withMem => { const H2 = new DotHeadless({ seed: 11 }); H2.loadSave(f); const r = withMem ? restore(H2, mem) : null; return { H2, r }; };
{ const P = new DotHeadless({ seed: 11 }); P.loadSave(f); const m2 = snap(P); for (const k of Object.keys(mem)) if (m2[k] === mem[k]) delete mem[k]; console.log('differing', Object.keys(mem).join(',')); }
const A = H; const { H2: B, r } = runB(true); const { H2: C0 } = runB(false);
for (let i = 0; i < +d1; i++) { A._act(); A._day(); B._act(); B._day(); C0._act(); C0._day(); }
const st = X => { const S = X._N().S; return hash([S.st, S.bs, S.ps, (S.log || []).map(e => [e.r, e.s, e.ls])]); };
console.log(JSON.stringify({ memVars: Object.keys(mem).length, memBytes: Object.values(mem).reduce((a, j) => a + j.length, 0), restored: r.ok, failed: r.bad.slice(0, 10), continuous: st(A), resumedWithMem: st(B), resumedNoMem: st(C0), sameWithMem: st(A) === st(B), sameNoMem: st(A) === st(C0), rng: [A._rngState() === B._rngState(), A._rngState() === C0._rngState()] }));
process.exit(0);
