// 区切り7：試合中の継投・代打（試合采配）・判断要求の自動通知・試合途中からの再開の試験
// node off_live.js <html> <headlessDir> <save.json（監督モードのヘッドレスのセーブ）> <aprilAdcSave.json> <workDir> <out.json>
const fs = require('fs'), path = require('path'), crypto = require('crypto'), cp = require('child_process');
const { boot } = require('./lib');
const [html, hdir, save, apr, wdir, outF] = process.argv.slice(2), HD = path.resolve(hdir), CLI = path.join(HD, 'ai-manager.mjs'), SRV = path.join(HD, 'ai-server.mjs');
const { DotHeadless } = require(HD + '/headless-api.js');
fs.rmSync(wdir, { recursive: true, force: true }); fs.mkdirSync(wdir, { recursive: true });
const R = {}; const rec = (id, ok, ev) => { R[id] = { status: ok === null ? 'INFO' : ok ? 'PASS' : 'FAIL', evidence: ev }; fs.writeSync(1, `${id} ${R[id].status} ${JSON.stringify(ev).slice(0, 1500)}\n`); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
const h = o => crypto.createHash('sha256').update(typeof o === 'string' ? o : JSON.stringify(o)).digest('hex').slice(0, 16);
const img = H => { const j = JSON.parse(H.saveText()); return { state: h(j.state), rng: j.meta.rng, clock: j.meta.clock }; };
const raw = H => ({ state: h(H.G.state), rng: H._rngState() });
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// 監督の方針（試験用）：先発が60球をこえたら使える救援投手へ・投手の打席（6回以降）で代打・代打を出した投手の穴は救援投手で埋める
function policy(d, st) {
  if (d.mustChoosePitcher) { const r = d.bullpen.find(p => !p.used && !p.current); if (r) return { pit: r.id }; }
  if (d.side === 'fielding' && d.pitcher.pitches >= 60 && !st.pit) { const r = d.bullpen.find(p => !p.used && !p.current); if (r) { st.pit = r.id; return { pit: r.id }; } }
  if (d.side === 'batting' && d.inning >= 6 && !st.ph) { const b = d.bench.find(p => !p.injured); if (b) { st.ph = b.id; return { ph: b.id }; } }
  return {};
}
const load = async () => { const H = new DotHeadless({ seed: 11, quiet: true }); const r = await H.run({ command: 'loadSave', args: { path: save } }); if (!r.ok) throw new Error('load ' + JSON.stringify(r.error)); return H; };
async function play(H, opt, stopAfter, bad) {
  const st = {}; let r = await H.run({ command: 'liveStart', args: opt }); const decisions = [];
  let n = 0; while (r.ok && !r.done) { if (stopAfter != null && n === stopAfter) return { paused: r, st, decisions }; decisions.push(r.decision);
    if (bad && bad[n]) { const e = await H.run({ command: 'liveCommand', args: { command: bad[n] } }); (st.badRes = st.badRes || []).push({ cmd: bad[n], ok: e.ok, code: e.error && e.error.code }); }
    r = await H.run({ command: 'liveCommand', args: { command: policy(r.decision, st) } }); n++; }
  return { r, st, decisions, n };
}
(async () => {
  const A = await load(); const a = await play(A, { notify: ['every'], plan: { lim: 100 } });
  // ---- 9. ブラウザ版の試合采配と同じ ----
  { const j = JSON.parse(fs.readFileSync(save, 'utf8')), stJson = JSON.stringify(j.state || j); const journal = a.r.journal;
    const Bw = await boot(html, { seed: 7, det: true });
    await Bw.p.evaluate(s => { const G = window.__game; G.state = JSON.parse(s); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, stJson); await Bw.p.evaluate(() => window.__TM_DET_RESET());
    const bres = await Bw.p.evaluate(async (jr) => { const ev = window.__tmEval, G = window.__game, N = G.state.npb;
      for (let i = 0; i < 400; i++) { const p = ev('kmPending')(G, N); if (p >= 1 && ev('S_hasMyGame')(N)) break; if (p >= 2) ev('kmPlayOne')({ queue: [], say() { } }, G, N); else G.soloNextDay(); G.morningNotes = []; }
      const pend = ev('kmPending')(G, N); const sc = { queue: [], say() { }, toast() { }, info: async () => { }, endModal() { }, pick: async t => { if (t === '試合前の作戦ボード') { const V = window.__lv; V.plan.lim = 100; return 4; } return -1; } };
      window.__lv = null; const prom = ev('kmLiveRound')(sc, G, N); const V = window.__lv; for (let i = 0; i < 2000 && V.pre; i++) await new Promise(r => setTimeout(r, 0));
      const J = new Map(jr.map(x => [x[0], x[1]])), lvCmdFor = ev('lvCmdFor'); let pa = 0, last = null;
      for (let g = 0; g < 20000 && !V.done; g++) { const e = V.cur; if (e !== last) { last = e; pa++; } const c = J.get(pa); if (c) { const C = V.cmd; if (c.auto === 'bat' || c.auto === 'both') V.auto.bat = true; if (c.auto === 'pit' || c.auto === 'both') V.auto.pit = true; for (const k of ['pit', 'ph', 'pr', 'def']) if (c[k] != null) C[k] = c[k]; for (const k of ['ibb', 'pitchout', 'hr']) if (c[k] !== undefined) C[k] = !!c[k]; for (const k of ['shift', 'plan', 'steal', 'bunt', 'swing', 'aim']) if (c[k] !== undefined) C[k] = c[k]; J.delete(pa); } V.pump(lvCmdFor(V, e)); }
      ev('lvFinish')(V); const ok = await prom; if (pend === 1) G.soloNextDay(); G.morningNotes = [];
      return { ok, rng: window.__rng && window.__rng.getState ? window.__rng.getState() : null, st: JSON.stringify(G.state) }; }, journal);
    const errs = Bw.errs.slice(0, 3); await Bw.b.close();
    const Hb = new DotHeadless({ seed: 7, det: true, quiet: true }); Hb.G.state = JSON.parse(stJson); Hb.G.stack = []; Hb.G.morningNotes = []; Hb.API.openNPB(Hb.G); Hb.resetRng(); /* ブラウザの試験と同じ始め方（種7・決まった時計・読みこんだあと乱数をはじめに） */ let r2 = await Hb.run({ command: 'liveStart', args: { notify: ['every'], plan: { lim: 100 } } }); const J2 = new Map(journal.map(x => [x[0], x[1]]));
    while (r2.ok && !r2.done) r2 = await Hb.run({ command: 'liveCommand', args: { command: J2.get(r2.decision.pa) || {} } });
    const diff = (x, y, p, out) => { if (out.length > 12) return; if (JSON.stringify(x) === JSON.stringify(y)) return; if (x && y && typeof x === 'object' && typeof y === 'object') { for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) diff(x[k], y[k], p + '.' + k, out); } else out.push([p, String(JSON.stringify(x)).slice(0, 100), String(JSON.stringify(y)).slice(0, 100)]); };
    const dd = []; diff(JSON.parse(bres.st), JSON.parse(JSON.stringify(Hb.G.state)), 'st', dd); console.log('DIFF', JSON.stringify(dd)); console.log('rng', bres.rng, Hb._rngState());
    rec('LIVE-BROWSER', bres.ok && h(bres.st) === h(JSON.stringify(Hb.G.state)), { note: 'ブラウザ版のゲームで、同じセーブから、試合采配（kmLiveRound）に同じ指示を同じ打席で入れたのと、ヘッドレスの試合采配が、試合のあとのゲームの状態（全部）までまったく同じ', browser: h(bres.st), headless: h(JSON.stringify(Hb.G.state)), browserErrors: errs }); }
  process.exit(0);
})().catch(e => { console.log('ERROR', e.stack); process.exit(1); });
