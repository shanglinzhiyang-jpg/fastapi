// M8：試行・再試行・確定の命令の試験（run() から呼ぶ）。node --expose-gc m8.js <HD> <save> <out.json>
const path = require('path'), fs = require('fs'), crypto = require('crypto'), os = require('os'), cp = require('child_process');
const [HD, SAVE, OUT] = process.argv.slice(2); const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
const hash = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 16);
const mk = async () => { const H = new DotHeadless({ seed: 501, logs: false, quiet: true }); const r = await H.run({ command: 'loadSave', args: { path: SAVE } }); if (!r.ok) throw new Error('load ' + JSON.stringify(r.error)); return H; };
const st = H => hash(H._saveJson(() => JSON.stringify(H.G.state))); const rng = H => H._rngState();
const R = async (H, command, args = {}) => { const r = await H.run({ command, args }); return r; };
const sigG = gs => JSON.stringify((gs || []).map(g => g.score));
const out = { HD: path.basename(HD), tests: {} }; const T = (k, pass, info) => { out.tests[k] = { pass: !!pass, ...info }; console.log(k, pass ? 'PASS' : 'FAIL', JSON.stringify(info).slice(0, 300)); };
(async () => {
  try {
    // (a) rng same ＝ ふつうに進めた結果・状態
    { const A = await mk(); const h0 = st(A), r0 = rng(A); const b = await R(A, 'trialBegin'); const t = await R(A, 'trialRun', { games: 3, rng: 'same' }); const c = await R(A, 'trialCommit'); const ha = st(A), ra = rng(A);
      const B = await mk(); const p = await R(B, 'advanceExactGames', { n: 3 }); const hb = st(B), rb = rng(B);
      T('a_same', b.ok && t.ok && c.ok && ha === hb && ra === rb && sigG(t.games) === sigG(p.games), { h0, ha, hb, ra, rb, trial: sigG(t.games), plain: sigG(p.games), snapshotBytes: b.snapshotBytes }); }
    // (b) fresh：20回で2通り以上・同じ試行の番号を作りなおすと同じ結果
    { const A = await mk(); const h0 = st(A); await R(A, 'trialBegin'); const sigs = {}, hist = []; for (let i = 0; i < 20; i++) { const t = await R(A, 'trialRun', { games: 1, rng: 'fresh' }); if (!t.ok) throw new Error('trialRun ' + JSON.stringify(t.error)); const s = sigG(t.games); sigs[s] = (sigs[s] || 0) + 1; hist.push([t.try, t.seed, s]); }
      const k = 7, want = hist[k - 1][2]; const c = await R(A, 'trialCommit', { try: k }); const got = sigG(c.games);
      T('b_fresh', Object.keys(sigs).length >= 2 && c.ok && c.rebuilt && got === want, { distinct: Object.keys(sigs).length, of: 20, rebuildTry: k, want, got, rebuilt: c.rebuilt }); }
    // (c) 確定のあとのハッシュ ＝ 同じ試行の番号を作りなおしたハッシュ（derive の種＝写しの乱数と番号で決まる）
    { const A = await mk(); await R(A, 'trialBegin'); for (let i = 0; i < 5; i++) await R(A, 'trialRun', { games: 2, rng: 'derive' }); const ca = await R(A, 'trialCommit'); const ha = st(A), ra = rng(A);
      const B = await mk(); await R(B, 'trialBegin'); for (let i = 0; i < 8; i++) await R(B, 'trialRun', { games: 2, rng: 'derive' }); const cb = await R(B, 'trialCommit', { try: 5 }); const hb = st(B), rb = rng(B);
      T('c_commit_rebuild', ca.ok && cb.ok && ca.committed === 5 && cb.committed === 5 && cb.rebuilt && ha === hb && ra === rb, { ha, hb, ra, rb, a: sigG(ca.games), b: sigG(cb.games) }); }
    // (d) 条件：満たした試行で止まる・満たさなければ上限で止まり写しにもどる
    { const A = await mk(); const h0 = st(A), r0 = rng(A); await R(A, 'trialBegin'); const u = await R(A, 'trialUntil', { games: 1, rng: 'derive', maxTries: 40, cond: { win: true, minMargin: 3 } }); const s = await R(A, 'trialStatus');
      const firstMet = (s.history || []).find(h => h.met); const g = u.last && u.last.games && u.last.games[0]; const okWin = g && g.score[0] - g.score[1] >= 3;
      const stopFirst = u.met && firstMet && firstMet.try === u.last.try && u.triesThisCall === u.last.try;
      const e = await R(A, 'trialEnd'); const h1 = st(A), r1 = rng(A);
      const B = await mk(); await R(B, 'trialBegin'); const v = await R(B, 'trialUntil', { games: 1, rng: 'fresh', maxTries: 5, cond: { minRunsFor: 40 } }); const hb = st(B), rb = rng(B); await R(B, 'trialEnd');
      T('d_cond', u.ok && u.met && okWin && stopFirst && h1 === h0 && r1 === r0 && v.ok && !v.met && v.triesThisCall === 5 && v.restored && hb === h0 && rb === r0, { met: u.met, tries: u.triesThisCall, last: g && g.score, firstMet: firstMet && firstMet.try, endBack: h1 === h0, noMet: { met: v.met, tries: v.triesThisCall, back: hb === h0 && rb === r0 } }); }
    // (e) 命令のエラー：写しにもどる
    { const A = await mk(); const h0 = st(A), r0 = rng(A); await R(A, 'trialBegin'); const t = await R(A, 'trialRun', { steps: [{ command: 'advanceExactGames', args: { n: 1 } }, { command: 'setLineup', args: { team: 'NO_SUCH_TEAM', lineup: [] } }] }); const h1 = st(A), r1 = rng(A);
      const x = await R(A, 'advanceExactGames', { n: 1 }); /* 試行の途中に試行の外で状態を変える命令は断る */ const h2 = st(A); await R(A, 'trialEnd');
      T('e_error', t.ok === false && t.restored && h1 === h0 && r1 === r0 && x.ok === false && x.error.code === 'TRIAL_ACTIVE' && h2 === h0, { trial: t.error, back: h1 === h0 && r1 === r0, outside: x.error }); }
    // (f) 確定 → セーブ → 読みこみ → 20試合 ＝ セーブしないで 20試合
    { const A = await mk(); await R(A, 'trialBegin'); for (let i = 0; i < 4; i++) await R(A, 'trialRun', { games: 1, rng: 'fresh' }); await R(A, 'trialCommit', { try: 2 });
      const f = path.join(os.tmpdir(), 'm8f_' + process.pid + '.json'); const sv = await R(A, 'exportSave', { path: f });
      const B = new DotHeadless({ seed: 501, logs: false, quiet: true }); await R(B, 'loadSave', { path: f });
      const hA0 = st(A), hB0 = st(B); await R(A, 'advanceExactGames', { n: 20 }); await R(B, 'advanceExactGames', { n: 20 }); const ha = st(A), hb = st(B), ra = rng(A), rb = rng(B); fs.unlinkSync(f);
      T('f_save_load', sv.ok && hA0 === hB0 && ha === hb && ra === rb, { hA0, hB0, ha, hb, ra, rb }); }
    // コマンドライン：一回で終わる trial（セーブが更新される）・命令の一覧
    { const f = path.join(os.tmpdir(), 'm8c_' + process.pid + '.json'); fs.copyFileSync(SAVE, f); const inp = f + '.in.json'; fs.writeFileSync(inp, JSON.stringify({ save: f, command: 'trial', args: { games: 1, rng: 'derive', maxTries: 30, cond: { win: true } } }));
      const r = JSON.parse(cp.execFileSync(process.execPath, [path.join(HD, 'headless-cli.mjs'), 'run', '--input', inp], { maxBuffer: 1 << 26 }).toString());
      const L = JSON.parse(cp.execFileSync(process.execPath, [path.join(HD, 'headless-cli.mjs'), 'commands']).toString()); const need = ['trial', 'trialBegin', 'trialRun', 'trialRetry', 'trialUntil', 'trialCommit', 'trialEnd', 'trialStatus'];
      const inp2 = f + '.in2.json'; fs.writeFileSync(inp2, JSON.stringify({ save: f, commands: [{ command: 'trialBegin' }, { command: 'trialRun', args: { games: 1, rng: 'fresh' } }] })); const sz0 = fs.statSync(f).mtimeMs; const r2 = JSON.parse(cp.execFileSync(process.execPath, [path.join(HD, 'headless-cli.mjs'), 'run', '--input', inp2], { maxBuffer: 1 << 26 }).toString());
      T('cli', r.ok && r.met && r.savePath === f && need.every(c => L.commands.includes(c)) && r2.ok && fs.statSync(f).mtimeMs === sz0, { met: r.met, tries: r.tries, game: r.games && r.games[0] && r.games[0].score, saveBytes: r.saveBytes, cmds: need.filter(c => !L.commands.includes(c)), noCommitNotSaved: fs.statSync(f).mtimeMs === sz0, warn: r2.results && r2.results[1] && r2.results[1].warnings });
      for (const x of [f, inp, inp2]) try { fs.unlinkSync(x); } catch (e) { } try { fs.rmSync(f.replace(/\.json$/, '.logs'), { recursive: true, force: true }); } catch (e) { } }
  } catch (e) { out.err = String(e && e.stack || e).slice(0, 1500); console.log('ERR', out.err); }
  out.pass = Object.values(out.tests).length === 7 && Object.values(out.tests).every(t => t.pass); fs.writeFileSync(OUT, JSON.stringify(out, null, 1)); console.log(out.pass ? 'M8 PASS' : 'M8 FAIL'); process.exit(0);
})();
