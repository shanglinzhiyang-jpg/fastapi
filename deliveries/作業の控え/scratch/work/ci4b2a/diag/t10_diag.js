// T10 (5) の調べ（判定に使わない）：10試合続けて vs 5試合→セーブ→読みこみ→5試合 のセーブの文字のちがう所を出す。
// node t10_diag.js <headlessDir> <mode:legacy|strict> <workDir> [seed]
const fs = require('fs'), path = require('path');
const [hd, mode, W, sd] = process.argv.slice(2); const seed = Number(sd || 61);
const mk = () => { const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js'); return new DotHeadless({ seed, quiet: true }); };
const must = async (H, c, a) => { const r = await H.run({ command: c, args: a || {} }); if (!r || r.ok === false) throw new Error(c + ' ' + JSON.stringify(r && r.error)); return r; };
function diff(a, b, p, out) { if (out.length > 40) return; if (typeof a !== typeof b || Array.isArray(a) !== Array.isArray(b) || a === null || b === null || typeof a !== 'object') { if (JSON.stringify(a) !== JSON.stringify(b)) out.push([p, JSON.stringify(a).slice(0, 160), JSON.stringify(b).slice(0, 160)]); return; }
  const ks = new Set([...Object.keys(a), ...Object.keys(b)]); for (const k of ks) diff(a[k], b[k], p + '.' + k, out); }
(async () => {
  fs.mkdirSync(W, { recursive: true }); const f5 = path.join(W, mode + '_5.json');
  const A = mk(); await must(A, 'newSeason', { team: 'G' }); if (mode !== 'legacy') await must(A, 'setCi4Mode', { mode }); await must(A, 'advanceGames', { n: 10 }); const a = A.saveText();
  const B1 = mk(); await must(B1, 'newSeason', { team: 'G' }); if (mode !== 'legacy') await must(B1, 'setCi4Mode', { mode }); await must(B1, 'advanceGames', { n: 5 }); await must(B1, 'exportSave', { path: f5 });
  const B2 = mk(); await must(B2, 'loadSave', { path: f5 }); await must(B2, 'advanceGames', { n: 5 }); const b = B2.saveText();
  fs.writeFileSync(path.join(W, mode + '_a.txt'), a); fs.writeFileSync(path.join(W, mode + '_b.txt'), b);
  let ja, jb; try { ja = JSON.parse(a); jb = JSON.parse(b); } catch (e) { console.log('NOT_JSON', e.message); }
  const out = []; if (ja) diff(ja, jb, '', out);
  console.log('T10DIAG', hd, mode, 'same=' + (a === b), 'lenA=' + a.length, 'lenB=' + b.length, 'diffs=' + out.length);
  for (const d of out) console.log('  ', d[0], '|', d[1], '|', d[2]);
})().catch(e => { console.log('ERR', e.message); process.exit(1); });
