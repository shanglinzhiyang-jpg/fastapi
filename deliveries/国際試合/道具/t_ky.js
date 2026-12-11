// I6 強化試合（2012年11月 キューバ 2試合）：2011年からの続き。node t_ky.js <HD> <out.json>
const path = require('path'), fs = require('fs'); const [HD, OUT] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(HD, 'headless-api.js'));
const h = new DotHeadless({ enginePath: path.resolve(HD, 'engine.js'), seed: 131 }); h.newSeason({ team: 'G', year: 2011, leagueYear: 2011 });
const log = []; const st = () => JSON.parse(h.ev(`(function(){ const N=window.__game.state.npb, S=N.S, K=tmLeague(N).intl||{}; return JSON.stringify({ y:S&&S.y, md:S&&S.curMd, done:S&&S.done, N:S&&S.N, kx:(K.kx||[]).map(e=>({y:e.y,md:e.md,opp:e.opp,ng:(e.games||[]).length,res:e.result,gd:(e.gd||[]).length,mgr:e.mgr&&e.mgr.n})), statHash: S? JSON.stringify([S.bs,S.ps]).length : 0, ev:Object.keys((S&&S.ev)||{}).filter(k=>/^i2ky/.test(k)) }); })()`));
const step = (nm, f) => { try { f(); log.push([nm, st()]); } catch (e) { log.push([nm, 'ERR ' + e.message]); } };
step('2011 finishSeason', () => h.finishSeason()); step('2011 post', () => h.finishPostseason());
// 年をまたぐ：試験の道具から内部の _advance（1日ずつ進める）を使う
step('to 2012 opening', () => h._advance(N => N.S && +N.S.y >= 2012 && +N.S.curMd >= 30, 400)); step('2012 finishSeason', () => h.finishSeason()); step('2012 post', () => h.finishPostseason());
step('2012 md105', () => h._advance(N => +N.S.curMd >= 105 || +N.S.y > 2012, 60));
const pre = h.ev(`(function(){ const N=window.__game.state.npb, S=N.S; return JSON.stringify({ bs:S.bs, ps:S.ps, car: Object.values(N.L.players).slice(0,4000).map(p=>JSON.stringify([p.id,p.car||p.career||null])).join('|').length }); })()`);
step('2012 md113', () => h._advance(N => +N.S.curMd >= 113 || +N.S.y > 2012, 60));
const post = h.ev(`(function(){ const N=window.__game.state.npb, S=N.S; return JSON.stringify({ bs:S.bs, ps:S.ps, car: Object.values(N.L.players).slice(0,4000).map(p=>JSON.stringify([p.id,p.car||p.career||null])).join('|').length }); })()`);
const last = log[log.length - 1][1]; const k = (last.kx || []).find(e => e.y === 2012);
const e = JSON.parse(h.ev(`JSON.stringify(((tmLeague(window.__game.state.npb).intl||{}).kx||[]).find(e=>e.y===2012)||null)`));
const gdOk = e && e.gd && e.gd.length === 2 && e.gd.every(d => d && d.jb && d.ls);
const R = { log, kx2012: k, officialSame: pre === post, gdOk, games: e && e.games, result: e && e.result, err: h.errors.slice(0, 5) };
const P = { I6: !!(k && k.opp === 'キューバ' && k.ng === 2 && pre === post && h.errors.length === 0) };
fs.writeFileSync(OUT, JSON.stringify({ pass: P, R }, null, 1)); console.log(JSON.stringify(P)); process.exit(0);
