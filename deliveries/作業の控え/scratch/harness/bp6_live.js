// BASEBALL PHYSICS 1.0 — P5：試合采配（liveCommand の bunt）で、送りバント・セーフティ・スクイズの指示を実際の試合に入れて、物理のバントの反映を通す
// node bp6_live.js <headless> <out.json> [games=6] [seed=51]
// 自分の攻撃の打席で判断を求められたら：三塁に走者がいて2アウト未満ならスクイズ、走者なしならセーフティ、一塁（か一二塁）で2アウト未満なら送りバント、ほかは指示なし
const path = require('path'), fs = require('fs');
const [hdir, outF, gamesA = '6', seedA = '51'] = process.argv.slice(2);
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
const pickBunt = d => { if (d.side !== 'batting') return {}; const b = new Set(d.bases.map(x => x.base)); if (b.has(3) && d.outs < 2) return { bunt: 'squeeze' }; if (!b.size) return { bunt: 'safety' }; if (b.has(1) && !b.has(3) && d.outs < 2) return { bunt: 'sac' }; return {}; };
const play = async (extras, games, seed) => {
  const H = new DotHeadless({ seed, quiet: true }); let r = await H.run({ command: 'newSeason', args: { team: 'G' } }); if (!r.ok) throw new Error('newSeason ' + JSON.stringify(r).slice(0, 300));
  r = await H.run({ command: 'setPhysicsMode', args: extras ? { mode: 'physics-v1', extras } : { mode: 'physics-v1' } }); if (!r.ok) throw new Error('setPhysicsMode ' + JSON.stringify(r).slice(0, 300));
  r = await H.run({ command: 'advanceGames', args: { n: 1 } }); if (!r.ok) throw new Error('advanceGames ' + JSON.stringify(r).slice(0, 300)); // 開幕（公式戦の期間）まで進める
  const cmds = { sac: 0, safety: 0, squeeze: 0 }, fails = []; let done = 0;
  for (let g = 0; g < games; g++) {
    let s = await H.run({ command: 'liveStart', args: { notify: 'every' } }); if (!s.ok) { fails.push(JSON.stringify(s.error || s).slice(0, 300)); break; }
    for (let k = 0; k < 3000 && s.ok && !s.done; k++) { const c = pickBunt(s.decision || {}); if (c.bunt) cmds[c.bunt]++; s = await H.run({ command: 'liveCommand', args: { command: c } }); }
    if (!s.ok) { fails.push(JSON.stringify(s.error || s).slice(0, 300)); break; } if (s.done) done++;
  }
  const sum = await H.run({ command: 'getPhysicsSummary' }), xl = extras ? await H.run({ command: 'getExtrasLog', args: { limit: 300 } }) : null;
  return { cmds, done, fails, stats: stats(H), commit: sum.commit, bunt: sum.extras && sum.extras.bunt, xl };
};
(async () => {
  try {
    const games = +gamesA, seed = +seedA;
    const X = await play(['bunt'], games, seed), P = await play(null, games, seed);
    const bu = X.bunt || {}, bt = bu.byType || {};
    const items = (X.xl && X.xl.items) || [];
    T('BP6-LIVE-01', `試合采配（liveCommand）で bunt の指示（sac・safety・squeeze）を入れた physics-v1・extras bunt の試合（${games}試合・種${seed}）：試合が終わる・反映の失敗0・バントの失敗0・成績の整合`,
      X.done === games && !X.fails.length && X.commit.errors === 0 && (bu.err || 0) === 0 && chkOk(X.stats.chk), { cmds: X.cmds, done: X.done, fails: X.fails, commit: { applied: X.commit.applied, errors: X.commit.errors }, bunt: { n: bu.n, byType: bt, kindsByType: bu.kindsByType, err: bu.err }, chk: X.stats.chk });
    T('BP6-LIVE-02', '指示したバントの種類が、物理のバントの種類としてそのまま記録される（インプレーになったスクイズ・セーフティ・送りバントがそれぞれ1つ以上。記録の type が指示と同じ）', (bt.squeeze || 0) > 0 && (bt.safety || 0) > 0 && (bt.sac || 0) > 0 && items.every(x => ['sac', 'safety', 'squeeze'].includes(x.type)),
      { byType: bt, sample: items.slice(0, 4) });
    T('BP6-LIVE-03', '同じ指示で extras を選ばない physics-v1：物理のバントは0（旧方式の3つの分岐のまま）・試合が終わる・整合', P.done === games && !P.fails.length && (!P.bunt || (P.bunt.n || 0) === 0) && chkOk(P.stats.chk), { cmds: P.cmds, done: P.done, fails: P.fails, buntN: P.bunt && P.bunt.n, chk: P.stats.chk });
    T('BP6-LIVE-04', '参考（INFO）：指示の数と結果（係数は仮）', 'INFO', { extras: { cmds: X.cmds, SH: X.stats.SH, R: X.stats.R, kinds: bu.kindsByType, legacyExpected: bu.legacyExpected }, noExtras: { cmds: P.cmds, SH: P.stats.SH, R: P.stats.R } });
  } catch (e) { T('BP6-LIVE-01', '例外', false, String(e && e.stack || e)); }
  const pass = R.filter(r => r.st === 'PASS').length, fail = R.filter(r => r.st === 'FAIL').length;
  fs.writeFileSync(outF, JSON.stringify({ R, pass, fail }, null, 1)); process.stdout.write(`${pass}/${pass + fail} PASS\n`); process.exit(0);
})().catch(e => { process.stdout.write('ERR ' + e.stack + '\n'); process.exit(1); });
