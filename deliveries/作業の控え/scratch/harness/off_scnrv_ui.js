// 修正19：ブラウザ版の画面。シナリオが失敗に終わった状態で、ホームのシナリオのカードに「リベンジできる」の印 → カードを開くと
//  「リベンジする／シナリオを終える／あとで決める」→ リベンジするで2年の章・カードに「リベンジ中」。シナリオを終えるの道も
// node off_scnrv_ui.js <html> <save.json（シナリオあり）> <out.json> <shotDir>
const { boot } = require('./lib'); const fs = require('fs');
const [html, save, out, dir] = process.argv.slice(2);
const R = {}, rec = (id, ok, ev) => { R[id] = { status: ok ? 'PASS' : 'FAIL', evidence: ev }; console.log(id, R[id].status, JSON.stringify(ev).slice(0, 1500)); fs.writeFileSync(out, JSON.stringify(R, null, 1)); };
const stJ = (() => { const j = JSON.parse(fs.readFileSync(save, 'utf8')); return JSON.stringify(j.state || j); })();
async function open() { const B = await boot(html, { seed: 7 }); await B.p.setViewportSize({ width: 390, height: 844 });
  await B.p.evaluate(s => { const G = window.__game, ev = window.__tmEval; G.state = JSON.parse(s); G.stack = []; G.morningNotes = []; ev('openNPB')(G); for (const id of ['title', 'tbg', 'flash']) { const e = document.getElementById(id); if (e) e.style.display = 'none'; }
    const N = G.state.npb, Z = N.mgr.scen; if (Z.setup || !Z.ch || !Z.ch.length) ev('k15Finalize')(N, Z, 'normal', null); Z.ch[0].st = 'fail'; Z.ch[0].end = N.S.y; Z.st = 'fail'; Z.end = N.S.y; Z.retry = 1;
    const sc = G.stack[G.stack.length - 1]; sc.modal = null; sc.tab = ev('TABS').findIndex(t => t.id === 'home'); }, stJ); await B.p.waitForTimeout(1500); return B; }
const W = (B, ms) => B.p.waitForTimeout(ms || 700);
/* 本物の sc.pick を横取りして、出た選択肢を記録し、ねらいの番号を返す */
const flow = (B, want) => B.p.evaluate(async want => { const ev = window.__tmEval, G = window.__game, sc = G.stack[G.stack.length - 1], N = G.state.npb, log = [];
  const p0 = sc.pick, i0 = sc.info; sc.pick = async (t, items) => { log.push(['pick', t, items.map(x => x.label)]); return /失敗に終わった/.test(t) ? want : -1; }; sc.info = async (t, s) => { log.push(['info', t, [].concat(s).join('｜')]); };
  try { await Promise.race([ev('k13Page')(sc, N), new Promise(r => setTimeout(r, 2500))]); } catch (e) { log.push(['err', String(e)]); } sc.pick = p0; sc.info = i0; sc.modal = null; const Z = N.mgr.scen;
  return { log, st: Z && Z.st, rv: Z && Z.rv, ch: Z && Z.ch && Z.ch[Z.ci] && { title: Z.ch[Z.ci].title, years: Z.ch[Z.ci].years, y0: Z.ch[Z.ci].y0 }, contract: N.mgr.contract, can: ev('scnRvCan')(N), y: N.S.y }; }, want);
(async () => {
  // ---- 1. ホームの印と、開いたときの選択肢 → リベンジする ----
  let B = await open(); await W(B, 900); await B.p.screenshot({ path: `${dir}/rv_home_offer.png` });
  const pre = await B.p.evaluate(() => window.__tmEval('scnRvCan')(window.__game.state.npb));
  // 本物の選ぶ画面のスクリーンショット（ゲームの画面のまま）
  await B.p.evaluate(() => { const sc = window.__game.stack[window.__game.stack.length - 1]; sc.act(() => window.__tmEval('k13Page')(sc, sc.N || window.__game.state.npb)); }); await W(B, 1200); await B.p.screenshot({ path: `${dir}/rv_pick.png` });
  await B.b.close(); B = await open(); await W(B, 600);
  const a = await flow(B, 0); await B.p.evaluate(() => { const sc = window.__game.stack[window.__game.stack.length - 1]; sc.modal = null; }); await W(B, 900); await B.p.screenshot({ path: `${dir}/rv_home_running.png` });
  const pk = (a.log.find(x => x[0] === 'pick') || [])[2] || [], inf = a.log.find(x => x[0] === 'info');
  rec('RV-UI-ACCEPT', pre && pk.length === 3 && /^リベンジする/.test(pk[0]) && pk[1] === 'シナリオを終える' && pk[2] === 'あとで決める' && a.st === 'run' && a.rv && a.rv.on && a.ch.title === 'リベンジ' && a.ch.years === 2 && !!inf && !a.can,
    { note: 'ブラウザ版：シナリオが失敗に終わった状態でホームのシナリオのカードに「リベンジできる」→ カードを開くと3つの選択肢 → リベンジする → 2年の「リベンジ」の章・知らせ → カードは「リベンジ中」', offerBefore: pre, choices: pk, info: inf, after: a });
  await B.b.close();
  // ---- 2. シナリオを終える／あとで決める ----
  B = await open(); const later = await flow(B, 2); const dec = await flow(B, 1); const again = await flow(B, 0);
  rec('RV-UI-DECLINE', later.st === 'fail' && later.can && dec.st === 'fail' && !dec.can && dec.rv && dec.rv.declined && again.log.filter(x => x[0] === 'pick' && /失敗に終わった/.test(x[1])).length === 0 && again.st === 'fail',
    { note: 'あとで決める → 失敗のまま、まだ選べる。シナリオを終える → 失敗のまま、もう聞かれない（監督は続けられる）', later: { st: later.st, can: later.can }, decline: { st: dec.st, can: dec.can, rv: dec.rv }, reopen: again.log.map(x => x[1]) });
  await B.b.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
