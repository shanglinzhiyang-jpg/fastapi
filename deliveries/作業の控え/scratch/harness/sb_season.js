// 修正24：チームの盗塁数の分布を1シーズンで測る
// node sb_season.js <headlessDir> <save.json（開幕の前）> <out.json> [seed=7] [label]
const fs = require('fs'), path = require('path');
const [hd, save, outF, seedS = '7', label = ''] = process.argv.slice(2);
(async () => {
  const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js'); const H = new DotHeadless({ seed: +seedS, quiet: true });
  H.loadSave(save); const N = H._N(); const y = N.S.y;
  if (process.env.SBK) { const kv = JSON.parse(process.env.SBK); H.ev(`(() => { Object.assign(SB_BAL, ${JSON.stringify(kv)}); })`)(); }
  if (process.env.SBOFF) H.ev('(() => { SB_BAL.on = false; })')();
  const t0 = Date.now(); const r = await H.run({ command: 'finishSeason' });
  const S = N.S, B = H.ev('B'), abv = H.ev('abv'), TEAM = H.ev('TEAM'), P = id => N.L.players[id];
  const T = {}; for (const t of Object.keys(TEAM)) if (N.L.teams[t]) T[t] = { sb: 0, cs: 0, pa: 0, run: [], tend: null, sty: null };
  for (const [id, a] of Object.entries(S.bs || {})) { const p = P(id); if (!p || !T[p.team]) continue; const o = T[p.team]; o.sb += +a[B.SB] || 0; o.cs += +a[B.CS] || 0; o.pa += +a[B.PA] || 0;
    if ((+a[B.PA] || 0) >= 250) o.run.push({ n: p.n, pa: a[B.PA], sb: a[B.SB], cs: a[B.CS], spd: p.spd, stl: abv(p, 'stl'), jmp: abv(p, 'jmp') }); }
  try { const td = H.ev('kmTendOf'); for (const t of Object.keys(T)) { const x = td(N, t); T[t].tend = x ? x.st : null; const M = N.L.mgr && N.L.mgr[t]; T[t].sty = M ? M.sty : null; } } catch (e) { }
  let E = {}; try { const raw = H.ev('sbRaw'), stO = H.ev('sbStOf'), pj = H.ev('sbPadj'); for (const [t, o] of Object.entries(T)) { const top = Object.entries(S.bs).map(([id, a]) => [P(id), +a[B.PA] || 0]).filter(([p]) => p && p.team === t && p.pos !== 'P').sort((a, b) => b[1] - a[1]).slice(0, 9); E[t] = +(top.reduce((s0, [p]) => s0 + (num0(p.spd) >= 42 ? raw(p, stO(p), 50, 50) : 0) * pj(p), 0) / Math.max(1, top.length)).toFixed(4); } } catch (e) { E.err = String(e); }
  function num0(v) { return +v || 0; }
  const rows = Object.entries(T).map(([t, o]) => ({ t, sb: o.sb, cs: o.cs, E: null, pct: o.sb + o.cs ? +(o.sb / (o.sb + o.cs)).toFixed(3) : null, tend: o.tend, sty: o.sty, reg: o.run.sort((a, b) => b.sb - a.sb).map(x => `${x.n}:${x.sb}/${x.cs} spd${x.spd} stl${x.stl}`) }));
  const sbs = rows.map(x => x.sb), out = { label, y, ok: r.ok !== false, sec: Math.round((Date.now() - t0) / 1000), games: S.done, total: sbs.reduce((a, b) => a + b, 0), min: Math.min(...sbs), max: Math.max(...sbs), rows: rows.sort((a, b) => b.sb - a.sb), E };
  out.ratio = +(out.max / Math.max(1, out.min)).toFixed(2); out.sd = +Math.sqrt(sbs.reduce((s, v) => s + (v - out.total / sbs.length) ** 2, 0) / sbs.length).toFixed(1);
  fs.writeFileSync(outF, JSON.stringify(out, null, 1));
  console.log(`${label} y${y} total ${out.total} min ${out.min} max ${out.max} ratio ${out.ratio} sd ${out.sd}`); for (const x of out.rows) console.log(`${x.t}\tE ${E[x.t]}\t${x.sb}\t${x.cs}\t${x.pct}\ttend ${x.tend}\t${x.sty}\t${x.reg.slice(0, 4).join(' | ')}`);
  process.exit(0);
})();
