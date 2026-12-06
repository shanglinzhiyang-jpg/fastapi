// 調査：同じ乱数の種（7）・広島・ブラウザで、版ごとに雨天中止と予備日の振替がどう出るか（dbl_home と同じ進め方で40歩）
// node dbl_rainprobe.js <html> <steps>
const { boot, newMgrGame } = require('./lib');
const [file, steps] = process.argv.slice(2);
(async () => {
  const { b, p, errs } = await boot(file, { seed: 7 });
  await p.evaluate(() => { for (const id of ['title', 'newgame']) { const e = document.getElementById(id); if (e) e.classList.add('hide'); } try { window.__TitleFX.stop(); } catch (e) { } });
  await p.setViewportSize({ width: 390, height: 844 }); await newMgrGame(p, { team: 'C' }); await p.waitForTimeout(5000);
  const r = await p.evaluate(async (steps) => {
    const ev = window.__tmEval, G = window.__game, sc = G.stack[G.stack.length - 1], N = G.state.npb; N.mgr.liveOff = true; sc.say = () => { };
    sc.info = function () { return Promise.resolve(0); }; sc.pick = function (t, it, o) { return Promise.resolve(o && o.idx != null ? o.idx : 0); };
    const hit = []; let k = 0;
    for (; k < steps; k++) { sc.modal = null; sc.queue.length = 0; G.morningNotes = []; const S = N.S; if (S && S.done >= S.N) break; const f = S && ev('dhMyFreeDue')(N, S); if (f) hit.push([k, S.done, f.h, f.a, f.D.m + '/' + f.D.d]); await ev('soloNext')(sc, G, N, 1, false); }
    const S = N.S, Q = ev('dhSt')(S);
    return { k, done: S.done, dblh: N.mgr.dblh || (N.cfg && N.cfg.dblh) || null, dhOff: ev('dhOff')(N), hit, dres: Q.dres.map(x => [x.h, x.a, x.r0]), fdq: Q.fdq.map(x => [x.h, x.a, x.r0, x.r]), dlog: Q.dlog.map(x => [x.h, x.a, x.r0, x.r, x.date, x.free ? 'F' : '', x.dbl ? 'D' : '']), ppd: (S.log || []).filter(e => e.ppd || e.k === 'P').length, rng: (window.__tmEval('typeof RNG_STATE!=="undefined"?RNG_STATE:null')), res: (S.log || []).filter(e => e.k === 'R').slice(0, 12).map(e => (e.s || []).join('-')).join(',') };
  }, +steps || 40);
  console.log(JSON.stringify(r)); console.log('errs', JSON.stringify(errs.slice(0, 3)));
  await b.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
