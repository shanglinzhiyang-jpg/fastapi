// T10 (5) の調べの版2（CI4 本体B-2a-2。計画 §1.2 の軽の指摘5。判定に使わない）。版1（結果/b2a/diag/t10_diag.js）は、片方にしか無い鍵があると
//   JSON.stringify(undefined) が undefined になって .slice で止まり（「ERR Cannot read properties of undefined (reading 'slice')」）、legacy の調べの出力が落ちていた。
//   版2 は無い側を「(無い)」と書く。ほかは版1 と同じ（B-2a の T10 版1 の誤りの再現のため、advanceGames〔n 試合以上〕で 10 と 5＋5 を比べる）。書いた時刻はファイルの保存の時刻を見ること。
// 直し（2026-12-08、保存の時刻を見ること）：最後に process.exit(0) を足した（出力のあとも node が終わらず、列 c が timeout まで待っていた）。
// node t10_diag_v2.js <headlessDir> <mode:legacy|strict> <workDir> [seed]
const fs = require('fs'), path = require('path');
const [hd, mode, W, sd] = process.argv.slice(2); const seed = Number(sd || 61);
const mk = () => { const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js'); return new DotHeadless({ seed, quiet: true }); };
const must = async (H, c, a) => { const r = await H.run({ command: c, args: a || {} }); if (!r || r.ok === false) throw new Error(c + ' ' + JSON.stringify(r && r.error)); return r; };
const js = v => v === undefined ? '(無い)' : JSON.stringify(v).slice(0, 160);
function diff(a, b, p, out) { if (out.length > 40) return; if (typeof a !== typeof b || Array.isArray(a) !== Array.isArray(b) || a === null || b === null || typeof a !== 'object') { if (js(a) !== js(b)) out.push([p, js(a), js(b)]); return; }
  const ks = new Set([...Object.keys(a), ...Object.keys(b)]); for (const k of ks) diff(a[k], b[k], p + '.' + k, out); }
(async () => {
  fs.mkdirSync(W, { recursive: true }); const f5 = path.join(W, mode + '_5.json');
  const A = mk(); await must(A, 'newSeason', { team: 'G' }); if (mode !== 'legacy') await must(A, 'setCi4Mode', { mode }); await must(A, 'advanceGames', { n: 10 }); const a = A.saveText();
  const B1 = mk(); await must(B1, 'newSeason', { team: 'G' }); if (mode !== 'legacy') await must(B1, 'setCi4Mode', { mode }); await must(B1, 'advanceGames', { n: 5 }); await must(B1, 'exportSave', { path: f5 });
  const B2 = mk(); await must(B2, 'loadSave', { path: f5 }); await must(B2, 'advanceGames', { n: 5 }); const b = B2.saveText();
  let ja, jb; try { ja = JSON.parse(a); jb = JSON.parse(b); } catch (e) { console.log('NOT_JSON', e.message); }
  const out = []; if (ja) diff(ja, jb, '', out);
  console.log('T10DIAG2', path.basename(hd), mode, 'same=' + (a === b), 'lenA=' + a.length, 'lenB=' + b.length, 'diffs=' + out.length, 'dayA=' + A.G.state.day, 'dayB=' + B2.G.state.day);
  for (const d of out) console.log('  ', d[0], '|', d[1], '|', d[2]);
  process.exit(0);   // 2026-12-08 13:37 足した：ヘッドレスの入れ物が残っていると node が終わらず、timeout（1800 秒）まで待っていた。出力は変わらない
})().catch(e => { console.log('ERR', e.message); process.exit(1); });
