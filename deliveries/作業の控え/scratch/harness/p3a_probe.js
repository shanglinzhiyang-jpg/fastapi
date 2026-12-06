const { boot, newMgrGame, days } = require('/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/harness/lib');
(async () => { const B = await boot('../out/dot-npb.O9.html', { seed: 5 });
  const L = {}; for (const t of ['G','T','D','YB','C','S','H','L','F','M','Bu','BW']) L[t] = 2004;
  await newMgrGame(B.p, { team: 'D', league: L });
  const r = await B.ev(`(()=>{ const N=CUR_N, T=N.L.teams[N.mgr.team]; const pick=id=>{const p=N.L.players[id]; return JSON.stringify(p)}; return { bat: pick(T.bat[0]), cat: pick(T.bat.find(id=>N.L.players[id].pos==='C')), pit: pick(T.pit[0]), fb: pick(T.fb[0]), keys:Object.keys(N.mgr), md: N.S&&N.S.curMd, day: tmNowDay(N), sizes:[T.bat.length,T.pit.length,T.fb.length,T.fp.length], rules: Object.keys(OFF_RULESETS.npb2025||{}).slice(0,40) } })()`);
  console.log(JSON.stringify(r, null, 1).slice(0, 4500)); process.exit(0); })();
