// Drive the active-draft menus + screenshots. node off_flow2b.js <html> <md100.json> <out.json> <shotDir>
const { boot, days } = require('./lib'); const fs = require('fs');
(async () => { const [file, st, out, dir] = process.argv.slice(2); const B = await boot(file, { seed: 92 }); await B.p.setViewportSize({ width: 390, height: 844 });
  await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, fs.readFileSync(st, 'utf8')); await B.p.waitForTimeout(300);
  const N0 = `(CUR_N||window.__game.state.npb)`; const toMd = async md => { for (let i = 0; i < 120; i++) { const m = await B.ev(`${N0}.S.curMd`); if (m >= md && m < 120) return; await days(B.p, 1); } };
  const drive = (picks) => B.p.evaluate(async (picks) => { const ev = window.__tmEval, N = ev('CUR_N'); let i = 0; const log = [];
    const sc = { async pick(t, opts) { const v = picks[i++]; log.push(['pick', t, opts.length, v == null ? opts[opts.length - 1].label : opts[v] ? opts[v].label : '?']); return v == null ? opts.length - 1 : v; }, async info(t, s) { log.push(['info', t, String(s).slice(0, 120)]); }, async rich(t, f) { const P = f(); log.push(['rich', t, (P.blocks || []).length]); } };
    const hub = ev('tmHubItems')(sc, window.__game, N).find(x => x.lab === '編成センター'); const act = hub.extra.find(x => x[0].startsWith('現役ドラフト')); await act[1](); return log; }, picks);
  const shot = async (nm) => { await B.p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; const bl = window.__tmEval(`offPage(CUR_N).tabs.find(t=>t.label==='現役ドラフト').blocks`); sc.rich('編成センター', () => ({ blocks: bl })); }); await B.p.waitForTimeout(800); await B.p.screenshot({ path: `${dir}/p2b_${nm}.png` }); };
  await days(B.p, 1); await toMd(104);
  const l1 = await drive([0, null]); // AIの案で候補を提出
  await shot('submit');
  await toMd(110); const l2 = await drive([0, 0, 0, null, null]); // 指名の希望：1位・2位 → ここまでで決める
  await shot('lists');
  await toMd(114); await shot('result');
  const tab = await B.ev(`(()=>{ const t=offPage(CUR_N).tabs.find(t=>t.label==='現役ドラフト'); return { secs:t.blocks.filter(b=>b.t==='sec').map(b=>b.title), nan:/NaN|undefined/.test(JSON.stringify(t)) }; })()`);
  const ok = l1.some(x => x[0] === 'info' && /提出した/.test(x[2])) && l2.some(x => x[0] === 'info' && /指名の希望/.test(x[2])) && !tab.nan && B.errs.length === 0;
  const res = { status: ok ? 'PASS' : 'FAIL', submit: l1, pref: l2, tab, errs: B.errs.slice(0, 3) }; fs.writeFileSync(out, JSON.stringify(res, null, 1)); console.log(res.status, JSON.stringify(res).slice(0, 2000)); await B.b.close(); })();
