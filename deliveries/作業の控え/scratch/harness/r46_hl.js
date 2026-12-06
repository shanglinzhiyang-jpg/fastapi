// 修正46：捕手の要求球を公式戦の全投球で数える（ヘッドレス）。node r46_hl.js <headless(new)> <headless(old)> <out.json>
const path = require('path'), fs = require('fs');
const [dN, dO, outF] = process.argv.slice(2), R = [], T = (id, d, ok, v) => { R.push({ id, ok: !!ok, d }); console.log(`${ok ? 'PASS' : 'FAIL'} ${id} ${d} ${JSON.stringify(v).slice(0, 700)}`); };
const num = v => { v = Number(v); return Number.isFinite(v) ? v : 0; };
const mk = d => new (require(path.resolve(d) + '/headless-api.js').DotHeadless)({ seed: 46, quiet: true });
const clone = o => JSON.parse(JSON.stringify(o || {}));
(async () => {
  const H = mk(dN); let r = await H.run({ command: 'newSeason', args: { team: 'S' } }); if (!r.ok) throw new Error('newSeason');
  // 1) 1試合ずつ：その試合の 1035 の一球の記録（req）と、増えた要求の数がぴったり同じか
  const cmp = []; let allEq = true, games = 0;
  for (let i = 0; i < 6; i++) {
    const N0 = H._N(), y = N0.S ? String(N0.S.y) : null, before = clone(y && ((N0.hrp || {}).pc || {})[y] && N0.hrp.pc[y].cq);
    const myG0 = (H._N().S && H._N().S.log || []).filter(e => e.k === 'R').length; r = await H.run({ command: 'advanceExactGames', args: { n: 1 } }); if (!r.ok) { cmp.push({ err: JSON.stringify(r).slice(0, 200) }); allEq = false; break; }
    const N = H._N(), Y = N.hrp.pc[String(N.S.y)], cq = Y.cq || {}, g = (N.S.ai1035.recent || []).slice(-1)[0];
    if (!g || !g.rows) { cmp.push({ noRows: true }); allEq = false; continue; }
    const myG = (N.S.log || []).filter(e => e.k === 'R').length - myG0, full = g.rows.length < 600 && myG === 1; // 600球で記録が止まった試合・1回で2試合進んだ回は比べられない // 600球で記録が止まった試合は比べられない
    const want = {}; for (const row of g.rows) { if (!row.req || !row.c) continue; const w = want[row.c] || (want[row.c] = { n: 0, t: {}, z: new Array(13).fill(0), ok: 0 }); w.n++; w.t[row.req[0]] = (w.t[row.req[0]] || 0) + 1; if (row.req[1] >= 0 && row.req[1] < 13) w.z[row.req[1]]++; if (row.actual[0] === row.req[0] && row.actual[1] === row.req[1]) w.ok++; }
    const got = {}; for (const [cid, a] of Object.entries(cq)) { if (!want[cid]) continue; const b = before[cid] || { n: 0, t: {}, z: new Array(13).fill(0), ok: 0 }; const dn = num(a.n) - num(b.n); if (!dn) continue; const t = {}; for (const k of Object.keys(a.t)) { const v = num(a.t[k]) - num((b.t || {})[k]); if (v) t[k] = v; } got[cid] = { n: dn, t, z: a.z.map((v, j) => v - num((b.z || [])[j])), ok: num(a.ok) - num(b.ok) }; }
    const eq = JSON.stringify(Object.keys(want).sort().map(k => [k, want[k].n, Object.entries(want[k].t).sort(), want[k].z, want[k].ok])) === JSON.stringify(Object.keys(got).sort().map(k => [k, got[k].n, Object.entries(got[k].t).sort(), got[k].z, got[k].ok]));
    games++; if (full && !eq) allEq = false; cmp.push({ day: g.day, myG, rows: g.rows.length, full, eq, want: Object.fromEntries(Object.entries(want).map(([k, v]) => [k, v.n])), got: Object.fromEntries(Object.entries(got).map(([k, v]) => [k, v.n])) });
  }
  T('R46-01', '自分のチームの試合ごとに、増えた要求の数（捕手ごと・球種ごと・13区画・要求どおり）が、その試合の捕手リードAIの一球の記録（捕手の要求）とぴったり同じ（その試合に出た捕手。1回で1試合だけ進んだ回を5試合以上）。ほかの球団の試合で増えた分は比べない', allEq && cmp.filter(c => c.full).length >= 5, cmp);
  // 2) 1か月進める：全球団の捕手が数えられている・受けた球数（母数）＝要求＋記録なし
  r = await H.run({ command: 'advanceMonth' }); const N = H._N(), Y = N.hrp.pc[String(N.S.y)], cq = Y.cq || {};
  const teams = {}; let bad = []; for (const [cid, a] of Object.entries(cq)) { const p = N.L.players[cid]; const t = p ? p.team : '?'; teams[t] = (teams[t] || 0) + num(a.n); if (num(a.n) + num(a.x) !== num(Y.c[cid])) bad.push({ cid, n: a.n, x: a.x, recv: Y.c[cid] }); const zs = a.z.reduce((s, v) => s + v, 0), ts = Object.values(a.t).reduce((s, v) => s + v, 0); if (ts !== a.n || zs > a.n) bad.push({ cid, ts, zs, n: a.n }); }
  const recvC = Object.keys(Y.c).filter(c => num(Y.c[c]) > 0), xs = Object.values(cq).reduce((s, a) => s + num(a.x), 0), ns = Object.values(cq).reduce((s, a) => s + num(a.n), 0);
  const myRecent = ((N.S.ai1035 || {}).recent || []).reduce((s, g) => s + g.rows.length, 0);
  T('R46-02', '1か月進めたあと、12球団すべての捕手の要求が数えられている（保存中の試合にない捕手も）。捕手ごとに「要求＋要求の記録なし＝受けた球数（公式戦の全投球の母数）」。球種の合計＝要求の数', Object.keys(teams).filter(t => teams[t] > 0).length === 12 && !bad.length && recvC.every(c => cq[c]) && ns > myRecent * 5,
    { teams, catchers: recvC.length, req: ns, noReq: xs, savedRows: myRecent, bad: bad.slice(0, 5) });
  // 3) セーブして読みなおすと同じ
  const sv = path.resolve(path.dirname(outF), 'r46.save.json'); r = await H.run({ command: 'exportSave', args: { path: sv } });
  const H2 = mk(dN); const r2 = await H2.run({ command: 'loadSave', args: { path: sv } }); const Y2 = H2._N().hrp.pc[String(H2._N().S.y)];
  T('R46-03', 'セーブして読みなおすと、要求の記録が同じ', r.ok && r2.ok && JSON.stringify(Y2.cq) === JSON.stringify(cq) && JSON.stringify(Y2.cqOn) === JSON.stringify(Y.cqOn), { ok: r.ok, ok2: r2.ok });
  // 4) 前の版のセーブ：読めて、そこから数え始める（途中からの印）。試合の結果は前の版と同じ
  const O = mk(dO); r = await O.run({ command: 'newSeason', args: { team: 'S' } }); r = await O.run({ command: 'advanceMonth' }); const so = path.resolve(path.dirname(outF), 'r46_old.save.json'); r = await O.run({ command: 'exportSave', args: { path: so } });
  const oldHas = !!(O._N().hrp.pc[String(O._N().S.y)] || {}).cq;
  const H3 = mk(dN); const r3 = await H3.run({ command: 'loadSave', args: { path: so } }); const d0 = H3._N().S.done; const r4 = await H3.run({ command: 'advanceMonth' }); const Y3 = H3._N().hrp.pc[String(H3._N().S.y)];
  T('R46-04', '前の版のセーブ（要求の記録なし）を読んで1か月進められる。要求はそこから数え始め、「途中から」の印がつく', !oldHas && r3.ok && r4.ok && H3._N().S.done > d0 && Y3.cq && Object.keys(Y3.cq).length > 0 && Y3.cqOn && Y3.cqOn.part === 1, { oldHas, ok: r3.ok && r4.ok, done: [d0, H3._N().S.done], n: Y3.cq && Object.keys(Y3.cq).length, on: Y3.cqOn });
  // 5) 試合の結果・乱数が前の版と同じ（同じ種で同じだけ進めた順位表・チーム成績）
  const A = mk(dN), B = mk(dO); await A.run({ command: 'newSeason', args: { team: 'S' } }); await B.run({ command: 'newSeason', args: { team: 'S' } }); await A.run({ command: 'advanceMonth' }); await B.run({ command: 'advanceMonth' });
  const ts = h => JSON.stringify(Object.values(h._N().L.teams).map(t => [t.id, t.w, t.l, t.d]).concat([h._N().S.done]));
  const sa = await A.run({ command: 'getTeamStats' }), sb = await B.run({ command: 'getTeamStats' }); const strip = x => JSON.stringify((x.teams || []).map(t => { const c = { ...t }; delete c.ms; return c; }));
  T('R46-05', '同じ種で1か月進めた結果（チームの勝敗・成績）が前の版と同じ（数えるだけで、試合の進み方・乱数は変えない）', strip(sa) === strip(sb), { a: strip(sa).slice(0, 200) });
  fs.writeFileSync(outF, JSON.stringify(R, null, 1)); console.log(`${R.filter(x => x.ok).length}/${R.length} PASS`); process.exit(0);
})().catch(e => { fs.writeFileSync(outF + ".err", String(e && e.stack || e)); process.stdout.write("ERROR " + String(e && e.stack || e) + "\n"); process.exit(1); });
