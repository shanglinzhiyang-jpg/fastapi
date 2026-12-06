const { boot, newMgrGame, days } = require('./lib');
(async () => { const B = await boot(process.argv[2], { seed: 7 });
  const L = {}; for (const t of ['G','T','D','YB','C','S','H','L','F','M','Bu','BW']) L[t] = 1987;
  await newMgrGame(B.p, { team: 'D', league: L });
  await B.ev(`(()=>{ window.__TG = []; const f = tmAfterGame; tmAfterGame = function (N, S, cur, res) { try { if (cur.kind === 'R' && (cur.h === 'T' || cur.a === 'T')) { const sd = cur.h === 'T' ? 0 : 1; let er = 0, out = 0; for (const [id, v] of Object.entries(res.pl || {})) { const p = N.L.players[id]; if (p && p.team === 'T') { out += num(v[1]); er += num(v[4]); } } window.__TG.push([tmTeamGames(S,'T'), kmMonth(CUR_G), er, out, num(res.err && res.err[sd])]); } } catch (e) { window.__TGE = String(e); } return f.apply(this, arguments); }; return 1; })()`);
  for (let i = 0; i < 25; i++) await days(B.p, 1);
  console.log(JSON.stringify(await B.ev(`[window.__TG, window.__TGE||null, toraStore(CUR_N).owa, TORA_BLOCK.n]`)).slice(0, 1500), B.errs.slice(0, 3)); process.exit(0); })();
