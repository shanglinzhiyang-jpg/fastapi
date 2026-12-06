// O51：続けて進めた（A）と、セーブ（本物の書き出し・読みこみ）から再開した（B）が、何日たっても同じか
// node x_hmtest.js <headlessDir> <save.json> <days0> <days1> [reloadEveryDay]
const path = require('path'), fs = require('fs'), crypto = require('crypto');
const [hdir, save, d0 = '2', d1 = '3', every = '0'] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js');
const mk = () => new DotHeadless({ seed: 7, quiet: true });
const h = o => crypto.createHash('sha1').update(JSON.stringify(o)).digest('hex').slice(0, 12);
const clean = st => { const x = JSON.parse(JSON.stringify(st)); if (x.npb) delete x.npb.__hm; return x; };
const sdiff = (a, b) => { const out = []; (function cmp(x, y, p) { if (out.length > 10) return; if (JSON.stringify(x) === JSON.stringify(y)) return; if (x && y && typeof x === 'object' && typeof y === 'object' && Array.isArray(x) === Array.isArray(y)) { for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) cmp(x[k], y[k], p + '.' + k); return; } out.push([p, String(JSON.stringify(x)).slice(0, 100), String(JSON.stringify(y)).slice(0, 100)]); })(a, b, 'state'); return out; };
const A = mk(); A.loadSave(save); for (let i = 0; i < +d0; i++) A._day();
const tmp = path.join(path.dirname(path.resolve(save)), 'hmtest_mid.json'); A.exportSave(tmp);
let B = mk(); B.loadSave(tmp); const info = B.ev('hmInfo()');
const keysA = new Set([...(A.memPdb || new Map()).keys()]); const out = { hm: info, days: [] };
for (let d = 0; d < +d1; d++) {
  if (+every && d > 0) { B.exportSave(tmp); const pdb = B.memPdb; B = mk(); B.loadSave(tmp); B.memPdb = pdb; }
  A._day(); B._day(); const SA = A._N().S, SB = B._N().S;
  const ka = [...A.memPdb.keys()].filter(k => !keysA.has(k)); let first = null, same = 0; for (const k of ka) { keysA.add(k); const a = A.memPdb.get(k), b = (B.memPdb || new Map()).get(k); if (!b) { first = first || [k, 'missingB']; continue; } let i = 0; while (i < a.p.length && i < b.p.length && JSON.stringify(a.p[i]) === JSON.stringify(b.p[i])) i++; if (i === a.p.length && a.p.length === b.p.length) same++; else first = first || [k, i, a.p.length, b.p.length]; }
  const ca = clean(A.G.state), cb = clean(B.G.state);
  out.days.push({ day: d + 1, date: A._date(), games: ka.length, sameGames: same, firstDiff: first, rngSame: JSON.stringify(A._rngState()) === JSON.stringify(B._rngState()), statsSame: h([SA.st, SA.bs, SA.ps]) === h([SB.st, SB.bs, SB.ps]), stateSame: h(ca) === h(cb), stateDiff: h(ca) === h(cb) ? [] : sdiff(ca, cb).slice(0, 5) });
}
const firstBad = out.days.findIndex(d => !d.stateSame);
if (firstBad >= 0 && process.env.VARDIFF) { const src = fs.readFileSync(path.resolve(hdir) + '/engine.js', 'utf8'), s0 = src.indexOf('function NPB_factory(E)'); const names = new Set(); const re = /(?:^|[;{}\s,])(let|var|const)?\s*([A-Z][A-Z0-9_]{2,})\s*=[^=]/gm; let m; while ((m = re.exec(src))) { if (m.index < s0) continue; names.add(m[2]); }
  const enc = v => v instanceof Map ? { __map: [...v.entries()] } : v instanceof Set ? { __set: [...v] } : v; const snap = H => { const o = {}; for (const n of names) { let v; try { v = H.ev(n); } catch (e) { continue; } if (typeof v === 'function' || v instanceof WeakMap) continue; try { const j = JSON.stringify(enc(v)); if (j !== undefined) o[n] = j; } catch (e) { } } return o; };
  const sa = snap(A), sb = snap(B); out.varDiff = Object.keys(sa).filter(k => sa[k] !== sb[k]).map(k => [k, sa[k].length, (sb[k] || '').length]); }
console.log(JSON.stringify(out));
process.exit(0);
