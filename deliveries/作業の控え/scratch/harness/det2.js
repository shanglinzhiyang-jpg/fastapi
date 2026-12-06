const { boot, newMgrGame, days } = require('./lib');
(async () => {
  const [fa, fb, nd] = process.argv.slice(2); const out = [];
  const one = async f => { const { b, p, ev } = await boot(f, { seed: 'det2', det: 1 }); await newMgrGame(p, { team: 'T', league: { T: 1987 } }); await ev(`(()=>{ if (typeof fdnaCfg==='function') fdnaCfg(CUR_N).on=0; return 1; })()`); const tr = []; for (let i = 0; i < +nd; i += 5) { await days(p, 5); tr.push(await ev(`JSON.stringify(CUR_N.S&&CUR_N.S.st)`)); } await b.close(); return tr; };
  const [A, Bt] = await Promise.all([one(fa), one(fb)]);
  const k = A.findIndex((x, i) => x !== Bt[i]); console.log(k < 0 ? 'IDENTICAL' : `DIFF at step ${k} (day ${k * 5 + 5})`, (A[k] || '').slice(0, 90), '|', (Bt[k] || '').slice(0, 90));
})();
