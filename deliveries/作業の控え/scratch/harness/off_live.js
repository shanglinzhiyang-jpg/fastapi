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
  // ---- 1. 継投・代打の指示が、実際の試合で使われる ----
  const A = await load(); const pre = img(A); const a = await play(A, { notify: ['every'], plan: { lim: 100 } }); const fa = img(A), ra = raw(A);
  const g = a.r && a.r.game;
  rec('LIVE-USE', a.r && a.r.ok && a.r.done && g && a.st.pit && a.st.ph && g.used.pitchers.includes(a.st.pit) && g.used.batters.includes(a.st.ph),
    { note: '自分の試合を打席ごとに止めて（通知の条件 every）、「先発が60球をこえたら救援投手へ」「6回以降の最初の攻撃の機会に代打」を指示 → 試合の記録の投球・打撃の行に、その投手と代打の選手が出ている（指示が実際の起用になる）', decisions: a.n, pitcherChange: a.st.pit, pinchHitter: a.st.ph, game: g });
  // ---- 2. 同じ指示なら同じ結果 ----
  const B = await load(); const b = await play(B, { notify: ['every'], plan: { lim: 100 } }); const fb = img(B);
  rec('LIVE-DET', same(fa, fb), { note: '同じセーブから同じ指示で2回：セーブの中身（全部）・乱数・時計がまったく同じ', a: fa, b: fb });
  // ---- 3. 途中で書き出して、別のエンジンで再開しても同じ ----
  const C = await load(); const half = Math.floor(a.n / 2); const c = await play(C, { notify: ['every'], plan: { lim: 100 } }, half); const X = (await C.run({ command: 'liveExport' })).live;
  const D = new DotHeadless({ seed: 11, quiet: true }); const rs = await D.run({ command: 'liveResume', args: { live: X, rng: 'same' } }); /* 修正12〜：再開の既定は新しい乱数。ここでは「もとと同じ」を確かめる */ let r = rs; const st = c.st; while (r.ok && !r.done) r = await D.run({ command: 'liveCommand', args: { command: policy(r.decision, st) } });
  const fd = img(D);
  rec('LIVE-RESUME', rs.ok && rs.decision && rs.decision.stamp === c.paused.decision.stamp && same(fa, fd), { note: `試合の途中（${c.paused.decision.inning}回${c.paused.decision.half === 'top' ? '表' : '裏'}・${c.paused.decision.pa}打席目）で、試合の前の状態・通知の条件・指示の記録（${X.journal.length}件）を書き出し → 新しいエンジンで同じ場面を作りなおす（場面の指紋が同じ）→ 続けた結果が、止めずに続けた試合と、セーブの中身（全部）・乱数・時計までまったく同じ`, stampSame: rs.decision && rs.decision.stamp === c.paused.decision.stamp, a: fa, resumed: fd, exportBytes: JSON.stringify(X).length });
  // ---- 4. 間違った指示は断り、何も変えない ----
  const E = await load(); const badCmds = { 0: { pit: 'zzz' }, 1: { shift: 'xx' }, 2: { foo: 1 }, 3: { ph: 'p1' }, 4: { pr: [[2, 'p73']] } };
  const e = await play(E, { notify: ['every'], plan: { lim: 100 } }, null, badCmds); const fe = img(E);
  rec('LIVE-CHECK', e.st.badRes && e.st.badRes.every(x => !x.ok) && same(fa, fe), { note: 'いない選手の継投・ない守備位置・ない指示・相手の選手の代打・走者のいない塁の代走などを断る（エラー）。断った指示は試合を変えない：そのあとふつうに続けた結果が、間違いを送らなかった試合とまったく同じ', rejected: e.st.badRes, same: same(fa, fe) });
  // ---- 5. 通知の条件：判断の場面だけ止まる。通知の条件は試合を変えない ----
  const F = await load(); const f = await play(F, { notify: ['need-pitcher', 'tired:60', 'late-close', 'pitcher-spot'], plan: { lim: 100 } }); const ff = img(F);
  const okWhy = f.decisions.every(d => d.why.length && d.why.every(w => (w.startsWith('tired') ? d.side === 'fielding' && d.pitcher.pitches >= 60 : w === 'pitcher-spot' ? d.side === 'batting' && d.batter.pos === 'P' && d.inning >= 5 : w === 'late-close' ? d.inning >= 7 && Math.abs(d.score.my - d.score.opp) <= 2 : w === 'need-pitcher' ? d.mustChoosePitcher : false)));
  const G0 = await load(); const g0 = await H0auto(G0); async function H0auto(H) { const r = await H.run({ command: 'liveStart', args: { notify: [], plan: { lim: 100 } } }); return r; }
  const Hn = await load(); let rn = await Hn.run({ command: 'liveStart', args: { notify: ['every'], plan: { lim: 100 } } }); while (rn.ok && !rn.done) rn = await Hn.run({ command: 'liveCommand', args: { command: {} } });
  rec('LIVE-NOTIFY', f.r.done && okWhy && f.decisions.length < a.n && g0.ok && g0.done && same(img(G0), img(Hn)),
    { note: '既定の通知（救援が必要・先発の球数・終盤の接戦・投手の打席）では、その条件の場面だけで止まり、それぞれの理由が本当に当てはまる（球数・打者・回・点差）。通知なし（notify []）は止まらずに試合が終わり、毎打席止まって何も指示しなかったときと結果がまったく同じ（止まること自体は試合を変えない）', decisions: f.decisions.length, everyPaDecisions: a.n, reasons: [...new Set(f.decisions.flatMap(d => d.why.map(w => w.split(':')[0])))], noNotifyDone: g0.done, sameAsEveryNoCommand: same(img(G0), img(Hn)) });
  // ---- 6. 試合の途中のエンジンのエラー → 試合の前の状態にもどす ----
  const K = await load(); const k0 = img(K); let k = await K.run({ command: 'liveStart', args: { notify: ['every'] } });
  const od = K.w.__od = K.ev('lvResult'); let cnt = 0; K.w.__wd = function () { if (++cnt === 30) throw new Error('わざとの失敗（打席の結果の処理）'); return od.apply(this, arguments); }; K.ev('lvResult = window.__wd');
  while (k.ok && !k.done) k = await K.run({ command: 'liveCommand', args: { command: {} } }); K.ev('lvResult = window.__od'); const k1 = img(K);
  const k2 = await K.run({ command: 'liveStart', args: { notify: [] } });
  rec('LIVE-ERROR', cnt >= 30 && !k.ok && k.error && k.error.code === 'LIVE_FAILED' && same(k0, k1) && k2.ok && k2.done, { fired: cnt >= 30, note: '試合の途中（30打席目の結果の処理）でエンジンのエラー → 命令はエラー（LIVE_FAILED）。ゲームの状態・乱数・時計・エンジンの記憶は、試合采配を始める前（自分の試合の日まで進める前）とまったく同じにもどる。そのあと、もう一度試合を始められる', error: k.error, restored: same(k0, k1), restart: { ok: k2.ok, done: k2.done } });
  // ---- 7. コマンドライン（1回ずつ）・常駐の形・ヘッドレスで、同じ結果 ----
  const cli = (sv, ...args) => { const x = cp.spawnSync(process.execPath, [CLI, ...args, '--save', sv], { encoding: 'utf8', maxBuffer: 1 << 28 }); try { return JSON.parse(x.stdout); } catch (er) { return { ok: false, stderr: String(x.stderr).slice(-400) }; } };
  const argsOf = c => c.pit ? ['--pit', c.pit] : c.ph ? ['--ph', c.ph] : ['--continue'];
  const S1 = path.join(wdir, 'cli', 'cur.json'), S2 = path.join(wdir, 'srv', 'cur.json'); for (const f2 of [S1, S2]) { fs.mkdirSync(path.dirname(f2), { recursive: true }); fs.copyFileSync(apr, f2); }
  const NOT = 'need-pitcher,tired:85,late-close,pitcher-spot'; const p1 = {}; let x1 = cli(S1, 'game', '--start', '--notify', NOT); const guard = cli(S1, 'advance', '--games', '1'); let steps = 0, fromFile = 0;
  while (x1.ok && x1.live && !x1.live.done && steps < 60) { const cmd = policy(x1.live.decision, p1); x1 = cli(S1, 'game', ...argsOf(cmd), '--rng', 'same'); steps++; if (x1.live && x1.live.resumedFromFile) fromFile++; }
  const P = cp.spawn(process.execPath, [SRV, '--save', S2], { stdio: ['pipe', 'pipe', 'pipe'] }); let buf = '', wq = []; P.stdout.on('data', dd => { buf += dd; let i; while ((i = buf.indexOf('\n')) >= 0) { const line = buf.slice(0, i); buf = buf.slice(i + 1); const w = wq.shift(); if (w) w(JSON.parse(line)); } });
  const send = (command, args = {}) => new Promise(res => { wq.push(res); P.stdin.write(JSON.stringify({ command, args }) + '\n'); });
  const p2 = {}; let x2 = await send('game', { start: true, notify: NOT }); let mem = 0; while (x2.ok && x2.live && !x2.live.done) { const cmd = policy(x2.live.decision, p2); x2 = await send('game', cmd.pit ? { pit: cmd.pit } : cmd.ph ? { ph: cmd.ph } : { continue: true }); if (x2.live && x2.live.resumedFromFile === false) mem++; }
  await send('shutdown'); const j1 = JSON.parse(fs.readFileSync(S1, 'utf8')), j2 = JSON.parse(fs.readFileSync(S2, 'utf8'));
  rec('LIVE-CLI', guard.ok === false && guard.error.code === 'LIVE_ACTIVE' && x1.ok && x1.live.done && x2.ok && x2.live.done && h(j1.state) === h(j2.state) && j1.meta.rng === j2.meta.rng && fromFile === steps && mem > 0 && !fs.existsSync(S1 + '.live.json'),
    { note: 'AI用コマンド game：1回ずつ起動するコマンドライン（毎回、途中の記録のファイルから同じ場面を作りなおす）と、常駐の形（メモリのまま続ける）で、同じ指示 → 試合のあとのセーブ（ゲームの状態・乱数）がまったく同じ。試合の途中はほかの更新のコマンド（advance）を断る。試合が終わると途中の記録のファイルは消える', steps, resumedFromFileEveryTime: fromFile === steps, residentInMemory: mem, guard: guard.error, result: x1.live && x1.live.game, sameSave: h(j1.state) === h(j2.state) && j1.meta.rng === j2.meta.rng });
  // ---- 8. game --abort：セーブは試合の前のまま ----
  const S3 = path.join(wdir, 'abort', 'cur.json'); fs.mkdirSync(path.dirname(S3), { recursive: true }); fs.copyFileSync(apr, S3); const sh0 = h(fs.readFileSync(S3, 'utf8'));
  const y1 = cli(S3, 'game', '--start'), y2 = cli(S3, 'game', '--abort'), sh1 = h(fs.readFileSync(S3, 'utf8')), y3 = cli(S3, 'advance', '--games', '1', '--report', 'none');
  rec('LIVE-ABORT', y1.ok && y2.ok && y2.live.aborted && sh0 === sh1 && !fs.existsSync(S3 + '.live.json') && y3.ok, { note: 'game --start のあと game --abort：途中の記録を消して、セーブは試合の前のまま（ファイルは書きかえない）。そのあと advance がふつうにできる', saveUnchanged: sh0 === sh1, start: y1.ok, abort: y2.live, advanceAfter: y3.ok });
  // ---- 9. ブラウザ版の試合采配と同じ ----
  { const j = JSON.parse(fs.readFileSync(save, 'utf8')), stJson = JSON.stringify(j.state || j);
    /* 指示の記録は、ブラウザと同じ始め方（種7・決まった時計・読みこんだあと乱数をはじめに）のヘッドレスで、監督の方針どおりに進めて作る。
       はじめの版は 1. の試合（種11で読みこみ）の記録を使っていた。修正24で試合の結果が変わり、その記録の指示が合わない打席に入って
       （攻撃のときに継投など）ヘッドレスの試合が途中で止まり、不合格になった（試験の誤り） */
    const Hj = new DotHeadless({ seed: 7, det: true, quiet: true }); Hj.G.state = JSON.parse(stJson); Hj.G.stack = []; Hj.G.morningNotes = []; Hj.API.openNPB(Hj.G); Hj.resetRng();
    const jp = await play(Hj, { notify: ['every'], plan: { lim: 100 } }); const journal = jp.r.journal;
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
    /* 環境だけで違うところはくらべない：pdbIx（O50〜のヘッドレスだけの分析の記録の索引）・配球の詳細ログの一覧の size（ブラウザ版は圧縮して保存する）と st・at（保存の書きこみが終わったかの印と時刻） */
    const norm = s => { const o = typeof s === 'string' ? JSON.parse(s) : JSON.parse(JSON.stringify(s)); if (o.npb) { delete o.npb.pdbIx; for (const e of ((o.npb.ai1035Arc && o.npb.ai1035Arc.g) || [])) { delete e.size; delete e.st; delete e.at; } } return JSON.stringify(o); };
    rec('LIVE-BROWSER', bres.ok && r2.ok && r2.done && jp.r.ok && jp.r.done && h(norm(bres.st)) === h(norm(Hb.G.state)), { note: 'ブラウザ版のゲームで、同じセーブから、試合采配（kmLiveRound）に同じ指示を同じ打席で入れたのと、ヘッドレスの試合采配が、試合のあとのゲームの状態（全部）までまったく同じ（指示の記録はブラウザと同じ始め方のヘッドレスで作る。ヘッドレスの試合が最後まで進んだことも確かめる）', commands: journal.length, headlessDone: !!(r2.ok && r2.done), headlessErr: r2.error || null, browser: h(norm(bres.st)), headless: h(norm(Hb.G.state)), excluded: ['npb.pdbIx（ヘッドレスだけの分析の記録の索引）', 'npb.ai1035Arc.g[].size・st・at（詳細ログの保存の形と書きこみの印）'], browserErrors: errs }); }
  process.exit(0);
})().catch(e => { fs.writeSync(1, 'ERROR ' + (e && e.stack || e) + '\n'); process.exit(1); });
