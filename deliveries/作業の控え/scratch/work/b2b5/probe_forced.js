// 2.2b-5 の下調べ（判定には使わない）：自分の球団の行の forced・source・exception・risk の組み合わせを数える。
// node probe_forced.js <headlessDir> <save.json> <days> <out.json>
const fs = require('fs'), path = require('path');
const [hd, sv, dS, outF] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
(async () => {
  const H = new DotHeadless({ seed: 31, quiet: true });
  const r = await H.run({ command: 'loadSave', args: { path: path.resolve(sv) } }); if (r.ok === false) throw new Error(JSON.stringify(r.error));
  const tally = new Map(), samp = {}, seen = new Set();
  for (let d = 0; d < +dS; d++) {
    const s = await H.run({ command: 'advanceGames', args: { n: 1 } }); if (s.ok === false) throw new Error(JSON.stringify(s.error));
    const h = await H.run({ command: 'getOwnSignHistory', args: {} });
    for (const g of h.games || []) { if (seen.has(g.key)) continue; seen.add(g.key); for (const x of g.rows || []) {
      const k = [x.forced, x.source, x.exception, x.risk === null ? 'riskNull' : 'risk'].join('|'); tally.set(k, (tally.get(k) || 0) + 1);
      if (!samp[k]) samp[k] = { key: g.key, pa: x.pa, n: x.n, req: x.req, ag: x.ag, reject: x.reject, k: x.k, result: x.result }; } }
    // 同じ試合は1回だけ数える（試合の key で見分ける。日の途中の試合が無い advanceGames の後だけ読む）
  }
  const o = { hd: path.basename(path.resolve(hd)), days: +dS, games: seen.size, tally: Object.fromEntries(tally), samp };
  fs.writeFileSync(outF, JSON.stringify(o, null, 1)); console.log('PROBE', JSON.stringify(o.tally));
  process.exit(0);
})().catch(e => { console.error('ERR', e); process.exit(1); });
