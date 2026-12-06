// チーム特性「元祖貧打」の試験（強制なしの1シーズン）。node off_hinpa.js <html> <on|off> <year> <out.json>
const { boot, newMgrGame, days } = require('./lib'); const fs = require('fs');
(async () => { const [file, onoff, yr, out] = process.argv.slice(2); const B = await boot(file, { seed: 31 });
  const L = {}; for (const t of ['G', 'T', 'D', 'YB', 'C', 'S', 'H', 'L', 'F', 'M', 'Bu', 'BW']) L[t] = +yr;
  await newMgrGame(B.p, { team: 'D', league: L });
  await B.ev(`(()=>{ window.__HLOG = []; window.__G0 = {}; const f = tmAfterGame; tmAfterGame = function (N, S, cur, res, live) { try { if (cur.kind === 'R' && (cur.h === 'T' || cur.a === 'T')) { let ab=0,h=0,rab=0,rh=0,hr=0; for (const [id,b] of Object.entries(res.bl||{})) { const p=N.L.players[id]; if(!p||p.team!=='T') continue; ab+=b[1]; h+=b[2]; hr+=b[4]; const x=res.bx&&res.bx[id]; if(x){ rab+=x[7]; rh+=x[8]; } } window.__HLOG.push({ gAfter: tmTeamGames(S,'T'), ck: HINPA_C.key, cg: HINPA_C.g, gid: cur.gid, done: S.done, g: tmTeamGames(S,'T')+1, n: S.N, m: kmMonth(CUR_G), r: cur.h==='T'?res.hs:res.as, ab, h, rab, rh, hr }); } } catch (e) {} return f.apply(this, arguments); }; return 1; })()`);
  for (let i = 0; i < 3; i++) await days(B.p, 1);
  console.log(JSON.stringify(await B.ev(`[window.__HLOG, CUR_N.S.done, CUR_N.S.N, tmTeamGames(CUR_N.S,'T'), HINPA_C, typeof TM_CUR!=='undefined'?TM_CUR:null]`)).slice(0,2500)); process.exit(0); })();
