// AI DIRECT COMMAND 区切り6：分析（直近の試合・球種別とコース別・全球団の一球の検索）の試験。
// 記録がゲームの数（シーズンの成績・O38 の球種別・投球数）と合うか、記録しても試合が変わらないか、読むだけか、取り消した試合を使わないかを確かめる。
// node off_adana.js <headlessDir（O50〜）> <headlessDirBefore（O49）> <aprilSave.json> <workDir> <out.json> [days]
const fs = require('fs'), path = require('path'), crypto = require('crypto'), cp = require('child_process'), zlib = require('zlib');
const [hdir, hprev, apr, wdir, outF, daysArg] = process.argv.slice(2), HD = path.resolve(hdir), CLI = path.join(HD, 'ai-manager.mjs'), DAYS = Number(daysArg || 8);
fs.rmSync(wdir, { recursive: true, force: true }); fs.mkdirSync(wdir, { recursive: true });
const R = {}; const rec = (id, ok, ev) => { R[id] = { status: ok === null ? 'INFO' : ok ? 'PASS' : 'FAIL', evidence: ev }; fs.writeSync(1, `${id} ${ok === null ? 'INFO' : ok ? 'PASS' : 'FAIL'} ${JSON.stringify(ev).slice(0, 1500)}\n`); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
const run = args => { const r = cp.spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8', maxBuffer: 1 << 28 }); try { return JSON.parse(r.stdout); } catch (e) { return { ok: false, parseError: String(e), stderr: String(r.stderr).slice(-600) }; } };
const sha = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 16);
const num = (v, d = 0) => { const x = Number(v); return Number.isFinite(x) ? x : d; };
const load = (hd, file, logDir, logs = true) => { const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js'); const H = new DotHeadless({ seed: 7, quiet: true, logDir: logDir || null, logs }); H.loadSave(file); return H; };
const stateHash = H => { const S = H._N().S; return sha(JSON.stringify([S.st, S.bs, S.ps, (S.log || []).map(e => [e.r, e.s, e.ls, e.w, e.l]), S.tm && S.tm.pen, S.apa, H._rngState(), Object.values(H._N().L.players).map(p => [p.id, p.team, p.con, p.pow, p.ctl])])); };
const cpf = (from, to) => { fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(from, to); return to; };
const B_I = { G: 0, PA: 1, AB: 2, H: 3, D: 4, T: 5, HR: 6, RBI: 7, R: 8, BB: 9, K: 10, SB: 11, CS: 12, SF: 13, DP: 14, HBP: 15 };
const P_I = { G: 0, GS: 1, W: 2, L: 3, SV: 4, HLD: 5, OUT: 6, H: 7, HR: 8, BB: 9, K: 10, R: 11, ER: 12 };
const readSave = f => JSON.parse(fs.readFileSync(f, 'utf8')).state.npb;
const pdbFiles = dir => { const d = path.join(dir, 'pdb'); return fs.existsSync(d) ? fs.readdirSync(d).filter(f => f.endsWith('.json.gz')).map(f => JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(d, f))))) : []; };
(async () => {
  // ---- 1. 記録しても試合は変わらない（O49 と O50・記録あり／なし） ----
  { const D = 4, fxOf = H => { try { return typeof H.ev('fxInfo') === 'function'; } catch (e) { return false; } }; let a = load(hprev, apr, path.join(wdir, 'ns49')), mode = 'O49'; const b = load(hdir, apr, path.join(wdir, 'ns50')), c = load(hdir, apr, null, false);
    if (!fxOf(a) && fxOf(b)) { a = load(hdir, apr, null, false); a.ev('pdbGame = undefined'); a.ev('HL_PDB = false'); mode = '同じエンジンで記録の口を外したもの（O51 から演出の乱数を分けたので、O51 より前のエンジンとは試合が同じにならない）'; }
    for (let i = 0; i < D; i++) { a._day(); b._day(); c._day(); }
    const ha = stateHash(a), hb = stateHash(b), hc = stateHash(c), nb = pdbFiles(path.join(wdir, 'ns50')).length, nc = Object.keys(((c._N().pdbIx || {}).y || {})).length;
    rec('ANA-NOSET', ha === hb && hb === hc && nb > 0 && nc === 0, { note: '記録はヘッドレスで公式戦の試合が終わったときに書くだけ。O49 と O50（記録あり）と O50（ログを残さない設定＝記録なし）で、4日進めた試合・成績・O38 の記録・乱数・選手の能力がまったく同じ', compared: mode, before: ha, rec: hb, off: hc, recordedGames: nb, indexWhenOff: nc }); }
  // ---- 2. 本物のコマンドラインで進める（分割と一括を比べる） ----
  const A = cpf(apr, path.join(wdir, 'a', 'cur.json')), B = cpf(apr, path.join(wdir, 'b', 'cur.json'));
  const N0 = readSave(A); const adv1 = run(['advance', '--save', A, '--days', String(DAYS), '--report', 'none']);
  const h1 = Math.floor(DAYS / 2); const adv2 = run(['advance', '--save', B, '--days', String(h1), '--report', 'none']); const adv3 = run(['advance', '--save', B, '--days', String(DAYS - h1), '--report', 'none']);
  const N1 = readSave(A), NB = readSave(B), y = String(N1.S.y), IA = (N1.pdbIx || {}).y[y] || {}, IB = (NB.pdbIx || {}).y[y] || {};
  const filesA = pdbFiles(A + '.logs'), filesB = pdbFiles(B + '.logs'), fpA = Object.fromEntries(filesA.map(f => [f.key, f.fp])), fpB = Object.fromEntries(filesB.map(f => [f.key, f.fp]));
  rec('ANA-SPLIT', adv1.ok && adv2.ok && adv3.ok && JSON.stringify(IA) === JSON.stringify(IB) && Object.keys(IA).length > 0 && Object.keys(IA).every(k => fpA[k] === IA[k][0] && fpB[k] === IA[k][0]), { note: `canonical で${DAYS}日を1回で進めたのと、${h1}日＋${DAYS - h1}日に分けたのとで、記録の一覧と全試合の記録（指紋）がまったく同じ`, games: Object.keys(IA).length, sameIndex: JSON.stringify(IA) === JSON.stringify(IB) });
  // ---- 3. 全球団の全試合が記録され、1球の数・打席の数がゲームの数と合う ----
  { let played = 0; for (const [t, r] of Object.entries(N1.S.st)) played += (num(r[0]) + num(r[1]) + num(r[2])) - (num(N0.S.st[t][0]) + num(N0.S.st[t][1]) + num(N0.S.st[t][2])); played = played / 2;
    const teams = new Set(); let npOk = 0, paOk = 0, linkOk = 0; const bad = [];
    for (const f of filesA) { teams.add(f.home); teams.add(f.away); const np = Object.values(f.pit).reduce((a, r) => a + num(r[10]), 0), pa = Object.values(f.bat).reduce((a, r) => a + num(r[1]), 0), linked = f.a.filter(x => x[19] >= 0 || x[14] == null).length;
      if (np === f.p.length) npOk++; else bad.push({ key: f.key, np, pitches: f.p.length }); if (pa === f.a.length) paOk++; else bad.push({ key: f.key, pa, paRows: f.a.length }); if (linked === f.a.length) linkOk++; }
    rec('ANA-COVER', filesA.length === played && teams.size === 12 && npOk === filesA.length && paOk === filesA.length && linkOk === filesA.length, { note: '進めた期間の公式戦は全球団の全試合が記録された。試合ごとに、記録した1球の数＝その試合の投手全員の投球数（ゲームの数）、打席の数＝打者全員の打席の数。打席はその打席の最後の1球とつながる', gamesPlayed: played, gamesRecorded: filesA.length, teams: teams.size, pitchCountMatch: npOk, paCountMatch: paOk, linked: linkOk, bad: bad.slice(0, 5) }); }
  // ---- 4. 試合の個人成績の合計＝シーズンの成績の増えた分（打者・投手） ----
  { const ids = Object.keys(N1.S.bs).filter(id => N1.S.bs[id] && num(N1.S.bs[id][B_I.PA]) > num((N0.S.bs[id] || [])[B_I.PA])); const bk = ['PA', 'AB', 'H', 'D', 'T', 'HR', 'RBI', 'R', 'BB', 'K', 'SB', 'HBP', 'SF']; const bf = { PA: 1, AB: 2, H: 3, K: 4, HR: 5, RBI: 6, DP: 7, BB: 8, CS: 9, SB: 10, R: 11, D: 12, T: 13, HBP: 14, SF: 16 };
    const sumB = {}; for (const f of filesA) for (const [id, r] of Object.entries(f.bat)) { const s = sumB[id] || (sumB[id] = {}); for (const k of bk) s[k] = num(s[k]) + num(r[bf[k]]); }
    let okB = 0; const badB = []; for (const id of ids) { const d = Object.fromEntries(bk.map(k => [k, num(N1.S.bs[id][B_I[k]]) - num((N0.S.bs[id] || [])[B_I[k]])])); const s = sumB[id] || {}; if (bk.every(k => num(s[k]) === d[k])) okB++; else badB.push({ id, d, s }); }
    const pids = Object.keys(N1.S.ps).filter(id => num(N1.S.ps[id][P_I.G]) > num((N0.S.ps[id] || [])[P_I.G])); const pk = ['OUT', 'H', 'HR', 'BB', 'K', 'R', 'ER', 'GS']; const pf = { GS: 1, OUT: 2, H: 3, R: 4, ER: 5, BB: 6, K: 7, HR: 8 };
    const sumP = {}; for (const f of filesA) for (const [id, r] of Object.entries(f.pit)) { const s = sumP[id] || (sumP[id] = {}); for (const k of pk) s[k] = num(s[k]) + num(r[pf[k]]); }
    let okP = 0; const badP = []; for (const id of pids) { const d = Object.fromEntries(pk.map(k => [k, num(N1.S.ps[id][P_I[k]]) - num((N0.S.ps[id] || [])[P_I[k]])])); const s = sumP[id] || {}; if (pk.every(k => num(s[k]) === d[k])) okP++; else badP.push({ id, d, s }); }
    rec('ANA-BOX', ids.length > 100 && okB === ids.length && pids.length > 50 && okP === pids.length, { note: '全球団の打者・投手で、記録した試合の個人成績の合計が、シーズンの成績の増えた分とすべて同じ（打席・打数・安打・二塁打・三塁打・本塁打・打点・得点・四球・三振・盗塁・死球・犠飛／アウト・被安打・被本塁打・四球・三振・失点・自責点・先発）', batters: [okB, ids.length], pitchers: [okP, pids.length], badB: badB.slice(0, 3), badP: badP.slice(0, 3) }); }
  // ---- 5. 球種別の被打撃：記録から数えたもの＝ゲームの O38 の球種別の増えた分（全投手） ----
  { const paVec = require(path.join(HD, 'pdb.js')).paVec; const sum = {}; for (const f of filesA) for (const a of f.a) { if (a[14] == null) continue; const s = (sum[a[1]] || (sum[a[1]] = {})); const v = paVec(a[9], a[10]).slice(0, 9); const t = s[a[14]] || (s[a[14]] = new Array(9).fill(0)); v.forEach((x, i) => t[i] += x); }
    const P0 = (N0.S.apa || {}).p || {}, P1 = (N1.S.apa || {}).p || {}; let ok = 0, n = 0; const bad = [];
    for (const [pid, a1] of Object.entries(P1)) { const a0 = (P0[pid] || {}).pt || {}; for (const [t, v1] of Object.entries(a1.pt || {})) { const v0 = a0[t] || [], d = v1.map((x, i) => num(x) - num(v0[i])); if (d.every(x => x === 0)) continue; n++; const s = ((sum[pid] || {})[t]) || new Array(9).fill(0); if (d.every((x, i) => x === s[i])) ok++; else bad.push({ pid, t, game: d, rec: s }); } }
    rec('ANA-PT', n > 50 && ok === n, { note: '投手の球種別の被打撃（打席の最後の球の球種で分ける［打席・打数・安打・塁打・四球・死球・三振・本塁打・犠飛］）を、記録から数えたものと、ゲームの O38 の記録の増えた分で比べて、全投手・全球種で同じ', pairs: n, same: ok, bad: bad.slice(0, 3) }); }
  // ---- 6. 直近の試合（窓の中身・球団の勝敗） ----
  { const my = N1.mgr.team, pl = Object.values(N1.L.players).filter(p => p.team === my && p.pos !== 'P' && N1.S.bs[p.id] && num(N1.S.bs[p.id][B_I.PA]) - num((N0.S.bs[p.id] || [])[B_I.PA]) > 15)[0];
    const rp = run(['recent', '--save', A, '--player', pl.id, '--games', '3,5,10']), rt = run(['recent', '--save', A, '--team', my, '--games', '5', '--players']);
    const mine = filesA.filter(f => f.bat[pl.id]).sort((a, b) => a.day - b.day || a.round - b.round).reverse(); const s3 = mine.slice(0, 3).reduce((a, f) => [a[0] + f.bat[pl.id][1], a[1] + f.bat[pl.id][2], a[2] + f.bat[pl.id][3], a[3] + f.bat[pl.id][5]], [0, 0, 0, 0]);
    const b = rp.ok && rp.report.player.batting, w3 = b && b.last3, w5 = b && b.last5, w10 = b && b.last10;
    const logs = (N1.S.log || []).slice(-5).map(e => e.s), myGames = filesA.filter(f => f.home === my || f.away === my).sort((a, b) => a.day - b.day || a.round - b.round).slice(-5);
    const tr = rt.ok && rt.report.team.record.last5; const w = myGames.filter(f => (f.home === my ? f.score[0] - f.score[1] : f.score[1] - f.score[0]) > 0).length;
    rec('ANA-RECENT', !!(w3 && w3.PA === s3[0] && w3.AB === s3[1] && w3.H === s3[2] && w3.HR === s3[3] && w5 && w5.PA >= w3.PA && w10 && w10.PA >= w5.PA && tr && tr.W === w && rt.report.players.batters.length >= 9 && rt.report.players.pitchers.length >= 3),
      { note: '選手の直近3試合＝その選手が出た最近の3試合の記録の合計。5・10試合の窓は3試合をふくむ。球団の直近5試合の勝ち数＝記録の試合の勝ち数。球団の選手全員の直近の成績', player: pl.n, last3: w3 && { PA: w3.PA, AB: w3.AB, H: w3.H, HR: w3.HR, from: w3.from, to: w3.to }, fromFiles: s3, last5PA: w5 && w5.PA, last10PA: w10 && w10.PA, team: tr, ownLog: logs, batters: rt.ok ? rt.report.players.batters.length : null, pitchers: rt.ok ? rt.report.players.pitchers.length : null }); }
  // ---- 7. 球種別・コース別（選手） ----
  { const my = N1.mgr.team, sp = Object.values(N1.L.players).filter(p => p.team === my && p.pos === 'P').sort((a, b) => num((N1.S.ps[b.id] || [])[P_I.OUT]) - num((N0.S.ps[b.id] || [])[P_I.OUT]) - (num((N1.S.ps[a.id] || [])[P_I.OUT]) - num((N0.S.ps[a.id] || [])[P_I.OUT])))[0];
    const r = run(['splits', '--save', A, '--player', sp.id, '--by', 'type,course,count,side,zone']); const S = r.ok && r.report;
    const sumT = S ? S.by.type.reduce((a, x) => a + x.PA, 0) : -1, sumC = S ? S.by.course.reduce((a, x) => a + x.PA, 0) : -1, sumZ = S ? S.by.zone.reduce((a, x) => a + x.PA, 0) : -1;
    const withPitch = filesA.reduce((a, f) => a + f.a.filter(x => x[1] === sp.id && x[14] != null).length, 0), all = filesA.reduce((a, f) => a + f.a.filter(x => x[1] === sp.id).length, 0);
    const np = filesA.reduce((a, f) => a + num((f.pit[sp.id] || [])[10]), 0);
    const opsOk = S && S.by.type.every(x => x.AB === 0 || (x.AVG === Math.round(x.H / x.AB * 1000) / 1000));
    rec('ANA-SPLITS', !!(S && S.as === 'pitcher' && S.total.PA === all && sumT === withPitch && sumC === withPitch && sumZ === withPitch && S.pitches.total === np && opsOk && S.by.type.every(x => x.league && x.league.PA >= x.PA)),
      { note: '投手の球種別・コース別・ゾーン別の被打撃の合計＝最後の球の記録がある打席の数、全体＝打席の数。1球の集計の球数＝その投手の投球数（ゲームの数）。被打率＝安打÷打数。リーグ全体の数もつく', pitcher: sp.n, total: S && S.total, byType: S && S.by.type.map(x => [x.name, x.PA, x.AVG, x.OPS]), byCourse: S && S.by.course.slice(0, 4).map(x => [x.name, x.PA, x.AVG]), pitches: S && S.pitches.total, np, paAll: all, paWithPitch: withPitch }); }
  // ---- 8. 1球の検索（全球団） ----
  { const all = filesA.reduce((a, f) => a + f.p.length, 0), hrPA = filesA.reduce((a, f) => a + Object.values(f.bat).reduce((b, r) => b + num(r[5]), 0), 0);
    const q0 = run(['pitches', '--save', A, '--summary-only']), q1 = run(['pitches', '--save', A, '--result', 'hr', '--limit', '1000']), q2 = run(['pitches', '--save', A, '--count', '3-2', '--course', '内角高め', '--limit', '50']);
    const p1 = run(['pitches', '--save', A, '--team', 'G', '--type', 'st', '--limit', '7', '--page', '1']), p2 = run(['pitches', '--save', A, '--team', 'G', '--type', 'st', '--limit', '7', '--page', '2']), p12 = run(['pitches', '--save', A, '--team', 'G', '--type', 'st', '--limit', '14']);
    const sumType = q0.ok ? q0.report.summary.byType.reduce((a, x) => a + x.pitches, 0) : -1;
    const okPage = p1.ok && p2.ok && p12.ok && JSON.stringify([...p1.report.rows, ...p2.report.rows]) === JSON.stringify(p12.report.rows) && p1.report.rows.every(r => r.pitcher.team === 'G' && r.pitch.type === 'st');
    const ok2 = q2.ok && q2.report.rows.every(r => r.count === '3-2' && r.pitch.course === '高め内角');
    const ok1 = q1.ok && q1.report.matched === hrPA && q1.report.rows.every(r => r.paResult === 'HR' && r.result === 'inplay');
    rec('ANA-SEARCH', q0.ok && q0.report.matched === all && sumType === all && ok1 && ok2 && okPage, { note: '全球団の1球の検索：条件なし＝記録した全部の球、球種ごとの合計も同じ。本塁打の球の数＝試合の記録の本塁打の数（全球団）。カウント3-2・高め内角（「内角高め」も受け付ける）の条件が守られる。ページを分けても続きが同じ', all, matched0: q0.ok && q0.report.matched, hr: [q1.ok && q1.report.matched, hrPA], fullCountHighIn: q2.ok && q2.report.matched, sample: q1.ok && q1.report.rows.slice(0, 2).map(r => `${r.date} ${r.pitcher.name}→${r.batter.name} ${r.pitch.typeName} ${r.pitch.course} ${r.count}`) }); }
  // ---- 9. 読むだけ（セーブ・revision が変わらない） ----
  { const s0 = sha(fs.readFileSync(A)), m0 = JSON.parse(fs.readFileSync(A + '.manifest.json')).revision; const x = [run(['recent', '--save', A, '--team', 'G', '--players']), run(['splits', '--save', A, '--team', 'T', '--as', 'pitcher']), run(['pitches', '--save', A, '--batter', 'p79', '--limit', '3'])];
    const s1 = sha(fs.readFileSync(A)), m1 = JSON.parse(fs.readFileSync(A + '.manifest.json')).revision;
    rec('ANA-RO', x.every(r => r.ok && r.readOnly === true) && s0 === s1 && m0 === m1, { note: '分析のコマンドは読むだけ（セーブの中身と revision が変わらない）', save: [s0, s1], revision: [m0, m1], readOnly: x.map(r => r.readOnly) }); }
  // ---- 10. 取り消した試合・合わない記録は使わない ----
  { const C = cpf(A, path.join(wdir, 'c', 'cur.json')); fs.cpSync(A + '.logs', C + '.logs', { recursive: true }); const keep = fs.readFileSync(C);
    const adv = run(['advance', '--save', C, '--days', '2', '--report', 'none']); const nMore = pdbFiles(C + '.logs').length; fs.writeFileSync(C, keep); fs.rmSync(C + '.manifest.json', { force: true });
    const r1 = run(['pitches', '--save', C, '--summary-only']);
    // 記録を1つ書きかえる（指紋が合わなくなる）
    const d = path.join(C + '.logs', 'pdb'), f0 = fs.readdirSync(d).sort()[0], o = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(d, f0)))); o.p = o.p.slice(1); fs.writeFileSync(path.join(d, f0), zlib.gzipSync(JSON.stringify(o)));
    const r2 = run(['pitches', '--save', C, '--summary-only']); const all = filesA.reduce((a, f) => a + f.p.length, 0);
    rec('ANA-STALE', adv.ok && nMore > filesA.length && r1.ok && r1.report.matched === all && r1.report.coverage.gamesRecorded === filesA.length && r2.ok && r2.report.coverage.filesNotMatching === 1 && r2.report.matched === all - (o.p.length + 1) && r2.warnings.some(w => /指紋/.test(w)),
      { note: 'セーブを前の状態に戻すと（取り消したコマンドと同じ）、そのあとの試合の記録のファイルが残っていても使わない（セーブの一覧にない）。記録のファイルを書きかえると、指紋が合わないのでその試合は使わず、警告を出す', filesOnDisk: nMore, gamesUsed: r1.ok && r1.report.coverage.gamesRecorded, matched: [r1.ok && r1.report.matched, all], tampered: r2.ok && r2.report.coverage.filesNotMatching, warning: r2.ok && r2.warnings }); }
  // ---- 11. 間違った指定 ----
  { const e = [run(['pitches', '--save', A, '--team', 'XX']), run(['pitches', '--save', A, '--count', '4-1']), run(['pitches', '--save', A, '--runners', '9']), run(['splits', '--save', A, '--player', 'p79', '--as', 'catcher']), run(['recent', '--save', A, '--player', 'だれもいない名前'])];
    rec('ANA-ERR', e.every(r => r.ok === false) && e.slice(0, 4).every(r => r.error.code === 'BAD_ARGS') && e[4].error.code === 'NO_PLAYER', { note: 'ない球団・ありえないカウント・走者の指定・--as・いない選手は理由つきで断る', codes: e.map(r => r.error && r.error.code), messages: e.map(r => r.error && r.error.message) }); }
  process.exit(0);
})().catch(e => { fs.writeSync(1, 'ERROR ' + (e && e.stack || e) + '\n'); process.exit(1); });
