// 修正32の試験：球場のくわしい設定で1シーズン（12球団すべての本拠地に同じ設定。エンジンの効き目をリーグ全体の成績で測る）
// node pk_season.js <headlessDir> <cfg> <seed> <out.json>
// cfg：NONE（設定なし）・STD（標準）・BIG・SMALL・NAT（天然芝）・FOULW（ファウル広い）・ASYM（左右非対称）・ALLDOME・ALLOPEN・INJX4（天然芝の故障の倍率を4にした配線の確認）
//      HOME_NONE・HOME_SMALL・HOME_BIG：オリジナル球団（広島の枠。チーム特性のない枠）の本拠地だけ（ほかの球団は設定なし）
//      末尾が _RAW：「もしもモード」（実在の選手の成績を史実に寄せる補正・史実のペースを切る。npbCfg(N).padj = 'off'）。エンジンそのものの効き目を測る
const fs = require('fs'), path = require('path');
const [hd, cfg0, seedS, outF] = process.argv.slice(2); const seed = Number(seedS); const RAW = /_RAW$/.test(cfg0), cfg = cfg0.replace(/_RAW$/, '');
const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js'); const { newCustom } = require('./pk_lib.js');
const CFG = {
  STD: {}, BIG: { lf: 102, lc: 122, cf: 126, rc: 122, rf: 102, fh: 5 }, SMALL: { lf: 92, lc: 106, cf: 116, rc: 106, rf: 92, fh: 2.5 }, NAT: { turf: 'nat' }, FOULW: { foul: 'wide' },
  ASYM: { lf: 92, lc: 108, cf: 122, rc: 118, rf: 106 }, ALLDOME: { roof: 'dome' }, ALLOPEN: { roof: 'open' }, INJX4: { turf: 'nat' },
};
(async () => {
  const t0 = process.hrtime.bigint();
  const H = new DotHeadless({ seed, quiet: true }), ev = H.ev, home = cfg.startsWith('HOME_');
  let N;
  const SL = 'C'; if (home) N = newCustom(H, SL); else { await H.run({ command: 'newSeason', args: { team: 'D' } }); N = H._N(); }
  ev(`(() => { globalThis.__pkInjG = 0; globalThis.__pkInjD = 0; const _c = crInjury; crInjury = function () { globalThis.__pkInjG++; return _c.apply(this, arguments); }; const _p = injPickPN; injPickPN = function () { globalThis.__pkInjD++; return _p.apply(this, arguments); }; return 1; })()`);
  // 雨天中止を、本拠地の球場と地方球場（屋外。ドームの球団でも雨で流れる）に分けて数える。雨が決まったその場（p5Pairs の中）で会場を見る
  //（はじめは日付と球団の組で後から会場を引いていたが、記録が上書きされることがあり、地方球場の中止を本拠地と数えた。dbg_rain.js で確かめて直した）
  ev(`(() => { globalThis.__pkRH = 0; globalThis.__pkRV = 0; const _p = p5Pairs; p5Pairs = function (N, S, r) { const Q = p5St(S), n0 = Q.rain.length; const L = _p.apply(this, arguments); for (const x of Q.rain.slice(n0)) { if (x.y === S.y && p5Venue(S, x.h, r, x.md)) globalThis.__pkRV++; else globalThis.__pkRH++; } return L; }; return 1; })()`);
  if (cfg === 'INJX4') ev('PK_INJ').nat = 4;
  const y = ev('gmYear')(N), C = ev('npbCfg')(N); C.ted = C.ted || {}; if (RAW) C.padj = 'off';
  if (home) { if (cfg !== 'HOME_NONE') ev('pkSet')(N, SL, Object.assign({}, ev('PK_STD'), CFG[cfg.slice(5)], { roof: 'open' })); }
  else if (cfg !== 'NONE') for (const t of ev('TEAMS')) { const pk = Object.assign({}, ev('pkNew')(t.id), CFG[cfg]); C.ted[t.id] = { pk, pkY: y }; }
  await H.run({ command: 'finishSeason' });
  const S = N.S, B = ev('B'), FDI = ev('FDI'), T = { PA: 0, AB: 0, H: 0, D: 0, T: 0, HR: 0, K: 0, SF: 0, BB: 0 }, hand = { R: [0, 0], L: [0, 0], S: [0, 0] };
  for (const [id, a] of Object.entries(S.bs || {})) { const p = N.L.players[id]; for (const k of Object.keys(T)) T[k] += Number(a[B[k]]) || 0; const bt = p && p.bt === 'L' ? 'L' : p && p.bt === 'S' ? 'S' : 'R'; hand[bt][0] += Number(a[B.PA]) || 0; hand[bt][1] += Number(a[B.HR]) || 0; }
  let E = 0; for (const a of Object.values(S.fs || {})) E += Number(a[FDI.E]) || 0;
  const Q = ev('p5St')(S), rain = Object.values(Q.rcnt || {}).reduce((s, v) => s + v, 0);
  const rainHome = ev('globalThis.__pkRH'), rainVenue = ev('globalThis.__pkRV'), rainListFull = rainHome + rainVenue === rain;
  const out = { cfg: cfg0, raw: RAW, padj: C.padj || 'on', seed, y: S.y, done: S.done, T, hand, E, rain, rainHome: rainListFull ? rainHome : null, rainVenue: rainListFull ? rainVenue : null, injG: ev('globalThis.__pkInjG'), injD: ev('globalThis.__pkInjD'), dome: ev('DOME').slice(), probe: ev('pkProbe')(N, home ? SL : 'T'), errors: (H.errors || []).slice(0, 3), sec: Number(process.hrtime.bigint() - t0) / 1e9 };
  out.babip = (T.H - T.HR) / (T.AB - T.K - T.HR + T.SF); out.d2 = T.D / (T.H - T.HR); out.d3 = T.T / (T.H - T.HR); out.hrPA = T.HR / T.PA;
  if (home) { // オリジナル球団の本拠地の試合と、それ以外の試合の本塁打（本塁打の記録の球場）
    const park = ev('TEAM')[SL].park, L = ((ev('hrpStore')(N).y[String(S.y)] || {}).r) || []; let hH = 0, hA = 0, minD = 999; const gH = new Set(), gA = new Set();
    for (const g of Object.values((S.tm && S.tm.games) || {})) { if (g.k !== 'R' || !g.f) continue; if (g.h === SL) gH.add(g); else if (g.a === SL) gA.add(g); }
    for (const r of L) { const V = r[23]; if (!V) continue; if (V.pk === park) { hH++; if (r[22] && r[22][3] !== '中') minD = Math.min(minD, r[22][0]); } else hA++; }
    out.home = { park, hrHome: hH, hrOther: hA, gHome: gH.size, gAwayT: gA.size, minSideD: minD };
  }
  fs.writeFileSync(outF, JSON.stringify(out, null, 1)); console.log(JSON.stringify({ cfg: cfg0, seed, hrPA: out.hrPA, d2: out.d2, d3: out.d3, babip: out.babip, E, rain, injG: out.injG, injD: out.injD, sec: out.sec }));
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
