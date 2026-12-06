// 物理 P7（C1〜C4）：physics-v1 の保存・復元の試験
// node p7_c.js <headlessDir> <workDir> <out.json> [year=1]
// C1（BP-033）：試合の途中（決めた場面で書き出し → 新しいエンジンで作りなおす／イニングの頭にもどす）のあとで最後まで進めた結果が、止めずに進めた結果と同じ
// C2（BP-034）：日の途中・シーズンの途中・年度の更新をまたぐ保存と再開のあとが、保存しないで続けたときと同じ
// C3（BP-120）：同じ physics-v1 のセーブを 100 回書き出し・読みこみしても、そのあとのプレーの結果が同じ
// C4（BP-036・BP-125）：未知のモデルの版・未知の extras・前の版（bp-1.0-p6）のセーブは、明示のエラー（コードと理由）で、状態は変わらない
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const [hdir, wdir, outF, yearA] = process.argv.slice(2), HD = path.resolve(hdir), DO_YEAR = yearA !== '0';
fs.rmSync(wdir, { recursive: true, force: true }); fs.mkdirSync(wdir, { recursive: true });
const { DotHeadless } = require(HD + '/headless-api.js'), { AiDirect } = require(HD + '/ai-direct.js');
const R = []; const rec = (id, d, ok, ev) => { const st = ok === null ? 'INFO' : ok ? 'PASS' : 'FAIL'; R.push({ id, d, st, v: ev }); fs.writeSync(1, `${st} ${id} ${d} ${JSON.stringify(ev).slice(0, 1500)}\n`); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
const h = o => crypto.createHash('sha256').update(typeof o === 'string' || Buffer.isBuffer(o) ? o : JSON.stringify(o)).digest('hex').slice(0, 16);
const mk = seed => new DotHeadless({ seed, quiet: true });
const run = (H, c, a) => H.run({ command: c, args: a || {} });
const fin = H => { const j = JSON.parse(H.saveText()); if (j.state && j.state.npb) delete j.state.npb.ilSave; return { state: h(j.state), rng: j.meta.rng, clock: j.meta.clock }; };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const cmdOf = d => d.side === 'batting' ? { swing: 'power' } : { plan: 'low', ...(d.mustChoosePitcher ? { pit: d.bullpen.find(p => !p.used && !p.current).id } : {}) };
const start = H => run(H, 'liveStart', { notify: ['every'] });
async function steps(H, r, n) { for (let i = 0; i < n && r.ok && !r.done; i++) r = await run(H, 'liveCommand', { command: cmdOf(r.decision) }); return r; }
async function toEnd(H, r) { while (r.ok && !r.done) r = await run(H, 'liveCommand', { command: cmdOf(r.decision) }); return r; }
const decided = H => { try { H._act(); return H.ev('BP4').summary().decided; } catch (e) { return null; } };
const mkBase = async (seed, f, days) => { const H = mk(seed); let r = await run(H, 'newSeason', { team: 'G' }); if (!r.ok) throw new Error('newSeason ' + JSON.stringify(r.error));
  r = await run(H, 'setPhysicsMode', { mode: 'physics-v1' }); if (!r.ok) throw new Error('mode ' + JSON.stringify(r.error));
  if (days) { r = await run(H, 'advanceGames', { n: days }); if (!r.ok) throw new Error('adv ' + JSON.stringify(r.error)); }
  r = await run(H, 'exportSave', { path: f }); if (!r.ok) throw new Error('export ' + JSON.stringify(r.error)); return H; };
(async () => {
  // ================= C1 =================
  try {
    const base = path.join(wdir, 'c1base.json'); await mkBase(21, base, 1);
    const C = mk(21); await run(C, 'loadSave', { path: base }); let rc = await start(C), stamp3t = null, nDec = 0; const d0 = decided(C);
    while (rc.ok && !rc.done) { if (!stamp3t && rc.decision.inning === 3 && rc.decision.half === 'top') stamp3t = rc.decision.stamp; rc = await run(C, 'liveCommand', { command: cmdOf(rc.decision) }); nDec++; }
    const fC = fin(C), physN = decided(C) - d0;
    // (a) 40場面のところで書き出し → 新しいエンジンで作りなおして（rng: same）最後まで
    const A = mk(21); await run(A, 'loadSave', { path: base }); let ra = await steps(A, await start(A), 40); const xf = path.join(wdir, 'c1live.json'); fs.writeFileSync(xf, JSON.stringify((await run(A, 'liveExport')).live));
    const D = mk(21); const rd = await run(D, 'liveResume', { live: JSON.parse(fs.readFileSync(xf, 'utf8')), rng: 'same' }); const ed = await toEnd(D, rd); const fD = fin(D);
    // (b) A を 70場面まで進めてから、3回表の頭にもどす（rng: same）→ 最後まで
    ra = await steps(A, ra, 30); const rr = await run(A, 'liveRestoreInning', { inning: 3, half: 'top', rng: 'same' }); const ea = await toEnd(A, rr); const fA = fin(A);
    rec('P7-C1', 'physics-v1 の自分の試合（試合采配・すべての場面で止める）：(a) 40場面で書き出して新しいエンジンで作りなおす、(b) 70場面からイニングの区切り（3回表の頭）にもどす。どちらも同じ采配で最後まで進めると、止めずに進めた試合と、セーブの中身・乱数・時計が同じ',
      !!(physN > 0 && rc.done && rd.ok && ed.done && same(fD, fC) && rr.ok && rr.decision && rr.decision.stamp === stamp3t && ea.done && same(fA, fC)),
      { physicsDecidedInGame: physN, decisions: nDec, uninterrupted: fC, resumed: fD, restoredInning: fA, restoreStampSame: rr.decision && rr.decision.stamp === stamp3t, score: [rc.game && rc.game.score, ed.game && ed.game.score, ea.game && ea.game.score], err: [rd.error, rr.error].filter(Boolean) });
  } catch (e) { rec('P7-C1', '例外', false, String(e && e.stack || e).slice(0, 800)); }
  // ================= C2 =================
  try {
    const base = path.join(wdir, 'c2base.json'); await mkBase(23, base, 0);
    // 日の途中：自分の試合を2試合ちょうど（1日の途中で止まる）→ 書き出し・読みこみ → 2日
    const U = mk(23); await run(U, 'loadSave', { path: base }); const u1 = await run(U, 'advanceExactGames', { n: 2 }); const u2 = await run(U, 'advanceGames', { n: 2 }); const fU = fin(U);
    const P = mk(23); await run(P, 'loadSave', { path: base }); const p1 = await run(P, 'advanceExactGames', { n: 2 }); const mid = path.join(wdir, 'c2mid.json'); await run(P, 'exportSave', { path: mid });
    const Q = mk(23); await run(Q, 'loadSave', { path: mid }); const q2 = await run(Q, 'advanceGames', { n: 2 }); const fQ = fin(Q);
    rec('P7-C2-1', '日の途中（自分の試合をちょうど2試合で止める）で書き出し → 新しいエンジンで読みこんで2日進めた結果が、書き出さずに続けたときと同じ（セーブの中身・乱数・時計）',
      !!(u1.ok && u2.ok && p1.ok && q2.ok && same(fU, fQ) && decided(Q) > 0), { stop: { date: p1.date || p1.to || null, detail: JSON.stringify(p1).slice(0, 300) }, uninterrupted: fU, resumed: fQ, decidedAfterResume: decided(Q) });
    // シーズンの途中：3日 → 書き出し・読みこみ → 3日
    const U2 = mk(23); await run(U2, 'loadSave', { path: base }); await run(U2, 'advanceGames', { n: 3 }); await run(U2, 'advanceGames', { n: 3 }); const fU2 = fin(U2);
    const P2 = mk(23); await run(P2, 'loadSave', { path: base }); await run(P2, 'advanceGames', { n: 3 }); const m2 = path.join(wdir, 'c2mid2.json'); await run(P2, 'exportSave', { path: m2 });
    const Q2 = mk(23); await run(Q2, 'loadSave', { path: m2 }); const q22 = await run(Q2, 'advanceGames', { n: 3 }); const fQ2 = fin(Q2);
    rec('P7-C2-2', 'シーズンの途中（3日のあと）で書き出し → 新しいエンジンで読みこんで3日進めた結果が、書き出さずに6日進めたときと同じ', !!(q22.ok && same(fU2, fQ2)), { uninterrupted: fU2, resumed: fQ2 });
  } catch (e) { rec('P7-C2', '例外', false, String(e && e.stack || e).slice(0, 800)); }
  // ================= C3 =================
  let f0 = null;
  try {
    f0 = path.join(wdir, 'c3_0.json'); await mkBase(25, f0, 2);
    const W = mk(25); const fa = path.join(wdir, 'c3_a.json'), fb = path.join(wdir, 'c3_b.json'); fs.copyFileSync(f0, fa); let cur = fa, nxt = fb; const t0 = Date.now();
    for (let i = 0; i < 100; i++) { const l = await run(W, 'loadSave', { path: cur }); if (!l.ok) throw new Error('load ' + i + ' ' + JSON.stringify(l.error)); const e = await run(W, 'exportSave', { path: nxt }); if (!e.ok) throw new Error('export ' + i); [cur, nxt] = [nxt, cur]; }
    const bytesSame = h(fs.readFileSync(cur)) === h(fs.readFileSync(f0));
    const X = mk(25); await run(X, 'loadSave', { path: f0 }); const ax = await run(X, 'advanceGames', { n: 3 }); const Y = mk(25); await run(Y, 'loadSave', { path: cur }); const ay = await run(Y, 'advanceGames', { n: 3 });
    rec('P7-C3', '同じ physics-v1 のセーブを 100 回 書き出し・読みこみ（同じエンジンで交互）したあとのセーブで3日進めた結果が、最初のセーブで3日進めた結果と同じ（セーブの中身・乱数・時計）。100 回のあとのファイルも記録する',
      !!(ax.ok && ay.ok && same(fin(X), fin(Y)) && decided(Y) > 0), { fileSameAfter100: bytesSame, sec: (Date.now() - t0) / 1000, first: fin(X), after100: fin(Y) });
  } catch (e) { rec('P7-C3', '例外', false, String(e && e.stack || e).slice(0, 800)); }
  // ================= C4 =================
  try {
    const src = JSON.parse(fs.readFileSync(f0, 'utf8')), npb = j => (j.state || j).npb;
    const cases = [
      ['未知のモデルの版（bp-9.9）', j => { npb(j).bpModeVer = 'bp-9.9'; }, true],
      ['前の版（bp-1.0-p6：P6・納品90 の版）', j => { npb(j).bpModeVer = 'bp-1.0-p6'; }, true],
      ['未知の extras（zzz）', j => { npb(j).bpExtras = ['zzz']; }, true],
      ['知っている extras と未知の extras（bunt・steal）', j => { npb(j).bpExtras = ['bunt', 'steal']; }, true],
      ['未知のモードの名前（physics-v9）', j => { npb(j).bpMode = 'physics-v9'; }, process.env.BP_UNKNOWN === 'stop' ? 'mode' : false], // 修正版 S2（BP_UNKNOWN=stop）：C4 と同じ明示のエラーで止まる（計画 U-6） // P3 からの決まり：読みこみで警告・modeOk false・試合は legacy で進む（C4 の対象の外。記録だけ）
    ];
    const rows = []; let allOk = true;
    for (const [what, edit, strict] of cases) {
      const j = JSON.parse(JSON.stringify(src)); edit(j); const f = path.join(wdir, 'c4_' + rows.length + '.json'); fs.writeFileSync(f, JSON.stringify(j));
      const L = mk(25); const l = await run(L, 'loadSave', { path: f }); const s = await run(L, 'getPhysicsStatus'); const b0 = fin(L);
      const a = await run(L, 'advanceGames', { n: 1 }); const b1 = fin(L); const unchanged = same(b0, b1);
      const re = await run(L, 'setPhysicsMode', { mode: 'physics-v1', extras: [] }); const a2 = await run(L, 'advanceGames', { n: 1 });
      const row = { what, load: l.ok, warnings: (l.warnings || []).map(w => String(w).slice(0, 120)), modeOk: s.modeOk, modeError: s.modeError ? String(s.modeError).slice(0, 140) : null, decides: s.decides, adv: a.ok ? 'ok' : { code: a.error && a.error.code, msg: String(a.error && a.error.message).slice(0, 160) }, unchanged, reselect: re.ok, adv2: a2.ok };
      if (strict === 'mode') { row.okMode = !!(l.ok && (l.warnings || []).some(w => /知らない物理のモード/.test(w)) && s.modeOk === false && /知らない物理のモード/.test(String(s.modeError || '')) && s.decides === false && a.ok === false && a.error && a.error.code && /知らない物理のモード/.test(String(a.error.message)) && unchanged && re.ok && a2.ok); }
      else if (strict) { row.ok = !!(l.ok && s.modeOk === false && !!s.modeError && s.decides === false && a.ok === false && a.error && a.error.code && a.error.message && unchanged && re.ok && a2.ok); allOk = allOk && row.ok; }
      rows.push(row);
    }
    rec('P7-C4', '未知のモデルの版・前の版（bp-1.0-p6）・未知の extras のセーブ：読みこめるが状態は modeOk:false（理由つき）・物理で決めない。進めると明示のエラー（コードと理由）で止まり、状態・乱数・時計は命令の前のまま。physics-v1 を選びなおすと進められる', allOk, rows.filter(r => 'ok' in r));
    if (process.env.BP_UNKNOWN === 'stop') { const mr = rows.filter(r => 'okMode' in r); rec('P7-C4-mode', '未知のモードの名前（physics-v9）のセーブ（修正版 S2）：読みこめて警告・modeOk:false（理由つき）・物理で決めない。進めると明示のエラー（コードと理由）で止まり、状態・乱数・時計は命令の前のまま。physics-v1 を選びなおすと進められる', mr.length > 0 && mr.every(r => r.okMode), mr); }
    else rec('P7-C4-mode', '参考（記録だけ・合否なし）：未知のモードの名前（physics-v9）のセーブ。P3 からの決まりでは、読みこみで警告し、状態は modeOk:false、試合は legacy の判定で進む', null, rows.filter(r => !('ok' in r)));
  } catch (e) { rec('P7-C4', '例外', false, String(e && e.stack || e).slice(0, 800)); }
  // ================= C2-3：年度の更新をまたぐ =================
  if (DO_YEAR) try {
    // AI DIRECT（コマンドラインと同じ処理）で、physics-v1 の1シーズンを終わりまで → オフ → 次の年の開幕 → 2日。
    // (U) 常駐（エンジンを使いまわす・読みなおさない）と、(P) コマンドごとにセーブから読みなおす（年度の更新をまたぐ保存と再開）で、最後のセーブが同じか
    const base = path.join(wdir, 'y', 'base', 'cur.json'); fs.mkdirSync(path.dirname(base), { recursive: true });
    const D0 = new AiDirect({ save: base, mode: 'continuous' }); let r = await D0.run('init', { save: base, team: 'G', seed: 27 }); if (!r.ok) throw new Error('init ' + JSON.stringify(r.error));
    r = await D0.run('physics', { save: base, set: 'physics-v1' }); if (!r.ok) throw new Error('physics ' + JSON.stringify(r.error));
    let n = 0; do { r = await D0.run('advance', { save: base, mode: 'continuous', until: 'season-end', report: 'none' }); n++; } while (r.ok && r.stopReason !== 'season-end' && n < 30);
    if (!r.ok || r.stopReason !== 'season-end') throw new Error('season ' + JSON.stringify(r.error || r.stopReason));
    const cp = to => { fs.mkdirSync(path.dirname(to), { recursive: true }); for (const f of fs.readdirSync(path.dirname(base))) { const s = path.join(path.dirname(base), f); if (fs.statSync(s).isFile()) fs.copyFileSync(s, path.join(path.dirname(to), f)); } };
    const UA = path.join(wdir, 'y', 'u', 'cur.json'), PA = path.join(wdir, 'y', 'p', 'cur.json'); cp(UA); cp(PA);
    const seq = async (getD, save) => { const log = []; let x, k = 0, ph = null; for (; k < 40; k++) { x = await getD().run('offseason', { save, mode: 'continuous', _: ['advance'], until: 'opening' }); ph = x.phase || ph; log.push([x.ok, x.stopReason || (x.error && x.error.code)]); if (!x.ok || ph === 'regularSeason' || ph === 'preseason' || /opening/.test(String(x.stopReason || ''))) break; }
      const a = await getD().run('advance', { save, mode: 'continuous', days: 2, report: 'none' }); log.push([a.ok, a.stopReason || (a.error && a.error.code)]); return log; };
    const DU = new AiDirect({ save: UA, mode: 'continuous', resident: true }); const lu = await seq(() => DU, UA);
    const lp = await seq(() => new AiDirect({ save: PA, mode: 'continuous' }), PA);
    const fp = f => { const j = JSON.parse(fs.readFileSync(f, 'utf8')); return { state: h(j.state), rng: j.meta && j.meta.rng, clock: j.meta && j.meta.clock, y: j.state && j.state.npb && j.state.npb.S && j.state.npb.S.y, bpMode: j.state.npb.bpMode, bpModeVer: j.state.npb.bpModeVer }; };
    const a = fp(UA), b = fp(PA);
    rec('P7-C2-3', '年度の更新をまたぐ：physics-v1 のシーズンの終わり → オフ → 次の年の開幕 → 2日を、(U) 常駐（エンジンを使いまわす）と (P) コマンドごとにセーブから読みなおす形で行い、最後のセーブ（状態・乱数・時計）が同じ。次の年も physics-v1・bp-1.1 のまま',
      !!(lu.every(x => x[0]) && lp.every(x => x[0]) && a.state === b.state && a.rng === b.rng && a.clock === b.clock && a.bpMode === 'physics-v1' && a.bpModeVer === 'bp-1.1'), { resident: a, reload: b, residentStats: DU.stats, steps: [lu.length, lp.length], lastU: lu.slice(-2), lastP: lp.slice(-2) });
  } catch (e) { rec('P7-C2-3', '例外', false, String(e && e.stack || e).slice(0, 800)); }
  const np = R.filter(x => x.st === 'PASS').length, nf = R.filter(x => x.st === 'FAIL').length;
  fs.writeSync(1, `SUMMARY ${JSON.stringify({ pass: np, fail: nf })}\n`); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
