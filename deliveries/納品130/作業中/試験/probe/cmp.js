// 使い方: node cmp.js <HD> <save> <set:X|Y> <seed> <strategy> <out.json>
const path = require('path'), fs = require('fs'); const [HD, SAVE, SET, SEED, STRAT, OUT] = process.argv.slice(2);
const { DotHeadless } = require(path.join(HD, 'headless-api.js')); const hr = () => Number(process.hrtime.bigint()) / 1e6;
(async () => { const t0 = hr(); const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave(SAVE); const N = h._N(), my = h._myTeam(N), T = N.L.teams[my], S = N.S, B = h.ev('B'), Pp = h.ev('Pp');
  const bats = T.bat.slice().sort((a, b) => ((S.bs[b] || [])[B.PA] || 0) - ((S.bs[a] || [])[B.PA] || 0)), pits = T.pit.slice().sort((a, b) => ((S.ps[b] || [])[Pp.GS] || 0) - ((S.ps[a] || [])[Pp.GS] || 0));
  const top = bats[0], sec = bats[1], ace = pits[0];
  const sets = {
    X: [{ id: 'x1', tier: 'HARD', type: 'team', stat: 'W', op: 'ge', value: 5 }, { id: 'x2', tier: 'HIGH', type: 'batter', stat: 'HR', player: top, op: 'ge', value: 2 }, { id: 'x3', tier: 'NORMAL', type: 'team', stat: 'RS', op: 'ge', value: 40 }, { id: 'x4', tier: 'SOFT', type: 'team', stat: 'shutoutW', op: 'ge', value: 1 }],
    Y: [{ id: 'y1', tier: 'HARD', type: 'batter', stat: 'hitGames', player: top, op: 'ge', value: 8 }, { id: 'y2', tier: 'HIGH', type: 'batter', stat: 'AVG', player: sec, op: 'ge', value: 0.35 }, { id: 'y3', tier: 'NORMAL', type: 'team', stat: 'L', op: 'le', value: 3 }, { id: 'y4', tier: 'SOFT', type: 'pitcher', stat: 'K', player: ace, op: 'ge', value: 12 }] };
  const spec = { period: { games: 8 }, maxTries: 200, seed: +SEED, strategy: STRAT, onBudget: 'playOut', signals: false, conditions: sets[SET] };
  const r = await h.run({ command: 'campaignStart', args: spec }); const v = r.ok ? await h.run({ command: 'campaignVerify', args: {} }) : null;
  const o = { save: path.basename(SAVE), set: SET, seed: +SEED, strategy: STRAT, team: my, players: { top, sec, ace }, ok: r.ok, err: r.error || null, status: r.status, result: r.final && r.final.result, byTier: r.final && r.final.byTier, conds: r.final && r.final.conditions.map(c => [c.id, c.tier, c.status, c.value]), tries: r.tries, games: r.gamesCommitted, playOut: r.stop && r.stop.reason, how: h._camp ? h._camp.ledger.map(g => g.how + ':' + g.tried).join(' ') : null, verify: v && v.checks ? v.checks.every(x => x.ok) : null, sec: +((hr() - t0) / 1000).toFixed(1) };
  fs.writeFileSync(OUT, JSON.stringify(o)); process.stdout.write(JSON.stringify({ save: o.save, set: SET, seed: o.seed, st: STRAT, result: o.result, tries: o.tries, verify: o.verify, sec: o.sec }) + '\n'); process.exit(0);
})().catch(e => { process.stdout.write('ERR ' + (e && e.stack || e) + '\n'); process.exit(1); });
