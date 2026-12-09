// 試し：hlPrg2 の写し（JSON の往復）と、文字列を作らない写しの速さと同じさ
const path = require('path'); const hd = process.argv[2];
const run = async (H, command, args) => { const r = await H.run({ command, args: args || {} }); if (!r || r.ok === false) throw new Error(command); return r; };
const cl = v => { if (v === null) return null; const t = typeof v; if (t === 'string' || t === 'boolean') return v; if (t === 'number') return Number.isFinite(v) ? (v === 0 ? 0 : v) : null;
  if (t === 'bigint') throw new TypeError('BigInt'); if (t !== 'object') return undefined; if (typeof v.toJSON === 'function') return cl(v.toJSON());
  if (Array.isArray(v)) { const o = new Array(v.length); for (let i = 0; i < v.length; i++) { const y = cl(v[i]); o[i] = y === undefined ? null : y; } return o; }
  const o = {}; for (const k of Object.keys(v)) { const y = cl(v[k]); if (y !== undefined) { if (k === '__proto__') Object.defineProperty(o, k, { value: y, enumerable: true, writable: true, configurable: true }); else o[k] = y; } } return o; };
(async () => {
  const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
  const H = new DotHeadless({ seed: 601, quiet: true }); await run(H, 'newSeason', { team: 'G' }); await run(H, 'setCi4Mode', { mode: 'strict' });
  for (let i = 0; i < 4; i++) await run(H, 'advanceExactGames', { n: 1 });
  const N = H._N(), f = H.ev('prg2Reasons'), d = H.ev('prg2Dict'); const rs = [f(N, {}), f(N, { tier: 'detail' }), d(N)];
  for (const r of rs) { const a = JSON.stringify(JSON.parse(JSON.stringify(r))), b = JSON.stringify(cl(r)); console.log('same', a === b, a.length); }
  const hr = () => Number(process.hrtime.bigint()) / 1e6; let x = 0;
  for (let rep = 0; rep < 3; rep++) { let t0 = hr(); for (let i = 0; i < 30; i++) x += JSON.parse(JSON.stringify(rs[0])).games.length; const tj = hr() - t0;
    t0 = hr(); for (let i = 0; i < 30; i++) x += cl(rs[0]).games.length; const tc = hr() - t0; console.log('json ms/call', (tj / 30).toFixed(2), 'clone ms/call', (tc / 30).toFixed(2)); }
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
