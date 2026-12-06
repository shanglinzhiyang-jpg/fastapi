const { boot } = require('./lib'); const fs = require('fs');
const [html, save, dir] = process.argv.slice(2); const st = (() => { const j = JSON.parse(fs.readFileSync(save, 'utf8')); return JSON.stringify(j.state || j); })();
(async () => { const B = await boot(html, { seed: 7, det: true }); await B.p.setViewportSize({ width: 390, height: 844 });
  await B.p.evaluate(s => { const G = window.__game; G.state = JSON.parse(s); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); for (const id of ['title', 'tbg', 'flash']) { const e = document.getElementById(id); if (e) e.style.display = 'none'; } }, st); await B.p.waitForTimeout(800);
  const info = await B.p.evaluate(async () => { const ev = window.__tmEval, G = window.__game, N = G.state.npb;
    for (let i = 0; i < 400; i++) { const p = ev('kmPending')(G, N); if (p >= 1 && ev('S_hasMyGame')(N)) break; if (p >= 2) ev('kmPlayOne')({ queue: [], say() { } }, G, N); else G.soloNextDay(); G.morningNotes = []; }
    const sc = G.stack[G.stack.length - 1]; window.__sc = sc; window.__lv = null; window.__prom = ev('kmLiveRound')(sc, G, N);
    for (let i = 0; i < 200 && !window.__lv; i++) await new Promise(r => setTimeout(r, 10)); return { sc: !!sc, lv: !!window.__lv, keys: sc ? Object.keys(sc).slice(0, 30) : null }; });
  console.log(JSON.stringify(info));
  await B.p.waitForTimeout(800); await B.p.screenshot({ path: dir + '/ils_0pre.png' });
  // 作戦ボード：この設定で試合開始
  for (let i = 0; i < 30; i++) { const m = await B.p.evaluate(() => { const sc = window.__sc, V = window.__lv; if (!V || !V.pre) return 'go'; const m = sc.modal; if (!m) return 'none'; const t = m.title; try { sc.endModal(t === '試合前の作戦ボード' ? 4 : 0); } catch (e) { } return t; }); console.log('modal', m); if (m === 'go') break; await B.p.waitForTimeout(600); }
  const st2 = await B.p.evaluate(async () => { const ev = window.__tmEval, V = window.__lv, lvCmdFor = ev('lvCmdFor'); for (let i = 0; i < 4000 && V.pre; i++) await new Promise(r => setTimeout(r, 5)); try { ev('lvSet')(V.N).mode = 'manual'; } catch (e) { } V.autoPlay = false; for (let g = 0; g < 3000 && !V.done && !(V.inn >= 6 && V.ilJ && V.ilJ.cks.length >= 11); g++) { await ev('lvStep')(V, 'pa'); } window.__menuP = ev('lvMenu')(V); return { pre: V.pre, inn: V.inn, cks: V.ilJ && V.ilJ.cks.length }; });
  console.log(JSON.stringify(st2)); await B.p.evaluate(() => { window.__TM_DET = 0; }); await B.p.waitForTimeout(1500); await B.p.screenshot({ path: dir + '/ils_1menu.png' });
  const k = await B.p.evaluate(() => { const sc = window.__sc, m = sc.modal; const items = m && (m.items || (m.m && m.m.items)); const k = items ? items.findIndex(x => x.ils) : -1; return { k, has: !!m, keys: m ? Object.keys(m).slice(0, 12) : null }; }); console.log(JSON.stringify(k));
  await B.p.evaluate(k => { try { window.__sc.endModal(k); } catch (e) { } }, k.k); await B.p.waitForTimeout(1200); await B.p.screenshot({ path: dir + '/ils_2list.png' });
  await B.p.evaluate(() => { try { window.__sc.endModal(5); } catch (e) { } }); await B.p.waitForTimeout(1200); await B.p.screenshot({ path: dir + '/ils_3sub.png' });
  console.log('errs', JSON.stringify(B.errs.slice(0, 3))); await B.b.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
