// 元祖貧打の倍率の確認。node cal_hinpa.js <html> <mode:off|none|aug|open10|blank> <days> <out.json>
const { boot, newMgrGame, days } = require('./lib'); const fs = require('fs');
(async () => { const [file, mode, nd, out] = process.argv.slice(2); const B = await boot(file, { seed: 7 + mode.length });
  const L = {}; for (const t of ['G', 'T', 'D', 'YB', 'C', 'S', 'H', 'L', 'F', 'M', 'Bu', 'BW']) L[t] = 1987;
  await newMgrGame(B.p, { team: 'D', league: L }); await days(B.p, 1);
  await B.ev(`(()=>{ const N=CUR_N; npbCfg(N).hinpa = ${mode === 'off' ? "'off'" : "'on'"}; window.__HINPA_FORCE = ${['aug', 'open10', 'blank'].includes(mode) ? `'${mode}'` : 'null'}; window.__HLOG = []; const f = tmAfterGame; tmAfterGame = function (N, S, cur, res, live) { try { if (cur.kind === 'R' && (cur.h === 'T' || cur.a === 'T')) { let pa=0,ab=0,h=0,rab=0,rh=0,hr=0; for (const [id,b] of Object.entries(res.bl||{})) { const p=N.L.players[id]; if(!p||p.team!=='T') continue; pa+=b[0]; ab+=b[1]; h+=b[2]; hr+=b[4]; const x=res.bx&&res.bx[id]; if(x){ rab+=x[7]; rh+=x[8]; } } window.__HLOG.push({ g: tmTeamGames(S,'T'), m: kmMonth(CUR_G), r: cur.h==='T'?res.hs:res.as, ra: cur.h==='T'?res.as:res.hs, pa, ab, h, rab, rh, hr }); } } catch (e) {} return f.apply(this, arguments); }; return 1; })()`);
  for (let i = 0; i < +nd; i++) await days(B.p, 1);
  const L2 = await B.ev(`window.__HLOG`); const sum = k => L2.reduce((s, x) => s + x[k], 0);
  const R = { mode, games: L2.length, rpg: +(sum('r') / L2.length).toFixed(2), avg: +(sum('h') / sum('ab')).toFixed(3), risp: +(sum('rh') / Math.max(1, sum('rab'))).toFixed(3), rab: sum('rab'), hpg: +(sum('h') / L2.length).toFixed(1), hrpg: +(sum('hr') / L2.length).toFixed(2), zero: L2.filter(x => x.r === 0).length, h10: L2.filter(x => x.h >= 10).length, block: await B.ev(`HINPA_BLOCK.n`), first: L2.slice(0, 3) };
  fs.writeFileSync(out, JSON.stringify(R)); console.log(JSON.stringify(R)); process.exit(0); })();
