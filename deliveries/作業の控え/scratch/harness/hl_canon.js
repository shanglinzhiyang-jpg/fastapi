// 「1日ごとにセーブから新しく読み直して進める」形で、一括（1つのプロセス）と分割（1日ずつ別のプロセス）が一致するか
// node hl_canon.js <headlessDir> <workDir> <days>
const path = require('path'), fs = require('fs'), crypto = require('crypto'), cp = require('child_process');
const [hdir, wdir, nd = '4', mode] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js');
const hash = o => crypto.createHash('sha256').update(JSON.stringify(o)).digest('hex').slice(0, 16);
const st = H => { const S = H._N().S; return hash([S.st, S.bs, S.ps, (S.log || []).map(e => [e.r, e.s, e.ls]), S.apa, S.cres, S.awx]); };
const day1 = (src, dst) => { const H = new DotHeadless({ seed: 11 }); H.loadSave(src); H._day(); H.exportSave(dst); const r = [st(H), H._rngState()]; return r; };
if (mode === 'one') { const [src, dst] = process.argv.slice(6); const r = day1(src, dst); console.log(JSON.stringify(r)); process.exit(0); }
fs.mkdirSync(wdir, { recursive: true });
const start = path.join(wdir, 'start.json');
if (!fs.existsSync(start)) { const H = new DotHeadless({ seed: 11 }); H.newSeason({ team: 'T', year: 1995, luckyZone: true, games: 130 }); for (let i = 0; i < 3; i++) H._day(); H.exportSave(start); }
// 一括：1つのプロセスで、1日ごとに新しいゲームで読み直す
let t = Date.now(), cur = start, rA; for (let i = 0; i < +nd; i++) { const dst = path.join(wdir, `a${i}.json`); rA = day1(cur, dst); cur = dst; if (global.gc) global.gc(); }
const msA = Date.now() - t, rss = Math.round(process.memoryUsage().rss / 1048576);
// 分割：1日ずつ別のプロセス
t = Date.now(); cur = start; let rB; for (let i = 0; i < +nd; i++) { const dst = path.join(wdir, `b${i}.json`); const out = cp.execFileSync(process.execPath, [__filename, hdir, wdir, nd, 'one', cur, dst], { encoding: 'utf8', maxBuffer: 1 << 26 }); rB = JSON.parse(out.trim().split('\n').pop()); cur = dst; }
const msB = Date.now() - t;
// 続けて進めた場合（読み直さない）
const C = new DotHeadless({ seed: 11 }); C.loadSave(start); for (let i = 0; i < +nd; i++) C._day();
console.log(JSON.stringify({ days: +nd, batchCanonical: rA[0], split: rB[0], same: rA[0] === rB[0] && rA[1] === rB[1], continuous: st(C), msBatch: msA, msSplit: msB, rssMB: rss }));
process.exit(0);
