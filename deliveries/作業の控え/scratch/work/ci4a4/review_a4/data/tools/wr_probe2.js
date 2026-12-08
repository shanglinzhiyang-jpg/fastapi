// 道具の確かめ：1試合のあと、1035 の leadCommit に来た st・st.g・st.ctx のどれが gc() のあとも生きているか
const path = require('path'); const { DotHeadless } = require(path.resolve(process.argv[2]) + '/headless-api.js');
(async () => { const H = new DotHeadless({ seed: 31, quiet: true }); await H.run({ command: 'newSeason', args: { team: 'G' } });
  H.ev(`(function(){ const W = window.__W2 = { st: null, g: null, ctx: null, n: 0, gs: [] }; const lc = leadCommit;
    leadCommit = function (st) { try { W.n++; if (!W.g || W.g.deref() !== st.g) { W.gs.push(new WeakRef(st.g)); } W.st = new WeakRef(st); W.g = new WeakRef(st.g); W.ctx = new WeakRef(st.ctx); } catch (e) { } return lc.apply(this, arguments); }; })()`);
  await H.run({ command: 'advanceGames', args: { n: 1 } });
  const tick = () => new Promise(r => setImmediate(r)); for (let i = 0; i < 3; i++) { await tick(); global.gc(); } await tick();
  console.log(H.ev(`JSON.stringify({ n: window.__W2.n, st: !!window.__W2.st.deref(), g: !!window.__W2.g.deref(), ctx: !!window.__W2.ctx.deref(), games: window.__W2.gs.length, aliveGames: window.__W2.gs.map(w => w.deref() ? 1 : 0), tm: typeof TM_CUR === 'undefined' ? 'undef' : (TM_CUR ? Object.keys(TM_CUR).slice(0,12) : null) })`));
  // 生きているなら、どこから届くか：TM_CUR・window の上の物を浅く探す
  console.log(H.ev(`(function(){ const g = window.__W2.g.deref(); if (!g) return 'released'; const hits = []; const seen = new Set();
    const look = (o, p, d) => { if (!o || typeof o !== 'object' || seen.has(o) || d > 4 || hits.length > 8) return; seen.add(o); if (o === g) { hits.push(p); return; } let ks; try { ks = Object.keys(o); } catch (e) { return; } if (ks.length > 3000) return; for (const k of ks) { let v; try { v = o[k]; } catch (e) { continue; } if (v && typeof v === 'object') look(v, p + '.' + k, d + 1); } };
    try { if (typeof TM_CUR !== 'undefined') look(TM_CUR, 'TM_CUR', 0); } catch (e) {}
    for (const k of Object.getOwnPropertyNames(window)) { if (k === '__W2') continue; let v; try { v = window[k]; } catch (e) { continue; } if (v && typeof v === 'object') look(v, 'window.' + k, 0); }
    return JSON.stringify(hits); })()`));
  process.exit(0); })();
