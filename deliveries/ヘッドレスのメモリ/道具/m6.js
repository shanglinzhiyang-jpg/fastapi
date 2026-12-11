// M6：1試合で状態のどこが変わるか（上の段のキーごとの JSON の大きさ・変わった割合）と、差分を求める費用
const path = require('path'), fs = require('fs'); const [HD, SAVE, OUT] = process.argv.slice(2); const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
const now = () => Number(process.hrtime.bigint()) / 1e6;
const parts = (o, pre, depth, acc) => { for (const k of Object.keys(o || {})) { const v = o[k], key = pre ? pre + '.' + k : k; if (depth > 0 && v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length > 1 && Object.keys(v).length < 400) parts(v, key, depth - 1, acc); else acc[key] = JSON.stringify(v) || ''; } return acc; };
(async () => { const H = new DotHeadless({ seed: 501, logs: false, quiet: true }); H.loadSave(SAVE); const o = {};
  let t = now(); const A = parts(H.G.state, '', 2, {}); o.partsMs = Math.round(now() - t); const totalA = Object.values(A).reduce((a, s) => a + s.length, 0);
  H.advanceExactGames(1); t = now(); const B = parts(H.G.state, '', 2, {}); o.parts2Ms = Math.round(now() - t);
  let changed = 0, same = 0, nCh = 0, nSame = 0; const big = []; for (const k of new Set([...Object.keys(A), ...Object.keys(B)])) { const a = A[k] || '', b = B[k] || ''; if (a === b) { same += b.length; nSame++; } else { changed += b.length; nCh++; big.push([k, b.length, b.length - a.length]); } }
  big.sort((x, y) => y[1] - x[1]); o.totalChars = totalA; o.changedChars = changed; o.sameChars = same; o.changedShare = +(changed / (changed + same)).toFixed(3); o.nParts = nCh + nSame; o.nChanged = nCh; o.topChanged = big.slice(0, 15);
  t = now(); JSON.stringify(H.G.state); o.stringifyMs = Math.round(now() - t);
  fs.writeFileSync(OUT, JSON.stringify(o, null, 1)); console.log(JSON.stringify({ ...o, topChanged: o.topChanged.slice(0, 6) })); process.exit(0); })();
