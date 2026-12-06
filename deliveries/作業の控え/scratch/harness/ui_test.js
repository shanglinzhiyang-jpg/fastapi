// UI flows: (1) scripted walk through every hub item + meeting adoption with a mock scene, (2) real scene screenshots.
const { boot, newMgrGame, days } = require('./lib');
const fs = require('fs');
(async () => {
  const [file, outDir] = process.argv.slice(2);
  const R = {};
  {
    const { b, p, errs, ev } = await boot(file);
    await newMgrGame(p, { team: 'T', league: { T: 1987 } });
    await ev(`(()=>{ const N=CUR_N,K=N.mgr; K.ord.dh = kmAutoOrder(N, K.team, true); K.ord.nodh = kmAutoOrder(N, K.team, false); kmSetRotation(N, kmRotation(N)); K.cl = kmCloser(N); K.su = kmSetups(N).slice(0,2); return 1; })()`);
    await days(p, 32);
    // (1) mock scene: visit every hub item once (first option each time), then leave
    R.walk = await p.evaluate(async () => {
      const ev = s => window.__tmEval(s), N = ev('CUR_N'), g = ev('CUR_G'), log = [];
      const items = ev('tmHubItems')({}, g, N).map(x => x.lab);
      let visit = 0, depth = 0;
      const sc = { modal: null, async info(t, L) { log.push(['info', t, (L || []).length]); }, async rich(t, mk) { const pg = typeof mk === 'function' ? mk({ tab: 0 }) : mk; const L = ev('richLines')(pg); log.push(['rich', t, L.length]); return true; },
        async pick(t, its) { log.push(['pick', t, its.length]); if (t === 'チームマネジメント') { if (visit >= items.length) return -1; return visit++; } if (t === '首脳陣会議' && its.length > 2 && its[0].label.includes('会議を開く')) return 0; if (t === '首脳陣会議') return its.length - 1; if (t === 'チームマネジメントの設定') return its.length - 1; return depth++ % 3 === 0 ? 0 : its.length - 1; } };
      try { await ev('tmHub')(sc, g, N); } catch (e) { return { err: String(e.stack || e).slice(0, 400), log }; }
      return { items, visited: visit, steps: log.length, sample: log.slice(0, 40) };
    });
    // A10/S04: adopt a coach proposal → next game reflects it
    R.adopt = await ev(`(()=>{ const N=CUR_N; const L=tmProposals(N); const pr=L.find(x=>x.act.type==='rest')||L.find(x=>x.act.type==='cl')||L[0]; if(!pr) return {skip:'no proposals'}; const rec=tmDecide(N, pr, 'adopt'); window.__adopt={pr, rec}; return {t:pr.t, why:pr.why, type:pr.act.type, applied:rec.applied}; })()`);
    await days(p, 2);
    R.adoptCheck = await ev(`(()=>{ const N=CUR_N,A=window.__adopt; if(!A) return null; const pr=A.pr, tid=N.mgr.team, L=tmMyGames(N,3); if(pr.act.type==='rest'){ const G=L.find(G=>G.d>=A.rec.d); const hit = L.some(G=>(G.dif||[]).some(d=>/監督の休養指示/.test(d.t||'')&&d.id===pr.act.id)); return {type:'rest', reflected: hit}; } if(pr.act.type==='cl'){ return {type:'cl', reflected: N.mgr.cl===pr.act.id && L.some(G=>G.c&&G.c[tid]&&G.c[tid].cl===pr.act.id)}; } return {type: pr.act.type, reflected: A.rec.applied}; })()`);
    R.pageErrors = errs.slice(0, 5);
    await b.close();
  }
  // (2) real scene: landscape pick list, portrait center tiles — screenshots
  for (const [label, vp] of [['landscape', { width: 960, height: 540 }], ['portrait', { width: 390, height: 844 }]]) {
    const { b, p, errs, ev } = await boot(file);
    await p.setViewportSize(vp);
    await newMgrGame(p, { team: 'T', league: { T: 1987 } });
    await days(p, 20);
    await p.waitForTimeout(800);
    await p.screenshot({ path: `${outDir}/ui_${label}_home.png` });
    await p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; window.__tmEval('tmHub')(sc, G, window.__tmEval('CUR_N')); });
    await p.waitForTimeout(900);
    await p.screenshot({ path: `${outDir}/ui_${label}_hub.png` });
    if (label === 'portrait') {
      await p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; const N = window.__tmEval('CUR_N'); sc.modal = null; sc.rich('疲労・故障管理', () => window.__tmEval('tmPageCondition')(N)); });
      await p.waitForTimeout(900); await p.screenshot({ path: `${outDir}/ui_${label}_condition.png` });
      await p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; const N = window.__tmEval('CUR_N'); sc.modal = null; sc.rich('ブルペン管理', () => window.__tmEval('tmPageBullpen')(N)); });
      await p.waitForTimeout(900); await p.screenshot({ path: `${outDir}/ui_${label}_bullpen.png` });
    }
    R['scene_' + label] = { errors: errs.slice(0, 5) };
    await b.close();
  }
  fs.writeFileSync(`${outDir}/ui_test.json`, JSON.stringify(R, null, 1));
  console.log(JSON.stringify(R, null, 1).slice(0, 4000));
})().catch(e => { console.error('FAIL', e); process.exit(1); });
