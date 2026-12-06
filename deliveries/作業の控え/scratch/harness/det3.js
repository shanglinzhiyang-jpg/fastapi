const { boot, newMgrGame, days } = require('./lib');
(async () => {
  const [fa, fb] = process.argv.slice(2);
  const one = async f => { const { b, p, ev } = await boot(f, { seed: 'det2', det: 1 }); await newMgrGame(p, { team: 'T', league: { T: 1987 } }); await ev(`(()=>{ if (typeof fdnaCfg==='function') fdnaCfg(CUR_N).on=0; window.__rc=0; return 1; })()`); await days(p, 10);
    const r = await ev(`(()=>{ const Z=CUR_N.S.tm; return Z.order.map(id=>{ const G=Z.games[id]; return [id, G.s.join('-'), JSON.stringify(G.c), JSON.stringify(G.x)]; }); })()`); await b.close(); return r; };
  const [A, Bt] = await Promise.all([one(fa), one(fb)]);
  const k = A.findIndex((x, i) => JSON.stringify(x) !== JSON.stringify(Bt[i]));
  console.log('games', A.length, Bt.length, 'first diff', k);
  if (k >= 0) { const a = A[k], b = Bt[k]; console.log(a[0], a[1], '|', b[0], b[1]); console.log('conf same:', a[2] === b[2]); if (a[2] !== b[2]) { console.log('A', a[2].slice(0, 700)); console.log('B', b[2].slice(0, 700)); } else { console.log('A x', a[3].slice(0, 500)); console.log('B x', b[3].slice(0, 500)); } }
})();
