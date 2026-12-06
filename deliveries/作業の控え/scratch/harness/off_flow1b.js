// Drive the FA menus with a scripted scene + screenshots. node off_flow1b.js <html> <md100.json> <out.json> <shotDir>
const { boot, days } = require('./lib'); const fs = require('fs');
(async () => { const [file, st, out, dir] = process.argv.slice(2); const B = await boot(file, { seed: 31 }); await B.p.setViewportSize({ width: 390, height: 844 });
  await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, fs.readFileSync(st, 'utf8')); await B.p.waitForTimeout(300);
  const until = async s => { for (let i = 0; i < 60; i++) { if (await B.ev(`offFaY(CUR_N||window.__game.state.npb,(CUR_N||window.__game.state.npb).S.y).st`) === s) return; await days(B.p, 1); } };
  const drive = (picks) => B.p.evaluate(async (picks) => { const ev = window.__tmEval, N = ev('CUR_N'); let i = 0; const log = [];
    const sc = { async pick(t, opts) { const v = picks[i++]; log.push(['pick', t, opts.length, v == null ? 'もどる' : opts[v].label]); return v == null ? opts.length - 1 : v; }, async info(t, s) { log.push(['info', t, String(s).slice(0, 90)]); }, async rich(t, f) { const P = f(); log.push(['rich', t, (P.blocks || []).length]); } };
    const hub = ev('tmHubItems')(sc, window.__game, N).find(x => x.lab === '編成センター'); const act = hub.extra.find(x => /^FA/.test(x[0])); await act[1](); return log; }, picks);
  const shot = async (nm, src) => { await B.p.evaluate(src => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; const bl = window.__tmEval(src); sc.rich('編成センター', () => ({ blocks: bl })); }, src); await B.p.waitForTimeout(800); await B.p.screenshot({ path: `${dir}/p1b_${nm}.png` }); };
  await until('資格確定'); const l1 = await drive([0, 1, null]);
  await until('交渉'); const l2 = await drive([0, 1, null]);
  await shot('fa', `offPage(CUR_N).tabs.find(t=>t.label==='FA').blocks`); await shot('player', `offFaPlayerPage(CUR_N,Object.keys(offFaY(CUR_N,CUR_N.S.y).decl)[0]).blocks`);
  await until('決着'); const l3 = await drive([0, 0, null]);
  await shot('fa_done', `offPage(CUR_N).tabs.find(t=>t.label==='FA').blocks`);
  const ok = l1.some(x => x[0] === 'info' && /残留条件/.test(x[1])) && l2.some(x => x[0] === 'rich' && x[1] === 'FA宣言選手') && l2.some(x => x[0] === 'info' && x[1] === 'FA') && B.errs.length === 0;
  const res = { status: ok ? 'PASS' : 'FAIL', stay: l1, offer: l2, after: l3, errs: B.errs.slice(0, 3) }; fs.writeFileSync(out, JSON.stringify(res, null, 1)); console.log(res.status, JSON.stringify(res).slice(0, 1800)); await B.b.close(); })();
