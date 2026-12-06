// AI DIRECT COMMAND 区切り4：チームの設定が「表示だけでなく、実際の起用に使われる」かの試験。
// node off_adteam.js <headlessDir（O48〜）> <headlessDirBefore（O47）> <aprilSave.json> <workDir> <out.json> [days]
// 1. 設定なしなら、O47 と O48 の試合はまったく同じ。
// 2. 本物のコマンドラインで設定 → ゲームと同じエンジンで20日進め、試合の中の判断（継投・降板）と、試合の記録（ボックススコア・登板の台帳・先発の捕手）で確かめる。
// 3. 代打・守備固めの専門は、同じセーブ・同じ日数で、設定なしの場合と比べる。
const fs = require('fs'), path = require('path'), crypto = require('crypto'), cp = require('child_process');
const [hdir, hprev, apr, wdir, outF, ndA] = process.argv.slice(2), HD = path.resolve(hdir), CLI = path.join(HD, 'ai-manager.mjs'), ND = +(ndA || 20);
fs.rmSync(wdir, { recursive: true, force: true }); fs.mkdirSync(wdir, { recursive: true });
const R = {}; const rec = (id, ok, ev) => { R[id] = { status: ok ? 'PASS' : 'FAIL', evidence: ev }; fs.writeSync(1, `${id} ${ok ? 'PASS' : 'FAIL'} ${JSON.stringify(ev).slice(0, 1500)}\n`); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
const info = (id, ev) => { R[id] = { status: 'INFO', evidence: ev }; fs.writeSync(1, `${id} INFO ${JSON.stringify(ev).slice(0, 1200)}\n`); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
const run = args => { const r = cp.spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8', maxBuffer: 1 << 28 }); try { return JSON.parse(r.stdout); } catch (e) { return { ok: false, parseError: String(e), stderr: String(r.stderr).slice(-600) }; } };
const sha = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 16);
/* ゲームと同じエンジンで進めて、試合の中の判断を記録する（記録は試験のためだけ・ゲームの状態は変えない） */
function play(hd, file, nd, instrument, off) {
  const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js'); const H = new DotHeadless({ seed: 7, quiet: true }); H.loadSave(file);
  if (off) for (const n of off) H.ev(`${n} = undefined`);
  if (instrument) H.ev(`(()=>{ const T = window.__TT = { rel: [], pull: [], ka: [], sub: [], emg: [], cav: [] };
    const r0 = hlRelHook; hlRelHook = function (ctx, F, Bt, inn, lead, ok, P) { const x = r0.apply(this, arguments); try { const C = hlTMine(ctx, F); if (C) { const W = C.win || {}, w = W[String(Math.min(9, inn))], pen = F.T.pen, oks = L => (L || []).filter(z => pen.includes(z) && ok(z));
      const cl = (inn >= 9 && lead >= 1 && lead <= 3 && ok(F.T.cl)) || (inn >= 9 && lead === 0 && F.side === 'H' && ok(F.T.cl)) || (inn === 8 && lead >= 0 && lead <= 3 && ok(F.T.su1)) || (inn >= 9 && lead >= 0 && lead <= 3 && ok(F.T.su1)) || (inn === 7 && lead >= 0 && lead <= 3 && ok(F.T.su2));
      const nb = P(Bt.lineup[Bt.bi]), rest = pen.filter(id => id !== F.T.cl && id !== F.T.su1 && id !== F.T.su2 && ok(id)), same = nb ? rest.filter(id => P(id) && P(id).th === (nb.bt === 'L' ? 'L' : 'R')) : [];
      T.rel.push({ inn, lead, home: F.side === 'H', st: F.pit === F.starter, w: w || null, wOk: !!(w && pen.includes(w) && ok(w)), longOk: oks(C.long), mopOk: oks(C.mop), clSit: !!cl, nbBt: nb ? nb.bt : null, sameN: same.length, x: x === undefined ? null : x, xTh: x ? (P(x) || {}).th : null }); } } catch (e) { } return x; };
    const p0 = hlPullHook; hlPullHook = function (ctx, F, Bt, inn, mid, cur, isSt, L, lead, pull, p) { const x = p0.apply(this, arguments); try { const C = hlTMine(ctx, F); if (C) T.pull.push({ cur, isSt, mid, pc: F.pc, lim: C.lim ? num(C.lim[cur]) : 0, outs: p ? p.outs : null, multi: (C.multi || {})[cur] || null, before: pull, after: x === undefined ? pull : x }); } catch (e) { } return x; };
    hlSubNote = function (kind, ctx, F, cand, ps) { try { const C = hlTMine(ctx, F); if (!C) return; const P = ctx.P, used = F.phSet || new Set(), avail = id => id && F.T.bench.includes(id) && !F.lineup.includes(id) && !used.has(id) && P(id) && !(num(P(id).inj) > 0);
      if (kind === 'ph') { const sp = (C.ph || []).find(id => avail(id) && !(C.noPh || []).includes(id) && P(id).pos !== 'P'); T.sub.push({ kind, cand: cand.id, spec: sp || null }); }
      else { const sps = (C.def || []).filter(id => avail(id) && canPos(P(id), ps) && (ps === 'C' ? P(id).pos === 'C' : P(id).pos !== 'C' || ps === '1B')); T.sub.push({ kind, ps, cand: cand.id, spec: sps.length ? sps : null }); } } catch (e) { } };
    const e0 = tmEmergencyRel; tmEmergencyRel = function (ctx, F, any, lead, inn) { const x = e0.apply(this, arguments); try { if (x && hlTMine(ctx, F)) T.emg.push([tmGameDay(ctx), x]); } catch (e) { } return x; };
    const k0 = kmApply; kmApply = function (ctx, tid, dh, opt, r) { const o = k0.apply(this, arguments); try { if (ctx.N && tid === tmMyTeam(ctx.N) && r && r.pos) { const C = hlTCfg(ctx.N), cc = C && C.catcher || {}, T0 = ctx.L.teams[tid], P = ctx.P, Z = tmLeague(ctx.N), day = TM_CUR ? TM_CUR.day : tmNowDay(ctx.N);
      const okP = id => !!(id && T0.bat.includes(id) && P(id) && !(num(P(id).inj) > 0) && kmOk(ctx.N, T0, id) && !(isObj(Z.restPlan) && Z.restPlan[id] && num(Z.restPlan[id].day) === day)); T.cav.push({ r: num(ctx.sink && ctx.sink.round), g: tmTeamGames(ctx.S, tid), mainOk: okP(cc.main), subOk: okP(cc.sub) }); }
      if (ctx.N && tid === tmMyTeam(ctx.N) && r && r.pos) T.ka.push({ r: num(ctx.sink && ctx.sink.round), g: tmTeamGames(ctx.S, tid), c: Object.keys(r.pos).find(id => r.pos[id] === 'C') || null, lineup: (r.lineup || []).slice(), pos: Object.assign({}, r.pos) }); } catch (e) { } return o; };
  })()`);
  const N0 = H._N(), g0 = (N0.S.log || []).length, d0 = H.ev('tmNowDay')(N0); for (let i = 0; i < nd; i++) H._day();
  const N = H._N(), S = N.S, my = H._myTeam(N), games = (S.log || []).slice(g0).filter(e => e.k === 'R' && (e.o != null)), T = instrument ? H.ev('window.__TT') : null;
  const st = sha(JSON.stringify([S.st, S.bs, S.ps, (S.log || []).map(e => [e.r, e.s, e.ls]), S.tm, H._rngState()]));
  return { H, N, S, my, games, T, st, d0 };
}
(async () => {
  // ---- 1. 設定なしなら O47 と O48 の試合はまったく同じ ----
  const fxOf = H => { try { return typeof H.ev('fxInfo') === 'function'; } catch (e) { return false; } };
  let a = play(hprev, apr, 8, false), b = play(hdir, apr, 8, false), mode = 'O47とO48';
  // O51 から演出の乱数をゲームの乱数から分けたので、O51 より前のエンジンとは試合が同じにならない。そのときは、同じエンジンでつなぎ口の関数を外したものとくらべる
  if (!fxOf(a.H) && fxOf(b.H)) { a = play(hdir, apr, 8, false, ['hlRelHook', 'hlPullHook', 'hlPhNo', 'hlPhRank', 'hlDefRank', 'hlSubNote']); mode = '同じエンジンで、試合の中の判断のつなぎ口（継投・降板・代打・守備固め）を外したもの'; }
  rec('TEAM-NOSET', a.st === b.st, { note: '設定をしていなければ、つなぎ口は何もしないので、8日進めた試合（順位・成績・試合記録・登板の台帳・乱数）がまったく同じ', compared: mode, before: a.st, after: b.st });
  // ---- 2. 本物のコマンドラインで設定 ----
  const A = path.join(wdir, 'a', 'cur.json'); fs.mkdirSync(path.dirname(A), { recursive: true }); fs.copyFileSync(apr, A);
  const bp = run(['bullpen', '--save', A]); const rel = bp.pitchers.filter(p => p.role !== 'SP' && !p.rotation && p.why !== '故障'); const sps = bp.pitchers.filter(p => p.role === 'SP').sort((x, y) => y.seasonStarts - x.seasonStarts);
  if (rel.length < 6) { rec('TEAM-SETUP', false, { note: '救援の投手が足りない', rel: rel.length }); process.exit(0); }
  const [w7, w8, w9, lg, mp, fb] = rel.map(p => p.id), ace = sps[0].id, LIM = 70;
  const ro = run(['roster', '--save', A]); const cs = ro.first.batters.filter(p => p.pos === 'C'); const PA = (() => { const raw = JSON.parse(fs.readFileSync(A, 'utf8')), bs = raw.state.npb.S.bs || {}; return id => (bs[id] || [])[1] || 0; })(); const bench0 = ro.first.batters.filter(p => p.pos !== 'C').sort((x, y) => PA(x.id) - PA(y.id) || x.ovr - y.ovr); /* 控え＝今季の打席の少ない一軍の野手 */
  /* 代打の専門：いちばん下の野手。守備固めの専門：内野手と外野手を1人ずつ（守備固めはどの守備位置でも起きる） */
  let benchAll = bench0.filter(p => PA(p.id) < 40);
  /* 一軍の控えに内野手がいないので、二軍の内野手（守備のいちばんよい選手）を一軍に上げる（控えのいちばん下の外野手と入れかえ） */
  const fIF = ro.farm.batters.filter(p => ['2B', 'SS', '3B'].includes(p.pos) && !p.injuredDays).sort((x, y) => y.ovr - x.ovr)[0], dOF = benchAll.slice().reverse().find(p => p.pos === 'OF');
  let upIF = null; if (fIF && dOF && !benchAll.some(p => ['2B', 'SS', '3B'].includes(p.pos))) { const sw = run(['roster', '--save', A, '--up', fIF.id, '--down', dOF.id]); if (sw.ok) { upIF = fIF; benchAll = benchAll.filter(p => p.id !== dOF.id).concat([fIF]); } }
  const bench = [benchAll[0], ...benchAll.slice(1)], defs = benchAll.slice(1); /* 代打の専門：控えの1人。守備固めの専門：ほかの控え全員（上げた内野手をふくむ） */
  const s1 = run(['bullpen', '--save', A, '--win', `7:${w7},8:${w8},9:${w9}`, '--long', lg, '--mopup', mp, '--limit', `${ace}:${LIM}`, '--streak-all', '2', '--multi', `${fb}:forbid`, '--lr', 'strict']);
  const s2 = run(['bench', '--save', A, '--catcher', cs[0].id, ...(cs[1] ? ['--catcher2', cs[1].id, '--every', '4'] : []), '--ph', bench[0].id, '--defense', defs.map(p => p.id).join(','), '--no-ph', defs.map(p => p.id).join(',')]);
  const bad = run(['bullpen', '--save', A, '--win', `9:${ace}`]); const bl = run(['bullpen', '--save', A]); const bn = run(['bench', '--save', A]);
  rec('TEAM-SETUP', s1.ok && s2.ok && !bad.ok && bad.error.code === 'REJECTED' && bl.roles.win['9'] && bl.roles.win['9'].id === w9 && bl.limits.pitchLimit[ace] === LIM && bn.catcher && bn.catcher.main.id === cs[0].id, { note: '継投の役割・球数制限・連投制限・回またぎ・左右・正捕手・代打と守備固めの専門を1回で確定。先発の投手を勝ちパターンにすると理由つきで拒否', win: [w7, w8, w9], long: lg, mop: mp, limit: [ace, LIM], forbidMulti: fb, catcher: [cs[0] && cs[0].name, cs[1] && cs[1].name], ph: bench[0].name, def: defs.map(p => p.name), rejected: bad.error, settings: s1.settings });
  // ---- 3. 20日進めて、試合の中の判断と記録で確かめる ----
  const X = play(hdir, A, ND, true), T = X.T, my = X.my;
  /* 勝ちパターン：7回以降に1〜3点リード（9回以降の本拠地の同点も）で、指定の投手が登板できるなら、その投手 */
  const wSit = T.rel.filter(r => r.inn >= 7 && ((r.lead >= 1 && r.lead <= 3) || (r.lead === 0 && r.inn >= 9 && r.home)) && r.wOk), wHit = wSit.filter(r => r.x === r.w);
  rec('TEAM-WIN', wSit.length > 0 && wHit.length === wSit.length, { note: '勝ちパターンの場面で、指定の投手が登板できるときは、その投手が選ばれた（chooseRel のつなぎ口・全球団共通の登板可否の判定のあと）', situations: wSit.length, chosen: wHit.length, sample: wSit.slice(0, 5) });
  const lSit = T.rel.filter(r => r.st && r.inn <= 5 && r.longOk.length && !(r.inn >= 7)), lHit = lSit.filter(r => r.x === r.longOk[0]);
  const mSit = T.rel.filter(r => r.lead <= -4 && r.mopOk.length && !(r.st && r.inn <= 5 && r.longOk.length)), mHit = mSit.filter(r => r.x === r.mopOk[0]);
  (lSit.length || mSit.length ? rec : info)('TEAM-LONG-MOP', lSit.length + mSit.length > 0 ? lHit.length === lSit.length && mHit.length === mSit.length : true, { note: '先発が5回までに降りたらロングリリーフ、4点以上のビハインドなら敗戦処理（指定の投手が登板できるとき）', long: [lSit.length, lHit.length], mop: [mSit.length, mHit.length] });
  /* 左右（strict）：終盤（6〜8回）の接戦で、抑え・セットアッパー・指定の役割の場面でなく、打者と同じ利き腕の救援がいれば、その投手 */
  const lrSit = T.rel.filter(r => r.inn >= 6 && r.inn <= 8 && Math.abs(r.lead) <= 2 && !r.clSit && !(r.inn >= 7 && ((r.lead >= 1 && r.lead <= 3)) && r.wOk) && !(r.st && r.inn <= 5 && r.longOk.length) && r.sameN > 0 && r.nbBt), lrHit = lrSit.filter(r => r.xTh === (r.nbBt === 'L' ? 'L' : 'R'));
  (lrSit.length ? rec : info)('TEAM-LR', lrSit.length ? lrHit.length === lrSit.length : true, { note: '左右の方針 strict：終盤の接戦で、打者と同じ利き腕の救援を選ぶ（ゲームのまま〈auto〉だと、左打者のときだけ7割）', situations: lrSit.length, sameHand: lrHit.length });
  /* 球数制限：記録（ボックススコア）で、エースの先発の球数が制限＋1打席分（15球）をこえない。判断の記録で、制限に達したら降板 */
  const box = X.games.map(e => e.bx).filter(Boolean), aceStarts = [], fbApps = [];
  for (const bx of box) { const mine = (bx.p || []).filter(r => (X.N.L.players[r[0]] || {}).team === my || r[0] === ace || r[0] === fb); const first = mine[0]; for (const r of mine) { if (r[0] === ace && r === first) aceStarts.push(r[8]); if (r[0] === fb && r !== first) fbApps.push(r[2]); } }
  const pl = T.pull.filter(r => r.lim > 0 && r.pc >= r.lim), plHit = pl.filter(r => r.after === true);
  rec('TEAM-LIMIT', aceStarts.length > 0 && aceStarts.every(n => n <= LIM + 15) && plHit.length === pl.length, { note: `球数制限（${LIM}球）：先発した試合の球数が、制限＋1打席分をこえない（ボックススコア）。制限に達した判断はすべて降板`, starts: aceStarts, decisionsAtLimit: pl.length });
  const mf = T.pull.filter(r => r.cur === fb && !r.mid && !r.isSt && r.outs >= 1), mfHit = mf.filter(r => r.after === true), over = fbApps.filter(o => o > 3).length;
  rec('TEAM-MULTI', mf.length > 0 && mfHit.length === mf.length, { note: '回またぎを禁止した投手：次の回の頭に、前の回にアウトを取っていたら交代の判断になる（判断の記録）。登板できる救援がいないときは、ゲームの決まり（いまの投手が投げられる限りは続投）で続投することがあり、それはボックススコアで3アウトをこえる登板として出る', decisions: mf.length, pulled: mfHit.length, appearances: fbApps, emergencyOver3: over });
  /* 連投制限（2連投まで）：登板の台帳で、自分の球団の投手が3日続けて投げていない */
  const pen = (X.S.tm && X.S.tm.pen) || {}, startDay = X.d0;
  const emg = new Set(T.emg.map(([d, id]) => `${d}|${id}`)); let worst = 0, who = null; const viol = [];
  for (const [id, e] of Object.entries(pen)) { const p = X.N.L.players[id]; if (!p || p.team !== my) continue; const days = [...new Set(e.e.map(x => x[0]).filter(d => d >= startDay))].sort((x, y) => x - y); let run2 = 1; for (let i = 1; i < days.length; i++) { run2 = days[i] === days[i - 1] + 1 ? run2 + 1 : 1; if (run2 > 2) viol.push({ who: p.n, day: days[i], emergency: emg.has(`${days[i]}|${id}`) }); if (run2 > worst) { worst = run2; who = p.n; } } }
  rec('TEAM-STREAK', viol.every(v => v.emergency), { note: '連投制限（2連投まで）：設定のあと、自分の球団の投手が3日続けて投げたのは、登板できる救援がいないときのゲームの緊急の起用（tmEmergencyRel：いちばん負荷の低い投手を使う）だけ（全球団共通の登板の台帳 S.tm.pen）', longestStreak: worst, who, overLimit: viol, emergencies: T.emg.length });
  /* 正捕手・第二捕手：先発の捕手は正捕手。第二捕手は4試合に1回（または正捕手が出られない日） */
  const ka = T.ka.filter(k => k.c), main = cs[0].id, sub = cs[1] && cs[1].id;
  const kaBad = ka.filter(k => { const a = T.cav.filter(q => q.r === k.r).pop() || {}; const want = a.mainOk ? (sub && a.subOk && (k.g % 4) === 3 ? sub : main) : (sub && a.subOk ? sub : null); return want ? k.c !== want : false; });
  const subDays = ka.filter(k => sub && (k.g % 4) === 3), subOk = subDays.filter(k => k.c === sub || k.c === main);
  rec('TEAM-CATCHER', ka.length > 0 && kaBad.length === 0 && (!sub || ka.some(k => k.c === sub)), { note: '先発の捕手：正捕手が出られる日は正捕手（4試合に1回は第二捕手）、正捕手が出られない日（故障・二軍・休養の予定）は第二捕手。試合ごとに、その試合の出られる状態から決まる捕手と同じか。試合の途中の捕手の交代は捕手リードAIの判断のまま', games: ka.length, main: ka.filter(k => k.c === main).length, sub: sub ? ka.filter(k => k.c === sub).length : null, mainUnavailable: T.cav.filter(q => !q.mainOk).length, notAsExpected: kaBad.length });
  // ---- 4. 代打・守備固めの専門：設定なしと比べる ----
  const B0 = path.join(wdir, 'b', 'cur.json'); fs.mkdirSync(path.dirname(B0), { recursive: true }); fs.copyFileSync(apr, B0); if (upIF) run(['roster', '--save', B0, '--up', upIF.id, '--down', dOF.id]);
  run(['bullpen', '--save', B0, '--win', `7:${w7},8:${w8},9:${w9}`, '--long', lg, '--mopup', mp, '--limit', `${ace}:${LIM}`, '--streak-all', '2', '--multi', `${fb}:forbid`, '--lr', 'strict']); run(['bench', '--save', B0, '--catcher', cs[0].id, ...(cs[1] ? ['--catcher2', cs[1].id, '--every', '4'] : []), '--no-ph', defs.map(p => p.id).join(',')]);
  const Y = play(hdir, B0, ND, true);
  const subApps = (Z, id) => { let n = 0; Z.games.forEach((e) => { const k = Z.T.ka.filter(q => q.r === e.r).pop(); const bat = (e.bx && e.bx.b || []).some(r => r[0] === id); if (bat && k && !k.lineup.includes(id)) n++; }); return n; };
  /* 守備で途中から出た試合＝守備の記録（S.fs の試合数）の増えた分 − 守備位置について先発した試合 */
  const fieldG = (Z, id) => Object.entries(Z.S.fs || {}).filter(([k]) => k.split('@')[0] === id).reduce((s, [, a]) => s + (a[0] || 0), 0);
  const fieldStarts = (Z, id) => Z.T.ka.filter(k => k.pos && k.pos[id] && k.pos[id] !== 'DH').length;
  const fsub = (Z, Z0, id) => (fieldG(Z, id) - fieldG(Z0, id)) - fieldStarts(Z, id);
  const base = play(hdir, apr, 0, false);
  const ph1 = subApps(X, bench[0].id), ph0 = subApps(Y, bench[0].id), df1 = defs.reduce((t, p) => t + fsub(X, base, p.id), 0), df0 = defs.reduce((t, p) => t + fsub(Y, base, p.id), 0);
  const phE = X.T.sub.filter(e => e.kind === 'ph' && e.spec), phOk = phE.filter(e => e.cand === e.spec), dfE = X.T.sub.filter(e => e.kind === 'def' && e.spec), dfOk = dfE.filter(e => e.spec.includes(e.cand));
  rec('TEAM-BENCH-PICK', phE.length > 0 && phOk.length === phE.length && dfOk.length === dfE.length, { note: '監督AIが代打・守備固めを出したとき、指定の専門の選手が出られる状態（控えにいる・まだ出ていない・けががない・守備固めはその守備位置を守れる）なら、その選手が選ばれた（代打・守備固めの記録のつなぎ口）', ph: { events: phE.length, chosen: phOk.length }, def: { events: dfE.length, chosen: dfOk.length, positions: X.T.sub.filter(e => e.kind === 'def').map(e => e.ps) }, allSubs: X.T.sub.length });
  if (!dfE.length) info('TEAM-DEF-COVER', { note: '20日のあいだに、守備固めの専門が出られる守備固めの場面がなかった（守備固めはリード1〜3点の8回以降・大差のときにゲームの確率で起きる）', defEvents: X.T.sub.filter(e => e.kind === 'def').map(e => [e.ps, e.cand]) });
  info('TEAM-BENCH-USAGE', { note: '記録（合否なし）：途中出場の回数。合否は TEAM-BENCH-PICK（判断ごと）で見る。この試験では守備固めの専門を代打に出さない設定にしているので、指定なしの回でも代打の候補が少なく、回数の比較は目安。同じセーブ・同じ日数で、指定なしと比べる。代打は途中出場で打席に立った試合、守備固めは守備で途中から出た試合（守備の記録の試合数−守備で先発した試合）。守備固めの選手は、どちらの回も代打に出さない設定', ph: { player: bench[0].name, withSetting: ph1, without: ph0 }, def: { players: defs.map(p => p.name), fieldSubWith: df1, fieldSubWithout: df0 } });
  // ---- 5. 解除すると元にもどる ----
  const C2 = path.join(wdir, 'c', 'cur.json'); fs.mkdirSync(path.dirname(C2), { recursive: true }); fs.copyFileSync(A, C2); const cl = run(['bullpen', '--save', C2, '--clear']); const C0 = path.join(wdir, 'c0', 'cur.json'); fs.mkdirSync(path.dirname(C0), { recursive: true }); fs.copyFileSync(apr, C0); if (upIF) run(['roster', '--save', C0, '--up', upIF.id, '--down', dOF.id]); const Z1 = play(hdir, C2, 6, false), Z0 = play(hdir, C0, 6, false);
  rec('TEAM-CLEAR', cl.ok && Z1.st === Z0.st, { note: 'bullpen --clear で新しい設定をすべて解除すると、設定をしなかった場合（同じ入れかえだけをしたセーブ）と同じ試合になる', cleared: cl.ok, withCleared: Z1.st, never: Z0.st });
  fs.writeFileSync(path.join(wdir, 'done.txt'), 'ok'); process.exit(0);
})().catch(e => { fs.writeSync(2, String(e && e.stack || e) + '\n'); fs.writeFileSync(outF + '.err', String(e && e.stack || e)); process.exit(1); });
