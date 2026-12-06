// Portrait tile taps (page + flow) and the pre-game confirmation inside the real soloNext.
const { boot, newMgrGame, days } = require('./lib');
const fs = require('fs');
(async () => {
  const [file, outJson, shotDir] = process.argv.slice(2);
  const { b, p, errs } = await boot(file);
  await p.setViewportSize({ width: 390, height: 844 });
  await newMgrGame(p, { team: 'T', league: { T: 1987 } });
  await p.evaluate(() => { const N = window.__tmEval('CUR_N'), K = N.mgr; K.ord.dh = window.__tmEval('kmAutoOrder')(N, K.team, true); K.ord.nodh = window.__tmEval('kmAutoOrder')(N, K.team, false); });
  await days(p, 18);
  const R = {};
  // 1) open the center, tap a page tile, then a flow tile (首脳陣会議 → meeting pick), cancel it
  R.tiles = await p.evaluate(async () => {
    const G = window.__game, sc = G.stack[G.stack.length - 1], ev = s => window.__tmEval(s), N = ev('CUR_N'), out = {};
    const done = ev('tmHub')(sc, G, N); await new Promise(z => setTimeout(z, 300));
    const E = sc.modal && sc.modal.stack && sc.modal.stack[sc.modal.stack.length - 1]; if (!E) return { err: 'no rich modal' };
    const pg = ev('richPage')(E), menu = pg.blocks.find(x => x.t === 'menu'); out.tiles = menu.items.map(x => x.lab);
    const pageItem = menu.items.find(x => x.lab === '補強予算'), r1 = pageItem.go(); out.pageGo = !!(r1 && r1.title);
    const flowItem = menu.items.find(x => x.lab === '首脳陣会議'); const keep = sc.modal; flowItem.go(); await new Promise(z => setTimeout(z, 300));
    out.flowModal = sc.modal && sc.modal.kind; // expect a pick (首脳陣会議 sub menu)
    if (sc.modal && sc.modal.res) sc.modal.res(-1); await new Promise(z => setTimeout(z, 300));
    out.restored = sc.modal === keep; if (sc.modal && sc.modal.res) sc.modal.res(); await new Promise(z => setTimeout(z, 200)); sc.modal = null;
    return out;
  });
  await p.screenshot({ path: `${shotDir}/ui_portrait_tiles_after.png` });
  // 2) pre-game confirmation in the real flow: force 'full' mode, auto-answer the pick with 試合へ, and check a game is played
  R.pregame = await p.evaluate(async () => {
    const G = window.__game, sc = G.stack[G.stack.length - 1], ev = s => window.__tmEval(s), N = ev('CUR_N');
    ev('tmCfg')(N).flow = 'full'; N.mgr.liveOff = 1; /* 試合采配（対話型のライブ試合）は使わない */ const n0 = N.S.tm.order.length, d0 = N.S.done; let seen = null; const op = sc.pick.bind(sc);
    sc.pick = async (t, items, o) => { if (t === '試合前の確認') { seen = { t, items: items.map(x => x.label), note: (o && o.note || '').split('\n').slice(0, 6) }; return 0; } return op(t, items, o); };
    try { await ev('soloNext')(sc, G, N, 1, false); } catch (e) { return { err: String(e.stack || e).slice(0, 300) }; } finally { sc.pick = op; }
    return { seen, gamesBefore: n0, gamesAfter: N.S.tm.order.length, doneBefore: d0, doneAfter: N.S.done };
  });
  R.pageErrors = errs.slice(0, 5);
  fs.writeFileSync(outJson, JSON.stringify(R, null, 1)); console.log(JSON.stringify(R, null, 1));
  await b.close();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
