// BASEBALL PHYSICS 1.0 の P0：いまの試合計算（legacy）の基準の成績分布・処理時間・状態ハッシュを測る（ゲームは変えない）
// node bp0_base.js <headlessDir> <out.json> <label> <leagueYear> <seed> [repeat]
//   1シーズン（一軍の公式戦）を最後まで進めて、12球団の合計を出す。repeat=1 なら同じ種でもう一度回して状態ハッシュが同じかも見る
const path = require('path'), crypto = require('crypto'), fs = require('fs');
const [hdir, outF, label, lgY, seedS, rep] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js');
const hash = s => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16);
const B = { G: 0, PA: 1, AB: 2, H: 3, D: 4, T: 5, HR: 6, RBI: 7, R: 8, BB: 9, K: 10, SB: 11, CS: 12, SF: 13, DP: 14, HBP: 15, SH: 21, GB: 25, FB: 26, LD: 27, IFH: 28, PULL: 29, CENT: 30, OPPO: 31, XBO: 34, XBT: 35, OOB: 36 };
const Pp = { OUT: 6, H: 7, HR: 8, BB: 9, K: 10, R: 11, ER: 12, BF: 15, NP: 16, WP: 18, HBP: 19, GB: 23, FB: 24, LD: 25 };
const FDI = { G: 0, OUT: 1, PO: 2, A: 3, E: 4, DP: 5, BIZ: 6, PM: 7, KILL: 8, SBA: 9, CS: 10, HZ: 12, TE: 14, PB: 16 };
const num = x => Number.isFinite(+x) ? +x : 0;
const r3 = x => Math.round(x * 1000) / 1000, r4 = x => Math.round(x * 10000) / 10000;
async function one(seed) {
  const t0 = process.hrtime.bigint();
  const H = new DotHeadless({ seed, quiet: true });
  const cfg = { team: 'G' }; if (+lgY !== 2004) cfg.leagueYear = +lgY;
  await H.run({ command: 'newSeason', args: cfg });
  const t1 = process.hrtime.bigint();
  await H.run({ command: 'finishSeason' });
  const t2 = process.hrtime.bigint();
  const N = H._N(), S = N.S;
  const b = {}, p = {}; for (const k in B) b[k] = 0; for (const k in Pp) p[k] = 0;
  for (const id in S.bs) { const a = S.bs[id]; if (!Array.isArray(a)) continue; for (const k in B) b[k] += num(a[B[k]]); }
  for (const id in S.ps) { const a = S.ps[id]; if (!Array.isArray(a)) continue; for (const k in Pp) p[k] += num(a[Pp[k]]); }
  const fpos = {}; for (const k in (S.fs || {})) { const ps = k.split('@')[1], a = S.fs[k]; const o = fpos[ps] || (fpos[ps] = {}); for (const f in FDI) o[f] = num(o[f]) + num(a[FDI[f]]); }
  const one1 = b.H - b.D - b.T - b.HR, bip = b.AB - b.K - b.HR + b.SF;
  const st = S.st || {}; let tg = 0; try { for (const t in st) { const r = st[t]; if (Array.isArray(r)) tg += num(r[0]) + num(r[1]) + num(r[2]); else if (r && typeof r === 'object') tg += num(r.w) + num(r.l) + num(r.d); } } catch (e) { }
  const stats = {
    PA: b.PA, AVG: r3(b.H / b.AB), OBP: r3((b.H + b.BB + b.HBP) / (b.AB + b.BB + b.HBP + b.SF)), SLG: r3((one1 + 2 * b.D + 3 * b.T + 4 * b.HR) / b.AB),
    BABIP: r3((b.H - b.HR) / bip), HR_PA: r4(b.HR / b.PA), K_PA: r4(b.K / b.PA), BB_PA: r4(b.BB / b.PA), HBP_PA: r4(b.HBP / b.PA),
    hitMix: { '1B': r3(one1 / b.H), '2B': r3(b.D / b.H), '3B': r3(b.T / b.H), HR: r3(b.HR / b.H) }, IFH_H: r3(b.IFH / b.H),
    GB_FB: r3(b.GB / Math.max(1, b.FB)), batted: { GB: b.GB, FB: b.FB, LD: b.LD }, spray: { PULL: b.PULL, CENT: b.CENT, OPPO: b.OPPO },
    SB: b.SB, CS: b.CS, SBpct: r3(b.SB / Math.max(1, b.SB + b.CS)), GIDP: b.DP, SF: b.SF, SH: b.SH, XBT_XBO: r3(b.XBT / Math.max(1, b.XBO)), XBO: b.XBO, XBT: b.XBT, OOB: b.OOB,
    ERA: Math.round(p.ER * 27 / p.OUT * 100) / 100, R9: Math.round(p.R * 27 / p.OUT * 100) / 100, teamGames: tg, R_G: tg ? Math.round(p.R / tg * 100) / 100 : null,
    E_total: Object.values(fpos).reduce((s, o) => s + o.E, 0), DP_total_fld: Object.values(fpos).reduce((s, o) => s + o.DP, 0), fieldByPos: fpos,
  };
  const stateHash = hash(JSON.stringify([S.st, S.bs, S.ps, S.done, Object.values(N.L.players).map(q => [q.n, q.con, q.pow, q.ctl, q.team, q.inj, q.tr]), H._rngState()]));
  return { seed, done: S.done, N: S.N, ms: { newSeason: Number((t1 - t0) / 1000000n), season: Number((t2 - t1) / 1000000n) }, rss: Math.round(process.memoryUsage().rss / 1048576), stats, stateHash };
}
(async () => {
  const seed = +seedS, out = { label, leagueYear: +lgY, node: process.version };
  out.run = await one(seed);
  if (rep === '1') { const r2 = await one(seed); out.repeat = { stateHash: r2.stateHash, same: r2.stateHash === out.run.stateHash, ms: r2.ms }; }
  fs.writeFileSync(outF, JSON.stringify(out, null, 1));
  const s = out.run.stats; console.log(`${label} seed${seed} done=${out.run.done}/${out.run.N} AVG=${s.AVG} BABIP=${s.BABIP} HR/PA=${s.HR_PA} R/G=${s.R_G} ERA=${s.ERA} E=${s.E_total} season=${out.run.ms.season}ms hash=${out.run.stateHash}${out.repeat ? ' repeat=' + (out.repeat.same ? 'SAME' : 'DIFF') : ''}`);
  process.exit(0);
})().catch(e => { console.log('ERROR ' + (e && e.stack || e)); process.exit(1); });
