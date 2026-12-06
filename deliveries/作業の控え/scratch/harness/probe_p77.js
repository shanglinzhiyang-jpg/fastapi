const { boot, days } = require('./lib'); const fs = require('fs');
(async () => { const [file, st, id] = process.argv.slice(2); const B = await boot(file, { seed: 11 });
  await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, fs.readFileSync(st, 'utf8')); await B.p.waitForTimeout(300);
  let last = ''; for (let i = 0; i < 60; i++) { const s = await B.ev(`(()=>{ const N=window.__game.state.npb, p=N.L.players['${id}'], P2=offP2(N); return { md:N.S.curMd, exists:!!p, team:p?p.team:null, fr:p?p.fr:null, rel:P2.rel['${id}']||null, hx:p?(p.hx||[]).slice(-2):null }; })()`); const k = JSON.stringify([s.exists, s.team, s.rel && s.rel.st]); if (k !== last) { console.log(JSON.stringify(s).slice(0, 500)); last = k; } if (s.md >= 119) break; await days(B.p, 1); }
  await B.b.close(); })();
