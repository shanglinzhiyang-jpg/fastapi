// 1シーズンを進めて、球団ごとの盗塁・盗塁死・本塁打・試合数と、選手ごとの盗塁・本塁打を数える
// node sbr_measure.js <headlessDir> <out.json> <spec>   spec: "Y2004s1"（12球団を2004年にそろえる。その年の名簿がない球団は2004年。種1）
const { DotHeadless } = require(process.argv[2] + '/headless-api.js'); const fs = require('fs');
const [, , hd, outF, spec] = process.argv;
(async () => {
  const m = /^([A-Za-z]+?)(\d{4})s(\d+)$/.exec(spec); const [_, t, ys, ss] = m; const y = +ys, seed = +ss;
  const H = new DotHeadless({ seed, quiet: true }); const t0 = Number(process.hrtime.bigint()/1000000n);
  const args = t === 'Y' ? { team: 'D', leagueYear: y } : { team: t, year: y, leagueYear: y };
  const r = await H.run({ command: 'newSeason', args }); const fin = await H.run({ command: 'finishSeason' });
  const N = H._N(), S = N.S, B = H.ev('B'), P = id => N.L.players[id], sp = H.G.state.special || {};
  const team = {}, pl = {};
  for (const [id, a] of Object.entries(S.bs || {})) { const p = P(id); if (!p || !p.team) continue; const o = team[p.team] = team[p.team] || { SB: 0, CS: 0, HR: 0, PA: 0, H: 0, AB: 0, on1: 0 };
    const sb = +a[B.SB] || 0, cs = +a[B.CS] || 0, hr = +a[B.HR] || 0; o.SB += sb; o.CS += cs; o.HR += hr; o.PA += +a[B.PA] || 0; o.H += +a[B.H] || 0; o.AB += +a[B.AB] || 0;
    o.on1 += (+a[B.H] || 0) - (+a[B.D] || 0) - (+a[B.T] || 0) - hr + (+a[B.BB] || 0) + (+a[B.HBP] || 0);
    pl[id] = { t: p.team, n: p.n, k: p.kkey || null, PA: +a[B.PA] || 0, SB: sb, CS: cs, HR: hr, spd: p.spd, pow: p.pow, pj: p.padjB || null }; }
  for (const [tid, o] of Object.entries(team)) { const st = S.st[tid] || [0, 0, 0]; o.G = st[0] + st[1] + st[2]; o.W = st[0]; o.L = st[1]; o.yr = sp[tid] || null; const T = N.L.teams[tid]; o.tend = T && T.tend ? T.tend.st : null; o.sty = T && T.sty; }
  fs.writeFileSync(outF, JSON.stringify({ spec, ok: r.ok, fin: fin.ok, ms: Number(process.hrtime.bigint()/1000000n) - t0, sp, team, pl, err: (H.errors || []).slice(0, 3) }));
  console.log(spec, 'ok', r.ok, 'ms', Number(process.hrtime.bigint()/1000000n) - t0); process.exit(0);
})().catch(e => { console.error(spec, e); process.exit(1); });
