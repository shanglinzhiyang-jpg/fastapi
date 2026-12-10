// 大正義打線の試験（ヘッドレス）：node dsd_hl.js <HD> <seed> <year> <on|off> <out.json>
// 巨人の公式戦ごとに：巨人の得点・巨人の本塁打・相手投手の自責点・ソロ以外の得点を記録し、月ごとに「13本・13点」の試合の数を数える
const path = require('path'), fs = require('fs');
const [HD, seed, year, mode, out] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(HD, 'headless-api.js'));
const h = new DotHeadless({ enginePath: path.resolve(HD, 'engine.js'), seed: +seed });
h.newSeason({ team: 'G', year: +year });
h.ev(`(function(){ const N = window.__game.state.npb; if (${JSON.stringify(mode)} === 'off') npbCfg(N).dsd = 'off';
  window.__dsdT = []; const _ag = tmAfterGame; tmAfterGame = function (N, S, cur, res, live) {
    try { if (cur && cur.kind === 'R' && (cur.h === 'G' || cur.a === 'G') && res) { const g = cur.h === 'G', P = id => N.L.players[id]; let hr = 0, rbi = 0, er = 0, r = 0, phr = 0;
      for (const [id, l] of Object.entries(res.bl || {})) { const p = P(id); if (p && p.team === 'G') { hr += num(l[4]); rbi += num(l[5]); } }
      for (const [id, l] of Object.entries(res.pl || {})) { const p = P(id); if (p && p.team !== 'G') { r += num(l[3]); er += num(l[4]); phr += num(l[7]); } }
      window.__dsdT.push({ gid: cur.gid, round: cur.round, m: rdMD(S, cur.round).m, gr: g ? res.hs : res.as, or: g ? res.as : res.hs, hr, rbi, phr, oppR: r, oppER: er }); } } catch (e) { console.error('[dsdT]', e); }
    return _ag.apply(this, arguments); }; })()`);
h.finishSeason();
const r = h.ev(`(function(){ const N = window.__game.state.npb, T = window.__dsdT, M = {};
  for (const x of T) { const k = x.m, o = M[k] || (M[k] = { games: 0, g13: 0, list: [], maxHR: 0 }); o.games++; o.maxHR = Math.max(o.maxHR, x.hr); if (x.hr === 13 && x.gr === 13) { o.g13++; o.list.push(x); } }
  const K = dsdStore(N); return { year: dsdYear(), on: dsdOn(N), months: M, store: K.s, cnt: window.__dsd.cnt, nG: T.length, ge13: T.filter(x => x.hr >= 13 || x.gr >= 13).length }; })()`);
r.errors = h.errors.slice(0, 8); r.nErr = h.errors.length;
fs.writeFileSync(out, JSON.stringify(r, null, 1)); console.log(JSON.stringify({ year: r.year, on: r.on, nG: r.nG, ge13: r.ge13, months: Object.fromEntries(Object.entries(r.months).map(([k, v]) => [k, [v.games, v.g13, v.list.map(x => `${x.gr}-${x.or} HR${x.hr} RBI${x.rbi} pHR${x.phr} oppR${x.oppR} ER${x.oppER}`).join(',')]])), cnt: r.cnt, nErr: r.nErr }));
process.exit(0);
