// diag_cmp.js と同じ条件で流し、止まったあと（6試合を確定した状態）で、y1 の選手（top）が一軍にいるか・けが・次の試合の打順に入るかを出す（調べるためだけ）
const path = require('path'), fs = require('fs'); const [HD, SAVE, SET, SEED, STRAT, DIR, OUT] = process.argv.slice(2);
const src = fs.readFileSync(path.join(__dirname, 'cmp.js'), 'utf8'); const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
(async () => { const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave(SAVE); let N = h._N(); const my = h._myTeam(N), T = N.L.teams[my], S = N.S, B = h.ev('B'), Pp = h.ev('Pp');
  const bats = T.bat.slice().sort((a, b) => ((S.bs[b] || [])[B.PA] || 0) - ((S.bs[a] || [])[B.PA] || 0)), pits = T.pit.slice().sort((a, b) => ((S.ps[b] || [])[Pp.GS] || 0) - ((S.ps[a] || [])[Pp.GS] || 0));
  const top = bats[0], sec = bats[1], ace = pits[0]; const sets = eval('({' + src.split('const sets = {')[1].split('};')[0] + '})');
  const spec = { period: { games: 8 }, maxTries: 200, seed: +SEED, strategy: STRAT, onBudget: 'playOut', signals: false, conditions: sets[SET], dir: DIR, overwrite: true };
  const r = await h.run({ command: 'campaignStart', args: spec }); N = h._N(); const S2 = N.S, T2 = N.L.teams[my];
  const pl = N.L.players[top] || null; const o = { top, status: r.status, games: r.gamesCommitted, inFirst: T2.bat.includes(top), inFarm: (T2.fb || []).includes(top), inj: S2.I && S2.I[top] !== undefined ? S2.I[top] : null, fat: S2.fat && S2.fat[top] !== undefined ? S2.fat[top] : null, plKeys: pl ? Object.keys(pl).slice(0, 40) : null, plInj: pl ? (pl.inj ?? pl.injury ?? pl.ij ?? null) : null };
  // 次の試合を1回だけ試行して、top が打席に立つか
  try { const tb = await h.run({ command: 'trialBegin', args: {} }); const tr = await h.run({ command: 'trialRun', args: { games: 1, seed: 12345 } }); const N3 = h._N(); const bs3 = N3.S.bs[top] || []; o.trialPA = (bs3[B.PA] || 0) - ((S2.bs[top] || [])[B.PA] || 0); await h.run({ command: 'trialEnd', args: {} }); } catch (e) { o.trialErr = String(e && e.message || e); }
  fs.writeFileSync(OUT, JSON.stringify(o, null, 1)); process.stdout.write(JSON.stringify(o).slice(0, 1500) + '\n'); process.exit(0);
})().catch(e => { process.stdout.write('ERR ' + (e && e.stack || e) + '\n'); process.exit(1); });
