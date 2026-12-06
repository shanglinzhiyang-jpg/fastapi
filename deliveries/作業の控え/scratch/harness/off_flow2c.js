// Drive the 育成 menus + screenshots. node off_flow2c.js <html> <md76.json> <out.json> <shotDir>
const { boot, days } = require('./lib'); const fs = require('fs');
(async () => { const [file, st, out, dir] = process.argv.slice(2); const B = await boot(file, { seed: 93 }); await B.p.setViewportSize({ width: 390, height: 844 });
  await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, fs.readFileSync(st, 'utf8')); await B.p.waitForTimeout(300);
  const N0 = `(CUR_N||window.__game.state.npb)`; const md = () => B.ev(`${N0}.S.curMd`);
  const toMd = async m => { for (let i = 0; i < 120; i++) { const x = await md(); if (x >= m && x < 120) return; await days(B.p, 1); } };
  const toNext = async m => { for (let i = 0; i < 60; i++) { const x = await md(); if (x >= m && x < 50) return; await days(B.p, 1); } };
  const drive = (picks) => B.p.evaluate(async (picks) => { const ev = window.__tmEval, N = ev('CUR_N'); let i = 0; const log = [];
    const sc = { async pick(t, opts) { const v = picks[i++]; log.push(['pick', t, opts.length, v == null ? opts[opts.length - 1].label : opts[v] ? opts[v].label : '?']); return v == null ? opts.length - 1 : v; }, async info(t, s) { log.push(['info', t, String(s).slice(0, 120)]); }, async rich(t, f) { const P = f(); log.push(['rich', t, (P.blocks || []).length]); } };
    const hub = ev('tmHubItems')(sc, window.__game, N).find(x => x.lab === '編成センター'); const act = hub.extra.find(x => x[0].startsWith('育成')); await act[1](); return log; }, picks);
  const shot = async (nm) => { await B.p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; const bl = window.__tmEval(`offPage(CUR_N).tabs.find(t=>t.label==='育成').blocks`); sc.rich('編成センター', () => ({ blocks: bl })); }); await B.p.waitForTimeout(800); await B.p.screenshot({ path: `${dir}/p2c_${nm}.png` }); };
  await days(B.p, 1);
  const l1 = await drive([0, 2, null]); // 育成ドラフトの指名人数 → 2人
  await toMd(99); await shot('draft');
  await toMd(111); const ops2 = await B.ev(`(()=>{ const N=CUR_N,P2=offP2(N); return Object.values(P2.rel).filter(r=>['自由契約','未所属'].includes(r.st)&&r.intent!=='引退').length; })()`);
  const l2 = await drive([0, 0, null]); // 自由契約の選手に育成契約を打診 → 1人目（育成選手がまだいないので最初の項目）
  await toNext(2); await shot('next');
  const l3 = await drive([0, 0, null]); // 支配下に登録する → 評価の最も高い選手
  const tab = await B.ev(`(()=>{ const t=offPage(CUR_N).tabs.find(t=>t.label==='育成'); const my=CUR_N.mgr.team; return { secs:t.blocks.filter(b=>b.t==='sec').map(b=>b.title), nan:/NaN|undefined/.test(JSON.stringify(t)), mine:offIkList(CUR_N,my).length, myDraft:(offIk(CUR_N).dr[String(CUR_N.S.y-1)]||{picks:[]}).picks.filter(x=>x.t===my).length }; })()`);
  const ok = l1.some(x => x[0] === 'info' && /2人を指名/.test(x[2])) && (ops2 === 0 || l2.some(x => x[0] === 'info' && /育成契約/.test(x[1]))) && l3.some(x => x[0] === 'info' && /支配下登録/.test(x[1])) && tab.myDraft === 2 && !tab.nan && B.errs.length === 0;
  const res = { status: ok ? 'PASS' : 'FAIL', draftCount: l1, offer: l2, promote: l3, freeAgents: ops2, tab, errs: B.errs.slice(0, 3) }; fs.writeFileSync(out, JSON.stringify(res, null, 1)); console.log(res.status, JSON.stringify(res).slice(0, 2000)); await B.b.close(); })();
