// Drive the renewal menus with a scripted scene. node off_flow1.js <html> <state.json> <out.json>
const { boot, days } = require('./lib'); const fs = require('fs');
(async () => { const [file, st, out] = process.argv.slice(2); const B = await boot(file, { seed: 11 });
  await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, fs.readFileSync(st, 'utf8')); await B.p.waitForTimeout(300);
  for (let i = 0; i < 12; i++) { const s = await B.ev(`(CUR_N||window.__game.state.npb).S.curMd`); if (s >= 109) break; await days(B.p, 1); }
  const r = await B.p.evaluate(async () => { const ev = window.__tmEval, N = ev('CUR_N'); const picks = [2, 0, 1, null, 0, null]; let i = 0; const log = [];
    const sc = { async pick(t, opts, o) { const v = picks[i++]; log.push(['pick', t, opts.length, v == null ? 'もどる' : opts[v].label]); return v == null ? opts.length - 1 : v; }, async info(t, s) { log.push(['info', t, String(s).slice(0, 80)]); }, async rich(t, f) { const P = f(); log.push(['rich', t, (P.blocks || []).length]); } };
    const hub = ev('tmHubItems')(sc, window.__game, N).find(x => x.lab === '編成センター'); const act = hub.extra.find(x => x[0] === '契約更改の交渉');
    await act[1](); const L = ev('offRenList')(N, true); const st = {}; for (const x of L) st[x.cst] = (st[x.cst] || 0) + 1; return { log, st, extra: hub.extra.map(x => x[0]) }; });
  const ok = r.log.some(x => x[0] === 'rich' && x[1] === '査定書' && x[2] > 8) && r.log.some(x => x[0] === 'info' && /契約更改/.test(x[1])) && B.errs.length === 0;
  fs.writeFileSync(out, JSON.stringify({ status: ok ? 'PASS' : 'FAIL', ...r, errs: B.errs.slice(0, 3) }, null, 1)); console.log(ok ? 'PASS' : 'FAIL', JSON.stringify(r).slice(0, 1500)); await B.b.close(); })();
