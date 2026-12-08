// A3-T8 の不合格の調べ（判定に使わない）：pitchout を入れたとき、leadCommit に渡る policy・V.sent・V.auto を見る。node t8dbg.js <headlessDir>
const path = require('path'); const { DotHeadless } = require(path.resolve(process.argv[2]) + '/headless-api.js');
const run = (H, c, a) => H.run({ command: c, args: a || {} });
(async () => { const H = new DotHeadless({ seed: 31, quiet: true }); await run(H, 'newSeason', { team: 'G' }); await run(H, 'setCi4Mode', { mode: 'shadow' }); await run(H, 'advanceGames', { n: 1 });
  H.ev(`(function(){ const o = leadCommit; window.__T8 = []; leadCommit = function (st, q, d, ret, policy) { try { const V = typeof window.__T8V === 'function' ? window.__T8V() : null; window.__T8.push({ src: d && d.source, mode: (()=>{ try { return CI4SH_API.modeOf(st.ctx && st.ctx.N).mode; } catch (e) { return 'x'; } })(), hasN: !!(st.ctx && st.ctx.N), po: !!(policy && policy.pitchout), keys: policy ? Object.keys(policy).join(',') : 'null', cnt: st.cnt ? [st.cnt.b, st.cnt.s] : null, pa: st.pa, live: !!(st.ctx && st.ctx.live) }); } catch (e) { window.__T8.push({ err: String(e) }); } return o.apply(this, arguments); }; })()`);
  let ls = await run(H, 'liveStart', { notify: ['every'] }); for (let i = 0; i < 3 && (ls.ok === false || ls.done); i++) { await run(H, 'advanceGames', { n: 1 }); ls = await run(H, 'liveStart', { notify: ['every'] }); }
  console.log('start', ls.ok, ls.decision && ls.decision.side, JSON.stringify(ls.decision || {}).slice(0, 300));
  let last = ls, sent = 0;
  for (let i = 0; i < 80; i++) { const side = last.decision && last.decision.side; let cmd = {};
    if (side === 'fielding' && sent < 3) { cmd = { pitchout: true }; }
    const before = H.ev('JSON.stringify(window.__T8.length)');
    const r = await run(H, 'liveCommand', { command: cmd }); if (cmd.pitchout) { sent++; const V = H._live && H._live.V; console.log('sent pitchout', r.ok, r.ok === false ? JSON.stringify(r.error) : '', 'V.sent', JSON.stringify(V && V.sent), 'V.auto', JSON.stringify(V && V.auto), 'C.pitchout', V && V.cmd && V.cmd.pitchout);
      const L = JSON.parse(H.ev('JSON.stringify(window.__T8.slice(' + before + '))')); console.log('  leadCommit calls after', L.length, JSON.stringify(L.slice(0, 6))); }
    last = r; if (r.ok === false || r.done) break; }
  const all = JSON.parse(H.ev('JSON.stringify(window.__T8)')); console.log('total calls', all.length, 'pitchout true', all.filter(x => x.po).length, 'keys sample', [...new Set(all.map(x => x.keys))].slice(0, 5));
  console.log('po calls', JSON.stringify(all.filter(x => x.po).slice(0, 4)));
  const f = await run(H, 'getCi4Shadow', { limit: 500 }); const recs = f.records; const by = {}; for (const r of recs) { const k = r.gid + '|' + (r.exc || '-') + '|cons' + r.cons; by[k] = (by[k] || 0) + 1; } console.log('summary cons', f.summary.cons, 'manual', f.summary.manual, 'n', f.summary.n, 'coverage', JSON.stringify(f.summary.coverage)); console.log('recs by gid/exc/cons (newest 500)', JSON.stringify(by));
  process.exit(0); })().catch(e => { console.error(e); process.exit(1); });
