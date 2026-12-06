const path = require('path'); const [hdir, ...saves] = process.argv.slice(2); const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js');
(async () => { for (const save of saves) { const out = { save: path.basename(path.dirname(save)) + '/' + path.basename(save) };
  const H = new DotHeadless({ seed: 7, quiet: true }); await H.run({ command: 'loadSave', args: { path: save } }); const N = H._N(); out.phase = H._phase(N);
  const ok = c => H.ev('frCheapOk')(N, c); const r0 = H._rngState(); let C = H.ev('kmFrCands')(N); out.rngSame = H._rngState() === r0;
  const cheap = C.filter(ok); out.total = C.length; out.cheap = cheap.length; out.list = cheap.map(c => `${c.n}(${c.pos},${Math.round(c.cost / 10000)}万,${c.fm ? c.fm.st : '-'})`);
  N.mgr.money = 50e8; const k = C.indexOf(cheap[0]); const msg = H.ev('kmFrSign')(N, k); C = H.ev('kmFrCands')(N); out.sign = msg || 'ok'; out.cheapAfterSign = C.filter(ok).length; out.signedOnTeam = !!(cheap[0] && N.L.players[cheap[0].id] && N.L.players[cheap[0].id].team === N.mgr.team);
  const H2 = new DotHeadless({ seed: 7, quiet: true }); await H2.run({ command: 'loadSave', args: { path: save } }); const N2 = H2._N(); const C2 = H2.ev('kmFrCands')(N2); out.deterministic = JSON.stringify(C2.filter(c => H2.ev('frCheapOk')(N2, c)).map(c => [c.n, c.cost])) === JSON.stringify(cheap.map(c => [c.n, c.cost]));
  console.log(JSON.stringify(out)); } process.exit(0); })().catch(e => { console.log('ERR', e.stack); process.exit(1); });
