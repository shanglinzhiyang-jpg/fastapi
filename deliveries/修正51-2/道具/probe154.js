// 修正51-2 の作る前の下しらべ（計画 §3 の3）：直す前の版で、試合采配の1日のあと、一球の記録と被本塁打の記録に仮の ID が残ることを見る。読むだけ
const path = require('path'), hd = process.argv[2], days = +(process.argv[3] || 3);
const D = require(path.resolve(hd) + '/headless-api.js').DotHeadless, run = (H, c, a) => H.run({ command: c, args: a || {} });
(async () => {
  const H = new D({ seed: 21, quiet: true }); await run(H, 'newSeason', { team: 'G' }); await run(H, 'advanceGames', { n: 2 });
  for (let k = 0; k < days; k++) {
    const N0 = H._N(), d0 = N0.S.done; let r = await run(H, 'liveStart', { notify: ['every'] }); let i = 0; while (r && !r.done && r.ok !== false && i++ < 900) r = await run(H, 'liveCommand', { command: {} });
    const N = H._N(), S = N.S, y = S.y, Y = N.plog && N.plog.y[String(y)], Z = S.tm || {}, G = Z.games || {};
    const live = Object.keys(G).filter(k => G[k].live); const ph = Y ? Y.g.filter(x => String(x.g).includes('-?-')).map(x => ({ g: x.g, h: x.h, a: x.a, d: x.d, n: x.n })) : [];
    const HY = N.hrp && N.hrp.y && N.hrp.y[String(y)], hf = HY ? HY.r.filter(rec => String(rec[0]).split('-').length === 4).map(rec => rec[0]) : [];
    console.log(JSON.stringify({ k, done: r && r.done, ok: r && r.ok, steps: i, doneBefore: d0, doneAfter: S.done, liveGames: live.map(id => [id, G[id].r, G[id].h, G[id].a, G[id].d]), placeholders: ph, hrFallback: hf, plogGames: Y && Y.g.length }));
  }
})().catch(e => { console.error('ERR', e && e.stack || e); process.exit(1); });
