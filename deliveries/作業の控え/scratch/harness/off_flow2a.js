// Drive the release / free market / waiver menus + screenshots. node off_flow2a.js <html> <md76.json> <out.json> <shotDir>
const { boot, days } = require('./lib'); const fs = require('fs');
(async () => { const [file, st, out, dir] = process.argv.slice(2); const B = await boot(file, { seed: 91 }); await B.p.setViewportSize({ width: 390, height: 844 });
  await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, fs.readFileSync(st, 'utf8')); await B.p.waitForTimeout(300);
  const N0 = `(CUR_N||window.__game.state.npb)`; const toMd = async md => { for (let i = 0; i < 120; i++) { if (await B.ev(`${N0}.S.curMd`) >= md) return; await days(B.p, 1); } };
  const drive = (picks) => B.p.evaluate(async (picks) => { const ev = window.__tmEval, N = ev('CUR_N'); let i = 0; const log = [];
    const sc = { async pick(t, opts) { const v = picks[i++]; log.push(['pick', t, opts.length, v == null ? 'もどる' : opts[v] ? opts[v].label : '?']); return v == null ? opts.length - 1 : v; }, async info(t, s) { log.push(['info', t, String(s).slice(0, 100)]); }, async rich(t, f) { const P = f(); log.push(['rich', t, (P.blocks || []).length]); } };
    const hub = ev('tmHubItems')(sc, window.__game, N).find(x => x.lab === '編成センター'); const act = hub.extra.find(x => x[0].startsWith('戦力外')); await act[1](); return log; }, picks);
  const shot = async (nm) => { await B.p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; const bl = window.__tmEval(`offPage(CUR_N).tabs.find(t=>t.label==='戦力外・自由契約').blocks`); sc.rich('編成センター', () => ({ blocks: bl })); }); await B.p.waitForTimeout(800); await B.p.screenshot({ path: `${dir}/p2a_${nm}.png` }); };
  await days(B.p, 1); await toMd(91);
  const l1 = await drive([0, 0, null]); // 編成会議 → 1人目に通告
  await shot('meeting');
  await toMd(111); const l2 = await drive([0, 0, 0, null]); // 自由契約の選手に提示 → 1人目 → 標準の条件
  const l3 = await drive([1, 0, null]); // ウエイバーに公示 → いちばん力の低い選手
  await toMd(117); await shot('market');
  const ok = l1.some(x => x[0] === 'info' && x[1] === '戦力外通告') && l2.some(x => x[0] === 'info' && x[1] === '自由契約') && l3.some(x => x[0] === 'info' && x[1] === 'ウエイバー') && B.errs.length === 0;
  const res = { status: ok ? 'PASS' : 'FAIL', meeting: l1, market: l2, waiver: l3, errs: B.errs.slice(0, 3) }; fs.writeFileSync(out, JSON.stringify(res, null, 1)); console.log(res.status, JSON.stringify(res).slice(0, 2000)); await B.b.close(); })();
