const { boot, newMgrGame, days } = require('./lib');
(async () => {
  const { b, p, errs, ev } = await boot(process.argv[2]);
  await newMgrGame(p, { team: 'T', league: { T: 1987 } });
  await p.waitForTimeout(500);
  console.log(await ev(`(()=>{const N=window.__game.state.npb; return {mgr:!!N.mgr, team:N.mgr&&N.mgr.team, y:N.S&&N.S.y, N:N.S&&N.S.N, done:N.S&&N.S.done, day:window.__game.state.day, keysS:Object.keys(N.S||{}).slice(0,80)}})()`));
  const t0 = Date.now(); await days(p, 30); console.log('30 days ms', Date.now() - t0);
  console.log(await ev(`(()=>{const N=window.__game.state.npb,S=N.S; return {day:window.__game.state.day, done:S.done, N:S.N, st:S.st&&S.st.T, mgrNote:S.mgrNote&&S.mgrNote.T}})()`));
  console.log(errs.slice(0, 10).join('\n'));
  await b.close();
})();
