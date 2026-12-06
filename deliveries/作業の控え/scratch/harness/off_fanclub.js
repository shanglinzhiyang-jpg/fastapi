// 球団ファンクラブ運営。node off_fanclub.js <html> <out.json> [shotDir]
const { boot, newMgrGame, days } = require('./lib'); const fs = require('fs');
const R = {}; let OUT; const rec = (id, status, ev) => { R[id] = { status, evidence: ev }; console.log(id, status, JSON.stringify(ev).slice(0, 800)); fs.writeFileSync(OUT, JSON.stringify(R, null, 1)); };
const SC = `(picks, log) => { let i = 0; return { async pick(t, o, opt) { log.push({ t, n: o.length, items: o.map(x => x.label + (x.right ? '：' + x.right : '')).slice(0, 7), note: (opt && opt.note || '').slice(0, 160) }); return picks[i++]; }, say(s) { log.push({ say: s }); }, async info(t, L) { log.push({ info: t, L }); } }; }`;
async function run(file, seed, picks, dir) {
  const B = await boot(file, { seed }); if (dir) await B.p.setViewportSize({ width: 390, height: 844 }); await newMgrGame(B.p, { team: 'T', league: { T: 2004 } });
  const m = await B.p.evaluate(async ([SC, picks]) => { const ev = window.__tmEval, N = ev('CUR_N'), log = []; await ev('fclMenu')(eval(SC)(picks, log), N); return { plan: ev('fclPlan')(N, 'T'), menu: log[0].items }; }, [SC, picks]);
  await B.ev(`(()=>{ CUR_N.mgr.liveOff = true; return 1; })()`); await days(B.p, 25);
  const r = await B.ev(`(()=>{ const N=CUR_N,S=N.S,y=S.y,Rt=fclRec(N,y,'T'),Rg=fclRec(N,y,'G'),F=bizFin(N,y,'T'); return { md:S.curMd, T:{ mem:Rt.mem, prem:Rt.prem, rev:Rt.rev, cost:Rt.cost, sat:Rt.sat, m:Rt.m }, base:fclBase(N,'T'), G:{ mem:Rg.mem, rev:Rg.rev, plan: fclPlan(N,'G') }, fin:{ inc:F.inc.fanclub, exp:F.exp.fanclub }, fill: Math.round(fclFill(N,'T')*1000)/1000 }; })()`);
  return { B, m, r };
}
(async () => {
  const [file, out, dir] = process.argv.slice(2); OUT = out;
  // 年会費2000円・豪華グッズ（安い・特典が多い）と、年会費6000円・グッズなし（高い・特典が少ない）を同じ種で比べる
  const lo = await run(file, 301, [0, 0, 3, 2, 6], dir), hi = await run(file, 301, [0, 3, 3, 0, 6]);
  rec('FCL-PLAN', lo.m.plan.fee === 2000 && lo.m.plan.gd === 2 && hi.m.plan.fee === 6000 && hi.m.plan.gd === 0 && lo.m.menu.some(s => /年会費/.test(s)) ? 'PASS' : 'FAIL', { lo: lo.m, hi: hi.m });
  rec('FCL-MEMBERS', lo.r.T.mem > hi.r.T.mem && lo.r.T.mem > 0 && hi.r.T.mem > 0 && lo.r.G.mem > 0 && lo.r.G.plan.fee === 4000 ? 'PASS' : 'FAIL', { lo: lo.r.T, hi: hi.r.T, base: lo.r.base, cpuG: lo.r.G });
  rec('FCL-MONEY', lo.r.T.rev > 0 && lo.r.T.cost > 0 && lo.r.fin.inc === lo.r.T.rev && lo.r.fin.exp === lo.r.T.cost && hi.r.T.cost < lo.r.T.cost ? 'PASS' : 'FAIL', { lo: lo.r.fin, hi: hi.r.fin, loT: lo.r.T, hiT: hi.r.T });
  rec('FCL-FILL', lo.r.fill >= 0 && lo.r.fill <= 0.04 && lo.r.fill >= hi.r.fill ? 'PASS' : 'FAIL', { lo: lo.r.fill, hi: hi.r.fill });
  // 会員イベント（計画2回）：開くと費用・満足度、3回目は断る
  const e = await lo.B.p.evaluate(async (SC) => { const ev = window.__tmEval, N = ev('CUR_N'), y = N.S.y, R0 = JSON.parse(JSON.stringify(ev('fclRec')(N, y, 'T'))); ev('fclPlan')(N, 'T').ev = 2; const r1 = ev('fclEvent')(N), r2 = ev('fclEvent')(N), r3 = ev('fclEvent')(N); const R1 = ev('fclRec')(N, y, 'T'); return { r1, r2, r3, cost: R1.cost - R0.cost, sat: [R0.sat, R1.sat], ev: R1.evDone }; }, SC);
  rec('FCL-EVENT', e.r1.ok && e.r2.ok && !e.r3.ok && /2回まで/.test(e.r3.why) && e.cost === 6e7 && e.sat[1] > e.sat[0] && e.ev === 2 ? 'PASS' : 'FAIL', e);
  if (dir) { await lo.B.p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; window.__tmEval('fclMenu')(sc, window.__tmEval('CUR_N')); }); await lo.B.p.waitForTimeout(700); await lo.B.p.screenshot({ path: `${dir}/fanclub_menu.png` }); }
  rec('PAGE-ERR', lo.B.errs.length + hi.B.errs.length === 0 ? 'PASS' : 'FAIL', lo.B.errs.concat(hi.B.errs).slice(0, 3));
  process.exit(0);
})();
