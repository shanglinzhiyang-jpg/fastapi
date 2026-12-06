// Drive the posting menus with a scripted scene + screenshots. node off_flow1c.js <html> <md100.json> <out.json> <shotDir>
const { boot, days } = require('./lib'); const fs = require('fs');
(async () => { const [file, st, out, dir] = process.argv.slice(2); const B = await boot(file, { seed: 41 }); await B.p.setViewportSize({ width: 390, height: 844 });
  await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, fs.readFileSync(st, 'utf8')); await B.p.waitForTimeout(300);
  const N0 = `(CUR_N||window.__game.state.npb)`; const toMd = async md => { for (let i = 0; i < 80; i++) { if (await B.ev(`${N0}.S.curMd`) >= md) return; await days(B.p, 1); } };
  const drive = (picks) => B.p.evaluate(async (picks) => { const ev = window.__tmEval, N = ev('CUR_N'); let i = 0; const log = [];
    const sc = { async pick(t, opts) { const v = picks[i++]; log.push(['pick', t, opts.length, v == null ? 'もどる' : opts[v].label]); return v == null ? opts.length - 1 : v; }, async info(t, s) { log.push(['info', t, String(s).slice(0, 90)]); }, async rich(t, f) { const P = f(); log.push(['rich', t, (P.blocks || []).length]); } };
    const hub = ev('tmHubItems')(sc, window.__game, N).find(x => x.lab === '編成センター'); const act = hub.extra.find(x => /^海外移籍/.test(x[0])); await act[1](); return log; }, picks);
  const shot = async (nm, src) => { await B.p.evaluate(src => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; const bl = window.__tmEval(src); sc.rich('編成センター', () => ({ blocks: bl })); }, src); await B.p.waitForTimeout(800); await B.p.screenshot({ path: `${dir}/p1c_${nm}.png` }); };
  await days(B.p, 1); await toMd(101); const key = await B.ev(`Object.values(offPostStore(CUR_N).cases).filter(c=>c.team===CUR_N.mgr.team)[0].id`);
  await shot('wish', `offPostPage(CUR_N,'${key}').blocks`);
  const l1 = await drive([0, 0, null]);
  await shot('tab', `offPage(CUR_N).tabs.find(t=>t.label==='海外移籍').blocks`);
  await toMd(118); await shot('result', `offPostPage(CUR_N,'${key}').blocks`); await shot('tab_end', `offPage(CUR_N).tabs.find(t=>t.label==='海外移籍').blocks`);
  const st2 = await B.ev(`offPostStore(CUR_N).cases['${key}'].st`);
  const ok = l1.some(x => x[0] === 'rich') && l1.some(x => x[0] === 'info' && /ポスティングを公示/.test(x[2])) && B.errs.length === 0;
  const res = { status: ok ? 'PASS' : 'FAIL', log: l1, finalState: st2, errs: B.errs.slice(0, 3) }; fs.writeFileSync(out, JSON.stringify(res, null, 1)); console.log(res.status, JSON.stringify(res).slice(0, 1500)); await B.b.close(); })();
