const { boot, newMgrGame } = require('./lib');
(async () => { const B = await boot(process.argv[2], { seed: 161 }); await newMgrGame(B.p, { team: 'T', league: { T: 2004 } });
  for (let i = 0; i < 6; i++) { const r = await B.ev(`(()=>{ const N=CUR_N; return { S: !!(N&&N.S), day: window.__game.state.day, hold: N&&N.mgr&&N.mgr.hold, lastDay: N&&N.lastDay, y: N&&N.S&&N.S.y }; })()`); console.log(i, JSON.stringify(r)); await B.p.waitForTimeout(1000); }
  process.exit(0); })();
