// 記録の文（mode record）で O57zh4e と対照 e0 がどこでちがうかを見る（読むだけ）。node probe_rec.js <hdE> <hdE0> [games]
const path = require('path');
const [hdA, hdB, ng] = process.argv.slice(2), maxG = Number(ng || 2);
const run = async (H, command, args) => { const r = await H.run({ command, args: args || {} }); if (!r || r.ok === false) throw new Error(command + ' ' + JSON.stringify(r && (r.error || r.err))); return r; };
const strip = r => { const o = Object.assign({}, r); delete o.ok; delete o.ms; delete o.elapsedMs; delete o.requestId; return o; };
function diff(a, b, p, out) {
  if (out.length > 30) return;
  if (typeof a !== typeof b || a === null || b === null || typeof a !== 'object') { if (a !== b) out.push([p, JSON.stringify(a).slice(0, 200), JSON.stringify(b).slice(0, 200)]); return; }
  const ks = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const k of ks) diff(a[k], b[k], p + '.' + k, out);
}
(async () => {
  const mk = hd => { const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js'); return new DotHeadless({ seed: 601, quiet: true }); };
  const HA = mk(hdA), HB = mk(hdB);
  for (const H of [HA, HB]) { await run(H, 'newSeason', { team: 'G' }); await run(H, 'setCi4Mode', { mode: 'strict' }); }
  const seen = new Set(); let games = 0;
  for (let step = 0; step < 50 && games < maxG; step++) {
    await run(HA, 'advanceExactGames', { n: 1 }); await run(HB, 'advanceExactGames', { n: 1 });
    const recA = HA._N().S.ai1035.recent || [];
    for (const g of recA.filter(g => g && !seen.has(g.key))) {
      seen.add(g.key); games++;
      for (const tier of ['short', 'standard', 'detail']) {
        HA.ev('PRG2_MEMO.clear()'); HB.ev('PRG2_MEMO.clear()');
        const RA = strip(await run(HA, 'getPitchReasons', { game: g.key, tier, mode: 'record', limit: 5000 })), RB = strip(await run(HB, 'getPitchReasons', { game: g.key, tier, mode: 'record', limit: 5000 }));
        const out = []; diff(RA, RB, '', out);
        console.log('GAME', g.key, tier, 'diffs', out.length);
        for (const d of out.slice(0, 12)) console.log('  ', d[0], '\n     e :', d[1], '\n     e0:', d[2]);
      }
    }
  }
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
