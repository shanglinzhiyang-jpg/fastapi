// 読み直したあとに「直し」（記憶を作りなおす処理）を入れて、続けた場合と同じになるか（1球の記録・乱数・成績で比べる）
// node x_memfix.js <headlessDir(O50〜)> <save.json> <days0> <days1> <fix,...>
const path = require('path'), crypto = require('crypto');
const [hdir, save, d0 = '2', d1 = '1', fixes = 'tpace'] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js');
const mk = () => new DotHeadless({ seed: 7, quiet: true });
const FIX = { tpace: H => H.ev(`(()=>{ khPace(CUR_G || window.__game, CUR_N || window.__game.state.npb); return Object.keys(KM_TPACE).length; })()`) };
const A = mk(); A.loadSave(save); for (let i = 0; i < +d0; i++) A._day();
const tmp = path.join(path.dirname(path.resolve(save)), 'memfix_mid.json'); A.exportSave(tmp);
const B = mk(); B.loadSave(tmp); const applied = {}; for (const f of fixes.split(',').filter(Boolean)) { B._act(); applied[f] = FIX[f](B); }
const keys0 = new Set([...(A.memPdb || new Map()).keys()]); const out = { applied, days: [] };
const h = o => crypto.createHash('sha1').update(JSON.stringify(o)).digest('hex').slice(0, 12);
for (let d = 0; d < +d1; d++) { A._day(); B._day(); const SA = A._N().S, SB = B._N().S;
  const ka = [...A.memPdb.keys()].filter(k => !keys0.has(k)); let first = null, same = 0; for (const k of ka) { keys0.add(k); const a = A.memPdb.get(k), b = (B.memPdb || new Map()).get(k); if (!b) { first = first || [k, 'missingB']; continue; } let i = 0; while (i < a.p.length && i < b.p.length && JSON.stringify(a.p[i]) === JSON.stringify(b.p[i])) i++; if (i === a.p.length && a.p.length === b.p.length) same++; else first = first || [k, i, a.p.length, b.p.length]; }
  out.days.push({ day: d + 1, games: ka.length, sameGames: same, firstDiff: first, rngSame: JSON.stringify(A._rngState()) === JSON.stringify(B._rngState()), statsSame: h([SA.st, SA.bs, SA.ps]) === h([SB.st, SB.bs, SB.ps]) }); if (!first && false) break; }
console.log(JSON.stringify(out));
process.exit(0);
