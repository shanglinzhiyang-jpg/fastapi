const { boot, days } = require('./lib'); const fs = require('fs');
async function load(file, json, seed) { const B = await boot(file, { seed }); await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, json); await B.p.waitForTimeout(300); return B; }
(async () => { const B = await load(process.argv[2], fs.readFileSync(process.argv[3], 'utf8'), 7);
  console.log(JSON.stringify(await B.ev(`['p79','p111','p86','p124'].map(id=>{ const p=CUR_N.L.players[id]; return [id,p&&p.age,p&&p.retAnn,p&&p.retStay,p&&p.fr?1:0,p&&p.cw]; })`)));
  process.exit(0); })();
