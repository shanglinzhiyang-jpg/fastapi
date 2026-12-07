// 物理 P7（A1・A2）の試験：コマンドラインの書きこむ命令の表（A1）と、守備の物理の集計 getFieldingPhysics（A2）。計画 2章の基準（物理XBH のあと bp-1.1 の上に書きなおした版）
// node p7_a2.js <headless(P7)> <headless(土台)> <outDir> [seed=41] [days=3]
// P7-A2-1：読むだけ（2回読んで同じ・状態・乱数が変わらない）
// P7-A2-2：値が記録から数えなおした値と同じ（この道具の中で、記録 BP2_S.log を別に数える）
// P7-A2-3：刺殺の数と打球のアウトの数の合計が合う（解決の結果の記録どうしの整合。合わない打球は数と例を書く）
// P7-A2-4：legacy では「記録なし」の理由（byPos が null）
// P7-EQ：物理の結果を変えない：同じ種・同じ日数で、P7 の版と土台の版の physics-v1 の状態・乱数・成績・物理の集計のハッシュが同じ。打球の記録は、P7 で足した欄（play.fx）を除くと同じ
// P7-A1-1〜3：コマンドラインで setPhysicsMode だけを実行するとセーブに bpMode・bpModeVer が入る／読むだけの命令ではセーブが変わらない／commands の命令が本体ですべて受けつけられる
const path = require('path'), fs = require('fs'), crypto = require('crypto'), cp = require('child_process');
const [hNew, hOld, outDir, seedA, daysA] = process.argv.slice(2);
const SEED = +(seedA || 41), DAYS = +(daysA || 3);
const { DotHeadless: DN, COMMANDS, WRITE_CMDS } = require(path.resolve(hNew) + '/headless-api.js');
const { DotHeadless: DO } = require(path.resolve(hOld) + '/headless-api.js');
fs.mkdirSync(outDir, { recursive: true });
const R = []; const T = (id, d, ok, v) => { const s = ok === true ? 'PASS' : ok === false ? 'FAIL' : ok; R.push({ id, d, st: s, v }); console.log(`${s} ${id} ${d} ${JSON.stringify(v === undefined ? null : v).slice(0, 1500)}`); };
const hash = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 16);
const stHash = H => hash(JSON.stringify(H.G.state));
const statsHash = H => { H._act(); const S = H._N().S; return hash(JSON.stringify([S.bs, S.ps, S.st, S.fs])); };
const logOf = H => { H._act(); return H.ev('BP2_S.log') || []; };
const run = async (DH, mode) => { const H = new DH({ seed: SEED, quiet: true }); await H.run({ command: 'newSeason', args: { team: 'G' } }); if (mode !== 'legacy') { const m = await H.run({ command: 'setPhysicsMode', args: { mode } }); if (!m.ok) throw new Error('mode ' + JSON.stringify(m.error)); } const a = await H.run({ command: 'advanceGames', args: { n: DAYS } }); if (!a.ok) throw new Error('advance ' + JSON.stringify(a.error)); return H; };
(async () => {
  // ---- A2 ----
  const H = await run(DN, 'physics-v1');
  const s0 = stHash(H), r0 = H._rngState();
  const f1 = await H.run({ command: 'getFieldingPhysics' }), f2 = await H.run({ command: 'getFieldingPhysics' });
  const strip = o => { const c = { ...o }; delete c.ms; delete c.requestId; return JSON.stringify(c); };
  T('P7-A2-1', `physics-v1・巨人・種${SEED}・${DAYS}日：getFieldingPhysics を2回読んで同じ。読んでも状態・乱数が変わらない`, !!(f1.ok && strip(f1) === strip(f2) && stHash(H) === s0 && H._rngState() === r0), { ok: f1.ok, n: f1.n, same: strip(f1) === strip(f2), stateSame: stHash(H) === s0, rngSame: H._rngState() === r0, roChanged: H.roChanged || 0 });
  // 数えなおし（記録を別に数える）
  const log = logOf(H), POS = ['P', 'C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF'];
  const cnt = {}; for (const p of POS) cnt[p] = { chances: 0, PO: 0, A: 0, E: 0, rt: [] }; let n = 0, poSum = 0, outSum = 0; const mism = [];
  for (const r of log) { if (!r || r.kind !== 'R' || !r.play || !r.play.ok || !r.play.fx) continue; n++; const pl = r.play;
    pl.fx.cr.PO.forEach(p => cnt[p] && cnt[p].PO++); pl.fx.cr.A.forEach(p => cnt[p] && cnt[p].A++); pl.fx.cr.E.forEach(p => cnt[p] && cnt[p].E++);
    if (pl.prim && cnt[pl.prim] && pl.code !== 'FOUL') { cnt[pl.prim].chances++; if (Number.isFinite(pl.fx.rt)) cnt[pl.prim].rt.push(pl.fx.rt); }
    poSum += pl.fx.cr.PO.length; outSum += pl.outs; if (pl.fx.cr.PO.length !== pl.outs && mism.length < 5) mism.push({ code: pl.code, outs: pl.outs, PO: pl.fx.cr.PO, flags: pl.flags }); }
  const diffs = []; for (const p of POS) { const a = f1.byPos[p], c = cnt[p]; const rtAvg = c.rt.length ? +(c.rt.reduce((x, y) => x + y, 0) / c.rt.length).toFixed(3) : null;
    for (const [k, v] of [['chances', c.chances], ['PO', c.PO], ['A', c.A], ['E', c.E], ['reactAvg', rtAvg]]) if (a[k] !== v) diffs.push({ p, k, api: a[k], recount: v }); }
  T('P7-A2-2', '守備位置ごとの機会・刺殺・補殺・失策・反応の時間の平均が、記録を別に数えなおした値と同じ', diffs.length === 0 && f1.n === n && n > 0, { n, apiN: f1.n, diffs: diffs.slice(0, 10), sample: { SS: f1.byPos.SS, CF: f1.byPos.CF } });
  const nMis = log.filter(r => r && r.kind === 'R' && r.play && r.play.ok && r.play.fx && r.play.fx.cr.PO.length !== r.play.outs).length;
  T('P7-A2-3', '打球ごとの刺殺の数（解決の結果の credits.PO）と、その打球のアウトの数が合う（合計と打球ごと）', poSum === outSum && nMis === 0, { poSum, outSum, nMismatch: nMis, examples: mism });
  // legacy
  const L = await run(DN, 'legacy'); const fl = await L.run({ command: 'getFieldingPhysics' });
  T('P7-A2-4', 'legacy では物理の記録がないので、byPos が null で理由がある（値を作らない）', !!(fl.ok && fl.byPos === null && fl.reason), { mode: fl.mode, reason: fl.reason, byPos: fl.byPos });
  // ---- 物理の結果を変えない（土台の版とくらべる） ----
  const O = await run(DO, 'physics-v1');
  // 集計のハッシュ：かかった時間の欄（ms・msTotal・msPerBall など、名前が ms で始まる欄）は実行の速さで変わるので、どの深さでも除く（1回目の試験では play.msTotal・play.msPerBall を除き忘れて不合格になった。物理の数はすべて同じだった：work/bp10/dbg/sumdiff.js）
  const noMs = o => Array.isArray(o) ? o.map(noMs) : (o && typeof o === 'object') ? Object.fromEntries(Object.keys(o).filter(k => !/^ms/.test(k)).map(k => [k, noMs(o[k])])) : o;
  const sumH = async X => { const s = await X.run({ command: 'getPhysicsSummary' }); const c = noMs({ ...s }); delete c.requestId; delete c.engineVersion; return hash(JSON.stringify(c.commit || null) + JSON.stringify(c.play || null)); };
  const lo = logOf(O), ln = logOf(H);
  const noFx = r => { const c = JSON.parse(JSON.stringify(r)); if (c.play) delete c.play.fx; return c; };
  // 2026-12-07 05:48：前は新しい版の側だけ fx を除いて比べていたので、土台の版にも fx があると（S1 で同じ版どうしを比べたとき）必ず食いちがった。基準の文どおり、両方の側で fx を除いて比べる。fx も含めた比べ（logSameFull）も記録する
  const logSame = lo.length === ln.length && lo.every((r, i) => JSON.stringify(noFx(ln[i])) === JSON.stringify(noFx(r)));
  const logSameFull = lo.length === ln.length && lo.every((r, i) => JSON.stringify(ln[i]) === JSON.stringify(r));
  const v = { state: [stHash(O), stHash(H)], rng: [O._rngState(), H._rngState()], stats: [statsHash(O), statsHash(H)], summary: [await sumH(O), await sumH(H)], logN: [lo.length, ln.length], logSameWithoutFx: logSame, logSameFull, oldHasFx: lo.some(r => r && r.play && r.play.fx) };
  T('P7-EQ-phys', `physics-v1・巨人・種${SEED}・${DAYS}日：P7 の版（${path.basename(hNew)}）と土台の版（${path.basename(hOld)}）で、状態・乱数・成績・物理の集計のハッシュが同じ。打球の記録は P7 で足した欄 play.fx を除くと同じ`, v.state[0] === v.state[1] && v.rng[0] === v.rng[1] && v.stats[0] === v.stats[1] && v.summary[0] === v.summary[1] && logSame, v);
  for (const mode of ['legacy', 'shadow']) { const a = await run(DO, mode), b = await run(DN, mode); const w = { state: [stHash(a), stHash(b)], rng: [a._rngState(), b._rngState()], stats: [statsHash(a), statsHash(b)] };
    T('P7-EQ-' + mode, `${mode}・巨人・種${SEED}・${DAYS}日：P7 の版と土台の版で、状態・乱数・成績のハッシュが同じ`, w.state[0] === w.state[1] && w.rng[0] === w.rng[1] && w.stats[0] === w.stats[1], w); }
  // ---- A1：コマンドライン ----
  const cli = path.resolve(hNew) + '/headless-cli.mjs', tmp = path.join(outDir, 'a1'); fs.mkdirSync(tmp, { recursive: true });
  const runCli = (cmds, save) => { const f = path.join(tmp, 'in.json'); fs.writeFileSync(f, JSON.stringify({ save, seed: SEED, commands: cmds })); const o = cp.spawnSync(process.execPath, [cli, 'run', '--input', f], { encoding: 'utf8', maxBuffer: 1 << 28 }); try { return JSON.parse(o.stdout); } catch (e) { return { ok: false, raw: String(o.stdout).slice(0, 300) + String(o.stderr).slice(0, 300) }; } };
  const sv = path.join(tmp, 'a1.save.json'); try { fs.unlinkSync(sv); } catch (e) { }
  const c0 = runCli([{ command: 'newSeason', args: { team: 'G' } }], sv); const b0 = fs.readFileSync(sv, 'utf8'); const j0 = JSON.parse(b0).state.npb;
  const c1 = runCli([{ command: 'setPhysicsMode', args: { mode: 'physics-v1' } }], sv); const b1 = fs.readFileSync(sv, 'utf8'); const j1 = JSON.parse(b1).state.npb;
  T('P7-A1-1', 'コマンドラインで setPhysicsMode だけを実行すると、セーブに bpMode・bpModeVer が入る（前の版はセーブされなかった：BP7-54）', !!(c0.ok && c1.ok && j1.bpMode === 'physics-v1' && j1.bpModeVer === 'bp-1.1' && j0.bpMode !== 'physics-v1'), { before: { bpMode: j0.bpMode || null }, after: { bpMode: j1.bpMode, bpModeVer: j1.bpModeVer }, saved: b0 !== b1 });
  const reads = ['getState', 'getPhysicsStatus', 'getPhysicsSummary', 'getPhysicsCoverage', 'getFieldingPhysics', 'getContactLog'];
  const c2 = runCli(reads.map(c => ({ command: c, args: {} })), sv); const b2 = fs.readFileSync(sv, 'utf8');
  T('P7-A1-2', `読むだけの命令（${reads.join('・')}）だけを実行しても、セーブが変わらない（同じバイト列）`, !!(c2.ok && b2 === b1), { ok: c2.ok, same: b2 === b1, bad: (c2.results || []).filter(r => !r.ok).map(r => r.command + ':' + (r.error && r.error.code)) });
  const lst = JSON.parse(cp.spawnSync(process.execPath, [cli, 'commands'], { encoding: 'utf8' }).stdout).commands;
  const Hc = new DN({ seed: 1, quiet: true }); const notAcc = []; for (const c of lst) { const r = await Hc.run({ command: c, args: {} }); if (r.error && r.error.code === 'BAD_COMMAND') notAcc.push(c); }
  const notListed = COMMANDS.filter(c => !lst.includes(c));
  T('P7-A1-3', 'commands の一覧の命令が、本体ですべて受けつけられる（BAD_COMMAND にならない）。本体の命令がすべて一覧にある', notAcc.length === 0 && notListed.length === 0 && lst.length === COMMANDS.length, { n: lst.length, notAccepted: notAcc, notListed, writeCmds: [...WRITE_CMDS] });
  try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (e) { }
  fs.writeFileSync(path.join(outDir, 'p7_a2.json'), JSON.stringify({ R, pass: R.filter(x => x.st === 'PASS').length, fail: R.filter(x => x.st === 'FAIL').length }, null, 1));
  console.log('SUMMARY', JSON.stringify({ pass: R.filter(x => x.st === 'PASS').length, fail: R.filter(x => x.st === 'FAIL').length }));
  process.exit(0);
})().catch(e => { console.log('ERR', e && e.stack || e); process.exit(1); });
