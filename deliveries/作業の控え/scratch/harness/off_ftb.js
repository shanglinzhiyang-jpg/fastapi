// 二軍戦のタイブレーク。node off_ftb.js <html> <out.json> [shotDir]
const { boot, newMgrGame, days } = require('./lib'); const fs = require('fs');
const R = {}; let OUT; const rec = (id, status, ev) => { R[id] = { status, evidence: ev }; console.log(id, status, JSON.stringify(ev).slice(0, 700)); fs.writeFileSync(OUT, JSON.stringify(R, null, 1)); };
const SC = `(picks, log) => { let i = 0; return { async pick(t, o, opt) { log.push({ t, n: o.length, items: o.map(x => x.label + (x.right ? '：' + x.right : '')).slice(-3) }); return picks[i++]; }, say(s) { log.push({ say: s }); }, async info(t, L) { log.push({ info: t, L }); } }; }`;
const SUM = `(()=>{ const S=CUR_N.S, F=S.fst||{}, T=S.ftb||{}; let w=0,l=0,t=0,tg=0,tw=0; for(const k in F){ w+=F[k][0]; l+=F[k][1]; t+=F[k][2]; } for(const k in T){ tg+=T[k][0]; tw+=T[k][1]; } return { done:S.done, w, l, t, tbGames: tg/2, tbWins: tw, ok: w===l }; })()`;
(async () => {
  const [file, out, dir] = process.argv.slice(2); OUT = out;
  // 既定（なし）：二軍の公式戦に引き分けがある
  const A = await boot(file, { seed: 241 }); await newMgrGame(A.p, { team: 'T', league: { T: 2004 } }); await A.ev(`(()=>{ CUR_N.mgr.liveOff = true; return ftbOn(CUR_N); })()`);
  await days(A.p, 35); const a = await A.ev(SUM);
  rec('FTB-OFF', a.t > 0 && a.tbGames === 0 && a.ok ? 'PASS' : 'FAIL', a);
  // あり（開幕前に設定の画面で）：引き分けがなくなり、タイブレークの試合と勝ちが記録される
  const B = await boot(file, { seed: 241 }); if (dir) await B.p.setViewportSize({ width: 390, height: 844 }); await newMgrGame(B.p, { team: 'T', league: { T: 2004 } });
  const m = await B.p.evaluate(async (SC) => { const ev = window.__tmEval, N = ev('CUR_N'), log = []; await ev('npbStadiumMenu')(eval(SC)([18, 1, -1], log), window.__game, N); await ev('npbStadiumMenu')(eval(SC)([-1], log), window.__game, N); return { on: ev('ftbOn')(N), label: ev('ftbLabel')(N), menu: log[log.length - 1].items }; }, SC);
  if (dir) { await B.p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; window.__tmEval('ftbMenu')(sc, window.__tmEval('CUR_N')); }); await B.p.waitForTimeout(700); await B.p.screenshot({ path: `${dir}/ftb_pick.png` }); await B.p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; }); }
  await B.ev(`(()=>{ CUR_N.mgr.liveOff = true; return 1; })()`); await days(B.p, 35); const b = await B.ev(SUM);
  rec('FTB-ON', m.on && m.menu.some(s => /二軍戦のタイブレーク：あり/.test(s)) && b.t === 0 && b.tbGames > 0 && b.tbWins === b.tbGames && b.ok ? 'PASS' : 'FAIL', { menu: m, sum: b });
  // 同じ種の「なし」と比べて、引き分けの数だけタイブレークがある（試合数は同じ）
  const gA = (a.w + a.l + a.t) / 2, gB = (b.w + b.l) / 2; rec('FTB-COUNT', b.tbGames / gB >= 0.01 && b.tbGames / gB <= 0.09 && a.t / 2 / gA >= 0.01 && a.t / 2 / gA <= 0.09 ? 'PASS' : 'FAIL', { offTieRate: +(a.t / 2 / gA).toFixed(3), onTbRate: +(b.tbGames / gB).toFixed(3), off: a, on: b }); /* タイブレークの割合は、元の引き分けの割合（4％）と同じくらい */
  rec('PAGE-ERR', A.errs.length + B.errs.length === 0 ? 'PASS' : 'FAIL', A.errs.concat(B.errs).slice(0, 3));
  process.exit(0);
})();
