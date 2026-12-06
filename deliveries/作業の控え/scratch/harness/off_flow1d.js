// Drive the draft and trade menus with a scripted scene + screenshots. node off_flow1d.js <html> <md76.json> <out.json> <shotDir>
const { boot, days } = require('./lib'); const fs = require('fs');
(async () => { const [file, st, out, dir] = process.argv.slice(2); const B = await boot(file, { seed: 71 }); await B.p.setViewportSize({ width: 390, height: 844 });
  await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, fs.readFileSync(st, 'utf8')); await B.p.waitForTimeout(300);
  const N0 = `(CUR_N||window.__game.state.npb)`; const toMd = async md => { for (let i = 0; i < 120; i++) { if (await B.ev(`${N0}.S.curMd`) >= md) return; await days(B.p, 1); } };
  const drive = (lab, picks) => B.p.evaluate(async ([lab, picks]) => { const ev = window.__tmEval, N = ev('CUR_N'); let i = 0; const log = [];
    const sc = { async pick(t, opts) { const v = picks[i++]; log.push(['pick', t, opts.length, v == null ? 'もどる' : opts[v] ? opts[v].label : '?']); return v == null ? opts.length - 1 : v; }, async info(t, s) { log.push(['info', t, String(s).slice(0, 90)]); }, async rich(t, f) { const P = f(); log.push(['rich', t, (P.blocks || []).length]); } };
    const hub = ev('tmHubItems')(sc, window.__game, N).find(x => x.lab === '編成センター'); const act = hub.extra.find(x => x[0].startsWith(lab)); await act[1](); return log; }, [lab, picks]);
  const shot = async (nm, src) => { await B.p.evaluate(src => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; const bl = window.__tmEval(src); sc.rich('編成センター', () => ({ blocks: bl })); }, src); await B.p.waitForTimeout(800); await B.p.screenshot({ path: `${dir}/p1d_${nm}.png` }); };
  await days(B.p, 1); await toMd(80);
  const l1 = await drive('新人ドラフト', [0, 0, 1, 0, 1, 2, 3, null, null]); // 調査→1人目、指名ボード→1位・外れ1位×2・2位以降1人→ここまで、もどる
  await shot('draft_scout', `offPage(CUR_N).tabs.find(t=>t.label==='ドラフト').blocks`);
  await toMd(98); await shot('draft_result', `offPage(CUR_N).tabs.find(t=>t.label==='ドラフト').blocks`);
  const l2 = await drive('新人ドラフト', [0, 0, null]); // 入団交渉の1人目→標準の条件
  await toMd(112); const l3 = await drive('トレード交渉', [0, 0, 0, 0, 2, 2, null, 3]); // 球団→選手→出す選手を加える→1人→交渉→逆提案なら金銭で→…
  await shot('trade', `offPage(CUR_N).tabs.find(t=>t.label==='トレード').blocks`);
  const ok = l1.some(x => x[0] === 'info' && x[1] === '調査') && l1.some(x => x[0] === 'info' && x[1] === '指名ボード') && l2.some(x => x[0] === 'info' && x[1] === '入団交渉') && l3.some(x => x[0] === 'pick' && /^トレード：/.test(x[1])) && B.errs.length === 0;
  const res = { status: ok ? 'PASS' : 'FAIL', scout: l1, neg: l2, trade: l3, errs: B.errs.slice(0, 3) }; fs.writeFileSync(out, JSON.stringify(res, null, 1)); console.log(res.status, JSON.stringify(res).slice(0, 2500)); await B.b.close(); })();
