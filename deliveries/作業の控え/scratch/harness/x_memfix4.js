// 直し＋モジュールの変数（行の途中の宣言もふくむ）を戻して、続けた場合と同じになるか（何日も）
// node x_memfix2.js <headlessDir> <save.json> <days0> <days1> [fixes] [skipVars]
const path = require('path'), fs = require('fs'), crypto = require('crypto');
const [hdir, save, d0 = '2', d1 = '3', fixes = 'tpace', skip = '', only = ''] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js');
const FIX = require('./x_memfixes.js');
const src = fs.readFileSync(path.resolve(hdir) + '/engine.js', 'utf8'), s0 = src.indexOf('function NPB_factory(E)');
const names = new Set(); const re = /(?:^|[;{}\s])(let|var|const)\s+([A-Za-z_$][A-Za-z0-9_$]*)\s*=/gm; let m; while ((m = re.exec(src))) { if (m.index < s0) continue; names.add(m[2]); } if (only) { names.clear(); for (const n of only.split(',').filter(Boolean)) names.add(n); }
const SKIP = new Set(['CUR_N', 'CUR_OUT', 'CUR_G', 'TM_CUR', ...skip.split(',').filter(Boolean)]);
const enc = v => { if (v instanceof Map) return { __map: [...v.entries()] }; if (v instanceof Set) return { __set: [...v] }; return v; };
const kindOf = {};
function snap(H) { const o = {}; for (const n of names) { if (SKIP.has(n)) continue; let v; try { v = H.ev(n); } catch (e) { continue; } if (typeof v === 'function' || v instanceof WeakMap) continue; let j; try { j = JSON.stringify(enc(v)); } catch (e) { continue; } if (j === undefined) continue; o[n] = j; } return o; }
function restore(H, mem) { const bad = []; for (const [n, j] of Object.entries(mem)) { try { H.w.__memj = j; const r = H.ev(`(()=>{ const v = JSON.parse(window.__memj); try { ${n} = (v && v.__map) ? new Map(v.__map) : (v && v.__set) ? new Set(v.__set) : v; return 1; } catch (e) { }
  const t = ${n}; if (t instanceof Map) { t.clear(); for (const [a, b] of v.__map) t.set(a, b); return 2; } if (t instanceof Set) { t.clear(); for (const a of v.__set) t.add(a); return 2; }
  if (Array.isArray(t)) { t.length = 0; for (const x of v) t.push(x); return 2; } if (t && typeof t === 'object') { for (const q of Object.keys(t)) delete t[q]; Object.assign(t, v); return 2; } return 0; })()`); if (!r) bad.push(n); } catch (e) { bad.push(n + ':' + String(e).slice(0, 50)); } } return bad; }
const mk = () => new DotHeadless({ seed: 7, quiet: true });
const A = mk(); A.loadSave(save); for (let i = 0; i < +d0; i++) A._day();
const tmp = path.join(path.dirname(path.resolve(save)), 'memfix2_mid.json'); A.exportSave(tmp);
const memA = snap(A); const P = mk(); P.loadSave(tmp); const memP = snap(P); const diff = Object.keys(memA).filter(k => memA[k] !== memP[k]);
const B = mk(); B.loadSave(tmp); for (const f of fixes.split(',').filter(Boolean)) { B._act(); FIX[f](B); }
const bad = restore(B, Object.fromEntries(diff.map(k => [k, memA[k]])));
const h = o => crypto.createHash('sha1').update(JSON.stringify(o)).digest('hex').slice(0, 12);
const sdiff = (a, b) => { const out = []; (function cmp(x, y, p) { if (out.length > 12) return; if (JSON.stringify(x) === JSON.stringify(y)) return; if (x && y && typeof x === 'object' && typeof y === 'object' && Array.isArray(x) === Array.isArray(y)) { for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) cmp(x[k], y[k], p + '.' + k); return; } out.push([p, String(JSON.stringify(x)).slice(0, 140), String(JSON.stringify(y)).slice(0, 140)]); })(a, b, 'state'); return out; };
const keys0 = new Set([...(A.memPdb || new Map()).keys()]); const out = { scanned: names.size, differing: diff, restoreFailed: bad, days: [] };
for (let d = 0; d < +d1; d++) { A._day(); B._day(); const SA = A._N().S, SB = B._N().S;
  const ka = [...A.memPdb.keys()].filter(k => !keys0.has(k)); let first = null, same = 0; for (const k of ka) { keys0.add(k); const a = A.memPdb.get(k), b = (B.memPdb || new Map()).get(k); if (!b) { first = first || [k, 'missingB']; continue; } let i = 0; while (i < a.p.length && i < b.p.length && JSON.stringify(a.p[i]) === JSON.stringify(b.p[i])) i++; if (i === a.p.length && a.p.length === b.p.length) same++; else first = first || [k, i, a.p.length, b.p.length]; }
  out.days.push({ day: d + 1, games: ka.length, sameGames: same, firstDiff: first, rngSame: JSON.stringify(A._rngState()) === JSON.stringify(B._rngState()), statsSame: h([SA.st, SA.bs, SA.ps]) === h([SB.st, SB.bs, SB.ps]), stateSame: h(A.G.state) === h(B.G.state), stateDiff: sdiff(JSON.parse(JSON.stringify(A.G.state)), JSON.parse(JSON.stringify(B.G.state))) }); }
console.log(JSON.stringify(out));
process.exit(0);
