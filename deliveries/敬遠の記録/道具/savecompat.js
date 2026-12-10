// 前の版（O57zh4h）のセーブを新しい版で読みこみ、1か月すすめる：node savecompat.js <old hd> <new hd> <out.json>
const path = require('path'), fs = require('fs');
const [HO, HN, out] = process.argv.slice(2);
const A = require(path.resolve(HO, 'headless-api.js')), Bm = require(path.resolve(HN, 'headless-api.js'));
const ho = new A.DotHeadless({ seed: 31 }); ho.newSeason({ team: 'G' }); ho.advanceMonth();
const txt = JSON.stringify(ho.G.state); const oldLen = Object.values(ho.G.state.npb.S.bs).map(a => a.length);
const hn = new Bm.DotHeadless({ seed: 31 }); hn.G.state = JSON.parse(txt); hn.w.__game = hn.G;
let err = null; try { hn.advanceMonth(); } catch (e) { err = String(e && e.message || e); }
const r = hn.ev(`(function(){ const S = window.__game.state.npb.S; let bI = 0, pI = 0, part = 0, n = 0; for (const a of Object.values(S.bs)) { n++; bI += num(a[43]); if (num(a[44]) > 0 && num(a[44]) < num(a[B.G])) part++; } for (const a of Object.values(S.ps)) pI += num(a[Pp.IBB]); return { done: S.done, n, bI, pI, part, lens: [...new Set(Object.values(S.bs).map(a => a.length))] }; })()`);
const o = { oldLens: [...new Set(oldLen)], err, after: r, hlErrors: hn.errors.slice(0, 5), nErr: hn.errors.length };
fs.writeFileSync(out, JSON.stringify(o, null, 1)); console.log(JSON.stringify(o)); process.exit(0);
