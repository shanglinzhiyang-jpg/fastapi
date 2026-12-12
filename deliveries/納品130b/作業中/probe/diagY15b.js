// G Y（cmp2 と同じ 4 条件）を走らせ、止まった時点の top 打者の inj と一軍かを出す。使い方: node diagY15b.js <HD> <strategy> <seed>
const path = require('path'); const [HD, STRAT, SEED] = process.argv.slice(2);
const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
(async () => { const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave('saves/G2005_0531.json'); const N = h._N(), my = h._myTeam(N), T = N.L.teams[my], S = N.S, B = h.ev('B'), Pp = h.ev('Pp');
  const bats = T.bat.slice().sort((a, b) => ((S.bs[b] || [])[B.PA] || 0) - ((S.bs[a] || [])[B.PA] || 0)), pits = T.pit.slice().sort((a, b) => ((S.ps[b] || [])[Pp.GS] || 0) - ((S.ps[a] || [])[Pp.GS] || 0));
  const top = bats[0], sec = bats[1], ace = pits[0];
  const Y = [{ id: 'y1', tier: 'HARD', type: 'batter', stat: 'hitGames', player: top, op: 'ge', value: 8 }, { id: 'y2', tier: 'HIGH', type: 'batter', stat: 'AVG', player: sec, op: 'ge', value: 0.35 }, { id: 'y3', tier: 'NORMAL', type: 'team', stat: 'L', op: 'le', value: 3 }, { id: 'y4', tier: 'SOFT', type: 'pitcher', stat: 'K', player: ace, op: 'ge', value: 12 }];
  const spec = { period: { games: 8 }, maxTries: 200, seed: +SEED, strategy: STRAT, onBudget: 'playOut', signals: false, conditions: Y };
  const p0 = N.L.players[top]; const inj0 = p0 && p0.inj;
  const r = await h.run({ command: 'campaignStart', args: spec });
  const N2 = h._N(), T2 = N2.L.teams[my], p = N2.L.players[top];
  process.stdout.write(JSON.stringify({ status: r.status, games: r.gamesCommitted, tries: r.tries, blocked: h._camp && h._camp.blocked && { game: h._camp.blocked.game, reason: h._camp.blocked.reason }, top, inj0, injNow: p && p.inj, inBat: T2.bat.includes(top), name: p && p.name }) + '\n'); process.exit(0);
})().catch(e => { process.stdout.write('ERR ' + (e && e.stack || e) + '\n'); process.exit(1); });
