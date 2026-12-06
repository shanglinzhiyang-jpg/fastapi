// 修正41：球種ごとの打席の結果（被打率・奪三振など）と、投手のコース別の投球数（全投球）の記録・古い年も残す・1987阪神／2002横浜の能力の直し
// node pq_hl.js <headless(new)> <headless(old)> <out.json> <work dir>
const path = require('path'), fs = require('fs');
const [dN, dO, outF, wdir] = process.argv.slice(2); fs.mkdirSync(wdir, { recursive: true });
const R = []; const T = (id, name, ok, d) => { R.push({ id, name, ok: !!ok, d }); console.log((ok ? 'PASS ' : 'FAIL ') + id + ' ' + name + ' ' + JSON.stringify(d).slice(0, 1500)); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
const Pp = { H: 7, HR: 8, BB: 9, K: 10, BF: 15, HBP: 19 }, Bb = { PA: 1, AB: 2, H: 3, HR: 6, BB: 9, K: 10, HBP: 15 };
const sum = M => { const s = [0, 0, 0, 0, 0, 0, 0]; for (const v of Object.values(M || {})) v.forEach((x, i) => { s[i] += x; }); return s; };
const zs = z => (z || []).reduce((a, b) => a + b, 0);
const load = dir => require(path.resolve(dir) + '/headless-api.js').DotHeadless;
async function nextYear(H) { const y = H._N().S.y; await H.run({ command: 'finishPostseason' }); let d = 0; for (; d < 400 && H._N().S && H._N().S.y === y; d++) { H._act(); H.G.soloNextDay(); H.G.morningNotes = []; } return d; }
// ---- シーズンの記録 ----
async function season(dir, seed, tag) {
  const D = load(dir), H = new D({ seed, quiet: true }); await H.run({ command: 'newSeason', args: { team: 'G' } }); const f1 = await H.run({ command: 'finishSeason' });
  const N = H._N(), S = N.S, y = S.y, Y = N.hrp.pc[String(y)];
  const snap = JSON.parse(JSON.stringify(Y));
  // 投手：コース
  const P = Object.entries(Y.p || {}); let zBad = [], zTot = 0, nTot = 0, z0n = 0;
  for (const [pid, a] of P) { nTot += a.n; zTot += zs(a.z) + (a.zx || 0); if (a.z0) z0n++; if (!Array.isArray(a.z) || a.z.length !== 13 || zs(a.z) + (a.zx || 0) !== a.n) zBad.push([pid, a.n, zs(a.z), a.zx || 0]); }
  // 投手：球種別の結果 vs シーズンの成績
  const pBad = [], pH = [0, 0], pPA = [0, 0]; let under = 0, typed = 0, untyped = 0;
  for (const [pid, ps] of Object.entries(S.ps || {})) { const s = sum((Y.pq || {})[pid]); const want = [ps[Pp.K], ps[Pp.HR], ps[Pp.BB], ps[Pp.HBP]], got = [s[4], s[3], s[5], s[6]];
    if (want.join() !== got.join()) pBad.push({ pid, n: N.L.players[pid] && N.L.players[pid].n, want, got }); pH[0] += ps[Pp.H]; pH[1] += s[2]; pPA[0] += ps[Pp.BF]; pPA[1] += s[0]; if (s[2] > ps[Pp.H] || s[0] > ps[Pp.BF]) under++; }
  for (const M of Object.values(Y.pq || {})) for (const [t, v] of Object.entries(M)) { if (t === '_') untyped += v[0]; else typed += v[0]; }
  // 打者：球種別の結果 vs シーズンの成績
  const bBad = [], bAB = [0, 0], bH = [0, 0]; let bOver = 0;
  for (const [bid, bs] of Object.entries(S.bs || {})) { const s = sum((Y.bq || {})[bid]); const want = [bs[Bb.K], bs[Bb.HR], bs[Bb.BB], bs[Bb.HBP]], got = [s[4], s[3], s[5], s[6]];
    if (want.join() !== got.join()) bBad.push({ bid, n: N.L.players[bid] && N.L.players[bid].n, want, got }); bAB[0] += bs[Bb.AB]; bAB[1] += s[1]; bH[0] += bs[Bb.H]; bH[1] += s[2]; if (s[1] > bs[Bb.AB] || s[2] > bs[Bb.H]) bOver++; }
  // 球種別の結果の球種は、その投手が投げた球種の中にある
  let tOut = 0; for (const [pid, M] of Object.entries(Y.pq || {})) for (const t of Object.keys(M)) if (t !== '_' && !((Y.p[pid] || {}).t || {})[t]) tOut++;
  // 1人の例（いちばん多く投げた投手）
  const top = P.sort((a, b) => b[1].n - a[1].n)[0], ex = top ? { pid: top[0], n: N.L.players[top[0]].n, pitches: top[1].n, z: top[1].z, pq: (Y.pq || {})[top[0]], ps: { K: S.ps[top[0]][Pp.K], H: S.ps[top[0]][Pp.H], HR: S.ps[top[0]][Pp.HR], BB: S.ps[top[0]][Pp.BB], BF: S.ps[top[0]][Pp.BF] } } : null;
  // セーブして読みこむ
  const sv = path.join(wdir, `${tag}_${seed}.json`); await H.run({ command: 'exportSave', args: { path: sv } });
  const H2 = new D({ seed, quiet: true }); const ld = await H2.run({ command: 'loadSave', args: { path: sv } }); const Y2 = H2._N().hrp.pc[String(y)];
  const sameLoad = JSON.stringify(Y2) === JSON.stringify(Y);
  // 2年あと（y+2）まで進めて、y年の記録が残るか
  const d1 = await nextYear(H); await H.run({ command: 'finishSeason' }); const d2 = await nextYear(H); await H.run({ command: 'advanceGames', args: { n: 3 } });
  const N3 = H._N(), Hs = N3.hrp, keep = Hs.pc[String(y)], years = Object.keys(Hs.pc);
  let keepSame = null; if (keep) { const a = JSON.parse(JSON.stringify(snap)); for (const b of Object.values(a.b || {})) delete b.c; const k2 = JSON.parse(JSON.stringify(keep)); delete k2.old; keepSame = JSON.stringify(a) === JSON.stringify(k2); }
  const size = JSON.stringify(Hs).length, sizeY = Object.fromEntries(years.map(k => [k, JSON.stringify(Hs.pc[k]).length]));
  return { y, y3: N3.S.y, done: S.done, N: S.N, pitchers: P.length, nTot, zTot, zBad, z0n, pBad, pH, pPA, under, typed, untyped, bBad, bAB, bH, bOver, tOut, ex, sameLoad, ld: ld.ok, keep: !!keep, keepOld: keep ? keep.old : null, keepSame, keepHasZ: keep ? Object.values(keep.p).every(a => Array.isArray(a.z)) : null, keepPq: keep ? Object.keys(keep.pq || {}).length : null, years, size, sizeY, days: [d1, d2] };
}
// ---- 1987阪神・2002横浜 ----
async function league(dir, seed) {
  const D = load(dir), H = new D({ seed, quiet: true }); const r = await H.run({ command: 'newSeason', args: { team: 'T', league: { T: 1987, YB: 2002 } } });
  const N = H._N(), trt = H.ev('trtOf'), pick = (tid, nm) => Object.values(N.L.players).find(p => p.team === tid && String(p.n).replace(/\s/g, '') === nm);
  const ab = p => p ? { n: p.n, con: p.con, pow: p.pow, eye: p.eye, spd: p.spd, fld: p.fld, arm: p.arm, trt: trt(p), trtFix: p.trtFix || null } : null;
  const who = { 大野: ab(pick('T', '大野久')), 岡田: ab(pick('T', '岡田彰布')), 掛布: ab(pick('T', '掛布雅之')), 古木: ab(pick('YB', '古木克明')) };
  // 名簿から決まる能力（野手：ミート〜肩、投手：球速・制球・スタミナ・変化球）と弾道。投手の打撃の能力・特殊能力は乱数で作る（名簿の行の能力が変わると、抽選の回数が変わってそのあとの乱数がずれる）ので、別に数える
  const all = Object.values(N.L.players).filter(p => p.team === 'T' || p.team === 'YB').map(p => p.pos === 'P' ? [p.team, p.n, 'P', p.vel, p.ctl, p.sta, p.brk] : [p.team, p.n, p.con, p.pow, p.eye, p.spd, p.fld, p.arm, trt(p)]);
  const rnd = Object.values(N.L.players).filter(p => p.team === 'T' || p.team === 'YB').map(p => [p.team, p.n, p.pos === 'P' ? [p.con, p.pow, p.eye, p.spd, p.fld] : null, JSON.stringify(p.tr || null)]);
  const g = await H.run({ command: 'advanceGames', args: { n: 5 } });
  const sv = path.join(wdir, `lg_${path.basename(dir)}_${seed}.json`); await H.run({ command: 'exportSave', args: { path: sv } });
  const H2 = new D({ seed, quiet: true }); await H2.run({ command: 'loadSave', args: { path: sv } }); const N2 = H2._N(), trt2 = H2.ev('trtOf');
  const after = ['掛布雅之', '岡田彰布'].map(nm => { const p = Object.values(N2.L.players).find(q => String(q.n).replace(/\s/g, '') === nm); return p ? [nm, p.trtFix || null, trt2(p)] : null; });
  return { ok: r.ok, warn: r.result && r.result.warnings, real: N.L.teams.T.real, realYB: N.L.teams.YB.real, who, all, rnd, games: g.ok, errs: (H.errors || []).slice(0, 3), after };
}
(async () => {
  const n = await season(dN, 41, 'new');
  T('PQ-01', '投手のコース別の投球数：その年の公式戦の全投球を13区画で数える（区画の数の合計＋区画なし＝その投手の投球数。全員）',
    n.pitchers > 100 && n.zBad.length === 0 && n.z0n === 0 && n.zTot === n.nTot, { y: n.y, pitchers: n.pitchers, pitches: n.nTot, zoneCounted: n.zTot, bad: n.zBad.slice(0, 5), z0n: n.z0n });
  T('PQ-02', '投手の球種別の結果：奪三振・被本塁打・与四球・与死球の合計が、全投手でシーズンの成績と同じ。被安打・打席はバントの分だけ少ない（多くなる投手はいない）',
    n.pBad.length === 0 && n.under === 0 && n.pH[1] <= n.pH[0] && n.pH[0] - n.pH[1] < n.pH[0] * 0.02 && n.pPA[1] <= n.pPA[0], { bad: n.pBad.slice(0, 5), hits: { season: n.pH[0], byType: n.pH[1], bunt: n.pH[0] - n.pH[1] }, pa: { season: n.pPA[0], byType: n.pPA[1] }, typedPA: n.typed, untypedPA: n.untyped, example: n.ex });
  T('PQ-03', '打者の球種別の結果：三振・本塁打・四球・死球が全打者でシーズンの成績と同じ。打数・安打はバントの分だけ少ない',
    n.bBad.length === 0 && n.bOver === 0 && n.bAB[0] - n.bAB[1] >= 0 && n.bAB[0] - n.bAB[1] < n.bAB[0] * 0.02, { bad: n.bBad.slice(0, 5), ab: { season: n.bAB[0], byType: n.bAB[1] }, h: { season: n.bH[0], byType: n.bH[1] } });
  T('PQ-04', '球種別の結果の球種は、その投手が投げた球種だけ。最後の球の記録がない打席（球種の記録なし）は少ない', n.tOut === 0 && n.untyped < n.typed * 0.02, { outside: n.tOut, typed: n.typed, untyped: n.untyped });
  T('PQ-05', 'セーブして読みこんでも、球種別の結果・コースの記録が同じ', n.ld && n.sameLoad, { load: n.ld, same: n.sameLoad });
  const o = await season(dO, 41, 'old');
  T('PQ-06', `2年あと（${n.y + 2}年）も、${n.y}年の記録（コース・球種別の結果）が残る（打者のカウント別の数だけ消す）。前の版は${n.y}年の投球の記録を消していた`,
    n.y3 === n.y + 2 && n.keep && n.keepOld === 1 && n.keepSame && n.keepHasZ && n.keepPq > 100 && !o.keep && o.y3 === o.y + 2, { new: { y3: n.y3, years: n.years, keep: n.keep, same: n.keepSame, pq: n.keepPq, size: n.size, sizeY: n.sizeY }, old: { y3: o.y3, years: o.years, keep: o.keep, size: o.size } });
  T('PQ-07', '前の版と、シーズンの成績・順位が同じ（数えるだけで試合は変えない）', JSON.stringify([n.pH[0], n.pPA[0], n.bAB[0], n.bH[0]]) === JSON.stringify([o.pH[0], o.pPA[0], o.bAB[0], o.bH[0]]), { new: [n.pH[0], n.pPA[0], n.bAB[0], n.bH[0]], old: [o.pH[0], o.pPA[0], o.bAB[0], o.bH[0]], oldHasPq: o.typed });
  const ln = await league(dN, 43), lo = await league(dO, 43);
  const w = ln.who, v = lo.who, same = (a, b, ks) => ks.every(k => a[k] === b[k]);
  T('PQ-08', '1987阪神：大野 久の走力 89→69、岡田 彰布のパワー 54→61（ほかの能力は前と同じ）', ln.ok && w.大野.spd === 69 && v.大野.spd === 89 && same(w.大野, v.大野, ['con', 'pow', 'eye', 'fld', 'arm']) && w.岡田.pow === 61 && v.岡田.pow === 54 && same(w.岡田, v.岡田, ['con', 'eye', 'spd', 'fld', 'arm']), { new: { 大野: w.大野, 岡田: w.岡田 }, old: { 大野: v.大野, 岡田: v.岡田 }, real: ln.real });
  T('PQ-09', '1987阪神：掛布 雅之の弾道が高弾道、岡田 彰布の弾道がパワーヒッター（セーブして読みこんでも同じ）', w.掛布.trt === 'hi' && w.岡田.trt === 'pwr' && JSON.stringify(ln.after) === JSON.stringify([['掛布雅之', 'hi', 'hi'], ['岡田彰布', 'pwr', 'pwr']]), { new: { 掛布: w.掛布, 岡田: w.岡田 }, old: { 掛布: v.掛布.trt, 岡田: v.岡田.trt }, afterLoad: ln.after });
  T('PQ-10', '2002横浜：古木 克明のミート 62→52・パワー 77→65（ほかの能力は前と同じ）', w.古木.con === 52 && w.古木.pow === 65 && v.古木.con === 62 && v.古木.pow === 77 && same(w.古木, v.古木, ['eye', 'spd', 'fld', 'arm']), { new: w.古木, old: v.古木, realYB: ln.realYB });
  const diff = ln.all.filter((r, i) => JSON.stringify(r) !== JSON.stringify(lo.all[i])).map(r => r[1]);
  const keyOf = r => r[0] + r[1], oMap = new Map(lo.all.map(r => [keyOf(r), r]));
  const diff2 = ln.all.filter(r => JSON.stringify(r) !== JSON.stringify(oMap.get(keyOf(r)))).map(r => r[1]);
  const rMap = new Map(lo.rnd.map(r => [r[0] + r[1], r])), rndDiff = ln.rnd.filter(r => JSON.stringify(r) !== JSON.stringify(rMap.get(r[0] + r[1]))).length;
  const expect = ['大野 久', '岡田 彰布', '掛布 雅之', '古木 克明'];
  T('PQ-11', '1987阪神・2002横浜のほかの選手の、名簿から決まる能力（野手の6能力・投手の球速/制球/スタミナ/変化球）と弾道は前の版と同じ（ちがうのは直した4人だけ）。5試合進めてもエラーがない', ln.all.length === lo.all.length && diff2.every(x => expect.includes(x)) && expect.every(x => diff2.includes(x)) && ln.games && ln.errs.length === 0, { players: ln.all.length, changed: diff2, randomGenChanged: rndDiff, note: '投手の打撃の能力・特殊能力は乱数で作る。大野の走力が変わると特殊能力の抽選の回数が変わり、そのあとの乱数がずれる（乱数の種がちがうのと同じ）', games: ln.games, errs: ln.errs });
  console.log(`${R.filter(x => x.ok).length}/${R.length} PASS`); process.exit(0);
})().catch(e => { console.error(e); T('PQ-CRASH', '試験が最後まで動く', false, String(e && e.stack || e).slice(0, 800)); process.exit(1); });
