// 修正12：試合采配の途中から再開したとき、同じ乱数状態から再開するので、采配を変えても結果が固定されやすい問題の改善の試験
// node off_reseed.js <headlessDir（修正12）> <headlessDirBefore（修正11）> <save.json> <workDir> <out.json> [points]
const fs = require('fs'), path = require('path'), crypto = require('crypto'), cp = require('child_process');
const [hdir, hprev, save, wdir, outF, ptA] = process.argv.slice(2), NP = +(ptA || 16), CLI = path.join(path.resolve(hdir), 'ai-manager.mjs');
fs.rmSync(wdir, { recursive: true, force: true }); fs.mkdirSync(wdir, { recursive: true });
const R = {}; const rec = (id, ok, ev) => { R[id] = { status: ok === null ? 'INFO' : ok ? 'PASS' : 'FAIL', evidence: ev }; fs.writeSync(1, `${id} ${R[id].status} ${JSON.stringify(ev).slice(0, 1600)}\n`); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
const h = o => crypto.createHash('sha256').update(typeof o === 'string' ? o : JSON.stringify(o)).digest('hex').slice(0, 16);
const mk = dir => { const { DotHeadless } = require(path.resolve(dir) + '/headless-api.js'); return new DotHeadless({ seed: 11, quiet: true }); };
const fin = H => { const j = JSON.parse(H.saveText()); if (process.env.NO_BD && j.state && j.state.npb) delete j.state.npb.bd; /* 体の記録（BODY）をのぞいてくらべる */ return { state: h(j.state), rng: j.meta.rng }; };
const cli = (f, ...args) => { const r = cp.spawnSync(process.execPath, [CLI, ...args, '--save', f], { encoding: 'utf8', maxBuffer: 1 << 28 }); try { return JSON.parse(r.stdout); } catch (e) { return { ok: false, err: String(r.stderr).slice(-400) }; } };
/* 決まった方針（自分の守りは配球、攻めは打ち方）。v で別の采配にする */
const cmdOf = (d, v) => d.side === 'batting' ? { swing: v ? 'contact' : 'power' } : { plan: v ? 'zone' : 'low', ...(d.mustChoosePitcher ? { pit: d.bullpen.find(p => !p.used && !p.current).id } : {}) };
const last = H => { const V = H._live && H._live.V; return V && V.last ? `${V.last.c}` : null; };
/* その場面から k 打席ぶん、同じ方針で進めたときの打席の結果の列 */
async function branch(H, first, k) { const out = []; let r = await H.run({ command: 'liveCommand', args: { command: first } }); out.push(last(H)); for (let i = 1; i < k && r.ok && !r.done; i++) { r = await H.run({ command: 'liveCommand', args: { command: cmdOf(r.decision, 0) } }); out.push(last(H)); } return out; }
async function play(H, n) { let r = await H.run({ command: 'liveStart', args: { notify: ['every'] } }); for (let i = 0; i < n && r.ok && !r.done; i++) r = await H.run({ command: 'liveCommand', args: { command: cmdOf(r.decision, 0) } }); return r; }
/* メモリを使いすぎないように、再開はひとつのエンジンを使い回す（同じエンジンでの再開：liveAbort で試合の前にもどしてから liveResume） */
let POOL = null; const rz = async (Y, o) => { if (!POOL) POOL = mk(hdir); if (POOL._live) POOL.liveAbort(); const r = await POOL.run({ command: 'liveResume', args: { live: JSON.parse(JSON.stringify(Y)), ...(o || {}) } }); return [POOL, r]; };
async function toEnd(H, r) { while (r.ok && !r.done) r = await H.run({ command: 'liveCommand', args: { command: cmdOf(r.decision, 0) } }); return r; }
(async () => {
  // ---- 0. 入れかえを使わなければ、修正11のエンジンと試合采配の結果がまったく同じ ----
  { const A = mk(hprev), B = mk(hdir); A.loadSave(save); B.loadSave(save); const ra = await toEnd(A, await play(A, 0)), rb = await toEnd(B, await play(B, 0));
    rec('RS-OFF', ra.ok && rb.ok && ra.done && rb.done && JSON.stringify(fin(A)) === JSON.stringify(fin(B)), { note: '入れかえを使わないとき（liveStart の既定・再開なし）、修正11のエンジンと1試合の試合采配の結果（セーブの中身・乱数）がまったく同じ', before: fin(A), after: fin(B), score: rb.game && rb.game.score }); }
  // ---- 試合の途中で書き出す ----
  const A = mk(hdir); A.loadSave(save); let ra = await play(A, 20); const X = (await A.run({ command: 'liveExport' })).live, d0 = ra.decision;
  fs.writeFileSync(path.join(wdir, 'x.json'), JSON.stringify(X));
  // ---- 1. rng: same はこれまでどおり（もとと同じ） ----
  { const B = mk(hdir); const rs = await B.run({ command: 'liveResume', args: { live: X, rng: 'same' } }); const C = mk(hdir); C.loadSave(save); let rc = await play(C, 20);
    const eb = await toEnd(B, rs), ec = await toEnd(C, rc);
    rec('RS-SAME', rs.ok && rs.rng.mode === 'same' && rs.decision.stamp === d0.stamp && JSON.stringify(fin(B)) === JSON.stringify(fin(C)), { note: 'rng: same で再開 → 書き出した場面と同じ（場面の指紋）・そのまま同じ采配で最後まで進めた結果が、再開しなかったときとまったく同じ（これまでの動き）', stamp: rs.decision.stamp === d0.stamp, resumed: fin(B), continuous: fin(C) }); }
  // ---- 2. 同じ場面から、同じ采配を何度も：same は毎回同じ、既定（fresh）は毎回ちがう ----
  { const K = 8, sameSeq = [], freshSeq = [];
    for (let i = 0; i < K; i++) { const [B, rs] = await rz(X, { rng: 'same' }); sameSeq.push((await branch(B, cmdOf(rs.decision, 0), 8)).join(',')); }
    for (let i = 0; i < K; i++) { const [B, rs] = await rz(X); freshSeq.push((await branch(B, cmdOf(rs.decision, 0), 8)).join(',') + (rs.rng && rs.rng.mode === 'fresh' ? '' : '#notfresh')); }
    const dS = new Set(sameSeq).size, dF = new Set(freshSeq).size;
    rec('RS-RETRY', dS === 1 && dF >= K - 2 && freshSeq.every(x => !x.includes('#notfresh')), { note: `同じ場面（${d0.inning}回${d0.half === 'top' ? '表' : '裏'}）から同じ采配で8打席を${K}回ためす。rng: same は${K}回とも同じ結果の列、既定（再開した場面で新しい種）は${K}回で${dF}とおり`, same: { distinct: dS, example: sameSeq[0] }, fresh: { distinct: dF, examples: freshSeq.slice(0, 4) } }); }
  // ---- 3. 采配を変えたとき：次の打席の結果が「変える前と同じ」になる割合（same は乱数が同じなので高い・既定は低い） ----
  { const B0 = mk(hdir); let r = await B0.run({ command: 'liveResume', args: { live: X, rng: 'same' } }); const pts = [];
    for (let i = 0; i < NP && r.ok && !r.done; i++) { const Y = B0.liveExport(); pts.push({ Y, d: r.decision }); r = await B0.run({ command: 'liveCommand', args: { command: cmdOf(r.decision, 0) } }); }
    let eqS = 0, eqF = 0, n = 0, rows = [];
    for (const { Y, d } of pts) { const res = [];
      for (const [mode, v] of [['same', 0], ['same', 1], [null, 0], [null, 1]]) { const [B, rs] = await rz(Y, mode ? { rng: mode } : {}); const q = await B.run({ command: 'liveCommand', args: { command: cmdOf(rs.decision, v) } }); res.push(last(B)); }
      n++; if (res[0] === res[1]) eqS++; if (res[2] === res[3]) eqF++; rows.push(`${d.inning}${d.half === 'top' ? '表' : '裏'}${d.side === 'batting' ? '攻' : '守'}: same ${res[0]}/${res[1]}・fresh ${res[2]}/${res[3]}`); }
    rec('RS-CHANGE', n >= 8 && eqF < eqS, { note: `同じ場面（${n}か所）で、采配を2とおり（攻め：強振とミート打ち・守り：低めと ストライク先行）にして次の打席の結果をくらべる。rng: same（乱数が同じ）は結果が同じになった割合 ${eqS}/${n}、既定（再開した場面で新しい種）は ${eqF}/${n}`, sameRate: `${eqS}/${n}`, freshRate: `${eqF}/${n}`, rows }); }
  // ---- 4. 入れかえても再現できる：fresh で再開 → 書き出し → same で再開すると同じ場面・同じ結果。種を数で指定すると何度でも同じ ----
  { const B = mk(hdir); const rs = await B.run({ command: 'liveResume', args: { live: JSON.parse(JSON.stringify(X)) } }); let rb = await B.run({ command: 'liveCommand', args: { command: cmdOf(rs.decision, 0) } }); for (let i = 0; i < 3 && rb.ok && !rb.done; i++) rb = await B.run({ command: 'liveCommand', args: { command: cmdOf(rb.decision, 0) } });
    const Y = B.liveExport(), rsv = Y.journal.filter(x => x[1] && x[1]._reseed != null).length; const [C, rc] = await rz(Y, { rng: 'same' });
    const eb = await toEnd(B, rb), fB = fin(B), ec = await toEnd(C, rc), fC = fin(C);
    let [D1, s1] = await rz(X, { rng: 12345 }); const e1 = await toEnd(D1, s1), f1 = fin(D1); let [D2, s2] = await rz(X, { rng: 12345 }); const e2 = await toEnd(D2, s2), f2 = fin(D2);
    rec('RS-REPRO', rs.rng.mode === 'fresh' && rsv === 1 && rc.ok && rc.decision.stamp === rb.decision.stamp && JSON.stringify(fB) === JSON.stringify(fC) && s1.rng.seed === 12345 && JSON.stringify(f1) === JSON.stringify(f2) && JSON.stringify(f1) !== JSON.stringify(fB),
      { note: '新しい種で再開すると、その種は指示の記録に [打席, {_reseed: 種}] で残る → その記録を rng: same で再開すると同じ場面（指紋）・同じ采配で最後まで同じ結果。rng: 12345 のように種を数で指定すると、2回とも同じ結果', freshSeed: rs.rng.seed, reseedsInJournal: rsv, sameScene: rc.decision && rc.decision.stamp === rb.decision.stamp, freshThenSame: [fB, fC], seed12345: [f1, f2] }); }
  // ---- 5. liveStart の rng ----
  { const A1 = mk(hdir), A2 = mk(hdir), A3 = mk(hdir); A1.loadSave(save); A2.loadSave(save); A3.loadSave(save);
    const r1 = await toEnd(A1, await A1.run({ command: 'liveStart', args: { notify: ['every'] } })), r2 = await A2.run({ command: 'liveStart', args: { notify: ['every'], rng: 777 } }); const e2 = await toEnd(A2, r2); const r3 = await toEnd(A3, await A3.run({ command: 'liveStart', args: { notify: ['every'], rng: 777 } }));
    rec('RS-START', r1.ok && e2.ok && r2.rng && JSON.stringify(fin(A1)) !== JSON.stringify(fin(A2)) && JSON.stringify(fin(A2)) === JSON.stringify(fin(A3)), { note: 'liveStart の既定は rng: same（セーブから同じ試合）。rng に種を指定すると最初の打席から入れかえ（同じ種なら同じ）', default: [fin(A1), r1.game && r1.game.score], seed777: [fin(A2), e2.game && e2.game.score, fin(A3)] }); }
  // ---- 6. AI用コマンド（毎回、途中の記録のファイルから作りなおす）：既定は呼ぶたびに新しい種・--rng same は前と同じ ----
  { const f1 = path.join(wdir, 'a.json'), f2 = path.join(wdir, 'b.json'); fs.copyFileSync(save, f1); fs.copyFileSync(save, f2);
    const s1 = cli(f1, 'game', '--start', '--notify', 'every'), s2 = cli(f2, 'game', '--start', '--notify', 'every'); const g1 = [], g2 = [], rngs = [];
    for (let i = 0; i < 5; i++) { const a = cli(f1, 'game', '--continue'); const b = cli(f2, 'game', '--continue', '--rng', 'same'); g1.push(a.ok && a.live && a.live.decision && a.live.decision.stamp); g2.push(b.ok && b.live && b.live.decision && b.live.decision.stamp); rngs.push(a.live && a.live.rng && a.live.rng.mode); }
    const f3 = path.join(wdir, 'c.json'); fs.copyFileSync(save, f3); cli(f3, 'game', '--start', '--notify', 'every'); const g3 = []; for (let i = 0; i < 5; i++) { const c = cli(f3, 'game', '--continue', '--rng', 'same'); g3.push(c.ok && c.live && c.live.decision && c.live.decision.stamp); }
    rec('RS-ADC', s1.ok && g1.every(Boolean) && rngs.every(m => m === 'fresh') && g2.every(Boolean) && JSON.stringify(g2) === JSON.stringify(g3) && JSON.stringify(g1) !== JSON.stringify(g2),
      { note: 'game --continue（途中の記録のファイルから作りなおす）：既定は毎回新しい種（場面の作りなおしの照合は入れかえの前の指紋で行い、通る）。--rng same は2つのセーブで同じ場面の列', defaultModes: rngs, defaultDiffersFromSame: JSON.stringify(g1) !== JSON.stringify(g2), sameTwice: JSON.stringify(g2) === JSON.stringify(g3) }); }
  process.exit(0);
})().catch(e => { fs.writeSync(1, 'ERROR ' + (e && e.stack || e) + '\n'); process.exit(1); });
