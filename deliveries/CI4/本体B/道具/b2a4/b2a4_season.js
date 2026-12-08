// CI4 本体B-2a-4 の写し（b2a/下書き/b2a_season.js から。計画 deliveries/CI4/本体B/CI4_BODY_B2a4_PLAN.md の T6・T12 の支え）：--mode default を足した（newSeason のあと setCi4Mode を呼ばない＝新しいゲームの初期値のまま。getCi4Mode の答えを modeSeen に書く）。ほかは同じ。
// 元：CI4 本体B-2a の試験の道具の下書き（計画 deliveries/CI4/本体B/CI4_BODY_B2a_PLAN.md §4 の T3・T4・T6・T7・T8・T9・T13）。ゲームのコードは変えない（読むだけ。T4 だけ試験の旗を立てる）。
// node b2a_season.js <headlessDir> <out.json> --mode strict|legacy [--year 2004] [--seed 601] [--team G] [--span season|month|days] [--months 1] [--days 30] [--post 1]
//        [--opts '{"pitchEngine":1,"batterBrain":2,"pitcherBrain":2,"counterLead":2}'] [--phys physics-v1] [--bias 1]
//  ・新しいシーズン → モード → （AI の設定・物理のモード・試験の旗）→ 進める → getCi4Guard（strict の試合だけ・ほかの試合だけ・全部）と、
//    リーグの成績（一軍の打撃・投球の記録 N.S.bs・N.S.ps の合計）と、層ごとの四球率（投手の制球 ctl・打者の長打力 pow の3つの層。層の切れ目はシーズンの初めの能力の三分位）を書く。
//  ・状態の指紋（セーブの文字の sha256・乱数の状態）も書く（T7 の決まった答え）。書いた時刻はファイルの保存の時刻を見ること。
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const a = process.argv.slice(2), hd = a[0], outF = a[1], opt = (k, d) => { const i = a.indexOf('--' + k); return i > 1 ? a[i + 1] : d; };
const hh = s => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16);
const run = async (H, command, args) => { const r = await H.run({ command, args: args || {} }); if (!r || r.ok === false) throw new Error(command + ' ' + JSON.stringify(r && (r.error || r.err))); return r; };
const hr = () => Number(process.hrtime.bigint()) / 1e6;
(async () => {
  const mode = opt('mode', 'legacy'), year = Number(opt('year', 2004)), seed = Number(opt('seed', 601)), team = opt('team', 'G'), span = opt('span', 'season'),
    days = Number(opt('days', 30)), months = Number(opt('months', 1)), post = opt('post', '0') === '1', opts = opt('opts', null), phys = opt('phys', null), bias = opt('bias', '0') === '1';
  if (!['strict', 'legacy', 'shadow', 'default'].includes(mode)) throw new Error('mode');
  const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
  const H = new DotHeadless({ seed, quiet: true }), cfg = { team }; if (year !== 2004) cfg.leagueYear = year;
  const t0 = hr();
  await run(H, 'newSeason', cfg);
  if (mode !== 'legacy' && mode !== 'default') await run(H, 'setCi4Mode', { mode });
  if (mode === 'legacy') await run(H, 'setCi4Mode', { mode: 'legacy' });   // B-2a-4：新しいゲームの初期値が strict になったので、legacy は明示する（土台では何もしないのと同じ）
  const modeSeen = (await run(H, 'getCi4Mode', {})); const seenMode = modeSeen.mode, seenInSave = modeSeen.inSave;
  const N = H._N();
  if (opts) { const o = JSON.parse(opts); N.gopt = Object.assign({}, N.gopt || {}, o); }
  if (phys) await run(H, 'setPhysicsMode', { mode: phys });
  if (bias) H.w.__CI4G_TEST_BIAS = true;
  // 層の切れ目（シーズンの初めの能力。同じ種・同じ年なら strict と legacy で同じ）
  const P0 = N.L.players, num = v => { const x = Number(v); return Number.isFinite(x) ? x : null; };
  const ter = xs => { const s = xs.filter(x => x != null).sort((p, q) => p - q); return s.length < 3 ? null : [s[Math.floor(s.length / 3)], s[Math.floor(s.length * 2 / 3)]]; };
  const ab0 = {}; for (const [id, p] of Object.entries(P0)) if (p && typeof p === 'object') ab0[id] = { P: p.pos === 'P', ctl: num(p.ctl), pow: num(p.pow) };
  const cutC = ter(Object.values(ab0).filter(x => x.P).map(x => x.ctl)), cutP = ter(Object.values(ab0).filter(x => !x.P).map(x => x.pow));
  const tier = (v, c) => v == null || !c ? null : v < c[0] ? 'low' : v < c[1] ? 'mid' : 'high';
  // 集める（中央の禁止の集計・リーグの成績・層ごとの四球率）。進めたところで1回ずつ呼ぶ
  const B = H.ev('B'), Pp = H.ev('Pp');
  const collect = async () => {
    const G = {}; for (const m of ['strict', 'other', 'all']) G[m] = await H.run({ command: 'getCi4Guard', args: { mode: m } });
    const S = H._N().S, sum = (tab, idx) => { let x = 0; for (const r of Object.values(tab || {})) if (Array.isArray(r)) x += Number(r[idx]) || 0; return x; };
    const bt = k => sum(S.bs, B[k]), pt = k => sum(S.ps, Pp[k]);
    const PA = bt('PA'), AB = bt('AB'), Hh = bt('H'), D2 = bt('D'), T3 = bt('T'), HR = bt('HR'), BB = bt('BB'), K = bt('K'), HBP = bt('HBP'), SF = bt('SF'), R = bt('R');
    const OUT = pt('OUT'), ER = pt('ER'), GS = pt('GS'), pBB = pt('BB'), pBF = pt('BF');
    const lg = { PA, AB, H: Hh, HR, BB, K, HBP, SF, R, OUT, ER, teamGames: GS,
      bbPA: PA ? BB / PA : null, kPA: PA ? K / PA : null, hrPA: PA ? HR / PA : null, era: OUT ? ER * 27 / OUT : null, rG: GS ? R / GS : null,
      avg: AB ? Hh / AB : null, obp: (AB + BB + HBP + SF) ? (Hh + BB + HBP) / (AB + BB + HBP + SF) : null, slg: AB ? (Hh + D2 + 2 * T3 + 3 * HR) / AB : null, pitBBperBF: pBF ? pBB / pBF : null };
    const strat = { pitCtl: { low: [0, 0], mid: [0, 0], high: [0, 0], none: [0, 0] }, batPow: { low: [0, 0], mid: [0, 0], high: [0, 0], none: [0, 0] }, cutCtl: cutC, cutPow: cutP };
    for (const [id, r] of Object.entries(S.ps || {})) if (Array.isArray(r)) { const t = tier(ab0[id] && ab0[id].ctl, cutC) || 'none'; strat.pitCtl[t][0] += Number(r[Pp.BB]) || 0; strat.pitCtl[t][1] += Number(r[Pp.BF]) || 0; }
    for (const [id, r] of Object.entries(S.bs || {})) if (Array.isArray(r)) { const t = tier(ab0[id] && ab0[id].pow, cutP) || 'none'; strat.batPow[t][0] += Number(r[B.BB]) || 0; strat.batPow[t][1] += Number(r[B.PA]) || 0; }
    return { guard: G, lg, strat, day: H._N().day == null ? null : H._N().day, fp: { save: hh(H.saveText()), rng: String(H._rngState()) } };
  };
  // 進める。reg＝公式戦の終わり（T8・T9 はこれを使う。ポストシーズンの前）、post＝ポストシーズンのあと（T3 の中央の数はこれを使う。集計は合計）
  let reg = null, postR = null;
  if (span === 'season') { await run(H, 'finishSeason', {}); reg = await collect(); if (post) { await run(H, 'finishPostseason', {}); postR = await collect(); } }
  else if (span === 'month') { for (let i = 0; i < months; i++) await run(H, 'advanceMonth', {}); reg = await collect(); }
  else if (span === 'days') { await run(H, 'advanceGames', { n: days }); reg = await collect(); }   // advanceGames の引数は n（試合の数。README の「進め方の単位」。--days はこの n に渡す）
  else throw new Error('span');
  const t1 = hr(), last = postR || reg, G = last.guard, lg = reg.lg;
  const o = { hd: path.basename(hd), mode, modeSeen: seenMode, modeInSave: seenInSave, year, seed, team, span, days: span === 'days' ? days : null, months: span === 'month' ? months : null, post, opts: opts ? JSON.parse(opts) : null, phys, bias,
    guardVer: G.all && G.all.ver || null, reg, post: postR, last: { guard: G, fp: last.fp, day: last.day }, fp: last.fp, errors: (H.errors || []).slice(0, 20), ms: Math.round(t1 - t0) };
  fs.writeFileSync(outF, JSON.stringify(o));
  const gk = (mode === 'strict' || (mode === 'default' && seenMode === 'strict')) ? 'strict' : 'other';
  const A = G[gk] && G[gk].auto;
  console.log('B2A_SEASON', o.hd, mode, year, seed, span, 'auto', A ? `n=${A.n} req=${A.reqCenter} agr=${A.agrCenter} alt=${A.altCenter} act=${A.actCenter}/${A.actN}` : 'none',
    'bbPA', lg.bbPA && lg.bbPA.toFixed(4), 'kPA', lg.kPA && lg.kPA.toFixed(4), 'hrPA', lg.hrPA && lg.hrPA.toFixed(4), 'era', lg.era && lg.era.toFixed(3), 'rG', lg.rG && lg.rG.toFixed(3), 'fp', o.fp.save, `${o.ms}ms`);
  process.exit(0);
})().catch(e => { console.error('ERR', e.stack); process.exit(1); });
