// 納品131：条件の型（テンプレート）からキャンペーンの spec を作る。選手は、セーブの時点の成績の順位で選ぶ（球団・年によらず同じ作り方）。
// 使い方: node gen_specs.js <HD> <save> <template> <seed> <out.json>
//  型：X・Y（130 の比べと同じ。開発・調整用）／Z・W（最終評価用の短い複合）／BL（B と同じ作りの難しい月間）／CL（C と同じ作りの投手の月間）
//      EA（年間の複合）／LT50・LT100（長期）／FF（けが・日程の変動）／FG1〜FG4（不可能と、不可能でない難しい条件）／DUR（耐久：D10k と同じ作り）
const path = require('path'), fs = require('fs'); const [HD, SAVE, TPL, SEED, OUT] = process.argv.slice(2);
const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
(async () => {
  const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave(SAVE); const N = h._N(), my = h._myTeam(N), T = N.L.teams[my], S = N.S, B = h.ev('B'), Pp = h.ev('Pp');
  const bs = id => (S && S.bs && S.bs[id]) || [], ps = id => (S && S.ps && S.ps[id]) || [];
  /* 開幕前・開幕直後のセーブ（今季の成績が無いか、自分の試合が 3 以下で順位をつけられない）：打者は打つ力（con+pow+eye）、投手は先発の候補（sta の上位 6 人）のうち球の力（vel+ctl+brk）が一番の人をエース、
     残りで球の力が一番の人を抑え・二番の人を中継ぎにする（試験の結果を見る前に決めた規則） */
  const pre = !(S && S.bs) || h._myGames(N) <= 3, PL = id => N.L.players[id] || {}, offA = id => (+PL(id).con || 0) + (+PL(id).pow || 0) + (+PL(id).eye || 0), pitA = id => (+PL(id).vel || 0) + (+PL(id).ctl || 0) + (+PL(id).brk || 0);
  const byId = (a, b) => String(a).localeCompare(String(b));
  if (pre) {
    const bats0 = T.bat.slice().sort((a, b) => offA(b) - offA(a) || byId(a, b));
    const sp6 = T.pit.slice().sort((a, b) => (+PL(b).sta || 0) - (+PL(a).sta || 0) || byId(a, b)).slice(0, 6);
    const ace0 = sp6.slice().sort((a, b) => pitA(b) - pitA(a) || byId(a, b))[0];
    const rp = T.pit.filter(id => !sp6.includes(id)).sort((a, b) => pitA(b) - pitA(a) || byId(a, b));
    globalThis.__pre = { bats: bats0, pits: [ace0, ...sp6.filter(x => x !== ace0)], cl: rp[0], rel: rp[1] };
  }
  const bats = T.bat.slice().sort((a, b) => (bs(b)[B.PA] || 0) - (bs(a)[B.PA] || 0) || String(a).localeCompare(String(b)));
  const pits = T.pit.slice().sort((a, b) => (ps(b)[Pp.GS] || 0) - (ps(a)[Pp.GS] || 0) || String(a).localeCompare(String(b)));
  const cl = T.pit.slice().sort((a, b) => (ps(b)[Pp.SV] || 0) - (ps(a)[Pp.SV] || 0) || (ps(b)[Pp.G] || 0) - (ps(a)[Pp.G] || 0) || String(a).localeCompare(String(b)))[0];
  const rel = T.pit.filter(id => id !== cl && !(ps(id)[Pp.GS] > 0)).sort((a, b) => (ps(b)[Pp.G] || 0) - (ps(a)[Pp.G] || 0) || String(a).localeCompare(String(b)))[0];
  const PRE = globalThis.__pre; const [b1, b2, b3] = PRE ? PRE.bats : bats, ace = PRE ? PRE.pits[0] : pits[0];
  const cl2 = PRE ? PRE.cl : cl, rel2 = PRE ? PRE.rel : rel;
  const sch = h._cmpSchedule(N, my).games, nextMonth = sch.length ? sch[0].date.slice(0, 7) : null, gm = m => sch.filter(g => g.date.slice(0, 7) === m).length;
  const injured = [...(T.bat || []), ...(T.fb || [])].filter(id => N.L.players[id] && +N.L.players[id].inj > 0).sort((a, b) => (bs(b)[B.PA] || 0) - (bs(a)[B.PA] || 0));
  const c = (id, tier, type, stat, op, value, extra) => ({ id, tier, type, stat, op, ...(value != null ? { value } : {}), ...(extra || {}) });
  let spec;
  switch (TPL) {
    case 'X': spec = { period: { games: 8 }, maxTries: 200, onBudget: 'playOut', conditions: [c('x1', 'HARD', 'team', 'W', 'ge', 5), c('x2', 'HIGH', 'batter', 'HR', 'ge', 2, { player: b1 }), c('x3', 'NORMAL', 'team', 'RS', 'ge', 40), c('x4', 'SOFT', 'team', 'shutoutW', 'ge', 1)] }; break;
    case 'Y': spec = { period: { games: 8 }, maxTries: 200, onBudget: 'playOut', conditions: [c('y1', 'HARD', 'batter', 'hitGames', 'ge', 8, { player: b1 }), c('y2', 'HIGH', 'batter', 'AVG', 'ge', 0.35, { player: b2 }), c('y3', 'NORMAL', 'team', 'L', 'le', 3), c('y4', 'SOFT', 'pitcher', 'K', 'ge', 12, { player: ace })] }; break;
    case 'Z': spec = { period: { games: 10 }, maxTries: 250, onBudget: 'playOut', conditions: [c('z1', 'HARD', 'team', 'W', 'ge', 6), c('z2', 'HIGH', 'batter', 'RBI', 'ge', 6, { player: b2 }), c('z3', 'NORMAL', 'team', 'HR', 'ge', 10), c('z4', 'SOFT', 'pitcher', 'K', 'ge', 14, { player: ace })] }; break;
    case 'W': spec = { period: { games: 15 }, maxTries: 400, onBudget: 'playOut', conditions: [c('w1', 'HARD', 'batter', 'hitGames', 'ge', 12, { player: b1 }), c('w2', 'HIGH', 'team', 'ERA', 'le', 3.2), c('w3', 'NORMAL', 'team', 'L', 'le', 6), c('w4', 'SOFT', 'pitcher', 'SV', 'ge', 4, { player: cl2 })] }; break;
    case 'BL': { const G = gm(nextMonth); spec = { period: { month: nextMonth }, maxTries: 5000, conditions: [c('f1', 'HARD', 'team', 'L', 'ge', G - 3), c('f2', 'HIGH', 'team', 'shutoutL', 'ge', 10), c('f3', 'HIGH', 'batter', 'hitlessPA', 'ge', 40, { player: b1 }), c('f4', 'HARD', 'batter', 'HR', 'none', null, { player: b1 }), { id: 'f5', tier: 'HARD', type: 'usage', stat: 'slot', player: b3, slot: 4, op: 'every' }, c('f6', 'HARD', 'batter', 'HR', 'none', null, { player: b2 })] }; break; }
    case 'CL': spec = { period: { month: nextMonth }, maxTries: 1500, conditions: [{ id: 'c1', tier: 'HARD', type: 'usage', stat: 'closer', player: cl2, op: 'every' }, c('c2', 'HIGH', 'pitcher', 'SV', 'ge', 5, { player: cl2 }), { id: 'c3', tier: 'HIGH', type: 'pitcher', stat: 'ERA', player: ace, op: 'range', min: 2, max: 3.5 }, c('c4', 'NORMAL', 'pitcher', 'scorelessOuts', 'ge', 15, { player: rel2 })] }; break;
    case 'EA': { const G = sch.length, w0 = Math.round(G * 0.5); spec = { period: { season: true }, maxTries: 6000, conditions: [{ id: 'e1', tier: 'HARD', type: 'team', stat: 'W', op: 'range', min: w0 - 3, max: w0 + 5 }, c('e2', 'HIGH', 'batter', 'HR', 'ge', 30, { player: b1 }), { id: 'e3', tier: 'HIGH', type: 'batter', stat: 'AVG', player: b2, op: 'range', min: 0.3, max: 0.33 }, c('e4', 'NORMAL', 'pitcher', 'SV', 'ge', 30, { player: cl2 }), { id: 'e5', tier: 'HARD', type: 'usage', stat: 'slot', player: b3, slot: 4, op: 'every' }, c('e6', 'NORMAL', 'team', 'winStreak', 'ge', 8)] }; break; }
    case 'LT50': case 'LT100': { const G = TPL === 'LT50' ? 50 : 100; spec = { period: { games: G }, maxTries: G * 40, conditions: [c('l1', 'HARD', 'team', 'W', 'ge', Math.round(G * 0.6)), c('l2', 'HIGH', 'batter', 'HR', 'ge', Math.round(G * 0.2), { player: b1 }), c('l3', 'NORMAL', 'pitcher', 'W', 'ge', Math.round(G / 10), { player: ace }), c('l4', 'SOFT', 'team', 'shutoutW', 'ge', Math.round(G / 25))] }; break; }
    case 'FF': { const G = gm(nextMonth), tp = injured[0] || b1; spec = { period: { month: nextMonth }, maxTries: 3000, conditions: [c('g1', 'HARD', 'team', 'W', 'ge', Math.round(G * 0.55)), c('g2', 'HIGH', 'batter', 'H', 'ge', 12, { player: tp }), c('g3', 'NORMAL', 'team', 'RS', 'ge', 4 * G), c('g4', 'SOFT', 'pitcher', 'K', 'ge', 20, { player: ace })], note: { injuredTarget: !!injured[0], inj: injured[0] ? +N.L.players[injured[0]].inj : 0 } }; break; }
    case 'FG1': spec = { period: { games: 10 }, maxTries: 300, conditions: [c('h1', 'HARD', 'team', 'W', 'ge', 15)] }; break;
    case 'FG2': spec = { period: { games: 10 }, maxTries: 300, conditions: [c('h1', 'HARD', 'team', 'W', 'ge', 6), c('h2', 'HARD', 'team', 'L', 'ge', 6)] }; break;
    case 'FG3': spec = { period: { games: 10 }, maxTries: 300, conditions: [c('h1', 'HARD', 'pitcher', 'W', 'ge', 1, { player: b1 })] }; break;
    case 'FG4': spec = { period: { games: 10 }, maxTries: 300, onBudget: 'pause', conditions: [c('h1', 'HARD', 'team', 'W', 'ge', 10)] }; break;
    case 'DUR': spec = { period: { games: 100 }, maxTries: 10000, perGameMax: 400, conditions: [{ id: 'd1', tier: 'HARD', type: 'usage', stat: 'slot', player: b3, slot: 4, op: 'every' }, c('d2', 'HIGH', 'team', 'W', 'ge', 90), c('d3', 'NORMAL', 'batter', 'HR', 'ge', 30, { player: b1 }), c('d4', 'SOFT', 'team', 'RS', 'ge', 700)] }; break;
    default: throw new Error('型がない：' + TPL);
  }
  spec.seed = +SEED; spec.signals = false; spec.template = TPL; spec.save = path.basename(SAVE);
  fs.writeFileSync(OUT, JSON.stringify(spec)); process.stdout.write(JSON.stringify({ tpl: TPL, save: spec.save, seed: spec.seed, period: spec.period, conds: spec.conditions.map(x => `${x.id}:${x.tier}:${x.stat}${x.player ? '@' + x.player : ''}${x.value != null ? x.op + x.value : x.op}`).join(' ') }) + '\n'); process.exit(0);
})().catch(e => { process.stdout.write('ERR ' + (e && e.stack || e) + '\n'); process.exit(1); });
