// 修正48：体の記録（BODY 1.0）の部位ごとの疲れを故障の判定につなぐ（ヘッドレス）。
// node r48_hl.js <headless(new)> <headless(old)> <out.json> [calDir]
//   calDir：bdi_hl.js の1シーズンの測定（cal57_<seed>.json＝新、cal_old_<seed>.json＝前の版）があるところ
const path = require('path'), fs = require('fs');
const [dN, dO, outF, calDir] = process.argv.slice(2), R = [], T = (id, d, ok, v) => { R.push({ id, ok: !!ok, d, v }); process.stdout.write(`${ok ? 'PASS' : 'FAIL'} ${id} ${d} ${JSON.stringify(v).slice(0, 900)}\n`); };
const num = v => { v = Number(v); return Number.isFinite(v) ? v : 0; };
const mk = (d, seed = 48) => new (require(path.resolve(d) + '/headless-api.js').DotHeadless)({ seed, quiet: true });
(async () => {
  const H = mk(dN); let r = await H.run({ command: 'newSeason', args: { team: 'G' } }); if (!r.ok) throw new Error('newSeason');
  r = await H.run({ command: 'advanceMonth' }); if (!r.ok) throw new Error('advanceMonth');
  const N = H._N(), ev = k => H.ev(k), K = ev('BDI_K'), PARTS = ev('BD_PARTS');
  // 1) 起こりやすさの倍率：式どおり（いちばん高い部位の r ÷ 基準、0.5〜3.5）。体の記録がない選手は 1÷基準
  const ids = Object.keys(N.bd.P).filter(id => id !== 'ME' && N.L.players[id]);
  const probe = ev(`(function (N, p) { const base = trInjMul(p); BDI_CTX = { N, mul: {}, hit: {}, n: 0, sum: 0, raw: 0 }; let v; try { v = trInjMul(p); } finally { BDI_CTX = null; } const after = trInjMul(p); return [base, v, after]; })`);
  const risk = ev('bdiRisk'), view = ev('bdView'), idx = ev('bdIdx'), nowDay = ev('bdNowDay');
  let bad1 = [], top = null, cnt = 0;
  for (const id of ids) { const p = N.L.players[id], [b, v, a] = probe(N, p), ix = idx(view(N.bd.P[id], p, nowDay(N)));
    let mx = 0; for (let i = 0; i < 10; i++) { const x = ix.ai[i] / 100, y = ix.ci[i] / 100; mx = Math.max(mx, 1 + K.a * x * x + K.c * y * y); }
    const want = Math.min(K.max, Math.max(K.min, mx / K.norm)); if (Math.abs(v / b - want) > 1e-9 || a !== b) bad1.push({ id, b, v, a, want }); cnt++;
    if (!top || want > top.want) top = { id, nm: p.name, want, ai: ix.ai, ci: ix.ci }; }
  const fresh = Object.values(N.L.players).find(p => p && p.id && !N.bd.P[p.id] && p.pos !== 'P'); const fr = fresh ? probe(N, fresh) : null;
  T('R48-01', `節ごとの故障の確率にかける倍率が式どおり（倍率＝clamp(いちばん高い部位の r ÷ ${K.norm}, ${K.min}, ${K.max})、r＝1＋${K.a}×急性²＋${K.c}×蓄積²）。判定の外では前と同じ値。体の記録がない選手は 1÷${K.norm}`, cnt > 100 && !bad1.length && fr && Math.abs(fr[1] / fr[0] - 1 / K.norm) < 1e-9,
    { players: cnt, bad: bad1.slice(0, 3), most: top && { id: top.id, nm: top.nm, mul: +top.want.toFixed(3) }, fresh: fr && +(fr[1] / fr[0]).toFixed(4), K });
  // 2) 部位の選び方：疲れていない（r がすべて1）なら前とまったく同じ故障・同じ乱数の使い方。重い故障は乱数を使わない
  const pick = ev(`(function (N, p, big, S, R) { if (R === undefined) return injPickPN(p, big, S); BDI_CTX = { N, mul: { [p.id]: [1, R] }, hit: {}, n: 0, sum: 0, raw: 0 }; try { return injPickPN(p, big, S); } finally { BDI_CTX = null; } })`);
  const rng = H.w.__rng, S = N.S, ones = { r: new Array(10).fill(1), ix: { ai: new Array(10).fill(0), ci: new Array(10).fill(0) } };
  const sh = PARTS.indexOf('sh'), heavy = { r: PARTS.map((_, i) => i === sh ? 4 : 1), ix: { ai: PARTS.map((_, i) => i === sh ? 90 : 0), ci: new Array(10).fill(0) } };
  const pitchers = Object.values(N.L.players).filter(p => p && p.pos === 'P' && p.id).slice(0, 60), hitters = Object.values(N.L.players).filter(p => p && p.pos !== 'P' && p.id).slice(0, 60);
  let same = 0, diff = [], rngSame = 0, rngDiff = 0, n2 = 0;
  for (const p of [...pitchers, ...hitters]) for (const big of [false, true]) {
    const s0 = rng.getState(); const k0 = pick(N, p, big, S); const s1 = rng.getState();
    rng.setState(s0); const k1 = pick(N, p, big, S, ones); const s2 = rng.getState();
    rng.setState(s0); pick(N, p, big, S, heavy); const s3 = rng.getState(); rng.setState(s0);
    n2++; if (JSON.stringify(k0) === JSON.stringify(k1)) same++; else diff.push({ id: p.id, big, k0, k1 });
    if (s1 === s2 && s1 === s3 && (big ? s1 === s0 : s1 !== s0)) rngSame++; else rngDiff++;
  }
  T('R48-02', '疲れていない選手（10部位すべて r＝1）は、前とまったく同じ故障が選ばれる（ふつう・重い故障の両方、選手120人）。乱数を引く回数は前と同じ（ふつう1回・重い故障0回。疲れていても同じ）', same === n2 && !rngDiff, { n: n2, same, rngSame, rngDiff, diff: diff.slice(0, 3) });
  // 3) 疲れている部位を故障しやすい：肩の r＝4（ほか1）にすると、投手の故障で肩の割合が上がる
  const bdPartOf = ev('bdPartOf'); let shU = 0, shH = 0, M = 0;
  for (let t = 0; t < 4; t++) for (const p of pitchers) { const s0 = rng.getState(); const a = pick(N, p, false, S, ones); rng.setState(s0); const b = pick(N, p, false, S, heavy); M++; if (bdPartOf(a[0]) === 'sh') shU++; if (bdPartOf(b[0]) === 'sh') shH++; }
  T('R48-03', '肩だけ疲れている（肩の r＝4・ほか1）と、同じ乱数でも肩の故障が選ばれやすくなる（投手240回）', sh >= 0 && shU > 0 && shH > shU * 1.5, { n: M, shoulderUniform: shU, shoulderHeavy: shH });
  // 4) 試合中のアクシデント：critGame の判定に、出場した選手ごとの倍率がかかる（何番目の呼び出しが誰かを同じ順番で決める）
  const H2 = mk(dN, 49); await H2.run({ command: 'newSeason', args: { team: 'T' } }); await H2.run({ command: 'advanceMonth' }); // 体の記録がたまってから
  H2.ev(`(function () { const _pk = pkInjMul; window.__r48 = []; pkInjMul = function (N, S, tid, w) { if (!(w === 1 && BDI_G)) return _pk.apply(this, arguments); const G = BDI_G; BDI_G = null; const b = _pk.apply(this, arguments); BDI_G = G; const v = _pk.apply(this, arguments); const id = G.ids[G.cur - 1]; window.__r48.push([id, v, G.mul[id] ? G.mul[id][0] : null, b]); return v; }; })`)();
  // 包んだ関数の外側にもう1つ包むので、id は BDI_G.cur の1つ前（内側が進めたあと）
  r = await H2.run({ command: 'advanceExactGames', args: { n: 3 } }); const L4 = H2.w.__r48 || [], N2 = H2._N();
  const K2 = H2.ev('BDI_K'); let bad4 = [];
  for (const [id, v, m, b] of L4) { const p = N2.L.players[id]; if (!p || m == null) { bad4.push({ id, v, m, why: 'noid' }); continue; } if (Math.abs(v - b * m) > 1e-12) bad4.push({ id, v, b, m, why: 'mul' }); }
  const okIds = L4.every(([id]) => id && id !== 'ME'), share = L4.length ? L4.filter(x => x[2] != null).length / L4.length : 0;
  T('R48-04', '試合中のアクシデントの判定（出場した選手ごとに1回）で、毎回その選手の倍率（基準 BDI_K.normG）が、球場の倍率にかけられる（3試合ぶんの全試合・全選手。自分・故障中の選手は飛ばす）', r.ok && L4.length > 200 && okIds && !bad4.length && share === 1 && new Set(L4.map(x => x[2].toFixed(3))).size > 20, { calls: L4.length, distinct: new Set(L4.map(x => x[2].toFixed(3))).size, withRecord: L4.filter(x => N2.bd.P[x[0]]).length, sample: L4.slice(0, 4), bad: bad4.slice(0, 3), normG: K2.normG });
  // 5) 故障したときの体の状態が、体の記録の故障と出来事に残る
  r = await H.run({ command: 'advanceMonth' }); const B = H._N().bd; let injRec = 0, withRk = 0, evInj = 0, evRk = 0, src = {};
  for (const rec of Object.values(B.P)) { const e = rec.inj; if (e && (e.src === 'pn' || e.src === 'game')) { injRec++; if (e.rk) withRk++; } }
  for (const e of (B.ev || [])) if (e.k === 'inj') { evInj++; src[e.src] = (src[e.src] || 0) + 1; if (e.rk) evRk++; }
  const pnG = (B.ev || []).filter(e => e.k === 'inj' && (e.src === 'pn' || e.src === 'game')), pnGrk = pnG.filter(e => e.rk).length;
  T('R48-05', '2か月で起きた故障のうち、節ごとの判定・試合中のアクシデントの故障には、すべて故障したときの体の状態（倍率・部位・急性・蓄積・いちばん疲れていた部位）が、体の記録の故障と出来事に残る', pnG.length > 5 && pnGrk === pnG.length && withRk === injRec,
    { injRec, withRk, evInj, evRk, src, pnG: pnG.length, pnGrk, sample: pnG.slice(0, 2).map(e => e.rk) });
  // 6) 1シーズンの測定（bdi_hl.js）：故障の数は前の版とほぼ同じ（±20%）、倍率の平均はほぼ1、故障した選手の倍率は平均より高い
  if (calDir) {
    const rows = []; for (const sd of [48, 49, 50]) { const fN = path.join(calDir, `cal57_${sd}.json`), fO = path.join(calDir, `cal_old_${sd}.json`); if (!fs.existsSync(fN) || !fs.existsSync(fO)) { rows.push({ sd, missing: true }); continue; }
      const a = JSON.parse(fs.readFileSync(fN)), b = JSON.parse(fs.readFileSync(fO)); const pnRk = (a.rk || []).filter(x => x && x.g !== 1), gRk = (a.rk || []).filter(x => x && x.g === 1);
      rows.push({ sd, inj: [b.injN, a.injN], pn: [b.src.pn, a.src.pn], game: [b.src.game, a.src.game], meanMul: +a.meanMul.toFixed(3), meanMulG: a.bdiG && a.bdiG.n ? +(a.bdiG.sum / a.bdiG.n).toFixed(3) : null, injuredMul: pnRk.length ? +(pnRk.reduce((s, x) => s + num(x.m), 0) / pnRk.length).toFixed(3) : null, injuredMulG: gRk.length ? +(gRk.reduce((s, x) => s + num(x.m), 0) / gRk.length).toFixed(3) : null, rkAll: (a.rk || []).filter(x => x && x.m != null).map(x => num(x.m)), parts: a.parts, partsOld: b.parts }); }
    const sum = rows.reduce((s, x) => [s[0] + (x.inj ? x.inj[0] : 0), s[1] + (x.inj ? x.inj[1] : 0)], [0, 0]);
    const allRk = rows.flatMap(x => x.rkAll || []), injM = allRk.length ? allRk.reduce((s, v) => s + v, 0) / allRk.length : 0;
    const ok = rows.length === 3 && rows.every(x => !x.missing) && Math.abs(sum[1] - sum[0]) <= 0.15 * sum[0] && rows.every(x => Math.abs(x.meanMul - 1) < 0.05 && Math.abs(x.meanMulG - 1) < 0.05) && injM >= 1.05;
    T('R48-06', '1シーズン（種 48・49・50、巨人）：リーグ全体の故障の数（3シーズンの合計）が前の版と ±15% 以内、倍率の平均（節ごと・試合中）がシーズンごとにほぼ1（±0.05）、故障した選手の倍率の平均が1.05以上（疲れている選手ほど故障している）。※ 1シーズンずつの数は、故障が1つ違うだけでその後の試合が変わるので、前の版と組にして比べられない（前の版どうしでも種で 84〜103 と変わる）', ok, { total: sum, injuredMeanMul: +injM.toFixed(3), nInjRk: allRk.length, rows: rows.map(x => ({ ...x, parts: undefined, partsOld: undefined, rkAll: undefined })) });
    T('R48-06b', '（記録）部位ごとの故障の数（前の版 → この版、3シーズンの合計）', true, (() => { const o = {}; for (const x of rows) if (!x.missing) { for (const [k, v] of Object.entries(x.partsOld || {})) { o[k] = o[k] || [0, 0]; o[k][0] += v; } for (const [k, v] of Object.entries(x.parts || {})) { o[k] = o[k] || [0, 0]; o[k][1] += v; } } return o; })());
  }
  // 7) 止めるスイッチ：window.__BODYINJ_OFF で、前の版と同じ結果（同じ種で1か月）
  const A = mk(dN, 47), Bo = mk(dO, 47); A.w.__BODYINJ_OFF = true; await A.run({ command: 'newSeason', args: { team: 'G' } }); await Bo.run({ command: 'newSeason', args: { team: 'G' } }); await A.run({ command: 'advanceMonth' }); await Bo.run({ command: 'advanceMonth' });
  const strip = x => JSON.stringify((x.teams || []).map(t => { const c = { ...t }; delete c.ms; return c; }));
  const sa = await A.run({ command: 'getTeamStats' }), sb = await Bo.run({ command: 'getTeamStats' });
  const inj = h => JSON.stringify(Object.values(h._N().L.players).filter(p => p && num(p.inj) > 0).map(p => [p.id, p.inj]).sort());
  const A2 = mk(dN, 47); await A2.run({ command: 'newSeason', args: { team: 'G' } }); await A2.run({ command: 'advanceMonth' }); const sc = await A2.run({ command: 'getTeamStats' });
  const offB = A._N().bd || {}, onB = A2._N().bd || {};
  T('R48-07', 'window.__BODYINJ_OFF のときは、同じ種で1か月進めたチームの成績・故障中の選手が前の版とまったく同じで、倍率の集計もない（つないだときは集計がある。1か月では成績が同じになることもある）', strip(sa) === strip(sb) && inj(A) === inj(Bo) && !offB.bdi && !offB.bdiG && onB.bdi && onB.bdi.n > 0 && onB.bdiG && onB.bdiG.n > 0, { off_eq_old: strip(sa) === strip(sb), injEq: inj(A) === inj(Bo), offStats: [!!offB.bdi, !!offB.bdiG], onStats: [onB.bdi && onB.bdi.n, onB.bdiG && onB.bdiG.n], on_differs_1month: strip(sc) !== strip(sb) });
  // 8) セーブ：新しい版のセーブを読みなおすと同じ。前の版のセーブを読んで1か月進められる
  const sv = path.resolve(path.dirname(outF), 'r48.save.json'); r = await H.run({ command: 'exportSave', args: { path: sv } });
  const H3 = mk(dN); const r3 = await H3.run({ command: 'loadSave', args: { path: sv } }); const B3 = H3._N().bd;
  const O = mk(dO); await O.run({ command: 'newSeason', args: { team: 'G' } }); await O.run({ command: 'advanceMonth' }); const so = path.resolve(path.dirname(outF), 'r48_old.save.json'); await O.run({ command: 'exportSave', args: { path: so } });
  const H4 = mk(dN); const r4 = await H4.run({ command: 'loadSave', args: { path: so } }); const d0 = H4._N().S.done; const r5 = await H4.run({ command: 'advanceMonth' }); const B4 = H4._N().bd;
  T('R48-08', 'セーブ：この版のセーブを読みなおすと体の記録（倍率の集計・故障の体の状態）が同じ。前の版のセーブ（集計なし）を読んで1か月進められ、そこから集計が始まる', r.ok && r3.ok && JSON.stringify(B3.bdi) === JSON.stringify(B.bdi) && JSON.stringify(B3.bdiG) === JSON.stringify(B.bdiG) && r4.ok && r5.ok && H4._N().S.done > d0 && B4.bdi && B4.bdi.n > 0 && B4.bdiG && B4.bdiG.n > 0,
    { save: r.ok, load: r3.ok, old: { load: r4.ok, adv: r5.ok, done: [d0, H4._N().S.done], bdi: B4.bdi, bdiG: B4.bdiG } });
  fs.writeFileSync(outF, JSON.stringify(R, null, 1)); process.stdout.write(`${R.filter(x => x.ok).length}/${R.length} PASS\n`); process.exit(0);
})().catch(e => { fs.writeFileSync(outF + '.err', String(e && e.stack || e)); process.stdout.write('ERROR ' + String(e && e.stack || e) + '\n'); process.exit(1); });
