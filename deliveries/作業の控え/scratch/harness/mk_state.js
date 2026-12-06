// Simulate a manager season up to a target md and cache the save. node mk_state.js <html> <md> <out.json> [team]
const { boot, newMgrGame, days } = require('./lib');
const fs = require('fs');
(async () => {
  const [file, md, out, team] = process.argv.slice(2); const t0 = Date.now();
  const B = await boot(file, { seed: 7 }); await newMgrGame(B.p, { team: team || 'T' }); await days(B.p, 1);
  let guard = 0;
  while (guard++ < 400) { const s = await B.ev(`(()=>{ const S=(CUR_N||window.__game.state.npb).S; return { y:S.y, done:S.done, N:S.N, md:S.curMd }; })()`); if (s.done >= s.N && s.md >= +md) { console.log('reached', s); break; } await days(B.p, 2); if (guard % 20 === 0) console.log(guard, s, ((Date.now() - t0) / 1000) | 0, 's'); }
  const json = await B.p.evaluate(() => JSON.stringify(window.__game.state)); fs.writeFileSync(out, json);
  console.log('saved', out, json.length, 'errors', B.errs.slice(0, 5)); await B.b.close();
})().catch(e => { console.error(e); process.exit(1); });
