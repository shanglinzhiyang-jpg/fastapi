// G Y15 smart（版 2）を走らせ、止まった時点の top 打者の状態を出す。使い方: node diagY15.js <HD> <strategy> <seed>
const path = require('path'); const [HD, STRAT, SEED] = process.argv.slice(2);
const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
(async () => { const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave('saves/G2005_0531.json'); const N = h._N(), my = h._myTeam(N), T = N.L.teams[my], S = N.S, B = h.ev('B');
  const bats = T.bat.slice().sort((a, b) => ((S.bs[b] || [])[B.PA] || 0) - ((S.bs[a] || [])[B.PA] || 0)); const top = bats[0];
  const spec = { period: { games: 8 }, maxTries: 200, seed: +SEED, strategy: STRAT, onBudget: 'playOut', signals: false, conditions: [{ id: 'y1', tier: 'HARD', type: 'batter', stat: 'hitGames', player: top, op: 'ge', value: 8 }] };
  const r = await h.run({ command: 'campaignStart', args: spec });
  const N2 = h._N(), T2 = N2.L.teams[my], P = N2.P && N2.P[top];
  const pick = o => { const x = {}; for (const k of Object.keys(o || {})) { const v = o[k]; if (/inj|rest|fat|cond|hurt|out|stat|body|day/i.test(k)) x[k] = typeof v === 'object' ? JSON.stringify(v).slice(0, 200) : v; } return x; };
  process.stdout.write(JSON.stringify({ status: r.status, games: r.gamesCommitted, tries: r.tries, blocked: h._camp && h._camp.blocked, top, inBat: T2.bat.includes(top), topKeys: P ? Object.keys(P).join(',') : 'noP', pick: pick(P) }) + '\n'); process.exit(0);
})().catch(e => { process.stdout.write('ERR ' + (e && e.stack || e) + '\n'); process.exit(1); });
