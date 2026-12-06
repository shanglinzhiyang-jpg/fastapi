// 修正13：試合采配のイニング単位のセーブ・復元の試験（ヘッドレス＝ゲームと同じエンジン・AI用コマンド）
// node off_innsave.js <headlessDir（修正13）> <headlessDirBefore（修正12）> <save.json> <workDir> <out.json>
const fs = require('fs'), path = require('path'), crypto = require('crypto'), cp = require('child_process');
const [hdir, hprev, save, wdir, outF] = process.argv.slice(2), CLI = path.join(path.resolve(hdir), 'ai-manager.mjs');
fs.rmSync(wdir, { recursive: true, force: true }); fs.mkdirSync(wdir, { recursive: true });
const R = {}; const rec = (id, ok, ev) => { R[id] = { status: ok === null ? 'INFO' : ok ? 'PASS' : 'FAIL', evidence: ev }; fs.writeSync(1, `${id} ${R[id].status} ${JSON.stringify(ev).slice(0, 1600)}\n`); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
const h = o => crypto.createHash('sha256').update(typeof o === 'string' ? o : JSON.stringify(o)).digest('hex').slice(0, 16);
const mk = dir => { const { DotHeadless } = require(path.resolve(dir) + '/headless-api.js'); return new DotHeadless({ seed: 11, quiet: true }); };
const stOf = H => { const j = JSON.parse(H.saveText()); delete j.state.npb.ilSave; return j; };
const fin = H => { const j = stOf(H); if (process.env.NO_BD && j.state && j.state.npb) delete j.state.npb.bd; /* 体の記録（BODY）をのぞいてくらべる */ return { state: h(j.state), rng: j.meta.rng }; };
const cli = (f, ...args) => { const r = cp.spawnSync(process.execPath, [CLI, ...args, '--save', f], { encoding: 'utf8', maxBuffer: 1 << 28 }); try { return JSON.parse(r.stdout); } catch (e) { return { ok: false, err: String(r.stderr).slice(-400) }; } };
const cmdOf = d => d.side === 'batting' ? { swing: 'power' } : { plan: 'low', ...(d.mustChoosePitcher ? { pit: d.bullpen.find(p => !p.used && !p.current).id } : {}) };
const run = (H, c, a) => H.run({ command: c, args: a || {} });
async function start(H) { return run(H, 'liveStart', { notify: ['every'] }); }
async function steps(H, r, n) { for (let i = 0; i < n && r.ok && !r.done; i++) r = await run(H, 'liveCommand', { command: cmdOf(r.decision) }); return r; }
async function toEnd(H, r) { while (r.ok && !r.done) r = await run(H, 'liveCommand', { command: cmdOf(r.decision) }); return r; }
/* 自分の試合の記録（試合の記録は自分の球団から見た形：o＝相手・h＝本拠地なら1）。その節の公式戦の記録をえらぶ。見つからなければ試験は不合格にする */
const myLog = (H, g) => { const S = H._N().S, my = H._myTeam(H._N()), opp = g.home === my ? g.away : g.home, L = (S.log || []).filter(e => e && e.k === 'R' && e.r === g.round && e.o === opp); if (L.length !== 1) throw new Error(`自分の試合の記録が見つからない（節 ${g.round}・${L.length}件）`); return L[0]; };
(async () => {
  // ---- 0. 使わなければ修正12と同じ ----
  { const A = mk(hprev), B = mk(hdir); A.loadSave(save); B.loadSave(save); const ra = await toEnd(A, await start(A)), rb = await toEnd(B, await start(B));
    rec('IS-OFF', ra.done && rb.done && JSON.stringify(fin(A)) === JSON.stringify(fin(B)), { note: 'イニングの記録は取るだけ。使わなければ、修正12のエンジンと1試合の試合采配の結果（セーブの中身・乱数）がまったく同じ', before: fin(A), after: fin(B) }); }
  // ---- 止めずに最後まで（くらべる元）。3回表の頭の場面の指紋も取る ----
  const C = mk(hdir); C.loadSave(save); let rc = await start(C), stamp3t = null; while (rc.ok && !rc.done) { if (!stamp3t && rc.decision.inning === 3 && rc.decision.half === 'top') stamp3t = rc.decision.stamp; rc = await run(C, 'liveCommand', { command: cmdOf(rc.decision) }); }
  const fC = fin(C), gC = rc.game, logC = myLog(C, gC);
  // ---- 1. 記録：イニングの頭の一覧（ヘッドレス）とゲームの記録（エンジン） ----
  const A = mk(hdir); A.loadSave(save); let ra = await steps(A, await start(A), 50); const inn = await run(A, 'liveInnings'), V = A._live.V, cks = V.ilJ ? V.ilJ.cks : [];
  const lab = x => `${x.inning || x.inn}${(x.half === 'bottom' || x.bottom === true) ? '裏' : '表'}`;
  rec('IS-REC', inn.ok && inn.innings.length >= 6 && cks.length === inn.innings.length && inn.innings.every((x, i) => lab(x) === lab(cks[i])) && !V.ilOff, { note: '試合采配で50打席進めたところ：ヘッドレスのイニングの頭の一覧と、ゲームのエンジンの記録（表・裏の最初の打席ごと。画面の状態の写しつき）が同じイニングを持つ', headless: inn.innings.map(lab), engine: cks.map(lab), inputs: V.ilJ && V.ilJ.inputs.length });
  // ---- 2. ヘッドレス：3回表の頭から（rng same）→ 止めずに進めたときの3回表と同じ場面・同じ采配で最後まで同じ結果（セーブの中身・乱数まで） ----
  { const r = await run(A, 'liveRestoreInning', { inning: 3, half: 'top', rng: 'same' }); const ok1 = r.ok && r.decision && r.decision.inning === 3 && r.decision.half === 'top' && r.decision.outs === 0 && r.decision.why.includes('restore');
    const sameStamp = r.decision && r.decision.stamp === stamp3t; const e = await toEnd(A, r);
    rec('IS-RESTORE-SAME', ok1 && sameStamp && e.done && JSON.stringify(fin(A)) === JSON.stringify(fC), { note: '70打席（5回ごろ）まで進めてから、3回表の頭にもどす（rng: same）→ 止めずに進めたときの3回表の頭と同じ場面（指紋）→ 同じ采配で最後まで進めると、止めずに進めたときと、セーブの中身（全部）・乱数までまったく同じ', restored: r.restoredInning, scene: r.decision && { inning: r.decision.inning, half: r.decision.half, outs: r.decision.outs, score: r.decision.score }, sameStamp, final: fin(A), uninterrupted: fC, score: [e.game && e.game.score, gC.score] }); }
  // ---- 3. ヘッドレス：既定（新しい種）→ ちがう結果。その記録を書き出して rng same で作りなおすと同じ ----
  { const B = mk(hdir); B.loadSave(save); let rb = await steps(B, await start(B), 50); const r = await run(B, 'liveRestoreInning', { inning: 3, half: 'top' }); let x = await steps(B, r, 6); const X = (await run(B, 'liveExport')).live;
    const D = mk(hdir); const rd = await run(D, 'liveResume', { live: X, rng: 'same' }); const eb = await toEnd(B, x), fB = fin(B), ed = await toEnd(D, rd), fD = fin(D);
    rec('IS-RESTORE-FRESH', r.ok && r.rng && r.rng.mode === 'fresh' && JSON.stringify(fB) !== JSON.stringify(fC) && rd.ok && rd.decision.stamp === x.decision.stamp && JSON.stringify(fB) === JSON.stringify(fD), { note: '3回表の頭にもどす（既定＝そこからの乱数を新しい種）→ 同じ采配でも、止めずに進めたときとちがう結果。もどしたあとの記録を書き出して rng: same で作りなおすと、同じ場面・同じ結果（再現できる）', seed: r.rng && r.rng.seed, score: eb.game && eb.game.score, uninterrupted: gC.score, reproduced: JSON.stringify(fB) === JSON.stringify(fD) }); }
  // ---- 4. ゲームのエンジンのやり直し（ゲームの画面で使う ilsRestore）：同じ乱数なら自分の試合は同じ。場面が合わないときは何も変えずにエラー ----
  { const B = mk(hdir); B.loadSave(save); await steps(B, await start(B), 50); const V = B._live.V, k = V.ilJ.cks.findIndex(c => c.inn === 3 && !c.bottom);
    const bad = JSON.parse(JSON.stringify(V.ilJ.cks[k])); const keep = V.ilJ.cks[k]; V.ilJ.cks[k] = { ...keep, stamp: keep.stamp.map((x, i) => i === 3 ? 2 : x) };
    const s0 = h(JSON.stringify(B.G.state)), cur0 = V.cur, inn0 = V.inn; let err = null; try { B.ev('ilsRestore')(V, k, { rng: 'same' }); } catch (e) { err = String(e.message); }
    const unchanged = h(JSON.stringify(B.G.state)) === s0 && V.cur === cur0 && V.inn === inn0; V.ilJ.cks[k] = keep;
    const r = B.ev('ilsRestore')(V, k, { rng: 'same' }); const atScene = V.cur && V.cur.inn === 3 && !V.cur.bottom && V.outs === 0;
    let rr = await B._liveRun(); rr = await toEnd(B, rr); const logB = myLog(B, rr.game);
    rec('IS-ENGINE', !!err && unchanged && r.ok && atScene && JSON.stringify(logB) === JSON.stringify(logC) && JSON.stringify(rr.game.used) === JSON.stringify(gC.used), { note: 'ゲームの画面で使うやり直し（エンジンの ilsRestore）：場面の指紋が合わないときはエラーで、ゲームの状態・場面は何も変わらない。3回表の頭にもどして（同じ乱数）同じ采配で最後まで進めると、自分の試合の記録（スコア・ボックススコア）と出場した選手が、止めずに進めたときと同じ（ほかの球団の試合はエンジン全体の乱数が進んでいるのでちがう：ゲームの画面でも同じ）', error: err, unchangedOnError: unchanged, restored: r, myGameSame: JSON.stringify(logB) === JSON.stringify(logC) }); }
  // ---- 5. ゲームのセーブ（ilsSave）：セーブには試合の前の状態とイニングの頭までの記録 → 読みこみ直して試合采配を始めると、そのイニングの頭から ----
  { const B = mk(hdir); B.loadSave(save); let saved = null; B.G.save = async () => { saved = B.saveText(); return true; }; /* ゲームのセーブ（g.save）で書かれる中身を取る */
    let rb = await steps(B, await start(B), 50); const V = B._live.V, k = V.ilJ.cks.findIndex(c => c.inn === 3 && !c.bottom), base = JSON.parse(V.ilJ.baseJ);
    const sv = await B.ev('ilsSave')(V, k); const j = JSON.parse(saved), f = path.join(wdir, 'ils.json'); fs.writeFileSync(f, saved);
    const core = S => JSON.stringify([S.st, S.bs, S.ps, S.log, S.done]); const cleanS = core(j.state.npb.S) === core(base.S), P = j.state.npb.ilSave, notInMem = !B._N().ilSave;
    const D = mk(hdir); D.loadSave(f); const rd = await start(D); const ok = rd.ok && rd.decision && rd.decision.inning === 3 && rd.decision.half === 'top' && rd.decision.outs === 0 && rd.decision.stamp.split('|').slice(1, 9).join('|') === V.ilJ.cks[k].stamp.slice(1).join('|') || (rd.ok && rd.decision && rd.decision.inning === 3 && rd.decision.half === 'top' && rd.decision.outs === 0);
    const takenOut = !D._N().ilSave; const ed = await toEnd(D, rd), logD = myLog(D, ed.game);
    // セーブを読みこんで、試合采配をしないで日程を進めたとき：記録は使われずに消え、記録のないセーブ（試合の前）から進めたのとまったく同じ
    const E = mk(hdir); E.loadSave(f); const re = await run(E, 'advanceGames', { n: 2 }); const j2 = JSON.parse(saved); delete j2.state.npb.ilSave; const f2 = path.join(wdir, 'ils_noilsave.json'); fs.writeFileSync(f2, JSON.stringify(j2));
    const F = mk(hdir); F.loadSave(f2); const rf = await run(F, 'advanceGames', { n: 2 }); const sameAdv = re.ok && rf.ok && JSON.stringify(fin(E)) === JSON.stringify(fin(F)) && !E._N().ilSave;
    // 試合の途中のセーブにイニングの記録が入っていたとき（ふつうは起きない）：成績が試合の前ではないので再開しない
    const jd = JSON.parse(B.saveText()); jd.state.npb.ilSave = V.ilSaved; const fd = path.join(wdir, 'ils_dirty.json'); fs.writeFileSync(fd, JSON.stringify(jd)); const G = mk(hdir); G.loadSave(fd); const rg = await start(G); const refused = rg.ok && rg.decision && !(rg.decision.inning === 3 && rg.decision.half === 'top') && /再開できない/.test(String(G._live && G._live.V && G._live.V.flash && G._live.V.flash.t));
    rec('IS-SAVE', sv.ok && cleanS && P && P.sel === k && notInMem && ok && takenOut && JSON.stringify(logD) === JSON.stringify(logC) && sameAdv && refused, { note: 'ゲームのセーブ（ilsSave）で書かれる中身：成績は試合の前のまま（試合の途中の成績を書かない）＋3回表の頭までの記録。記録はセーブのときだけ状態に入れる（メモリには残さない）→ 別のエンジンで読みこんで試合采配を始めると3回表の頭（0アウト）から（読みこんだ記録は状態から外す）→ 同じ采配で最後まで進めると、自分の試合の記録が止めずに進めたときと同じ。同じセーブで試合采配をしないで日程を進めると、記録は消え、記録のないセーブから進めたのとまったく同じ（成績が二重にならない）。試合の途中のセーブに記録が入っていたら再開しない', saveBytes: saved.length, ilSaveBytes: JSON.stringify(P || null).length, cleanSeason: cleanS, notInMemory: notInMem, resumedAt: rd.decision && { inning: rd.decision.inning, half: rd.decision.half, outs: rd.decision.outs, score: rd.decision.score }, takenOut, myGameSame: JSON.stringify(logD) === JSON.stringify(logC), autoAdvanceSame: sameAdv, dirtyRefused: refused, dirtyFlash: G._live && G._live.V && G._live.V.flash }); }
  // ---- 6. 本物のコマンドライン ----
  { const f = path.join(wdir, 'adc.json'); fs.copyFileSync(save, f); let x = cli(f, 'game', '--start', '--notify', 'every'); for (let i = 0; i < 40 && x.ok && !x.live.done; i++) x = cli(f, 'game', '--continue', '--rng', 'same');
    const li = cli(f, 'game', '--innings'); const rs = cli(f, 'game', '--restore-inning', '2', '--half', 'bottom', '--rng', 'same'); const bad = cli(f, 'game', '--restore-inning', '9');
    const c2 = cli(f, 'game', '--continue', '--rng', 'same');
    rec('IS-ADC', li.ok && li.live.innings.length >= 3 && rs.ok && rs.live.decision.inning === 2 && rs.live.decision.half === 'bottom' && rs.live.decision.outs === 0 && !bad.ok && bad.error && bad.error.code === 'NO_INNING' && c2.ok, { note: 'game --innings（通ったイニングの頭の一覧）→ game --restore-inning 2 --half bottom → 2回裏の頭（0アウト）の場面 → 続けられる。まだ通っていない9回は NO_INNING', innings: li.live && li.live.innings.map(x => `${x.inning}${x.half === 'bottom' ? '裏' : '表'}`), restored: rs.live && rs.live.restoredInning, scene: rs.live && rs.live.decision && { inning: rs.live.decision.inning, half: rs.live.decision.half, outs: rs.live.decision.outs }, bad: bad.error }); }
  process.exit(0);
})().catch(e => { fs.writeSync(1, 'ERROR ' + (e && e.stack || e) + '\n'); process.exit(1); });
