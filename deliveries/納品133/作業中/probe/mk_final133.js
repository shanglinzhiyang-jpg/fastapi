// 納品133：最終評価（データの分け方 4.）のキューを書く。版 5 のコードと設定を固めて sha256 を記録したあとで 1 回だけ流す。
// 方法：C（版 2）・D（版 3）・G4（版 4 の既定）・G5（版 5 の既定＝固めた K）。FG は C・G5 だけ。spec は spec/final133/sets.json（作った spec、流していない）。
// 使い方: node mk_final133.js <outDir> > q.txt（行：<save> <spec> <out> <上書きJSON>。q3w.sh で流す）
const S = '/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad', fs = require('fs'), path = require('path');
const OD = process.argv[2]; if (!OD) { console.error('outDir'); process.exit(2); } fs.mkdirSync(OD, { recursive: true });
const sets = JSON.parse(fs.readFileSync(`${S}/c133/spec/final133/sets.json`, 'utf8'));
const M = { C: { searchVersion: 2 }, D: { searchVersion: 3 }, G4: { searchVersion: 4 }, G5: { searchVersion: 5 } };
const L = [], line = (x, m) => L.push([`${S}/c133/saves/${x.save}.json`, x.spec, path.join(OD, `${x.key}__${m}.json`), JSON.stringify(M[m])].join(' '));
for (const x of Object.values(sets).flat()) { if (!fs.existsSync(`${S}/c133/saves/${x.save}.json`)) { console.error('no save', x.save); process.exit(3); } if (!fs.existsSync(x.spec)) { console.error('no spec', x.spec); process.exit(3); } }
/* 長いものから（FE・FL・FD を先に） */
for (const fam of ['FE', 'FL', 'FD', 'FF', 'FC', 'FS']) for (const x of sets[fam]) for (const m of ['C', 'D', 'G4', 'G5']) line(x, m);
for (const x of sets.FG) for (const m of ['C', 'G5']) line(x, m);
console.log(L.join('\n')); console.error('lines', L.length, 'sets', Object.values(sets).flat().length); process.exit(0);
