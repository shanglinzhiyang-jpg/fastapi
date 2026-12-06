// 試合采配（ヘッドレス）の下見：継投・代打を指示して、実際に使われたか。同じ指示なら同じ結果か。途中で書き出して、別のエンジンで再開しても同じか。
// node x_live1.js <headlessDir> <save.json>
const path = require('path'), crypto = require('crypto');
const [hdir, save] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js');
const h = o => crypto.createHash('sha256').update(JSON.stringify(o)).digest('hex').slice(0, 16);
// 方針：投手が60球をこえたら最初の使える救援投手へ・6回以降に自分の攻撃で最初の代打（1回だけ）
function policy(d, st) {
  if (d.side === 'fielding' && d.pitcher.pitches >= 60 && !st.pit) { const r = d.bullpen.find(p => !p.used && !p.current); if (r) { st.pit = r.id; return { pit: r.id }; } }
  if (d.mustChoosePitcher) { const r = d.bullpen.find(p => !p.used && !p.current); if (r) return { pit: r.id }; }
  if (d.side === 'batting' && d.inning >= 6 && !st.ph) { const b = d.bench.find(p => !p.injured); if (b) { st.ph = b.id; return { ph: b.id }; } }
  return {};
}
async function play(H, stopAfter) {
  const st = {}; let r = await H.run({ command: 'liveStart', args: { notify: ['every'], suggest: !!process.env.SUG } }); if (!r.ok) return { err: r.error };
  let n = 0, cmds = [];
  while (r.ok && !r.done) { if (stopAfter != null && n === stopAfter) return { paused: true, r, st, cmds }; const c = policy(r.decision, st); cmds.push([r.decision.pa, c]); r = await H.run({ command: 'liveCommand', args: { command: c } }); n++; }
  return { r, st, cmds, n };
}
const diff = (a, b, p, out) => { if (out.length > 12) return; if (JSON.stringify(a) === JSON.stringify(b)) return; if (a && b && typeof a === 'object' && typeof b === 'object') { for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) diff(a[k], b[k], p + '.' + k, out); } else out.push([p, String(JSON.stringify(a)).slice(0, 90), String(JSON.stringify(b)).slice(0, 90)]); };
const fin = H => { const j = JSON.parse(H.saveText()); return { state: h(j.state), rng: j.meta.rng, clock: j.meta.clock, done: j.state.npb.S.done, day: j.state.day }; };
function usage(H, st) { const N = H._N(), S = N.S, my = H._myTeam(N); const L = (S.log || []).filter(e => e && e.k === 'R' && (e.h === my || e.o === my || JSON.stringify([e.h, e.o, e.a]).includes(my))); const e = L[L.length - 1] || {}; console.log('mygame', JSON.stringify({ h: e.h, o: e.o, s: e.s, r: e.r, bx: e.bx }).slice(0, 900)); const s = JSON.stringify(e); return { ph: st.ph ? s.includes(st.ph) : null, pit: st.pit ? s.includes(st.pit) : null, keys: Object.keys(e).slice(0, 30) }; }
(async () => {
  const A = new DotHeadless({ seed: 11, quiet: true }); await A.run({ command: 'loadSave', args: { path: save } });
  const a = await play(A); console.log('A', a.err || { done: a.r.done, game: JSON.stringify(a.r.game), decisions: a.n, st: a.st, err: a.r.error }); const fa = fin(A); if (a.r && a.r.game) { const u = a.r.game.used; console.log('USED', JSON.stringify(u), 'ph used:', u.batters.includes(a.st.ph), 'pit used:', u.pitchers.includes(a.st.pit)); }
  const B = new DotHeadless({ seed: 11, quiet: true }); await B.run({ command: 'loadSave', args: { path: save } });
  const b = await play(B); const fb = fin(B); console.log('B same as A', JSON.stringify(fa) === JSON.stringify(fb), fa, fb);
  // 途中で書き出して、別のエンジンで再開
  const C = new DotHeadless({ seed: 11, quiet: true }); await C.run({ command: 'loadSave', args: { path: save } });
  const half = Math.floor(a.n / 2); const c = await play(C, half); const X = (await C.run({ command: 'liveExport' })).live; console.log('paused at', c.r.decision && c.r.decision.pa, 'journal', X.journal.length, 'bytes', JSON.stringify(X).length);
  const D = new DotHeadless({ seed: 11, quiet: true }); const rs = await D.run({ command: 'liveResume', args: { live: X } }); console.log('resume', rs.ok, rs.error, rs.decision && rs.decision.stamp === c.r.decision.stamp);
  let r = rs; const st = c.st; while (r.ok && !r.done) { const cc = policy(r.decision, st); r = await D.run({ command: 'liveCommand', args: { command: cc } }); }
  const fd = fin(D); const dd = []; diff(JSON.parse(JSON.stringify(A.G.state)), JSON.parse(JSON.stringify(D.G.state)), 'st', dd); console.log('DIFF', JSON.stringify(dd)); console.log('resumed same as A', JSON.stringify(fa) === JSON.stringify(fd), fd, r.error);
  process.exit(0);
})().catch(e => { console.log('ERR', e.stack); process.exit(1); });
