// BASEBALL PHYSICS 1.0 — P5：追加プレー（extras：bunt・doubleoff）をすべて選んだ physics-v1 で公式戦を最後まで（失敗0・成績の整合）。extras なしの physics-v1 と legacy を参考にくらべる
// node bp6_season.js <headless> <out.json> [team=G] [seed=41]
// 係数は仮（P6 で校正）なので、成績の大きさ・犠打やバント安打の数の合否は判定しない（INFO）
const path = require('path'), fs = require('fs');
const [hdir, outF, team = 'G', seedA = '41'] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js');
const num = v => (Number.isFinite(+v) ? +v : 0);
const R = []; const T = (id, d, ok, v) => { const s = ok === true ? 'PASS' : ok === false ? 'FAIL' : ok; R.push({ id, d, st: s, v }); process.stdout.write(`${s} ${id} ${d} ${JSON.stringify(v === undefined ? null : v).slice(0, 2400)}\n`); };
const stats = H => {
  H._act(); const N = H._N(), S = N.S, B = H.ev('B'), Pp = H.ev('Pp'), FDI = H.ev('FDI');
  const t = {}; for (const k of Object.keys(B)) t[k] = 0; for (const a of Object.values(S.bs || {})) for (const k of Object.keys(B)) t[k] += num(a[B[k]]);
  const p = {}; for (const k of Object.keys(Pp)) p[k] = 0; for (const a of Object.values(S.ps || {})) for (const k of Object.keys(Pp)) p[k] += num(a[Pp[k]]);
  let rs = 0, ra = 0; for (const v of Object.values(S.st || {})) { rs += num(v[3]); ra += num(v[4]); }
  let po = 0, as = 0, e = 0; for (const a of Object.values(S.fs || {})) { po += num(a[FDI.PO]); as += num(a[FDI.A]); e += num(a[FDI.E]); }
  const d2 = num(t.D), d3 = num(t.T), hr = num(t.HR), h = num(t.H), ab = Math.max(1, num(t.AB)), pa = Math.max(1, num(t.PA)), bb = num(t.BB), hbp = num(t.HBP), sf = num(t.SF), k = num(t.K != null ? t.K : t.SO);
  const r3 = x => +x.toFixed(3);
  return { done: num(S.done), N: num(S.N), PA: t.PA, AB: t.AB, H: h, '2B': d2, '3B': d3, HR: hr, BB: bb, HBP: hbp, K: k, SF: sf, SH: t.SH, R: t.R, RBI: t.RBI, SB: t.SB, E: e, PO: po, A: as, OUT: p.OUT,
    AVG: r3(h / ab), OBP: r3((h + bb + hbp) / Math.max(1, num(t.AB) + bb + hbp + sf)), SLG: r3((h + d2 + 2 * d3 + 3 * hr) / ab), HRPA: +(hr / pa).toFixed(4), KPA: +(k / pa).toFixed(4), BBPA: +(bb / pa).toFixed(4),
    BABIP: r3((h - hr) / Math.max(1, num(t.AB) - k - hr + sf)), RperG: +(rs / Math.max(1, num(S.done) * 6)).toFixed(2),
    chk: { paChk: t.PA - (t.AB + t.BB + t.HBP + t.SF + t.SH), bfChk: num(p.BF) - t.PA, H: [t.H, p.H], HR: [t.HR, p.HR], BB: [t.BB, p.BB], HBP: [t.HBP, p.HBP], K: [k, num(p.K)], R: [t.R, p.R, rs, ra], rbiLeR: num(t.RBI) <= num(t.R), poOut: +(po / Math.max(1, num(p.OUT))).toFixed(4) } };
};
const chkOk = c => c.paChk === 0 && c.bfChk === 0 && c.H[0] === c.H[1] && c.HR[0] === c.HR[1] && c.BB[0] === c.BB[1] && c.HBP[0] === c.HBP[1] && c.K[0] === c.K[1] && c.R[0] === c.R[1] && c.R[1] === c.R[2] && c.R[2] === c.R[3] && c.rbiLeR && c.poOut >= 0.995 && c.poOut <= 1.0005;
const run = async (mode, extras) => {
  const H = new DotHeadless({ seed: +seedA, quiet: true }); let r = await H.run({ command: 'newSeason', args: { team } }); if (!r.ok) throw new Error('newSeason ' + JSON.stringify(r).slice(0, 300));
  if (mode) { r = await H.run({ command: 'setPhysicsMode', args: extras ? { mode, extras } : { mode } }); if (!r.ok) throw new Error('setPhysicsMode ' + JSON.stringify(r).slice(0, 300)); }
  const t0 = process.hrtime.bigint(); r = await H.run({ command: 'finishSeason' }); const sec = Number(process.hrtime.bigint() - t0) / 1e9;
  const sum = mode ? await H.run({ command: 'getPhysicsSummary' }) : null, st = mode ? await H.run({ command: 'getPhysicsStatus' }) : null;
  const xl = extras ? await H.run({ command: 'getExtrasLog', args: { limit: 5 } }) : null;
  return { ok: !!r.ok, err: r.ok ? null : JSON.stringify(r.error || r).slice(0, 400), sec: +sec.toFixed(1), stats: stats(H), commit: sum && sum.commit ? sum.commit : null, extras: sum ? sum.extras : null, status: st, xlog: xl };
};
(async () => {
  try {
    const X = await run('physics-v1', ['bunt', 'doubleoff']);
    const P = await run('physics-v1', null);
    const L = await run(null, null);
    const c = X.commit || {}, e = X.extras || {}, bu = e.bunt || {}, dO = e.doubleoff || {}, games = Math.max(1, X.stats.done * 6);
    T('BP6-SEASON-01', `physics-v1・extras すべて（bunt・doubleoff）で公式戦を最後まで（${team}・種${seedA}）：シーズンが終わる・反映の失敗0・バントの失敗0・成績の整合（打席＝打数＋四球＋死球＋犠飛＋犠打、打者と投手の安打・本塁打・四死球・三振・得点が一致、刺殺＝アウト）`,
      X.ok && X.stats.done >= X.stats.N && c.errors === 0 && c.applied > 0 && (bu.err || 0) === 0 && (bu.noN || 0) === 0 && chkOk(X.stats.chk) && JSON.stringify(X.status && X.status.extras) === '["bunt","doubleoff"]',
      { ok: X.ok, err: X.err, sec: X.sec, done: X.stats.done, N: X.stats.N, commit: { applied: c.applied, errors: c.errors }, bunt: { n: bu.n, err: bu.err, noN: bu.noN }, chk: X.stats.chk, status: X.status && { mode: X.status.mode, extras: X.status.extras, ok: X.status.modeOk } });
    T('BP6-SEASON-02', '物理のバント（インプレーになったバント）と帰塁のプレーが実際に起きている（バント n＞0・帰塁の候補＞0）', (bu.n || 0) > 0 && (dO.plays || 0) > 0, { bunt: { n: bu.n, byType: bu.byType, kinds: bu.kinds }, doubleoff: dO });
    T('BP6-SEASON-03', '参考（INFO）：1シーズンの成績を legacy・physics-v1（extras なし）・physics-v1（extras すべて）でくらべる。帰塁のアウトは1試合あたりの数。犠打・バント安打・スクイズの数は旧方式の式の見込みとくらべる（係数は仮。P6 で校正）', 'INFO',
      { legacy: { sec: L.sec, SH: L.stats.SH, R: L.stats.R, RperG: L.stats.RperG, AVG: L.stats.AVG, E: L.stats.E }, physics: { sec: P.sec, SH: P.stats.SH, R: P.stats.R, RperG: P.stats.RperG, AVG: P.stats.AVG, E: P.stats.E },
        extras: { sec: X.sec, SH: X.stats.SH, R: X.stats.R, RperG: X.stats.RperG, AVG: X.stats.AVG, E: X.stats.E, retouchOutsPerGame: +((dO.outs || 0) / games).toFixed(3), doubleoff: dO, bunt: { n: bu.n, kindsByType: bu.kindsByType, legacyExpected: bu.legacyExpected, gen: bu.gen } }, xlogSample: X.xlog && X.xlog.items ? X.xlog.items.slice(0, 3) : X.xlog });
  } catch (e) { T('BP6-SEASON-01', '例外', false, String(e && e.stack || e)); }
  const pass = R.filter(r => r.st === 'PASS').length, fail = R.filter(r => r.st === 'FAIL').length;
  fs.writeFileSync(outF, JSON.stringify({ R, pass, fail }, null, 1)); process.stdout.write(`${pass}/${pass + fail} PASS\n`); process.exit(0);
})().catch(e => { process.stdout.write('ERR ' + e.stack + '\n'); process.exit(1); });
