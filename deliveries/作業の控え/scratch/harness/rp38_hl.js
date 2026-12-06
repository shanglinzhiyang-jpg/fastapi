// 修正38：「好成績で、来季も現役を続ける」の経歴の成績が、シーズンの最後の成績と同じになる（前は9月の判定のときの成績）
// node rp38_hl.js <headless(new)> <headless(old)> <out.json>
const path = require('path'), fs = require('fs');
const [dN, dO, outF] = process.argv.slice(2);
const R = []; const T = (id, name, ok, d) => { R.push({ id, name, ok: !!ok, d }); console.log((ok ? 'PASS ' : 'FAIL ') + id + ' ' + name + ' ' + JSON.stringify(d).slice(0, 1500)); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
async function run(dir, seed, cfg) {
  const { DotHeadless: D } = require(path.resolve(dir) + '/headless-api.js');
  const H = new D({ seed, quiet: true }); await H.run({ command: 'newSeason', args: cfg }); await H.run({ command: 'finishSeason' });
  const N = H._N(), S = N.S, y = S.y, ev = s => H.ev(s);
  // シーズンの最後の成績（選手カードの上の「今季」と同じ S.ps / S.bs）
  const fin = {}; for (const p of Object.values(N.L.players)) { if (!Array.isArray(p.hx)) continue; const e = p.hx.find(x => x[0] === y && /来季も現役を続ける/.test(x[1])); if (!e) continue; fin[p.id] = { n: p.n, pos: p.pos, sep: e[1], final: ev('rpLine')(S, p) }; }
  const r1 = await H.run({ command: 'finishPostseason' });
  // オフを1日ずつ進めて、年度が替わるまで（ai-offseason.js の「offseason advance」と同じ進め方）
  let r2 = 'ok', d = 0; try { for (; d < 400 && H._N().S && H._N().S.y === y; d++) { H._act(); H.G.soloNextDay(); H.G.morningNotes = []; } } catch (e) { r2 = String(e).slice(0, 300); }
  const N2 = H._N(); const after = {}; for (const id of Object.keys(fin)) { const p = N2.L.players[id]; const e = p && (p.hx || []).find(x => x[0] === y && /来季も現役を続ける/.test(x[1])); after[id] = e ? e[1] : null; }
  return { y, y2: N2.S && N2.S.y, fin, after, r2, days: d };
}
(async () => {
  for (const [lbl, cfg, seed] of [['2004年 巨人', { team: 'G' }, 31], ['2011年 日本ハム', { team: 'F', leagueYear: 2011 }, 32]]) {
    const n = await run(dN, seed, cfg), o = await run(dO, seed, cfg);
    const ids = Object.keys(n.fin), rows = ids.map(id => { const f = n.fin[id], want = `好成績（${String(f.final).replace(/^今季の/, `${n.y}年の`)}）`; return { n: f.n, sep: f.sep, final: f.final, after: n.after[id], ok: !!n.after[id] && n.after[id].includes(want), changed: n.after[id] !== f.sep }; });
    const orows = Object.keys(o.fin).map(id => ({ n: o.fin[id].n, sep: o.fin[id].sep, after: o.after[id], final: o.fin[id].final }));
    T('RP38-' + seed, `${lbl}：9月に「好成績で来季も現役」になった選手の経歴が、年度が替わると、その年の最後の成績（「${n.y}年の」）に書きかわる。前の版は9月の成績のまま`, n.y2 === n.y + 1 && ids.length >= 1 && rows.every(r => r.ok) && orows.every(r => r.after === r.sep),
      { y: n.y, nextY: n.y2, n: ids.length, rows: rows.slice(0, 6), oldSample: orows.slice(0, 3), oldDiffer: orows.filter(r => !r.sep.includes(String(r.final).replace(/^今季の/, ''))).length });
  }
  console.log(`${R.filter(x => x.ok).length}/${R.length} PASS`); process.exit(0);
})().catch(e => { console.error(e); T('RP38-CRASH', '試験が最後まで動く', false, String(e && e.stack || e).slice(0, 800)); process.exit(1); });
