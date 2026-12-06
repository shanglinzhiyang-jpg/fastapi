// Track max roster size per team from md100 to next season md40. node probe_cap.js <html> <state> <seed> [off]
const { boot, days } = require('./lib'); const fs = require('fs');
(async () => { const [file, st, seed, off] = process.argv.slice(2); const B = await boot(file, { seed: +seed });
  if (off) await B.p.evaluate(() => { window.__TM_OFF = 1; });
  await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, fs.readFileSync(st, 'utf8')); await B.p.waitForTimeout(300);
  const over = [];
  for (let i = 0; i < 400; i++) { const s = await B.ev(`(()=>{ const N=CUR_N||window.__game.state.npb; const o={}; for (const t in N.L.teams) { const T=N.L.teams[t]; o[t]=[...T.bat,...T.pit,...(T.fb||[]),...(T.fp||[])].filter(x=>x!=='ME'&&!(N.L.players[x]&&N.L.players[x].retAnn===N.S.y&&N.S.curMd>=86)).length; } return { y:N.S.y, md:N.S.curMd, o }; })()`);
    for (const [t, n] of Object.entries(s.o)) if (n > 70) over.push([s.y, s.md, t, n]); if (s.y >= 2005 && s.md >= 40) break; await days(B.p, 1); }
  const uniq = {}; for (const [y, md, t, n] of over) { const k = t + y; if (!uniq[k]) uniq[k] = [y, md, t, n]; } console.log(off ? 'TM_OFF' : 'TM_ON', seed, JSON.stringify(Object.values(uniq)), 'errs', B.errs.slice(0, 2)); await B.b.close(); })();
