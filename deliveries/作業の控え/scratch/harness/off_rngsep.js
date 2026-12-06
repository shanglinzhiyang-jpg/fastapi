// O51：乱数の分離・セーブはゲームを変えない・分析は乱数を変えない・セーブを100回くりかえしても状態が変わらない、の試験
// node off_rngsep.js <headlessDir(O51〜)> <aprilSave.json> <workDir> <out.json> [days]
const fs = require('fs'), path = require('path'), crypto = require('crypto'), cp = require('child_process');
const [hdir, apr, wdir, outF, daysArg] = process.argv.slice(2), HD = path.resolve(hdir), CLI = path.join(HD, 'ai-manager.mjs'), DAYS = Number(daysArg || 5);
fs.rmSync(wdir, { recursive: true, force: true }); fs.mkdirSync(wdir, { recursive: true });
const R = {}; const rec = (id, ok, ev) => { R[id] = { status: ok === null ? 'INFO' : ok ? 'PASS' : 'FAIL', evidence: ev }; fs.writeSync(1, `${id} ${ok === null ? 'INFO' : ok ? 'PASS' : 'FAIL'} ${JSON.stringify(ev).slice(0, 1600)}\n`); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
const sha = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 16);
const h = o => sha(JSON.stringify(o));
const { DotHeadless, RO_METHODS } = require(HD + '/headless-api.js');
const mk = () => new DotHeadless({ seed: 7, quiet: true });
const load = f => { const H = mk(); H.loadSave(f); return H; };
const games = H => { const o = {}; for (const [k, v] of (H.memPdb || new Map())) o[k] = v.fp; return o; };
const sig = H => { const N = H._N(), S = N.S; return { rng: H._rngState(), clock: H.w.__detGet(), fx: N.fxr, stats: h([S.st, S.bs, S.ps]), games: h(games(H)), state: h(H.G.state) }; };
const run = args => { const r = cp.spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8', maxBuffer: 1 << 28 }); try { return JSON.parse(r.stdout); } catch (e) { return { ok: false, parseError: String(e), stderr: String(r.stderr).slice(-600) }; } };
const PRES = /^(critGame|critRound|critDaily|crPost|snsGame|snsDaily|snsAdd|snsTweetDo|phaseNews)$/;
(async () => {
  // ---- 1. 乱数の分離：演出の乱数の種だけを変えても、試合・成績・選手・ゲームの乱数はまったく同じ（記事・SNS は変わる） ----
  { const A = load(apr), B = load(apr); A._N().fxr = 987654321; B._N().fxr = 123456789; const rows = [];
    for (let d = 0; d < DAYS; d++) { A._day(); B._day(); const a = sig(A), b = sig(B); rows.push({ d: d + 1, rng: a.rng === b.rng, stats: a.stats === b.stats, games: a.games === b.games, players: h(Object.values(A._N().L.players).map(p => [p.id, p.team, p.inj, p.con, p.ctl])) === h(Object.values(B._N().L.players).map(p => [p.id, p.team, p.inj, p.con, p.ctl])), news: h(A._N().S.news) === h(B._N().S.news), sns: h(A._N().sns && A._N().sns.posts) === h(B._N().sns && B._N().sns.posts) }); }
    // ゲームの乱数を引いた場所：演出の入口の中から引いたのは、試合の計算（GRND）だけ
    const C = load(apr), bad = {}; let gameDraws = 0, inPres = 0, viaG = 0; C.w.__rng.tr = () => { gameDraws++; const st = String(new Error().stack).split('\n').map(s => s.trim().replace(/^at /, '').replace(/ \(.*$/, '').replace(/^.*\.(\w+)$/, '$1')); if (st.some(x => PRES.test(x))) { inPres++; if (st.some(x => x === 'GRND')) viaG++; else { const k = st.slice(2, 6).join(' < '); bad[k] = (bad[k] || 0) + 1; } } };
    C._act(); C._day(); C._day(); C.w.__rng.tr = null; const fx = C.ev('fxInfo()');
    rec('RS-SEP', rows.every(r => r.rng && r.stats && r.games && r.players) && rows.some(r => !r.news || !r.sns) && Object.keys(bad).length === 0 && fx.draws > 0,
      { note: `演出の乱数の種だけを変えた2つのゲームで${DAYS}日：試合（全試合の1球の記録の指紋）・成績・選手・ゲームの乱数がすべて同じで、記事・SNS は違う。2日のあいだにゲームの乱数を引いた ${gameDraws} 回のうち、演出の入口の中から引いたのは試合の計算（試合に出た選手のまれな故障）だけ`, days: rows, gameDraws, drawsInsidePresentation: inPres, viaGameRng: viaG, presentationDrawsOnGameRng: bad, presentationEntries: fx.entries, presentationDraws: fx.draws }); }
  // ---- 2. セーブを100回くりかえしても、ゲームの状態・乱数・時計が変わらず、セーブの中身も毎回同じ ----
  { const A = load(apr); A._day(); A._day(); const s0 = sig(A), texts = new Set(); let st0 = JSON.stringify(A.G.state); const files = [];
    for (let i = 0; i < 100; i++) { texts.add(sha(A.saveText())); }
    for (let i = 0; i < 3; i++) { const f = path.join(wdir, `s${i}.json`); A.exportSave(f); const j = JSON.parse(fs.readFileSync(f)); delete j.meta.savedAt; files.push(sha(JSON.stringify(j))); }
    const s1 = sig(A), st1 = JSON.stringify(A.G.state);
    rec('RS-SAVE100', texts.size === 1 && new Set(files).size === 1 && st0 === st1 && s0.rng === s1.rng && s0.clock === s1.clock && s0.fx === s1.fx && A.errors.filter(e => /save:/.test(e)).length === 0,
      { note: 'セーブ（書き出し）を100回くりかえして、毎回まったく同じ中身。ファイルへの書き出しも同じ（日時の欄をのぞく）。そのあいだ、ゲームの状態・乱数・時計・演出の乱数は1か所も変わらない（セーブの前に一時的に書いたもの〈記憶の写し・重複よけの記録〉は書き出したあと元に戻す）', distinctSaves: texts.size, distinctFiles: new Set(files).size, stateUnchanged: st0 === st1, rng: [s0.rng, s1.rng], clock: [s0.clock, s1.clock], fx: [s0.fx, s1.fx], saveErrors: A.errors.filter(e => /save:/.test(e)) }); }
  // ---- 3. セーブはそのあとの試合を変えない：毎日100回セーブしたゲームと、一度もセーブしないゲームが、何日たっても同じ ----
  { const A = load(apr), B = load(apr); const rows = [];
    for (let d = 0; d < DAYS; d++) { A._day(); B._day(); for (let i = 0; i < 100; i++) B.saveText(); B.exportSave(path.join(wdir, 'b.json')); const a = sig(A), b = sig(B); rows.push({ d: d + 1, rng: a.rng === b.rng, clock: a.clock === b.clock, fx: a.fx === b.fx, games: a.games === b.games, stats: a.stats === b.stats, state: a.state === b.state }); }
    rec('RS-SAVE-RESULT', rows.every(r => r.rng && r.clock && r.fx && r.games && r.stats && r.state), { note: `毎日101回セーブしたゲームと、一度もセーブしないゲームで${DAYS}日：ゲームの乱数・時計・演出の乱数・全試合の1球の記録・成績・ゲームの状態のすべてが毎日同じ`, days: rows }); }
  // ---- 4. セーブして読みこみ直して続けても、続けて進めたのと同じ（毎日読みこみ直す） ----
  { const A = load(apr); let B = load(apr); const f = path.join(wdir, 'c.json'); const rows = [];
    for (let d = 0; d < DAYS; d++) { if (d > 0) { const pdb = B.memPdb; B.exportSave(f); B = load(f); B.memPdb = pdb; } A._day(); B._day(); const a = sig(A), b = sig(B); const ca = JSON.parse(JSON.stringify(A.G.state)), cb = JSON.parse(JSON.stringify(B.G.state)); let diff = null; if (a.state !== b.state) { (function cmp(x, y, p) { if (diff) return; if (JSON.stringify(x) === JSON.stringify(y)) return; if (x && y && typeof x === 'object' && typeof y === 'object' && Array.isArray(x) === Array.isArray(y)) { for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) cmp(x[k], y[k], p + '.' + k); return; } diff = [p, String(JSON.stringify(x)).slice(0, 80), String(JSON.stringify(y)).slice(0, 80)]; })(ca, cb, 'state'); }
      rows.push({ d: d + 1, rng: a.rng === b.rng, fx: a.fx === b.fx, games: a.games === b.games, stats: a.stats === b.stats, state: a.state === b.state, firstStateDiff: diff }); }
    const hm = B.ev('hmInfo()');
    rec('RS-RELOAD', rows.every(r => r.rng && r.fx && r.games && r.stats && r.state), { note: `毎日セーブして新しいエンジンに読みこみ直して進めたゲームと、続けて進めたゲームで${DAYS}日：ゲームの乱数・演出の乱数・全試合・成績・ゲームの状態（記事・SNS の文もふくむ）が毎日同じ。エンジンの中の記憶はセーブの __hm で戻る`, days: rows, memory: hm }); }
  // ---- 5. 分析（読むだけの命令）を何回実行しても、乱数もそのあとの試合も変わらない ----
  { const A = load(apr), B = load(apr); const rows = []; let calls = 0;
    const ARGS = { getRoster: [B._myTeam(B._N())], getPlayerStats: [{}], getTeamStats: [{}], getCatcherAnalysis: [{}], getLineupAnalysis: [{}], getSponsorAwards: [{}], getFanVotes: [{}], getOffseason: [], getOffseasonList: ['renewal', {}], getRosterList: ['roster', {}], getTeamList: ['bullpen', {}], getDevList: ['players', {}], getRecent: [{}], getSplits: [{}], searchPitches: [{ limit: 5 }], getAwards: [{}], getState: [], getGameHighlights: [{}] };
    for (let d = 0; d < DAYS; d++) { A._day(); B._day(); for (let k = 0; k < 10; k++) for (const m of RO_METHODS) { if (!(m in ARGS)) continue; try { const r = B[m](...ARGS[m]); if (r && r.then) await r; } catch (e) { } calls++; }
      const a = sig(A), b = sig(B); rows.push({ d: d + 1, rng: a.rng === b.rng, clock: a.clock === b.clock, fx: a.fx === b.fx, games: a.games === b.games, stats: a.stats === b.stats, state: a.state === b.state }); }
    rec('RS-ANALYSIS', rows.every(r => r.rng && r.clock && r.fx && r.games && r.stats && r.state), { note: `毎日、読むだけの命令（${Object.keys(ARGS).length}種類）を10回ずつ実行したゲームと、実行しないゲームで${DAYS}日：乱数・時計・演出の乱数・全試合・成績・ゲームの状態が毎日同じ。命令が乱数や時計を動かしたときは、命令の終わりに元に戻す（その回数：roChanged）`, calls, roChanged: B.roChanged || 0, days: rows }); }
  // ---- 6. AI用コマンド：分析のコマンドを何回はさんでも、進めた結果（セーブ）が同じ ----
  { const P = path.join(wdir, 'p', 'cur.json'), Q = path.join(wdir, 'q', 'cur.json'); for (const f of [P, Q]) { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.copyFileSync(apr, f); }
    const a1 = run(['advance', '--save', P, '--days', '2', '--report', 'none']), b1 = run(['advance', '--save', Q, '--days', '1', '--report', 'none']); let n = 0;
    for (let i = 0; i < 5; i++) for (const args of [['report', '--type', 'players'], ['report', '--type', 'player', '--player', 'p79'], ['report', '--type', 'catchers'], ['recent', '--team', 'T', '--players'], ['splits', '--player', 'p106'], ['pitches', '--team', 'G', '--limit', '5'], ['bullpen'], ['dev'], ['roster'], ['status']]) { const r = run([...args, '--save', Q]); if (r.ok) n++; }
    const b2 = run(['advance', '--save', Q, '--days', '1', '--report', 'none']);
    const sp = sha(fs.readFileSync(P)), sq = sha(fs.readFileSync(Q));
    rec('RS-CLI', a1.ok && b1.ok && b2.ok && n >= 45 && JSON.parse(fs.readFileSync(P)).meta.rng === JSON.parse(fs.readFileSync(Q)).meta.rng && h(JSON.parse(fs.readFileSync(P)).state) === h(JSON.parse(fs.readFileSync(Q)).state),
      { note: 'AI用コマンド：2日を一度に進めたセーブと、1日進めて分析のコマンド（10種類×5回）をはさんでからもう1日進めたセーブで、ゲームの状態と乱数がまったく同じ', analysisCalls: n, stateSame: h(JSON.parse(fs.readFileSync(P)).state) === h(JSON.parse(fs.readFileSync(Q)).state), fileSha: [sp, sq] }); }
  process.exit(0);
})().catch(e => { fs.writeSync(1, 'ERROR ' + (e && e.stack || e) + '\n'); process.exit(1); });
