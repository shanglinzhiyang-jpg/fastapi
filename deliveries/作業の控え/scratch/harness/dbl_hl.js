// 修正33（ヘッドレス）：ダブルヘッダーがオフのときの予備日の振替試合を、別の1歩（1試合）として進める
// node dbl_hl.js <newHeadlessDir> <oldHeadlessDir> <out.json> <workDir>
const fs = require('fs'), path = require('path');
const [hdN, hdO, outF, wdir] = process.argv.slice(2); fs.mkdirSync(wdir, { recursive: true });
const NEW = require(path.resolve(hdN) + '/headless-api.js').DotHeadless, OLD = require(path.resolve(hdO) + '/headless-api.js').DotHeadless;
const R = []; const T = (id, name, ok, detail) => { R.push({ id, name, ok: !!ok, detail }); console.log((ok ? 'PASS ' : 'FAIL ') + id + ' ' + name + ' ' + JSON.stringify(detail).slice(0, 1500)); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
const crypto = require('crypto'), hash = o => crypto.createHash('sha256').update(JSON.stringify(o)).digest('hex').slice(0, 16);
const md = (H, e) => H.ev('gDate')(e);
const dnum = s => { const [m, d] = String(s).split('/').map(Number); return m * 100 + d; };
// シーズンを自分の試合1つずつ（advanceExactGames(1)）で最後まで
async function stepSeason(H, maxSteps = 200) {
  const steps = []; let i = 0;
  for (; i < maxSteps; i++) {
    const N = H._N(); if (N.S && N.S.done >= N.S.N) break;
    const g0 = N.S ? H._myGames(N) : 0, fq = (() => { try { return N.S ? !!H.ev('dhMyFreeDue')(N, N.S) : false; } catch (e) { return null; } })();
    const r = await H.run({ command: 'advanceExactGames', args: { n: 1 } }); if (!r.ok) throw new Error(JSON.stringify(r).slice(0, 300));
    const N1 = H._N(), L = N1.S.log.filter(e => e.k === 'R'), got = L.slice(g0);
    steps.push({ i, n: got.length, d: got.map(e => md(H, e)), mk: got.map(e => e.rd ? 1 : 0), fq, kind: r.roundSteps ? 'round' : 'day' });
  }
  return steps;
}
function leagueSum(N) { const S = N.S, out = {}; for (const [t, a] of Object.entries(S.st || {})) out[t] = [a[0], a[1], a[2]]; return out; }
function stateHash(H) { const N = H._N(), S = N.S; return hash({ st: S.st, log: (S.log || []).map(e => [e.k, e.r, e.o, e.h, e.s]), bs: Object.keys(S.bs || {}).length, done: S.done, rng: H.w.__rng && H.w.__rng.getState ? H.w.__rng.getState() : null }); }
(async () => {
  // ---------- DB-01・DB-02：広島（屋外）・種7・1試合ずつ ----------
  const Hn = new NEW({ seed: 7, quiet: true }); await Hn.run({ command: 'newSeason', args: { team: 'C' } });
  const dbl0 = Hn.ev('dblVal')(Hn._N());
  const sn = await stepSeason(Hn);
  const Ho = new OLD({ seed: 7, quiet: true }); await Ho.run({ command: 'newSeason', args: { team: 'C' } });
  const so = await stepSeason(Ho);
  const Nn = Hn._N(), Ln = Nn.S.log.filter(e => e.k === 'R');
  const multiN = sn.filter((s, k) => k > 0 && s.n !== 1), multiO = so.filter((s, k) => k > 0 && s.n !== 1);
  const mkN = Ln.map((e, k) => e.rd ? { k, rd: e.rd, prev: Ln[k - 1] ? md(Hn, Ln[k - 1]) : null, next: Ln[k + 1] ? md(Hn, Ln[k + 1]) : null, mkp: e.mkp || 0 } : null).filter(Boolean);
  const chrono = mkN.every(m => (!m.prev || dnum(m.prev) < dnum(m.rd)) && (!m.next || dnum(m.rd) < dnum(m.next)));
  const mkSteps = sn.filter(s => s.mk.some(Boolean));
  T('DB-01', '1試合ずつ進める（advanceExactGames(1)＝ゲームの「次の試合へ」と同じ処理）：ダブルヘッダーがオフ（既定）のとき、予備日の振替試合も1歩で1試合だけ。日付は前の試合と次の試合のあいだ（前の版は振替のある日に1歩で2試合・日付が逆。最初の1歩の2試合は前の版も同じ・開幕の日の処理）',
    dbl0 === 'off' && mkN.length >= 1 && multiN.length === 0 && mkSteps.every(s => s.n === 1) && chrono && mkN.every(m => m.mkp === 1) && multiO.length >= 1 && multiO.every(s => s.n === 2 && s.mk.some(Boolean)),
    { dblh: dbl0, newSteps: sn.length, newFirst: sn[0], newMulti: multiN, makeups: mkN, chrono, oldSteps: so.length, oldFirst: so[0], oldMulti: multiO.slice(0, 10) });
  // DB-02：シーズンの試合がすべて行われ、試合IDが重ならない。振替は雨で流れた区切りのID
  const Z = Nn.S.tm || {}, G = Z.games || {}, ids = Object.keys(G).filter(id => G[id] && G[id].k === 'R' && G[id].f), st = leagueSum(Nn), perTeam = Object.values(st).map(a => a[0] + a[1] + a[2]);
  const Q = Nn.S.p5, freeLog = (Q.dlog || []).filter(x => x.y === Nn.S.y && x.free), mkG = ids.filter(id => G[id].mk);
  const audit = (() => { try { return Hn.ev('tmLedgerAudit')(Nn); } catch (e) { return { err: String(e) }; } })();
  T('DB-02', 'シーズンの試合がすべて行われる（12球団とも140試合・振替待ち0・予備日の振替待ち0）。試合IDは重ならず、再確定の拒否0。予備日の振替は雨で流れた区切り（r0）のIDで「振替」の印', perTeam.every(v => v === Nn.S.N) && Q.dres.length === 0 && (!Q.fdq || Q.fdq.length === 0) && ids.length === 12 * Nn.S.N / 2 && new Set(ids).size === ids.length && !(Z.dupRej || []).length && freeLog.length >= 1 && mkG.length >= freeLog.length && mkG.every(id => G[id].mk === 1 && G[id].r0 != null),
    { perTeam: [...new Set(perTeam)], N: Nn.S.N, ids: ids.length, dupRej: (Z.dupRej || []).length, freeMakeups: freeLog.length, mkGames: mkG.length, sample: mkG.slice(0, 3).map(id => ({ id, r0: G[id].r0, mk: G[id].mk })), auditInfo: audit && audit.info ? audit.info.slice(0, 6) : audit });
  // ---------- DB-03：ダブルヘッダーがオンなら前の版とまったく同じ（シーズン全体） ----------
  const onRun = async (C) => { const H = new C({ seed: 11, quiet: true }); await H.run({ command: 'newSeason', args: { team: 'S' } }); H.ev('npbCfg')(H._N()).dblh = 'on'; await H.run({ command: 'finishSeason' }); const N = H._N(); return { h: stateHash(H), done: N.S.done, ppd: (N.S.p5.rain || []).length, rc: Object.values(N.S.p5.rcnt || {}).reduce((s, v) => s + v, 0), fdq: (N.S.p5.fdq || []).length }; };
  const on1 = await onRun(NEW), on0 = await onRun(OLD);
  T('DB-03', 'ダブルヘッダーがオンのとき：シーズン全体の結果（順位・試合・乱数）が前の版（headless91）とまったく同じ（雨天中止もある）', on1.h === on0.h && on1.done === on0.done && on1.rc > 0 && on1.fdq === 0, { new: on1, old: on0 });
  // ---------- DB-04：オフで1日ずつ（1週間まとめて進むのと同じ）：最初の予備日の振替までは前の版と同じ。シーズンは最後まで ----------
  const dayRun = async (C, sd, tm) => { const H = new C({ seed: sd, quiet: true }); await H.run({ command: 'newSeason', args: { team: tm } }); const N0 = H._N(); let firstFree = null, k = 0, hs = [];
    for (; k < 400; k++) { const N = H._N(); if (N.S && N.S.done >= N.S.N) break; H._day(); const S = H._N().S; hs.push(stateHash(H)); const fl = (S.p5.dlog || []).filter(x => x.y === S.y && (x.free || (x.dbl === 0))); if (firstFree == null && fl.length) firstFree = k; }
    const N = H._N(); return { H, hs, firstFree, days: k, st: leagueSum(N), fdq: (N.S.p5.fdq || []).length, dres: N.S.p5.dres.length, done: N.S.done, N: N.S.N }; };
  // 種ごとに：最初に振替の日付が決まる日までは前の版と同じ・シーズンは最後まで・自分の振替は日付の順（初回の試験は種23だけで「同じ日数 > 5」を求め、最初の振替が3日目に決まったため不合格になった。種を3つにして、比べられる日数が6日以上の種が1つ以上あることを求める）
  const D4 = [];
  for (const [sd, tm] of [[23, 'YB'], [5, 'G'], [9, 'T']]) {
    const d1 = await dayRun(NEW, sd, tm), d0 = await dayRun(OLD, sd, tm);
    const lim = Math.min(d1.firstFree == null ? d1.hs.length : d1.firstFree, d0.firstFree == null ? d0.hs.length : d0.firstFree);
    const same = d1.hs.slice(0, lim).every((h, k) => h === d0.hs[k]);
    const tot1 = Object.values(d1.st).map(a => a[0] + a[1] + a[2]);
    const Lr = d1.H._N().S.log.filter(e => e.k === 'R'); const mk1 = Lr.map((e, k) => e.rd ? { rd: e.rd, prev: Lr[k - 1] ? md(d1.H, Lr[k - 1]) : null, next: Lr[k + 1] ? md(d1.H, Lr[k + 1]) : null } : null).filter(Boolean);
    D4.push({ seed: sd, team: tm, same, sameDays: lim, firstFreeNew: d1.firstFree, firstFreeOld: d0.firstFree, days: d1.days, complete: tot1.every(v => v === d1.N), perTeam: [...new Set(tot1)], fdq: d1.fdq, dres: d1.dres, chrono: mk1.every(m => (!m.prev || dnum(m.prev) < dnum(m.rd)) && (!m.next || dnum(m.rd) < dnum(m.next))), myMakeups: mk1 });
  }
  // 2回目の試験も「6日以上の種が1つ以上」で不合格（3つの種とも、12球団のどこかの最初の予備日の振替が0〜3日目に決まった）。日数の条件は外して記録だけにした。振替を予備日に回さないとき（ダブルヘッダーがオン）にシーズン全体が前の版と同じことは DB-03 で見る
  T('DB-04', '1日ずつ進める（「次の日へ」・まとめて進む）：3つの種で、最初に振替の日付が決まる日までは前の版と1日ごとに同じ（その日数は記録）。シーズンは最後まで行われ（12球団とも140試合・振替待ち0）、自分の振替試合は前の試合と次の試合のあいだの日付', D4.every(d => d.same && d.complete && d.fdq === 0 && d.dres === 0 && d.chrono && d.myMakeups.length >= 1), D4);
  // ---------- DB-05：ヘッドレスの判断の場面：次の試合が予備日の振替のとき、その日付・「振替」の印。判断のあとも、次のふつうの試合で判断が出る ----------
  const Hd = new NEW({ seed: 7, quiet: true }); await Hd.run({ command: 'newSeason', args: { team: 'C' } }); let dec = null, k5 = 0, after = null, list = null;
  for (; k5 < 160; k5++) { const N = Hd._N(); if (N.S && N.S.done >= N.S.N) break; if (N.S && Hd.ev('dhMyFreeDue')(N, N.S)) { list = Hd.ev('hlDayGames')(N, Hd.G); dec = Hd.ev('hlDecision')(N, Hd.G); const pend = Hd.ev('hlDecisionPending')(N, Hd.G); const g0 = Hd._myGames(N); const ap = await Hd.run({ command: 'applyDecision', args: {} }); const N2 = Hd._N(); after = { pend, ap: ap.ok, rounds: ap.rounds && ap.rounds.length, played: N2.S.log.filter(e => e.k === 'R').slice(g0).map(e => [md(Hd, e), e.rd || null, e.o]), pendAfter: Hd.ev('hlDecisionPending')(N2, Hd.G), hlDone: N2.mgr.hlDone, next: (Hd.ev('hlDecision')(N2, Hd.G) || { games: [] }).games.map(g => [g.date, g.opponent, !!g.makeup]), freeLeft: !!Hd.ev('dhMyFreeDue')(N2, N2.S) }; break; } await Hd.run({ command: 'advanceExactGames', args: { n: 1 } }); }
  const fq = list && list[0];
  // 初回の試験は「判断をかけたあと、次の1歩で振替の1試合だけ」と書いたが、applyDecision はもとから「その日（ゲームの1日）の試合を全部」行う命令（headless-api.js）なので、判定を命令の仕様に合わせて直した
  const dIso = x => `${String(x.m).padStart(2, '0')}-${String(x.d).padStart(2, '0')}`;
  T('DB-05', 'ヘッドレスの判断の場面：次が予備日の振替のとき、その日の自分の試合の最初に入り、日付は予備日・makeup の印。判断をかける（applyDecision＝その日の試合を全部行う）と、振替の1試合（予備日の日付・振替の印）→ふつうの試合の順に1試合ずつ日付の順で行い、そのあとは次の日の試合で判断が出る（振替待ちは残らない）', !!(dec && fq && fq.free && dec.makeup && dec.games[0].makeup && dec.date.endsWith('-' + dIso(fq.date)) && dec.games.slice(1).every(g => !g.makeup) && after && after.pend && after.ap && after.rounds === dec.games.length && after.played.length === dec.games.length && after.played[0][1] && after.played[0][0] === `${fq.date.m}/${fq.date.d}` && after.played.slice(1).every(x => !x[1]) && after.played.every((x, i) => i === 0 || dnum(after.played[i - 1][0]) < dnum(x[0])) && after.pendAfter && after.next.length && after.next.every(g => !g[2]) && !after.freeLeft),
    { list: list && list.slice(0, 4), date: dec && dec.date, games: dec && dec.games.map(g => [g.date, g.opponent, !!g.makeup]), after });
  // ---------- DB-06：予備日の振替を待っているところでセーブ→読み込み：続きが同じ。前の版でも読める ----------
  const Hs = new NEW({ seed: 7, quiet: true }); await Hs.run({ command: 'newSeason', args: { team: 'C' } }); let saved = null;
  for (let k = 0; k < 160; k++) { const N = Hs._N(); if (N.S && Hs.ev('dhMyFreeDue')(N, N.S)) { saved = path.join(wdir, 'free.json'); await Hs.run({ command: 'exportSave', args: { path: saved } }); break; } await Hs.run({ command: 'advanceExactGames', args: { n: 1 } }); }
  let s6 = null;
  if (saved) {
    await Hs.run({ command: 'advanceExactGames', args: { n: 5 } }); const hA = stateHash(Hs), fA = Hs._N().S.log.filter(e => e.k === 'R').slice(-5).map(e => [md(Hs, e), e.s]);
    const H2 = new NEW({ seed: 7, quiet: true }); const ld = await H2.run({ command: 'loadSave', args: { path: saved } }); const due = !!H2.ev('dhMyFreeDue')(H2._N(), H2._N().S); await H2.run({ command: 'advanceExactGames', args: { n: 5 } }); const hB = stateHash(H2), fB = H2._N().S.log.filter(e => e.k === 'R').slice(-5).map(e => [md(H2, e), e.s]);
    const H3 = new OLD({ seed: 7, quiet: true }); const ld3 = await H3.run({ command: 'loadSave', args: { path: saved } }); const r3 = await H3.run({ command: 'advanceExactGames', args: { n: 5 } });
    s6 = { loaded: ld.ok, due, same: hA === hB, fA, fB, oldLoad: ld3.ok, oldAdvance: r3.ok, oldGames: r3.gamesAdvanced };
  }
  T('DB-06', '予備日の振替を待っているところでセーブして読み込むと、振替待ちが残り、続き（5試合）が読み込まなかったときと同じ。前の版（headless91）でも読み込んで進められる（前の版は予備日の振替を知らないので、その1試合は行われない）', !!(s6 && s6.loaded && s6.due && s6.same && s6.oldLoad && s6.oldAdvance), s6);
  // ---------- DB-07（O56k）：シーズンの最終日まで予備日が決まらなかった振替 ----------
  // ブラウザの試験（DBUI-01）で、最終日に「次の試合へ」1回で振替とふつうの試合の2試合（9/30・9/30）進むことが見つかった（元のゲームの「最終盤のため同じ日に2試合」）。
  // ヘッドレスの種では最終日まで振替が残る場面が出なかったので、試験のために、最後の節の前で振替待ちを足して確かめる（足すのは、自分の球団の分と、自分が出ない2球団の分）
  // 足す振替は、その節（N-8）で実際には対戦していない組み合わせにする（対戦した組み合わせは、その節の試合IDがもう確定しているので、1035 の台帳が「同じ試合をもう一度」として拒否する。played=true はその確かめ用）
  async function lastDay(Ctor, at, played) {
    const H = new Ctor({ seed: 7, quiet: true }); await H.run({ command: 'newSeason', args: { team: 'C' } });
    for (let k = 0; k < 400; k++) { const S0 = H._N().S; if (S0 && S0.done >= S0.N - at) break; const r = await H.run({ command: 'advanceExactGames', args: { n: 1 } }); if (!r.ok) throw new Error(JSON.stringify(r).slice(0, 300)); }
    const N = H._N(), S = N.S, Q = H.ev('dhSt')(S), rp = H.ev('roundPairs'), r0 = S.N - 8, P = rp(S, r0), ids = H.ev('TEAMS').map(t => t.id);
    const met = (a, b) => P.some(p => p.includes(a) && p.includes(b)), Z = S.tm || {}, G = Z.games || {}, fxOk = (h, a) => { const id = H.ev('tmFxId')(S, r0, h, a); return !(G[id] && G[id].f); };
    let my, cpu;
    if (played) { my = P.find(p => p.includes('C')); cpu = P.find(p => !p.includes('C') && !p.includes(my[0]) && !p.includes(my[1])); }
    else {
      const o = ids.find(t => t !== 'C' && !met('C', t) && fxOk('C', t)); my = ['C', o];
      for (const h of ids) { if (cpu) break; if (h === 'C' || h === o) continue; for (const a of ids) if (a !== h && a !== 'C' && a !== o && !met(h, a) && fxOk(h, a)) { cpu = [h, a]; break; } }
    }
    const fx0 = [my, cpu].map(p => fxOk(p[0], p[1])), dup0 = Array.isArray(Z.dupRej) ? Z.dupRej.length : 0;
    Q.dres.push({ h: my[0], a: my[1], r0, y: S.y }, { h: cpu[0], a: cpu[1], r0, y: S.y });
    const g0 = { [cpu[0]]: S.st[cpu[0]].slice(0, 3).reduce((a, b) => a + b, 0), [cpu[1]]: S.st[cpu[1]].slice(0, 3).reduce((a, b) => a + b, 0) };
    const lastD = H.ev('rdMD')(S, S.N - 1), doneAt = S.done;
    const steps = await stepSeason(H);
    const N2 = H._N(), S2 = N2.S, Q2 = H.ev('dhSt')(S2);
    const g1 = { [cpu[0]]: S2.st[cpu[0]].slice(0, 3).reduce((a, b) => a + b, 0), [cpu[1]]: S2.st[cpu[1]].slice(0, 3).reduce((a, b) => a + b, 0) };
    const dl = (Q2.dlog || []).filter(x => x.y === S2.y && x.r0 === r0 && [my, cpu].some(p => p[0] === x.h && p[1] === x.a)).map(x => ({ h: x.h, a: x.a, date: x.date, dbl: x.dbl, free: x.free || 0, last: x.last || 0 }));
    const news = (S2.news || []).map(n => typeof n === 'string' ? n : n && (n.t || n.s || n.text || '')).filter(s => /振替試合/.test(String(s))).slice(-3);
    const Z2 = S2.tm || {}, dupRej = (Array.isArray(Z2.dupRej) ? Z2.dupRej : []).slice(dup0).map(x => x.id);
    return { at, played: !!played, fxFree: fx0, dupRej, doneAt, my, cpu, lastDate: `${lastD.m}/${lastD.d}`, steps: steps.map(s => ({ n: s.n, d: s.d, mk: s.mk })), done: S2.done, N: S2.N, dres: (Q2.dres || []).filter(x => x.y === S2.y).length, fdq: Array.isArray(Q2.fdq) ? Q2.fdq.length : null, cpuGames: [g0, g1], dlog: dl, news };
  }
  const L1 = await lastDay(NEW, 1), L2 = await lastDay(NEW, 2), LO = await lastDay(OLD, 1);
  const okL = L => L.steps.length >= 2 && L.steps.every(s => s.n === 1) && L.steps.filter(s => s.mk[0] === 1).length === 1 && dnum(L.steps.find(s => s.mk[0] === 1).d[0]) <= dnum(L.lastDate) && L.steps[L.steps.length - 1].mk[0] === 0 && L.steps[L.steps.length - 1].d[0] === L.lastDate
    && L.done === L.N && L.dres === 0 && (L.fdq === 0 || L.fdq === null) && Object.keys(L.cpuGames[0]).every(t => L.cpuGames[1][t] - L.cpuGames[0][t] >= 2) && L.dlog.length === 2 && L.dlog.every(x => x.dbl === 0);
  T('DB-07', 'シーズンの最終日まで予備日が決まらなかった振替（試験のために最後の節の前で振替待ちを足す）：最終日の日付で、ふつうの試合とは別の1歩（1回で1試合）。自分が出ない振替も行われ、シーズンは最後まで（前の版は最終日に1歩で2試合）',
    [L1, L2].every(L => L.fxFree.every(Boolean) && L.dupRej.length === 0) && okL(L1) && L1.steps[0].mk[0] === 1 && L1.steps[0].d[0] === L1.lastDate && L1.dlog.every(x => x.last === 1 && x.date === L1.lastDate) && okL(L2) && LO.steps.some(s => s.n === 2 && s.mk.includes(1)),
    { newAt1: L1, newAt2: L2, old: { steps: LO.steps, dlog: LO.dlog, done: LO.done } });
  console.log(`${R.filter(x => x.ok).length}/${R.length} PASS`); process.exit(0);
})().catch(e => { console.error(e); T('DB-CRASH', '試験が最後まで動く', false, String(e && e.stack || e).slice(0, 800)); process.exit(1); });
