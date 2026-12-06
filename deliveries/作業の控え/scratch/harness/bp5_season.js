// BASEBALL PHYSICS 1.0 — P4：physics-v1 の1シーズンを、写像あり（P4）・写像なし（P3 と同じ入力）・legacy の3つでくらべる（参考 INFO と、整合・失敗0）
// node bp5_season.js <headless> <out.json> [team=G] [seed=41]
// 写像なし：BPM_S.off＝true（試験のためだけの切りかえ。ゲームの画面・セーブにはない）。係数は仮（P6 で校正）なので、成績の大きさの合否は判定しない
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
const run = async (mode, off) => {
  const H = new DotHeadless({ seed: +seedA, quiet: true }); let r = await H.run({ command: 'newSeason', args: { team } }); if (!r.ok) throw new Error('newSeason ' + JSON.stringify(r).slice(0, 300));
  if (mode) { r = await H.run({ command: 'setPhysicsMode', args: { mode } }); if (!r.ok) throw new Error('setPhysicsMode ' + JSON.stringify(r).slice(0, 300)); }
  if (off) { H._act(); H.ev('BPM_S.off = true'); }
  const t0 = process.hrtime.bigint(); r = await H.run({ command: 'finishSeason' }); const sec = Number(process.hrtime.bigint() - t0) / 1e9;
  const sum = mode ? await H.run({ command: 'getPhysicsSummary' }) : null;
  return { ok: !!r.ok, err: r.ok ? null : JSON.stringify(r.error || r).slice(0, 400), sec: +sec.toFixed(1), stats: stats(H), commit: sum && sum.commit ? sum.commit : null, map: sum ? sum.map : null };
};
(async () => {
  try {
    const P4 = await run('physics-v1', false);
    const P3 = await run('physics-v1', true);
    const L = await run(null, false);
    for (const [id, X, nm] of [['BP5-SEASON-01', P4, '写像あり（P4）'], ['BP5-SEASON-02', P3, '写像なし（P3 と同じ入力）']]) { const c = X.commit || {};
      T(id, `physics-v1・${nm}で公式戦を最後まで（${team}・種${seedA}）：シーズンが終わる・反映の失敗0・成績の整合`, X.ok && X.stats.done >= X.stats.N && c.errors === 0 && c.applied > 0 && chkOk(X.stats.chk), { ok: X.ok, err: X.err, done: X.stats.done, errors: c.errors, decided: c.decided, chk: X.stats.chk }); }
    T('BP5-SEASON-03', '写像なしのときは写像を作らない（map の n＝0）・写像ありのときはすべての打球で作る', !!(P3.map && P3.map.n === 0 && P4.map && P4.map.n > 0), { offN: P3.map && P3.map.n, onN: P4.map && P4.map.n, onClipped: P4.map && P4.map.clipped, fld: P4.map && P4.map.fld, glove: P4.map && P4.map.glove });
    const pick = s => ({ AVG: s.AVG, OBP: s.OBP, SLG: s.SLG, BABIP: s.BABIP, HRPA: s.HRPA, KPA: s.KPA, BBPA: s.BBPA, RperG: s.RperG, HR: s.HR, '2B': s['2B'], '3B': s['3B'], E: s.E, SB: s.SB });
    T('BP5-SEASON-04', '参考（INFO）：1シーズンの成績を、legacy・写像なし（P3）・写像あり（P4）でくらべる。写像は旧方式の場面・特殊能力などの差を物理へ入れるもの。リーグ全体の水準は P6 で校正するので、合否の判定はしない', 'INFO',
      { legacy: { sec: L.sec, ...pick(L.stats) }, p3: { sec: P3.sec, ...pick(P3.stats) }, p4: { sec: P4.sec, ...pick(P4.stats) }, clipRate: P4.map && P4.map.n ? Object.fromEntries(Object.entries(P4.map.clipped || {}).filter(([k]) => !k.startsWith('fld.')).map(([k, v]) => [k, +(v / P4.map.n).toFixed(3)])) : null });
  } catch (e) { T('BP5-SEASON-01', '例外', false, String(e && e.stack || e)); }
  const pass = R.filter(r => r.st === 'PASS').length, fail = R.filter(r => r.st === 'FAIL').length;
  fs.writeFileSync(outF, JSON.stringify({ R, pass, fail }, null, 1)); process.stdout.write(`${pass}/${pass + fail} PASS\n`); process.exit(0);
})().catch(e => { process.stdout.write('ERR ' + e.stack + '\n'); process.exit(1); });
