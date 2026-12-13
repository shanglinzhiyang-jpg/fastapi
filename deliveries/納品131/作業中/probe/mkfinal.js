// 納品131：最終評価用の spec を作り（gen_specs.js）、q3.sh のキューを書く。コードを固めたあとで 1 回だけ流す。
// 使い方: node mkfinal.js <HD> <specDir> <outDir> <queue.txt>
const { execFileSync } = require('child_process'), fs = require('fs'), path = require('path');
const [HD, SD, OD, Q] = process.argv.slice(2); fs.mkdirSync(SD, { recursive: true }); fs.mkdirSync(OD, { recursive: true });
const sv = n => `saves/${n}.json`;
const gen = (save, tpl, seed) => { const out = path.join(SD, `${tpl}_${save}_${seed}.json`); if (!fs.existsSync(out)) { const r = execFileSync('node', [path.join(__dirname, 'gen_specs.js'), HD, sv(save), tpl, String(seed), out]).toString(); process.stderr.write(r.slice(0, 300) + '\n'); } return { save, tpl, seed, spec: out, key: `${tpl}_${save}_${seed}` }; };
const M = { A: { strategy: 'naive' }, B: { searchVersion: 1 }, C: { searchVersion: 2 }, D: { searchVersion: 3, searchOptions: { sample: true, budget: false, lookahead: false, state: false } }, E: { searchVersion: 3, searchOptions: { sample: false, budget: false, lookahead: true, state: false } }, F: { searchVersion: 3, searchOptions: { sample: false, budget: true, lookahead: false, state: false } }, G: { searchVersion: 3 } };
const sets = { FE: [gen('S2014_open', 'EA', 9401)], FD: [], FL: [gen('YB2025_open', 'LT50', 9501), gen('YB2025_open', 'LT100', 9502)], FF: [gen('M2010dh_0531', 'FF', 9601)], FC: [gen('M2010_0531', 'CL', 9301), gen('L2018_0531', 'CL', 9301)], FS: [], FG: [] };
for (const s of ['C2016_0531', 'L2018_0531']) for (const seed of [9201, 9202]) sets.FD.push(gen(s, 'BL', seed));
for (const t of ['Z', 'W']) for (const s of ['C2016_0531', 'L2018_0531', 'M2010_0531']) for (const seed of [9101, 9102, 9103, 9104]) sets.FS.push(gen(s, t, seed));
for (const t of ['FG1', 'FG2', 'FG3', 'FG4']) sets.FG.push(gen('C2016_0531', t, 9701));
const L = []; const line = (x, m) => L.push([sv(x.save), x.spec, path.join(OD, `${x.key}_${m}.json`), JSON.stringify(M[m])].join(' '));
for (const fam of ['FE', 'FD', 'FL', 'FF', 'FC']) for (const x of sets[fam]) for (const m of ['C', 'G']) line(x, m);
for (const x of sets.FS) for (const m of ['A', 'B', 'C', 'D', 'E', 'F', 'G']) line(x, m);
for (const x of sets.FG) for (const m of ['C', 'G']) line(x, m);
for (const fam of ['FD', 'FC', 'FL', 'FF', 'FE']) for (const x of sets[fam]) for (const m of ['A', 'B']) line(x, m);
fs.writeFileSync(Q, L.join('\n') + '\n'); fs.writeFileSync(path.join(SD, 'sets.json'), JSON.stringify(sets, null, 1)); console.log('lines', L.length);
process.exit(0);
