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
  const D = await lastDay(NEW, 1, true); fs.writeSync(1, 'DIAG ' + JSON.stringify(D) + '\n'); process.exit(0);
  const okL = L => L.steps.length >= 2 && L.steps.every(s => s.n === 1) && L.steps.filter(s => s.mk[0] === 1).length === 1 && dnum(L.steps.find(s => s.mk[0] === 1).d[0]) <= dnum(L.lastDate) && L.steps[L.steps.length - 1].mk[0] === 0 && L.steps[L.steps.length - 1].d[0] === L.lastDate
    && L.done === L.N && L.dres === 0 && (L.fdq === 0 || L.fdq === null) && Object.keys(L.cpuGames[0]).every(t => L.cpuGames[1][t] - L.cpuGames[0][t] >= 2) && L.dlog.length === 2 && L.dlog.every(x => x.dbl === 0);
  T('DB-07', 'シーズンの最終日まで予備日が決まらなかった振替（試験のために最後の節の前で振替待ちを足す）：最終日の日付で、ふつうの試合とは別の1歩（1回で1試合）。自分が出ない振替も行われ、シーズンは最後まで（前の版は最終日に1歩で2試合）',
    [L1, L2].every(L => L.fxFree.every(Boolean) && L.dupRej.length === 0) && okL(L1) && L1.steps[0].mk[0] === 1 && L1.steps[0].d[0] === L1.lastDate && L1.dlog.every(x => x.last === 1 && x.date === L1.lastDate) && okL(L2) && LO.steps.some(s => s.n === 2 && s.mk.includes(1)),
    { newAt1: L1, newAt2: L2, old: { steps: LO.steps, dlog: LO.dlog, done: LO.done } });
  process.exit(0);
})().catch(e => { fs.writeSync(2, "ERR " + (e && e.stack || e) + "\n"); process.exit(1); });
