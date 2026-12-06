// 区切り7：厳密な1試合単位の進行（advance --games N --unit game）の試験
// node off_step.js <html> <headlessDir> <aprilSave.json> <workDir> <out.json> [steps]
const fs = require('fs'), path = require('path'), crypto = require('crypto'), cp = require('child_process');
const { boot } = require('./lib');
const [html, hdir, apr, wdir, outF, stepsArg] = process.argv.slice(2), HD = path.resolve(hdir), CLI = path.join(HD, 'ai-manager.mjs'), K = Number(stepsArg || 6);
fs.rmSync(wdir, { recursive: true, force: true }); fs.mkdirSync(wdir, { recursive: true });
const R = {}; const rec = (id, ok, ev) => { R[id] = { status: ok === null ? 'INFO' : ok ? 'PASS' : 'FAIL', evidence: ev }; fs.writeSync(1, `${id} ${ok === null ? 'INFO' : ok ? 'PASS' : 'FAIL'} ${JSON.stringify(ev).slice(0, 1500)}\n`); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
const h = o => crypto.createHash('sha256').update(typeof o === 'string' ? o : JSON.stringify(o)).digest('hex').slice(0, 16);
const run = args => { const r = cp.spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8', maxBuffer: 1 << 28 }); try { return JSON.parse(r.stdout); } catch (e) { return { ok: false, parseError: String(e), stderr: String(r.stderr).slice(-600) }; } };
const cpf = (to) => { fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(apr, to); return to; };
const SNAP = N => JSON.stringify([N.S.st, N.S.bs, N.S.ps, (N.S.log || []).map(e => [e.r, e.s, e.ls, e.w, e.l]), N.S.done, N.S.tm && N.S.tm.pen]);
(async () => {
  // ---- 1. 1回のコマンドで自分の試合をちょうど1試合（1日の途中でも止まる） ----
  const A = cpf(path.join(wdir, 'a', 'cur.json')), steps = [];
  for (let i = 0; i < K; i++) { const s0 = JSON.parse(fs.readFileSync(A)).state; const r = run(['advance', '--save', A, '--games', '1', '--unit', 'game', '--report', 'none']); const s1 = JSON.parse(fs.readFileSync(A)).state; steps.push({ ok: r.ok, games: r.gamesPlayed, roundStep: r.roundSteps, day: [s0.day, s1.day], done: [s0.npb.S.done, s1.npb.S.done], date: r.range && r.range.to }); }
  rec('STEP-EXACT', steps.every(s => s.ok && s.games === 1) && steps.some(s => s.roundStep === 1 && s.day[0] === s.day[1]) && steps.some(s => s.roundStep === 0 && s.day[1] === s.day[0] + 1),
    { note: '`advance --games 1 --unit game` を続けて実行：毎回、自分の試合がちょうど1試合。その日にまだ節が残っているときは日付を進めずに止まる（ゲームの「次の試合へ ▶」と同じ）。その日の最後の試合は1日を進める（「次の日へ」と同じ）', steps });
  // ---- 2. 1試合ずつ K 回と、K 試合を1回で、結果が同じ ----
  const B = cpf(path.join(wdir, 'b', 'cur.json')); const rb = run(['advance', '--save', B, '--games', String(K), '--unit', 'game', '--report', 'none']);
  const ja = JSON.parse(fs.readFileSync(A)), jb = JSON.parse(fs.readFileSync(B));
  rec('STEP-SPLIT', rb.ok && rb.gamesPlayed === K && h(ja.state) === h(jb.state) && ja.meta.rng === jb.meta.rng, { note: `1試合ずつ${K}回のコマンドと、${K}試合を1回のコマンドで、ゲームの状態（全部）と乱数がまったく同じ`, single: { games: rb.gamesPlayed, steps: rb.steps, roundSteps: rb.roundSteps, daySteps: rb.daySteps }, state: [h(ja.state), h(jb.state)] });
  // ---- 3. ブラウザ版の「次の試合へ ▶」「次の日へ」と同じ ----
  { const raw = JSON.parse(fs.readFileSync(apr, 'utf8')), j = JSON.stringify(raw.state || raw); const Bw = await boot(html, { seed: 7, det: true });
    await Bw.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, j); await Bw.p.evaluate(() => window.__TM_DET_RESET());
    const kinds = await Bw.p.evaluate(k => { const G = window.__game, out = []; for (let i = 0; i < k; i++) { const N = G.state.npb; if (N.mgr && N.mgr.hold) N.mgr.hold = 0; const pend = window.__tmEval('kmPending')(G, N); if (pend >= 2) { window.__tmEval('kmPlayOne')({ queue: [], say() { } }, G, N); G.morningNotes = []; out.push('round'); } else { G.soloNextDay(); G.morningNotes = []; out.push('day'); } } return out; }, K);
    const bs = await Bw.p.evaluate(src => (new Function('N', 'return (' + src + ')(N)'))(window.__game.state.npb), SNAP.toString()); const errs = Bw.errs.slice(0, 3); await Bw.b.close();
    const { DotHeadless } = require(HD + '/headless-api.js'); const H = new DotHeadless({ seed: 7, det: true, quiet: true }); H.G.state = JSON.parse(j); H.G.stack = []; H.G.morningNotes = []; H.API.openNPB(H.G); H.resetRng(); const hk = []; for (let i = 0; i < K; i++) hk.push(H._stepGame());
    const hs = SNAP(H._N());
    rec('STEP-BROWSER', h(bs) === h(hs) && JSON.stringify(kinds) === JSON.stringify(hk), { note: `ブラウザ版で「次の試合へ ▶」（その日に2節以上残っているとき）と「次の日へ」を${K}回押したのと、ヘッドレスの1試合ずつの進行が、順位・成績・試合記録・節・登板の台帳まで同じ`, browser: { kinds, hash: h(bs) }, headless: { kinds: hk, hash: h(hs) }, browserErrors: errs }); }
  // ---- 4. 参考：1試合ずつ進めた結果と、1日ずつ進めた結果は同じにならない（ゲームでも同じ。「次の試合へ」は1日の始まりの処理より前にその節を行う） ----
  { const { DotHeadless } = require(HD + '/headless-api.js'); const X = new DotHeadless({ seed: 7, quiet: true }); X.loadSave(apr); const Y = new DotHeadless({ seed: 7, quiet: true }); Y.loadSave(apr);
    let kk = 0; while (kk < 40) { kk++; if (X._stepGame() === 'day') break; } Y._day(); const sx = X._N().S, sy = Y._N().S;
    rec('STEP-VS-DAY', null, { note: '1日分を1試合ずつ進めたのと、1日でまとめて進めたのとで、結果が同じか（参考）。ゲームの「次の試合へ ▶」は、1日の始まりの処理（監督の毎日の処理・CPU球団の入れかえなど）より前にその節の試合を行うので、ゲームでも結果が変わる', sameRounds: sx.done === sy.done, sameResult: h([sx.st, sx.bs, sx.ps]) === h([sy.st, sy.bs, sy.ps]) && X._rngState() === Y._rngState() }); }
  process.exit(0);
})().catch(e => { fs.writeSync(1, 'ERROR ' + (e && e.stack || e) + '\n'); process.exit(1); });
