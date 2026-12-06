// 物理 P7（B1・B2）：AI DIRECT COMMAND の physics・report --type physics の試験
// node p7_b.js <headlessDir> <workDir> <out.json>
// B1：physics で選んだモードがセーブに入る（revision が1つ進む）。同じ request-id の再送で二重に進まない。別の引数での再利用・expected-revision の違い・
//     知らないモード・extras のまちがいは明示のエラーで、セーブは1バイトも変わらない。読むだけの physics・report --type physics ではセーブが変わらない。
//     report の値はヘッドレスの命令の値と同じ（作らない）。--trace はコマンドラインでは明示のエラー、常駐では記録だけを切りかえる（revision はそのまま）。
// B2：同じ操作の列（init → physics → 3日進める → 参照）を、1回ずつ起動するコマンドライン（ai-manager.mjs）と常駐（ai-server.mjs）で実行して、
//     セーブ（ゲームの状態・乱数・時計・revision・ファイルのハッシュ）と結果が同じ（canonical・continuous のそれぞれ）。
const fs = require('fs'), path = require('path'), crypto = require('crypto'), cp = require('child_process');
const [hdir, wdir, outF] = process.argv.slice(2), HD = path.resolve(hdir), CLI = path.join(HD, 'ai-manager.mjs'), SRV = path.join(HD, 'ai-server.mjs');
fs.rmSync(wdir, { recursive: true, force: true }); fs.mkdirSync(wdir, { recursive: true });
const R = []; const rec = (id, d, ok, ev) => { const st = ok === null ? 'INFO' : ok ? 'PASS' : 'FAIL'; R.push({ id, d, st, v: ev }); fs.writeSync(1, `${st} ${id} ${d} ${JSON.stringify(ev).slice(0, 1500)}\n`); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
const h = o => crypto.createHash('sha256').update(typeof o === 'string' || Buffer.isBuffer(o) ? o : JSON.stringify(o)).digest('hex').slice(0, 16);
const kebab = k => k.replace(/[A-Z]/g, c => '-' + c.toLowerCase());
const toArgv = (cmd, a) => [cmd, ...Object.entries(a).flatMap(([k, v]) => v === true ? ['--' + kebab(k)] : ['--' + kebab(k), String(v)])];
const run = (cmd, a) => { const r = cp.spawnSync(process.execPath, [CLI, ...toArgv(cmd, a)], { encoding: 'utf8', maxBuffer: 1 << 28 }); try { return JSON.parse(r.stdout); } catch (e) { return { ok: false, parseError: String(e), stderr: String(r.stderr).slice(-600) }; } };
const fileH = f => h(fs.readFileSync(f));
const saveFp = f => { const j = JSON.parse(fs.readFileSync(f, 'utf8')); return { file: fileH(f), state: h(j.state), rng: j.meta && j.meta.rng, clock: j.meta && j.meta.clock, revision: j.meta && j.meta.revision }; };
const STRIP = new Set(['timingMs', 'savedAt', 'savePath', 'resident', 'id', 'ms', 'msTotal', 'msPerBall', 'elapsedMs', 'generatedAt']);
const clean = o => Array.isArray(o) ? o.map(clean) : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).filter(([k]) => !STRIP.has(k)).map(([k, v]) => [k, clean(v)])) : o;
function server(save, mode) {
  const P = cp.spawn(process.execPath, [SRV, '--save', save, '--mode', mode], { stdio: ['pipe', 'pipe', 'pipe'] }); let buf = '', wait = []; const errs = [];
  // 4回目まで：Buffer の切れ目ごとに文字にしていたので、切れ目にかかった日本語の1文字が「�」になり、長い文（台帳の basis）が常駐の側だけちがって見えた（試験の誤り。常駐の側は readline で読み、1行の JSON で書いている）。文字の切れ目を正しくつなぐ
  P.stdout.setEncoding('utf8'); P.stderr.setEncoding('utf8');
  P.stdout.on('data', d => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const line = buf.slice(0, i); buf = buf.slice(i + 1); const w = wait.shift(); if (w) w(JSON.parse(line)); } });
  P.stderr.on('data', d => errs.push(String(d)));
  let n = 0; const send = (command, args = {}) => new Promise(r => { wait.push(r); P.stdin.write(JSON.stringify({ id: String(++n), command, args }) + '\n'); });
  return { send, close: async () => { const o = await send('shutdown'); await new Promise(r => P.on('exit', r)); return o; }, errs };
}
(async () => {
  // ================= B1 =================
  const S1 = path.join(wdir, 'b1', 'cur.json');
  const i0 = run('init', { save: S1, team: 'G', seed: 7 });
  if (!i0.ok) { rec('P7-B-PREP', '準備（init）', false, { err: i0.error || i0.stderr }); process.exit(1); }
  // 読むだけ
  const f0 = saveFp(S1), r0 = run('physics', { save: S1 }), f0b = saveFp(S1);
  rec('P7-B1-0', '読むだけの physics：いまのモード（legacy）を返し、セーブが変わらない', !!(r0.ok && r0.physics && r0.physics.mode === 'legacy' && r0.readOnly === true && f0.file === f0b.file), { ok: r0.ok, mode: r0.physics && r0.physics.mode, readOnly: r0.readOnly, saveSame: f0.file === f0b.file, revision: [f0.revision, r0.revision] });
  // 設定
  const r1 = run('physics', { save: S1, set: 'physics-v1', extras: 'doubleoff', requestId: 'p-1' }), f1 = saveFp(S1);
  const j1 = JSON.parse(fs.readFileSync(S1, 'utf8'));
  const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
  const HX = new DotHeadless({ seed: 1, quiet: true }); HX.loadSave(S1); const stX = HX.getPhysicsStatus();
  rec('P7-B1-1', 'physics --set physics-v1 --extras doubleoff：セーブに入り、revision が1つ進む。セーブを読んだヘッドレスの getPhysicsStatus と同じ',
    !!(r1.ok && f1.revision === f0.revision + 1 && r1.revision === f1.revision && stX.mode === 'physics-v1' && stX.saveVer === 'bp-1.1' && JSON.stringify(stX.extras) === '["doubleoff"]' && r1.physics.mode === stX.mode && JSON.stringify(r1.physics.extras) === JSON.stringify(stX.extras) && r1.physics.saveVer === stX.saveVer),
    { ok: r1.ok, err: r1.error, revision: [f0.revision, f1.revision, r1.revision], result: r1.result && r1.result.after, headless: { mode: stX.mode, saveVer: stX.saveVer, extras: stX.extras, decides: stX.decides }, saveKeys: Object.keys(j1).slice(0, 8) });
  // 同じ request-id の再送
  const r2 = run('physics', { save: S1, set: 'physics-v1', extras: 'doubleoff', requestId: 'p-1' }), f2 = saveFp(S1);
  rec('P7-B1-2', '同じ request-id の再送：前の結果を返し（replayed）、revision もセーブも変わらない（二重に進まない）', !!(r2.ok && r2.replayed === true && r2.revision === f1.revision && f2.file === f1.file), { ok: r2.ok, replayed: r2.replayed, revision: [f1.revision, r2.revision, f2.revision], saveSame: f2.file === f1.file });
  // エラーの場合（セーブは1バイトも変わらない）
  const errs = [
    ['request-id を別の引数で使う', 'physics', { set: 'shadow', requestId: 'p-1' }, 'REQUEST_ID_REUSED'],
    ['expected-revision が違う', 'physics', { set: 'shadow', expectedRevision: f1.revision - 1 }, 'REVISION_MISMATCH'],
    ['知らないモード', 'physics', { set: 'physics-v9' }, 'BAD_ARGS'],
    ['shadow に extras', 'physics', { set: 'shadow', extras: 'bunt' }, 'BAD_ARGS'],
    ['知らない extras', 'physics', { set: 'physics-v1', extras: 'steal' }, 'BAD_ARGS'],
    ['--dry-run', 'physics', { set: 'shadow', dryRun: true }, 'BAD_ARGS'],
    ['--set に値がない', 'physics', { set: true }, 'BAD_ARGS'],
    ['物理のモードを --mode で書く（--mode は進め方）', 'physics', { mode: 'physics-v1' }, 'BAD_ARGS'],
    ['コマンドラインで --trace', 'physics', { trace: 'off' }, 'NOT_SUPPORTED'],
    ['report の知らない part', 'report', { type: 'physics', part: 'zzz' }, 'BAD_ARGS'],
  ];
  const ev = []; let allOk = true;
  for (const [what, c, a, code] of errs) { const fb = saveFp(S1); const r = run(c, { save: S1, ...a }); const fa = saveFp(S1); const ok = r.ok === false && r.error && r.error.code === code && fa.file === fb.file && !!r.error.message; allOk = allOk && ok; ev.push({ what, code: r.error && r.error.code, want: code, saveSame: fa.file === fb.file, msg: r.error && String(r.error.message).slice(0, 80) }); }
  rec('P7-B1-3', 'まちがった操作（request-id の再利用・expected-revision の違い・知らないモード・extras のまちがい・--dry-run・--set の値なし・--mode に物理のモード・コマンドラインの --trace・知らない part）は、コードと理由のある明示のエラーで、セーブは1バイトも変わらない', allOk, ev);
  // 参照：値はヘッドレスの命令の値と同じ
  const fb4 = saveFp(S1), r4 = run('report', { save: S1, type: 'physics', part: 'all' }), fa4 = saveFp(S1);
  const HY = new DotHeadless({ seed: 1, quiet: true }); HY.loadSave(S1);
  const strip = o => { const c = clean({ ...o }); delete c.ok; delete c.requestId; delete c.engineVersion; return c; };
  const cmp = { status: (() => { const a = clean({ ...r4.report.status }); delete a.trace; delete a.traceNote; return h(a) === h(strip(HY.getPhysicsStatus())); })(), coverage: h(clean(r4.report.coverage)) === h(strip(HY.getPhysicsCoverage())), ledger: h(clean(r4.report.ledger)) === h(strip(HY.getPhysicsCalibration())), summary: h(clean(r4.report.summary)) === h(strip(HY.getPhysicsSummary())), fielding: h(clean(r4.report.fielding)) === h(strip(HY.getFieldingPhysics({}))) };
  rec('P7-B1-4', 'report --type physics --part all：5つの部分（状態・集計・守備・対応の表・台帳）が、同じセーブを読んだヘッドレスの命令の値と同じ。セーブ・revision は変わらない', !!(r4.ok && Object.values(cmp).every(Boolean) && fa4.file === fb4.file && r4.readOnly === true),
    { ok: r4.ok, cmp, saveSame: fa4.file === fb4.file, warnings: r4.warnings, memoryNote: r4.report && r4.report.memoryNote, fieldingN: r4.report && r4.report.fielding && r4.report.fielding.n });
  // 常駐での --trace（revision はそのまま。canonical の読みなおしのあとも off のまま。記録が残るのを見るのは continuous で）
  // 1回目の試験は「canonical でも最後の日の記録が残る」という誤った期待で不合格だった（canonical は最後の日のあとも読みなおすので、advance のあとの記録はいつも空）
  {
    const cpTo = to => { fs.mkdirSync(path.dirname(to), { recursive: true }); for (const f of fs.readdirSync(path.dirname(S1))) { const src = path.join(path.dirname(S1), f); if (fs.statSync(src).isFile()) fs.copyFileSync(src, path.join(path.dirname(to), f)); } };
    const S2 = path.join(wdir, 'b1t', 'cur.json'); cpTo(S2);
    const srv = server(S2, 'canonical'); const fT0 = saveFp(S2);
    const t1 = await srv.send('physics', { trace: 'off' }); const fT1 = saveFp(S2);
    const a1 = await srv.send('advance', { days: 2, report: 'none' });
    const p1 = await srv.send('physics', {}); const rp = await srv.send('report', { type: 'physics', part: 'fielding,summary' });
    await srv.close();
    const S3 = path.join(wdir, 'b1u', 'cur.json'); cpTo(S3);
    const sv2 = server(S3, 'continuous');
    const u1 = await sv2.send('physics', { trace: 'off' }); const b1 = await sv2.send('advance', { days: 1, report: 'none' }); const q1 = await sv2.send('report', { type: 'physics', part: 'fielding' });
    const u2 = await sv2.send('physics', { trace: 'on' }); const b2 = await sv2.send('advance', { days: 1, report: 'none' }); const q2 = await sv2.send('report', { type: 'physics', part: 'fielding' });
    await sv2.close();
    rec('P7-B1-5', '常駐で physics --trace off：revision・セーブは変わらない。canonical の1日ごとの読みなおしのあとも off のまま（記録は空で、理由がある）。continuous で off のあいだは記録がなく、on にもどすと次の日の打球を記録する',
      !!(t1.ok && t1.trace && t1.trace.on === false && fT1.file === fT0.file && t1.revision === fT0.revision && a1.ok && p1.ok && p1.physics.trace === false && rp.ok && rp.report.fielding && rp.report.fielding.byPos === null && !!rp.report.fielding.reason
        && u1.ok && b1.ok && q1.ok && q1.report.fielding.byPos === null && !!q1.report.fielding.reason && u2.ok && u2.trace.on === true && b2.ok && q2.ok && q2.report.fielding && q2.report.fielding.n > 0),
      { canonical: { trace1: t1.trace, saveSameAfterTrace: fT1.file === fT0.file, revision: [fT0.revision, t1.revision], traceAfterAdvance: p1.physics && p1.physics.trace, fielding: rp.report && rp.report.fielding && { byPos: rp.report.fielding.byPos, reason: rp.report.fielding.reason } },
        continuous: { offReason: q1.report && q1.report.fielding && q1.report.fielding.reason, afterOnN: q2.report && q2.report.fielding && q2.report.fielding.n }, err: [t1.error, a1.error, p1.error, rp.error, u1.error, b1.error, q1.error, u2.error, b2.error, q2.error].filter(Boolean) });
  }
  // ================= B2 =================
  const SEQ = [
    ['physics', { set: 'physics-v1', extras: 'doubleoff', requestId: 'q-1' }],
    ['advance', { days: 3, report: 'none' }],
    ['physics', {}],
    ['report', { type: 'physics', part: 'status,coverage,ledger' }],
    ['physics', { set: 'physics-v1', extras: 'doubleoff', requestId: 'q-1' }], // 再送
    ['report', { type: 'standings' }],
  ];
  for (const mode of ['canonical', 'continuous']) {
    const A = path.join(wdir, 'b2' + mode, 'a', 'cur.json'), B = path.join(wdir, 'b2' + mode, 'b', 'cur.json');
    const ia = run('init', { save: A, team: 'G', seed: 11 }); const ib = run('init', { save: B, team: 'G', seed: 11 });
    const ra = []; for (const [c, a] of SEQ) ra.push(run(c, { save: A, mode, ...a }));
    const srv = server(B, mode); const rb = []; for (const [c, a] of SEQ) rb.push(await srv.send(c, a)); await srv.close();
    const fa = saveFp(A), fb = saveFp(B);
    // ちがうときは、ちがう場所（キーの道すじ）と両方の値を記録する（3回目の実行で report physics の違いの中身が残っていなかったため）
    const diff = (a, b, p = '', out = []) => { if (JSON.stringify(a) === JSON.stringify(b)) return out; if (a && b && typeof a === 'object' && typeof b === 'object') { for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) diff(a[k], b[k], p + '.' + k, out); } else out.push([p, JSON.stringify(a), JSON.stringify(b)].map(x => String(x).slice(0, 300))); return out; };
    const eq = SEQ.map((s, i) => { const same = h(clean(ra[i])) === h(clean(rb[i])); return { cmd: s[0] + (s[1].set ? ' ' + s[1].set : '') + (s[1].type ? ' ' + s[1].type : ''), ok: [ra[i].ok, rb[i].ok], same, ...(same ? {} : { diff: diff(clean(ra[i]), clean(rb[i])).slice(0, 12) }) }; });
    const st = JSON.parse(fs.readFileSync(A, 'utf8'));
    rec('P7-B2-' + (mode === 'canonical' ? '1' : '2'), `${mode}：同じ操作の列（physics-v1 を選ぶ → 3日進める → 参照 → 同じ request-id の再送 → 順位）を、コマンドライン（1回ずつ起動）と常駐で実行して、セーブ（ファイルのハッシュ・状態・乱数・時計・revision）と、すべての結果（時間・セーブの場所をのぞく）が同じ`,
      !!(ia.ok && ib.ok && eq.every(x => x.same && x.ok[0] && x.ok[1]) && fa.file === fb.file && fa.state === fb.state && fa.rng === fb.rng && fa.clock === fb.clock && fa.revision === fb.revision && st.state.npb && st.state.npb.bpMode === 'physics-v1' && st.state.npb.bpModeVer === 'bp-1.1'), // 3回目まで：状態の文字列の頭 2e6 字だけを探していて、bpMode（約 207 万字目）が入っていなかった（試験の誤り）
      { cli: fa, resident: fb, results: eq, errs: srv.errs.join('').slice(-300) });
    R.__fp = R.__fp || {}; R.__fp[mode] = fa;
  }
  const C = R.__fp; delete R.__fp;
  rec('P7-B2-3', 'canonical（1日ごとに読みなおす）と continuous（続けて進める）で、physics-v1 の3日のあとのセーブ（状態・乱数・時計）が同じ（説明書のとおり：O51 から、読みなおしても続けても結果は同じ）', !!(C.canonical.state === C.continuous.state && C.canonical.rng === C.continuous.rng && C.canonical.clock === C.continuous.clock), { canonical: C.canonical, continuous: C.continuous });
  const np = R.filter(x => x.st === 'PASS').length, nf = R.filter(x => x.st === 'FAIL').length;
  fs.writeSync(1, `SUMMARY ${JSON.stringify({ pass: np, fail: nf })}\n`); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
