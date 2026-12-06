// 続けて進めた（A）とセーブから読み直した（B）で、最初に違う1球を探す（O50 の1球の記録を使う）
// node x_memdiv4.js <headlessDir(O50〜)> <save.json> [days0]
const path = require('path');
const [hdir, save, d0 = '2'] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js');
const mk = () => new DotHeadless({ seed: 7, quiet: true });
const A = mk(); A.loadSave(save); for (let i = 0; i < +d0; i++) A._day();
const tmp = path.join(path.dirname(path.resolve(save)), 'memdiv4_mid.json'); A.exportSave(tmp);
const B = mk(); B.loadSave(tmp);
const keys0 = new Set([...(A.memPdb || new Map()).keys()]);
A._day(); B._day();
const ka = [...A.memPdb.keys()].filter(k => !keys0.has(k)), kb = [...B.memPdb.keys()];
const out = { gamesA: ka.length, gamesB: kb.length, diffs: [] };
for (const k of ka) { const a = A.memPdb.get(k), b = B.memPdb.get(k); if (!b) { out.diffs.push({ key: k, missingInB: true }); continue; }
  let i = 0; while (i < a.p.length && i < b.p.length && JSON.stringify(a.p[i]) === JSON.stringify(b.p[i])) i++;
  if (i < a.p.length || a.p.length !== b.p.length) out.diffs.push({ key: k, pitchesA: a.p.length, pitchesB: b.p.length, firstDiff: i, pf: a.pf, a: a.p.slice(Math.max(0, i - 1), i + 2), b: b.p.slice(Math.max(0, i - 1), i + 2), score: [a.score, b.score] }); }
for (const d of out.diffs) { console.log(d.key, d.pitchesA, d.pitchesB, "firstDiff", d.firstDiff, JSON.stringify(d.score)); for (const r of (d.a||[])) console.log("A", JSON.stringify(r)); for (const r of (d.b||[])) console.log("B", JSON.stringify(r)); } console.log("games", out.gamesA, out.gamesB, "diff", out.diffs.length);
process.exit(0);
