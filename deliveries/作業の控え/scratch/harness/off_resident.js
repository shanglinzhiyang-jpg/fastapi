// 区切り7：エンジンの常駐実行（ai-server.mjs）の試験
// 同じコマンドの列を、(A) 1回ずつ起動するコマンドライン（ai-manager.mjs）と、(B) 常駐の形（ai-server.mjs・1つのプロセス）で実行し、
// 結果とセーブ（ゲームの状態・乱数・時計）がまったく同じか。常駐の形はエンジンの読みこみが最初だけか。エラーのあとは捨てて読みこみ直すか。
// 外から（別のプロセスが）セーブを書きかえたら、常駐の形は気づいて読みこみ直すか。
// node off_resident.js <headlessDir> <workDir> <out.json>
const fs = require('fs'), path = require('path'), crypto = require('crypto'), cp = require('child_process');
const [hdir, wdir, outF] = process.argv.slice(2), HD = path.resolve(hdir), CLI = path.join(HD, 'ai-manager.mjs'), SRV = path.join(HD, 'ai-server.mjs');
fs.rmSync(wdir, { recursive: true, force: true }); fs.mkdirSync(wdir, { recursive: true });
const R = {}; const rec = (id, ok, ev) => { R[id] = { status: ok === null ? 'INFO' : ok ? 'PASS' : 'FAIL', evidence: ev }; fs.writeSync(1, `${id} ${R[id].status} ${JSON.stringify(ev).slice(0, 1500)}\n`); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
const h = o => crypto.createHash('sha256').update(typeof o === 'string' ? o : JSON.stringify(o)).digest('hex').slice(0, 16);
const kebab = k => k.replace(/[A-Z]/g, c => '-' + c.toLowerCase());
const toArgv = (cmd, a) => [cmd, ...Object.entries(a).flatMap(([k, v]) => v === true ? ['--' + kebab(k)] : ['--' + kebab(k), String(v)])];
const run = (cmd, a) => { const t0 = Date.now(); const r = cp.spawnSync(process.execPath, [CLI, ...toArgv(cmd, a)], { encoding: 'utf8', maxBuffer: 1 << 28 }); let o; try { o = JSON.parse(r.stdout); } catch (e) { o = { ok: false, parseError: String(e), stderr: String(r.stderr).slice(-600) }; } o.__ms = Date.now() - t0; return o; };
const saveFp = f => { const j = JSON.parse(fs.readFileSync(f, 'utf8')); return { state: h(j.state), rng: j.meta && j.meta.rng, clock: j.meta && j.meta.clock, revision: j.meta && j.meta.revision }; };
// 結果のくらべ：時間・保存した時刻・セーブの場所・常駐の情報はのぞく
const STRIP = new Set(['timingMs', 'savedAt', 'savePath', 'resident', 'id', '__ms', 'ms', 'elapsedMs', 'generatedAt']);
const clean = o => Array.isArray(o) ? o.map(clean) : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).filter(([k]) => !STRIP.has(k)).map(([k, v]) => [k, clean(v)])) : o;
function server(save) {
  const P = cp.spawn(process.execPath, [SRV, '--save', save, '--mode', 'continuous'], { stdio: ['pipe', 'pipe', 'pipe'] }); let buf = '', wait = []; const errs = [];
  P.stdout.on('data', d => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const line = buf.slice(0, i); buf = buf.slice(i + 1); const w = wait.shift(); if (w) w(JSON.parse(line)); } });
  P.stderr.on('data', d => errs.push(String(d)));
  let n = 0; const send = (command, args = {}) => new Promise(r => { const t0 = Date.now(); wait.push(o => { o.__ms = Date.now() - t0; r(o); }); P.stdin.write(JSON.stringify({ id: String(++n), command, args }) + '\n'); });
  return { send, close: async () => { const o = await send('shutdown'); await new Promise(r => P.on('exit', r)); return o; }, errs };
}
(async () => {
  // ---- 準備：新しいペナント（1995年阪神）を1回ずつのコマンドで作り、2つにわける ----
  const base = path.join(wdir, 'base', 'cur.json'); const i0 = run('init', { save: base, team: 'T', year: 1995, luckyZone: 'on', games: 130, seed: 7 });
  const a0 = run('advance', { save: base, until: '1995-04-20', report: 'none', mode: 'continuous' });
  if (!i0.ok || !a0.ok) { rec('RES-PREP', false, { init: i0.error, adv: a0.error || a0.stderr }); process.exit(1); }
  const cpDir = (from, to) => { fs.mkdirSync(path.dirname(to), { recursive: true }); for (const f of fs.readdirSync(path.dirname(from))) { const src = path.join(path.dirname(from), f); if (fs.statSync(src).isFile()) fs.copyFileSync(src, path.join(path.dirname(to), f)); } };
  const A = path.join(wdir, 'a', 'cur.json'), B = path.join(wdir, 'b', 'cur.json'); cpDir(base, A); cpDir(base, B);
  const SEQ = [
    ['advance', { games: 3, report: 'none' }], ['status', {}], ['report', { type: 'standings' }],
    ['advance', { days: 2, report: 'summary' }], ['recent', { team: 'T' }],
    ['advance', { games: 2, unit: 'game', report: 'none' }],
    ['manage', { lineup: 'p75,p74,p76,p77,p78,p79,p80,p81,zzz' }], // わざと間違い（いない選手）→エラー
    ['advance', { games: 1, report: 'none', requestId: 'r-1' }], ['advance', { games: 1, report: 'none', requestId: 'r-1' }], // 同じ request-id は二回目は実行しない
    ['highlights', {}], ['report', { type: 'players' }], ['advance', { games: 2, report: 'none' }], ['verify', {}],
  ];
  // ---- (A) 1回ずつのコマンド ----
  const ra = []; for (const [c, a] of SEQ) ra.push(run(c, { save: A, mode: 'continuous', ...a }));
  // ---- (B) 常駐の形 ----
  const srv = server(B); const rb = []; for (const [c, a] of SEQ) rb.push(await srv.send(c, a));
  const st = await srv.send('stats');
  const eqRes = SEQ.map((s, i) => ({ cmd: s[0], ok: [ra[i].ok, rb[i].ok], same: h(clean(ra[i])) === h(clean(rb[i])), engine: rb[i].resident && rb[i].resident.engine, msA: ra[i].__ms, msB: rb[i].__ms }));
  const fa = saveFp(A), fb = saveFp(B);
  rec('RES-SAME', eqRes.every(x => x.same) && fa.state === fb.state && fa.rng === fb.rng && fa.clock === fb.clock && fa.revision === fb.revision,
    { note: `同じ ${SEQ.length} 個のコマンド（進める・状態・成績・直近・1試合ずつ・打順のまちがい〈エラー〉・同じ request-id の二回目・ハイライト・確かめ）を、1回ずつ起動するコマンドラインと、常駐の形で実行：すべての結果（時間・保存の時刻をのぞく）と、最後のセーブ（ゲームの状態・乱数・時計・revision）がまったく同じ`, save: { cli: fa, resident: fb }, commands: eqRes.map(x => ({ cmd: x.cmd, ok: x.ok, same: x.same, engine: x.engine })) });
  const loads = eqRes.filter(x => x.engine === 'loaded').length, reuse = eqRes.filter(x => x.engine === 'reused').length;
  const errIdx = SEQ.findIndex(s => s[0] === 'manage'), after = eqRes[errIdx + 1];
  rec('RES-REUSE', loads <= 2 && reuse >= SEQ.length - 3 && rb[errIdx].ok === false && rb[errIdx].resident.discardedOnError === true && after.engine === 'loaded',
    { note: 'エンジンとセーブの読みこみは最初の1回と、エラーのあとの1回だけ。ほかのコマンドは、メモリのエンジンをそのまま使う（ディスクのセーブが最後に確定したものと同じで、メモリの状態も同じことを毎回確かめる）。エラーになったコマンドのあとは、メモリのエンジンを捨てて、最後に確定したセーブから読みこみ直す', loads, reused: reuse, errorCommand: { ok: rb[errIdx].ok, code: rb[errIdx].error && rb[errIdx].error.code, discarded: rb[errIdx].resident.discardedOnError }, nextCommandEngine: after.engine, stats: st.engines });
  const sumA = eqRes.reduce((s, x) => s + x.msA, 0), sumB = eqRes.reduce((s, x) => s + x.msB, 0);
  rec('RES-SPEED', null, { note: '速さ（参考。ほかの試験と同時に動いているときは遅くなる）：コマンドの合計の時間', cliMs: sumA, residentMs: sumB, perCommand: eqRes.map(x => [x.cmd, x.msA, x.msB]) });
  // ---- 外からセーブを書きかえる（別のプロセスが1試合進める）→ 常駐の形は気づいて読みこみ直す ----
  const ext = run('advance', { save: B, games: 1, report: 'none', mode: 'continuous' }); const sB = await srv.send('status');
  const ra2 = run('advance', { save: A, games: 1, report: 'none', mode: 'continuous' }); const rA2 = run('status', { save: A, mode: 'continuous' });
  rec('RES-EXTERNAL', ext.ok && sB.ok && sB.resident.engine === 'loaded' && h(clean(sB)) === h(clean(rA2)) && ra2.ok,
    { note: '常駐の形が動いているあいだに、別のプロセス（コマンドライン）が同じセーブを1試合進めた → 常駐の形の次のコマンドは、ディスクのセーブが変わったことに気づいて読みこみ直し、コマンドラインで同じことをした結果と同じ', external: { ok: ext.ok, revision: ext.revision }, residentEngine: sB.resident && sB.resident.engine, sameAsCli: h(clean(sB)) === h(clean(rA2)) });
  const bye = await srv.close();
  rec('RES-SHUTDOWN', bye.ok && fs.existsSync(B) && !fs.existsSync(B + '.lock'), { note: 'shutdown で終わる。ロックは残らない', handled: bye.handled, stderr: srv.errs.join('').slice(-400) });
  process.exit(0);
})().catch(e => { fs.writeSync(1, 'ERROR ' + (e && e.stack || e) + '\n'); process.exit(1); });
