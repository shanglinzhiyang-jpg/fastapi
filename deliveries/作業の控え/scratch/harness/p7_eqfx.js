// 診断（判定はしない）：回帰の p7_a2 の P7-EQ-phys の不合格の中身。2026-12-06 22:38。
// P7-EQ-phys は「土台の版には P7 で足した欄 play.fx が無い」前提（P7 の版の記録から fx を除いて土台と比べる）。r101f では土台に P7 のあとの headless141 を使ったので、土台にも fx がある（oldHasFx true）。
// ここでは、両方の版の打球の記録を (1) そのまま (2) 両方から fx を除いて 比べ、ちがう打球の数と最初の例を書く。
// node p7_eqfx.js <headless A> <headless B> <out.json> [seed=41] [days=3]
const path = require('path'), fs = require('fs');
const [hA, hB, outF, seedA, daysA] = process.argv.slice(2); const SEED = +(seedA || 41), DAYS = +(daysA || 3);
const run = async (hd) => { const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js'); const H = new DotHeadless({ seed: SEED, quiet: true }); await H.run({ command: 'newSeason', args: { team: 'G' } });
  const m = await H.run({ command: 'setPhysicsMode', args: { mode: 'physics-v1' } }); if (!m.ok) throw new Error('mode'); const a = await H.run({ command: 'advanceGames', args: { n: DAYS } }); if (!a.ok) throw new Error('adv'); H._act(); return JSON.parse(JSON.stringify(H.ev('BP2_S.log') || [])); };
(async () => { const A = await run(hA), B = await run(hB); const noFx = r => { const c = JSON.parse(JSON.stringify(r)); if (c && c.play) delete c.play.fx; return c; };
  const diff = (f) => { let n = 0, first = null; for (let i = 0; i < Math.max(A.length, B.length); i++) { const x = JSON.stringify(f(A[i])), y = JSON.stringify(f(B[i])); if (x !== y) { n++; if (!first) first = { i, a: x.slice(0, 400), b: y.slice(0, 400) }; } } return { n, first }; };
  const out = { a: path.basename(hA), b: path.basename(hB), seed: SEED, days: DAYS, n: [A.length, B.length], fxA: A.filter(r => r && r.play && r.play.fx).length, fxB: B.filter(r => r && r.play && r.play.fx).length, asIs: diff(r => r), bothNoFx: diff(noFx) };
  fs.writeFileSync(outF, JSON.stringify(out, null, 1)); console.log(JSON.stringify(out).slice(0, 1500)); process.exit(0); })().catch(e => { console.error('ERR', e.stack); process.exit(1); });
