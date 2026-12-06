// 修正版 S2：未知の物理のモードのセーブ（計画 U-1〜U-3。ヘッドレス）
// node s2_mode.js <headlessDir> <workDir> <out.json> [seed=41]
// U-1：読みこめる・警告（止まる・選びなおし方）・modeOk:false・decides:false・セーブの bpMode は書きかわらない
// U-2：進める（advanceGames 1日・AI DIRECT の advance 1日・liveStart から1球）と明示のエラーで止まり、状態・乱数・時計が命令の前と同じ
// U-3：legacy・shadow・physics-v1 を選びなおすと1日進み、同じセーブで最初からそのモードを選んだ回（対照）と同じ
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const [hdir, wdir, outF, seedA] = process.argv.slice(2), HD = path.resolve(hdir), SEED = +(seedA || 41);
fs.rmSync(wdir, { recursive: true, force: true }); fs.mkdirSync(wdir, { recursive: true });
const { DotHeadless } = require(HD + '/headless-api.js'), { AiDirect } = require(HD + '/ai-direct.js');
const h = o => crypto.createHash('sha256').update(typeof o === 'string' || Buffer.isBuffer(o) ? o : JSON.stringify(o)).digest('hex').slice(0, 16);
const R = []; const rec = (id, d, ok, ev) => { const st = ok === null ? 'INFO' : ok ? 'PASS' : 'FAIL'; R.push({ id, d, st, v: ev }); fs.writeSync(1, `${st} ${id} ${d} ${JSON.stringify(ev).slice(0, 900)}\n`); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
const mk = () => new DotHeadless({ seed: SEED, quiet: true });
const run = (H, c, a) => H.run({ command: c, args: a || {} });
const fin = H => { const j = JSON.parse(H.saveText()); if (j.state && j.state.npb) delete j.state.npb.ilSave; return { state: h(j.state), rng: j.meta.rng, clock: j.meta.clock }; };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const RE_MSG = /知らない物理のモード/, RE_STOP = /止まる/, RE_RESEL = /選びなおす/;
(async () => {
  // 土台：legacy で2日進めたセーブ
  const base = path.join(wdir, 'base.json');
  { const B = mk(); let r = await run(B, 'newSeason', { team: 'G' }); if (!r.ok) throw new Error('newSeason'); r = await run(B, 'advanceGames', { n: 2 }); if (!r.ok) throw new Error('adv'); r = await run(B, 'exportSave', { path: base }); if (!r.ok) throw new Error('export'); }
  const src = JSON.parse(fs.readFileSync(base, 'utf8')), npb = j => (j.state || j).npb;
  // 対照（U-3）：土台をそのまま読み、モードを選んで1日
  const ctl = {};
  for (const mode of ['legacy', 'shadow', 'physics-v1']) { const C = mk(); await run(C, 'loadSave', { path: base }); const s = await run(C, 'setPhysicsMode', { mode }); const a = await run(C, 'advanceGames', { n: 1 }); ctl[mode] = { set: s.ok, adv: a.ok, fin: fin(C) }; }
  rec('S2-CTL', '対照：土台のセーブで最初からそのモードを選んで1日（U-3 の比べる相手）', null, ctl);
  for (const [label, val] of [['physics-v9', 'physics-v9'], ['PHYSICS-V1', 'PHYSICS-V1'], ['空の文字', ''], ['数 2', 2]]) {
    const j = JSON.parse(JSON.stringify(src)); npb(j).bpMode = val; const f = path.join(wdir, 'bad_' + R.length + '.json'); fs.writeFileSync(f, JSON.stringify(j));
    // U-1
    const L = mk(); const l = await run(L, 'loadSave', { path: f }); const s = await run(L, 'getPhysicsStatus');
    const w = (l.warnings || []).find(x => RE_MSG.test(String(x))) || null;
    const u1 = !!(l.ok && w && RE_STOP.test(w) && RE_RESEL.test(w) && s.ok !== false && s.modeOk === false && s.decides === false && s.modeError && RE_MSG.test(s.modeError) && L._N().bpMode === val);
    rec('U-1', `${label}：読みこめる・警告に「止まる」と選びなおし方・modeOk:false・decides:false・bpMode は書きかわらない`, u1, { load: l.ok, warning: w, modeOk: s.modeOk, decides: s.decides, modeError: s.modeError, bpMode: L._N().bpMode });
    // U-2a advanceGames
    const b0 = fin(L); const a = await run(L, 'advanceGames', { n: 1 }); const b1 = fin(L);
    const u2a = !!(a.ok === false && a.error && a.error.code && RE_MSG.test(String(a.error.message)) && same(b0, b1) && L._N().bpMode === val);
    rec('U-2a', `${label}：advanceGames 1日は明示のエラーで止まり、状態・乱数・時計が命令の前と同じ`, u2a, { ok: a.ok, code: a.error && a.error.code, msg: a.error && String(a.error.message).slice(0, 200), before: b0, after: b1 });
    // U-2b AI DIRECT
    const fd = path.join(wdir, 'ad_' + R.length, 'cur.json'); fs.mkdirSync(path.dirname(fd), { recursive: true }); fs.copyFileSync(f, fd); const sh0 = h(fs.readFileSync(fd));
    const x = await new AiDirect({ save: fd, mode: 'continuous', diag: () => {} }).run('advance', { save: fd, mode: 'continuous', days: 1, report: 'none' }); const sh1 = h(fs.readFileSync(fd));
    const u2b = !!(x.ok === false && x.error && x.error.code && RE_MSG.test(String(x.error.message || '') + JSON.stringify(x.error.details || '')) && sh0 === sh1);
    rec('U-2b', `${label}：AI DIRECT の advance 1日は明示のエラーで止まり、セーブのファイルが変わらない`, u2b, { ok: x.ok, code: x.error && x.error.code, msg: x.error && String(x.error.message).slice(0, 200), fileSame: sh0 === sh1 });
    // U-2c 試合采配（liveStart → 1球）
    const V = mk(); await run(V, 'loadSave', { path: f }); const v0 = fin(V); let ls = await run(V, 'liveStart', { notify: ['every'] }); let lc = null;
    if (ls.ok && !ls.done) lc = await run(V, 'liveCommand', { command: ls.decision && ls.decision.side === 'batting' ? { swing: 'power' } : { plan: 'low' } });
    const err = !ls.ok ? ls : lc && !lc.ok ? lc : null; const v1 = fin(V);
    const u2c = !!(err && err.error && err.error.code && RE_MSG.test(String(err.error.message)) && same(v0, v1));
    rec('U-2c', `${label}：試合采配（liveStart から1球）は明示のエラーで止まり、セーブの状態・乱数・時計が変わらない`, u2c, { liveStart: ls.ok ? 'ok' : { code: ls.error && ls.error.code, msg: ls.error && String(ls.error.message).slice(0, 200) }, liveCommand: lc ? (lc.ok ? 'ok' : { code: lc.error && lc.error.code, msg: lc.error && String(lc.error.message).slice(0, 200) }) : null, same: same(v0, v1) });
    // U-3 選びなおして再開
    const res = {}; let u3 = true;
    for (const mode of ['legacy', 'shadow', 'physics-v1']) { const P = mk(); await run(P, 'loadSave', { path: f }); const st0 = await run(P, 'advanceGames', { n: 1 }); const sm = await run(P, 'setPhysicsMode', { mode }); const ad = await run(P, 'advanceGames', { n: 1 }); const fp = fin(P);
      res[mode] = { stoppedFirst: st0.ok === false, set: sm.ok, adv: ad.ok, sameAsControl: same(fp, ctl[mode].fin) }; u3 = u3 && res[mode].stoppedFirst && sm.ok && ad.ok && res[mode].sameAsControl; }
    rec('U-3', `${label}：止まったあとで legacy・shadow・physics-v1 を選びなおすと1日進み、最初からそのモードを選んだ回と同じ`, u3, res);
  }
  const n = R.filter(r => r.st === 'PASS').length, nf = R.filter(r => r.st === 'FAIL').length;
  fs.writeSync(1, `SUMMARY pass ${n} fail ${nf}\n`); process.exit(0);
})().catch(e => { console.error(e); rec('S2', '例外', false, String(e && e.stack || e).slice(0, 800)); process.exit(1); });
