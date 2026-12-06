// AI専用ヘッドレスモードの試験（ブラウザなし・Node.js だけ）
// node off_headless.js <headlessDir> <workDir> <out.json>
const fs = require('fs'), path = require('path'), crypto = require('crypto'), cp = require('child_process');
const [hdir, wdir, outF] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js');
fs.rmSync(wdir, { recursive: true, force: true }); fs.mkdirSync(wdir, { recursive: true });
const R = [], INFO = []; const T = (id, name, ok, detail) => { R.push({ id, name, ok: !!ok, detail }); console.log((ok ? 'PASS ' : 'FAIL ') + id + ' ' + name + ' ' + JSON.stringify(detail).slice(0, 300)); };
const hash = s => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16);
const res = H => { const N = H._N(), S = N.S; return hash(JSON.stringify([S && S.st, S && S.bs, S && S.ps, ((S && S.log) || []).map(e => [e.r, e.k, e.s, e.ls, e.w, e.l, e.sv, e.bx && e.bx.p]), N.hrp && N.hrp.y, S && S.apa])); };
/* O52〜：くらべるのはセーブの中身（セーブに書くときにまとめる記録〈SNS の重複よけ〉をそろえた形）。メモリのままの状態のくらべ（rawDiff）も記録する */
const whole = H => hash(typeof H.saveText === 'function' ? JSON.stringify(JSON.parse(H.saveText()).state) : JSON.stringify(H.G.state));
const rawOf = H => JSON.parse(JSON.stringify(H.G.state)); const rdiff = (a, b, p, out) => { if (out.length > 6) return out; if (JSON.stringify(a) === JSON.stringify(b)) return out; if (a && b && typeof a === 'object' && typeof b === 'object') { for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) rdiff(a[k], b[k], p + '.' + k, out); } else out.push(p); return out; };
const SEED = 11, LINEUP = ['p75', 'p74', 'p76', 'p77', 'p78', 'p79', 'p80', 'p81', 'p72'];
(async () => {
  const t0 = process.hrtime.bigint(); const el = () => Number((process.hrtime.bigint() - t0) / 1000000n);
  // ---- 1. 起動・新しいシーズン（1995年阪神・ラッキーゾーンあり・130試合） ----
  const H = new DotHeadless({ seed: SEED, logDir: path.join(wdir, 'a.logs') });
  const bad = await H.run({ command: 'nope' });
  T('HL-01', '起動（エンジンの読み込み・知らない命令はエラー）', H.bootMs > 0 && H.engineMeta && H.engineMeta.sha256 && bad.ok === false && bad.error.code === 'BAD_COMMAND', { bootMs: H.bootMs, engine: H.engineMeta && H.engineMeta.source, bad: bad.error });
  const ns = await H.run({ command: 'newSeason', args: { team: 'T', year: 1995, luckyZone: true, games: 130 } });
  const N0 = H._N(), C0 = H.ev('npbCfg')(N0);
  const ros = await H.run({ command: 'getRoster', args: { team: 'T' } });
  T('HL-02', '1995年阪神・ラッキーゾーンあり・130試合で始まる', ns.ok && H.G.state.special && H.G.state.special.T === 1995 && C0.lucky === 'on' && C0.games === 130 && ros.ok && ros.batters.length >= 9, { team: ns.team, special: H.G.state.special, lucky: C0.lucky, games: C0.games, batters: ros.batters && ros.batters.length, warnings: ns.warnings });
  // ---- 2. 固定打順 → 実際の試合の打順 ----
  const rev = LINEUP.slice().reverse();
  const sl = await H.run({ command: 'setLineup', args: { team: 'T', lineup: rev } });
  const fixedIds = (sl.dh && sl.dh.map(o => o.id)) || rev, dhPlayer = (sl.dh || []).find(o => o.pos === 'DH'), isP = id => { const p = H._N().L.players[id]; return p && p.pos === 'P'; };
  /* O53 修正14〜：固定した打順の選手は、けがで出られないとき以外は、その順番で出る（けがの選手は控えと入れかわる。以前は乱数の並びでたまたまけががなかった） */
  const injured = id => { const p = H._N().L.players[id]; return !!(p && Number(p.inj) > 0); };
  const chk = gs => gs.map(g => { const lu = (g.lineup || []).map(x => x.id), bat = lu.filter(id => !isP(id)), dh = bat.length === 9, exp = dh ? fixedIds : fixedIds.filter(id => !dhPlayer || id !== dhPlayer.id), present = bat.filter(id => exp.includes(id)), missing = exp.filter(id => !bat.includes(id)); return { round: g.round, dh, used: lu, injuredOut: missing, ok: lu.length === 9 && JSON.stringify(present) === JSON.stringify(exp.filter(id => present.includes(id))) && missing.every(injured) && (JSON.stringify(bat) === JSON.stringify(exp) || missing.length > 0) }; });
  const g1 = await H.run({ command: 'advanceGames', args: { n: 1 } }); const c1 = chk(g1.games || []);
  T('HL-03', '固定した打順が、実際の試合でその順番に使われる（その日の全部の試合）', sl.ok && g1.ok && c1.length >= 1 && c1.every(x => x.ok), { set: rev, dhPlayer: dhPlayer && dhPlayer.id, games: c1, warnings: sl.warnings });
  const g2 = await H.run({ command: 'advanceGames', args: { n: 2 } }); const c2 = chk(g2.games || []);
  T('HL-03b', '固定した打順は次の日の試合でも使われる', g2.ok && c2.length >= 1 && c2.every(x => x.ok), { games: c2.map(x => ({ round: x.round, dh: x.dh, ok: x.ok, injuredOut: x.injuredOut })) });
  // ---- 3. 月末で止まる ----
  const m0am = (H._dateOfDay(H.G.state.day) || '').slice(0, 7); const am = await H.run({ command: 'advanceMonth' }); const next = H._dateOfDay(H.G.state.day);
  const lastG = (() => { const N = H._N(), L = (N.S.log || []).filter(e => e && e.k === 'R'), e = L[L.length - 1]; if (!e) return null; const D = H.ev('rdMD')(N.S, e.r); return `${N.S.y}-${String(D.m).padStart(2, '0')}-${String(D.d).padStart(2, '0')}`; })();
  T('HL-04', '月末まで進めて止まる（最後の試合はその月・次に遊ぶ日は翌月。月の最後の日の試合をふくむ）', am.ok && lastG && next && lastG.slice(0, 7) === m0am && next.slice(0, 7) !== m0am && am.nextDate === next && am.daysAdvanced > 0, { from: am.fromDate, to: am.toDate, lastGame: lastG, next, days: am.daysAdvanced, games: am.gamesAdvanced, record: am.record });
  // ---- 4. 10試合 ----
  const a10 = await H.run({ command: 'advanceGames', args: { n: 10 } });
  const nextDay = H.ev('hlDayGames')(H._N(), H.G).length, g0m = H._myGames(H._N());
  const am10 = await H.run({ command: 'advanceGames', args: { n: 10, stop: 'atMost' } }); const nextDay2 = H.ev('hlDayGames')(H._N(), H.G).length;
  T('HL-05', '10試合進める（既定：10試合以上になった日で止まる／atMost：10試合をこえる日の前で止まる。進んだ試合の一覧がつく）', a10.ok && a10.gamesAdvanced >= 10 && a10.gamesAdvanced <= 12 && a10.games.length === a10.gamesAdvanced && am10.ok && am10.gamesAdvanced <= 10 && am10.gamesAdvanced + nextDay2 > 10 && am10.games.length === am10.gamesAdvanced, { atLeast: { games: a10.gamesAdvanced, days: a10.daysAdvanced, to: a10.toDate, warnings: a10.warnings }, atMost: { games: am10.gamesAdvanced, nextDayGames: nextDay2, warnings: am10.warnings } });
  // ---- 5. セーブ → 再開しても、続けて進めたのと同じ結果 ----
  const saveA = path.join(wdir, 'a.json'); const ex = await H.run({ command: 'exportSave', args: { path: saveA } });
  const left = fs.readdirSync(wdir).filter(f => f.endsWith('.tmp'));
  const a5 = await H.run({ command: 'advanceGames', args: { n: 5 } }); const hCont = res(H);
  const H2 = new DotHeadless({ seed: SEED, logDir: path.join(wdir, 'b.logs') }); const ld = await H2.run({ command: 'loadSave', args: { path: saveA } }); const b5 = await H2.run({ command: 'advanceGames', args: { n: 5 } }); const hB = res(H2);
  const H2b = new DotHeadless({ seed: SEED, logDir: path.join(wdir, 'c.logs') }); await H2b.run({ command: 'loadSave', args: { path: saveA } }); await H2b.run({ command: 'advanceGames', args: { n: 5 } }); const hC = res(H2b);
  T('HL-06', 'セーブから再開：同じセーブから同じ命令なら、何度やっても同じ結果（原子的な書きこみ・一時ファイルが残らない）', ex.ok && ld.ok && b5.ok && hB === hC && left.length === 0, { saveBytes: ex.bytes, resumeA: hB, resumeB: hC, tmpLeft: left });
  let hasHm = false; try { hasHm = typeof H.ev('hmInfo') === 'function'; } catch (e) { }
  if (hasHm) T('HL-06m', 'O51〜：セーブを読みこまずに続けた結果と、セーブから再開した結果がまったく同じ（エンジンの中の記憶をセーブに残して戻す）', hCont === hB, { continuous: hCont, resumed: hB });
  else INFO.push({ id: 'HL-06i', name: 'セーブを読みこまずに続けた結果と、セーブから再開した結果は同じにならない（既知の制限）', same: hCont === hB, continuous: hCont, resumed: hB, why: 'ゲームの中の一時的な記憶（試合の計算に使うもの）はセーブに入らないため。ブラウザ版でセーブを読みこみ直した場合も同じ。コマンドラインは毎回セーブから始めるので、命令の区切り方が同じなら結果は同じ' });
  // ---- 6. エラーのときは状態を変えない ----
  const w0 = whole(H), r0 = rawOf(H);
  const e1 = await H.run({ command: 'setLineup', args: { team: 'T', lineup: ['p75', 'p74', 'p76', 'p77', 'p78', 'p79', 'p80', 'p81', 'zzz'] } });
  const e2 = await H.run({ command: 'advanceTo', args: { date: '04-01' } });
  const e3 = await H.run({ command: 'setLineup', args: { team: 'G', lineup: LINEUP } });
  const _d = H._day.bind(H); let cnt = 0; H._day = function () { if (++cnt === 2) throw new Error('試験のためのわざとの失敗'); return _d(); }; /* 1日に最大3節なので、5試合には必ず2日以上かかる：2日目で失敗させる（1日目は進んだあとで失敗＝途中まで進んだ状態を元にもどすかの試験） */
  const e4 = await H.run({ command: 'advanceGames', args: { n: 5 } }); H._day = _d; const w1 = whole(H), rawDiff = rdiff(r0, rawOf(H), 'state', []);
  const after = await H.run({ command: 'advanceGames', args: { n: 1 } });
  T('HL-07', 'エラーのときは状態を変えない（試合を進める途中で失敗しても元にもどす）', !e1.ok && e1.error.code === 'NO_PLAYER' && !e2.ok && e2.error.code === 'PAST_DATE' && !e3.ok && e3.error.code === 'NOT_MY_TEAM' && !e4.ok && e4.stateUnchanged === true && w0 === w1 && after.ok, { errors: [e1, e2, e3, e4].map(e => (e && e.error && e.error.code) || (e && e.ok ? 'OK(エラーにならなかった)' : null)), rolledBack: e4.stateUnchanged, same: w0 === w1, failedAtDay: cnt, rawDiff });
  // ---- 7. 同じ requestId は二回実行しない（セーブのあとも） ----
  const gA = H._myGames(H._N()); const r1 = await H.run({ command: 'advanceGames', requestId: 'req-001', args: { n: 1 } }); const gB = H._myGames(H._N()); const r2 = await H.run({ command: 'advanceGames', requestId: 'req-001', args: { n: 1 } }); const gC = H._myGames(H._N());
  const saveD = path.join(wdir, 'd.json'); await H.run({ command: 'exportSave', args: { path: saveD } });
  const H3 = new DotHeadless({ seed: SEED }); await H3.run({ command: 'loadSave', args: { path: saveD } }); const r3 = await H3.run({ command: 'advanceGames', requestId: 'req-001', args: { n: 1 } });
  T('HL-08', '同じ requestId の二回目は実行しない（セーブして読みなおしても）', r1.ok && gB > gA && !r2.ok && r2.error.code === 'DUPLICATE' && gC === gB && !r3.ok && r3.error.code === 'DUPLICATE', { games: [gA, gB, gC], second: r2.error, afterLoad: r3.error });
  // ---- 8. 監督の判断：次の試合の先発を指定 → その投手が先発する ----
  const ud = await H.run({ command: 'advanceUntilDecision' }); const D = ud.decision;
  const prob = D && D.probableStarter && D.probableStarter.id, rotIds = D ? D.rotation.filter(p => !p.injuredDays).map(p => p.id) : [];
  const want = D ? D.games.map((g, i) => rotIds.filter(id => id !== prob)[i] || null) : [];
  const ad = await H.run({ command: 'applyDecision', args: { action: { starters: want } } });
  const got = (ad.games || []).map(g => g.starter), log = ad.starterLog || [];
  const okSeq = got.length >= 1 && got.every((id, i) => { const w = want[i]; if (!w) return true; const L = log[i]; return id === w || (L && L.want === w && !L.used); });
  T('HL-09', '采配：その日の試合ごとに先発を指定すると、行われた順にその投手が先発する（けがで使えないときは理由を返す）', ud.ok && D && D.games.length >= 1 && ad.ok && okSeq, { gamesInDay: D && D.gamesInDay, probable: prob, want, started: got, rounds: (ad.games || []).map(g => g.round), starterLog: log, warnings: ad.warnings, applied: ad.applied });
  // ---- 9. 成績 ----
  const ts = await H.run({ command: 'getTeamStats', args: {} }); const ps = await H.run({ command: 'getPlayerStats', args: { team: 'T' } }); const st = await H.run({ command: 'getState' });
  const myT = ts.ok && (ts.teams || []).find(t => t.team === 'T'); const stT = st.ok && [...(st.standings.C || []), ...(st.standings.P || [])].find(r => r.team === 'T');
  const bat = ps.ok && (ps.players || []).find(b => b.type === 'bat' && b.AB > 20); const avgOk = bat && Math.abs(bat.AVG - bat.H / bat.AB) < 0.0011;
  T('HL-10', '成績（球団の勝敗が順位表と同じ・打率＝安打÷打数）', ts.ok && ps.ok && myT && stT && myT.wins === stT.w && myT.losses === stT.l && avgOk, { team: myT && { w: myT.wins, l: myT.losses }, standings: stT && { w: stT.w, l: stT.l }, sampleBatter: bat && { name: bat.name, AB: bat.AB, H: bat.H, AVG: bat.AVG, OPS: bat.OPS }, pitchers: (ps.players || []).filter(x => x.type === 'pit').length });
  // ---- 10. ハイライト・配球ログ・選手一覧 ----
  const hl = await H.run({ command: 'getGameHighlights', args: {} });
  const lastR = (H._N().S.log || []).filter(e => e.k === 'R').slice(-1)[0], arc = (H._N().ai1035Arc && H._N().ai1035Arc.g) || [], gid = arc.length ? arc[arc.length - 1].k : null;
  const pl = await H.run({ command: 'getPitchLog', args: { gameId: gid } });
  const pitches = pl.ok && (pl.rows || []); const p0 = pitches && pitches[0];
  T('HL-11', 'ハイライトと、1球ずつの配球ログ（捕手の要求・投手の提案・合意・理由）', hl.ok && Array.isArray(hl.items || hl.highlights) && pl.ok && pitches.length > 50 && p0 && p0.request && p0.agreed && (p0.reasons || []).length > 0, { highlights: (hl.items || hl.highlights || []).length, kinds: [...new Set((hl.items || hl.highlights || []).map(x => x.type || x.kind))].slice(0, 8), gameId: gid, pitches: pitches && pitches.length, firstPitch: p0 && { request: p0.request, proposal: p0.proposal, agreed: p0.agreed, reasons: (p0.reasons || []).length, decidedBy: p0.decidedBy }, err: pl.error });
  // ---- 11. ログあり・なしで結果が同じ ----
  const HL1 = new DotHeadless({ seed: SEED, logDir: path.join(wdir, 'on.logs') }), HL0 = new DotHeadless({ seed: SEED, logs: false, logDir: path.join(wdir, 'off.logs') });
  await HL1.run({ command: 'loadSave', args: { path: saveA } }); await HL0.run({ command: 'loadSave', args: { path: saveA } });
  await HL1.run({ command: 'advanceGames', args: { n: 6 } }); await HL0.run({ command: 'advanceGames', args: { n: 6 } });
  const onFiles = fs.existsSync(path.join(wdir, 'on.logs')) ? fs.readdirSync(path.join(wdir, 'on.logs')).length : 0, offFiles = fs.existsSync(path.join(wdir, 'off.logs')) ? fs.readdirSync(path.join(wdir, 'off.logs')).length : 0;
  T('HL-12', '詳細ログを残す・残さないで、試合の結果は変わらない', res(HL1) === res(HL0) && onFiles > 0 && offFiles === 0, { on: res(HL1), off: res(HL0), logFilesOn: onFiles, logFilesOff: offFiles });
  // ---- 12. ラッキーゾーンあり・なし ----
  const lzCount = X => { let n = 0, all = 0; for (const y of Object.values((X._N().hrp && X._N().hrp.y) || {})) for (const r of y.r || []) { all++; if (r[23] && r[23].in === 'lz') n++; } return [n, all]; };
  const LZ1 = new DotHeadless({ seed: SEED }), LZ0 = new DotHeadless({ seed: SEED });
  await LZ1.run({ command: 'newSeason', args: { team: 'T', year: 1995, luckyZone: true, games: 130 } }); await LZ0.run({ command: 'newSeason', args: { team: 'T', year: 1995, luckyZone: false, games: 130 } });
  await LZ1.run({ command: 'advanceGames', args: { n: 30 } }); await LZ0.run({ command: 'advanceGames', args: { n: 30 } });
  const z1 = lzCount(LZ1), z0 = lzCount(LZ0);
  T('HL-13', 'ラッキーゾーンあり：ラッキーゾーンに入った本塁打がある／なし：一本もない', z1[0] > 0 && z0[0] === 0, { on: { lz: z1[0], hrRecords: z1[1] }, off: { lz: z0[0], hrRecords: z0[1] } });
  // ---- 13. シーズンの終わり・ポストシーズン・表彰は一回だけ ----
  const fs1 = await H.run({ command: 'finishSeason' }); const fp = await H.run({ command: 'finishPostseason' });
  const nH0 = (H._N().H || []).length; const aw1 = await H.run({ command: 'runAwards' }); const nH1 = (H._N().H || []).length; const aw2 = await H.run({ command: 'runAwards' }); const nH2 = (H._N().H || []).length; const ga = await H.run({ command: 'getAwards', args: { year: fs1.year } });
  const yearCnt = (H._N().H || []).filter(a => a && a.y === fs1.year).length;
  T('HL-14', 'シーズン終了→ポストシーズン→表彰。表彰を二回呼んでも一回だけ', fs1.ok && fp.ok && aw1.ok && aw2.ok && aw2.alreadyDone === true && nH1 === nH2 && yearCnt === 1, { season: fs1.record, games: fs1.gamesPlayed, phase: fp.phase, awardsDone: fp.awardsDone, runAwards1: aw1.status, runAwards2: { status: aw2.status, alreadyDone: aw2.alreadyDone }, H: [nH0, nH1, nH2], sameYear: yearCnt, ms: [fs1.ms, fp.ms] });
  // ---- 14. コマンドライン：1つのコマンドで「1995年阪神・ラッキーゾーンあり・固定打順・月末まで」→ 結果と更新したセーブ ----
  const cliDir = path.join(wdir, 'cli'); fs.mkdirSync(cliDir, { recursive: true }); const save = path.join(cliDir, 'kurose1995.json');
  const cmd = { save, seed: 7, commands: [{ command: 'newSeason', requestId: 'c-1', args: { team: 'T', year: 1995, luckyZone: true } }, { command: 'setLineup', requestId: 'c-2', args: { team: 'T', lineup: LINEUP } }, { command: 'advanceMonth', requestId: 'c-3' }] };
  fs.writeFileSync(path.join(cliDir, 'cmd1.json'), JSON.stringify(cmd));
  const run = f => { const t = process.hrtime.bigint(); const r = cp.spawnSync(process.execPath, [path.resolve(hdir, 'headless-cli.mjs'), 'run', '--input', f, '--out', f.replace(/\.json$/, '.out.json')], { encoding: 'utf8', maxBuffer: 1 << 28 }); return { code: r.status, ms: Number((process.hrtime.bigint() - t) / 1000000n), out: (() => { try { return JSON.parse(fs.readFileSync(f.replace(/\.json$/, '.out.json'), 'utf8')); } catch (e) { return { parseError: String(e), stderr: String(r.stderr).slice(0, 400) }; } })() }; };
  const c1r = run(path.join(cliDir, 'cmd1.json')); const sv1 = fs.existsSync(save) ? fs.statSync(save).size : 0; const h1 = sv1 ? hash(fs.readFileSync(save)) : null;
  const last1 = c1r.out.results && c1r.out.results[c1r.out.results.length - 1];
  fs.writeFileSync(path.join(cliDir, 'cmd2.json'), JSON.stringify({ save, commands: [{ command: 'advanceGames', requestId: 'c-4', args: { n: 3 } }, { command: 'getState' }] }));
  const c2r = run(path.join(cliDir, 'cmd2.json')); const h2 = hash(fs.readFileSync(save));
  fs.writeFileSync(path.join(cliDir, 'cmd3.json'), JSON.stringify({ save, command: 'advanceGames', requestId: 'c-4', args: { n: 3 } }));
  const c3r = run(path.join(cliDir, 'cmd3.json')); const h3 = hash(fs.readFileSync(save));
  T('HL-15', 'コマンドライン：1つのコマンドで1995年阪神・ラッキーゾーンあり・固定打順・月末まで進め、結果と更新したセーブを返す', c1r.code === 0 && c1r.out.ok && sv1 > 0 && last1 && last1.gamesPlayed > 0 && c2r.code === 0 && c2r.out.ok && h2 !== h1 && c3r.code === 1 && c3r.out.error && c3r.out.error.code === 'DUPLICATE' && h3 === h2,
    { run1: { ok: c1r.out.ok, ms: c1r.ms, to: last1 && last1.toDate, games: last1 && last1.gamesPlayed, record: last1 && last1.record, saveBytes: sv1 }, run2: { ok: c2r.out.ok, ms: c2r.ms }, run3Duplicate: c3r.out.error, saveUnchangedAfterDuplicate: h3 === h2 });
  // ---- まとめ ----
  const out = { ok: R.every(r => r.ok), pass: R.filter(r => r.ok).length, total: R.length, ms: el(), engineErrors: [...new Set(H.errors)].slice(0, 8), results: R, info: INFO }; console.log('INFO', JSON.stringify(INFO));
  fs.writeFileSync(outF, JSON.stringify(out, null, 1)); console.log(`${out.pass}/${out.total} PASS  ${Math.round(out.ms / 1000)}s`); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
