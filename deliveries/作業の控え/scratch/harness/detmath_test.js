const { chromium } = require('playwright'); const fs = require('fs');
const SRC = fs.readFileSync(__dirname + '/../build/detmath_src.js', 'utf8');
const GEN = `(function(D){ let x = 1234567; const r = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
 const g = { tiny: () => (r() - .5) * 1e-9, small: () => (r() - .5) * 4, mid: () => (r() - .5) * 200, big: () => (r() - .5) * 2e6, huge: () => (r() - .5) * 1e18, pos: () => r() * 1e3, pos2: () => r() * 3, wide: () => D.pow(10, r() * 600 - 300) * (r() < .5 ? -1 : 1), int: () => Math.round((r() - .5) * 40) };
 const cases = { exp: [['small'], ['mid'], ['tiny'], ['wide']], log: [['pos'], ['pos2'], ['wide']], log10: [['pos'], ['wide']], log2: [['pos'], ['wide']], pow: [['pos2', 'small'], ['pos', 'small'], ['small', 'int'], ['pos2', 'mid'], ['wide', 'small'], ['small', 'small']], sin: [['small'], ['mid'], ['big'], ['huge'], ['tiny']], cos: [['small'], ['mid'], ['big'], ['tiny']], tan: [['small'], ['mid'], ['big'], ['tiny']], atan: [['small'], ['mid'], ['wide']], atan2: [['small', 'small'], ['mid', 'small'], ['wide', 'wide']], hypot: [['small', 'small'], ['mid', 'mid']] };
 const special = [0, -0, 1, -1, 2, -2, 0.5, -0.5, 3, 10, 100, 1000, 1e22, Infinity, -Infinity, NaN, Math.PI, Math.PI / 2, Math.PI / 4, -Math.PI, 709.78, -745.2, 1e-310, 5e-324, 1.7976931348623157e308, 0.74, 1.83];
 const out = {}; for (const f in cases) { const ins = [], v = [], nat = []; for (const sig of cases[f]) for (let i = 0; i < 6000; i++) ins.push(sig.map(s => g[s]())); for (const a of special) { if (D[f].length >= 2 || f === 'pow' || f === 'atan2' || f === 'hypot') for (const b of special) ins.push([a, b]); else ins.push([a]); } for (const a of ins) { v.push(D[f](...a)); nat.push(Math[f](...a)); } out[f] = { ins, v, nat }; } return out; })`;
const ulp = (a, b) => { if (Object.is(a, b)) return 0; if (a !== a || b !== b) return Infinity; if (!isFinite(a) || !isFinite(b)) return Infinity; const F = new Float64Array([a, b]), I = new BigInt64Array(F.buffer); const o = v => v < 0n ? -(v & 0x7fffffffffffffffn) : v; const d = o(I[0]) - o(I[1]); return Number(d < 0n ? -d : d); };
(async () => {
  const D = eval(SRC); const n = eval(GEN)(D);
  const b = await chromium.launch(); const p = await b.newPage(); const c = await p.evaluate(`(${GEN})(${SRC})`); await b.close();
  const rep = {}; let bad = 0;
  for (const f in n) { let crossDiff = 0, maxUlp = 0, exact = 0, worst = null, specialBad = []; const N = n[f].v.length;
    for (let i = 0; i < N; i++) { if (!Object.is(n[f].v[i], c[f].v[i])) crossDiff++; const u = ulp(n[f].v[i], n[f].nat[i]); if (u === 0) exact++; else if (u > maxUlp) { maxUlp = u; worst = [n[f].ins[i], n[f].v[i], n[f].nat[i]]; } if (i >= N - 27 * 27 && u > 2 && !(f === 'hypot')) specialBad.push([n[f].ins[i], n[f].v[i], n[f].nat[i]]); }
    rep[f] = { N, crossDiff, exactVsNodeNative: +(exact / N).toFixed(4), maxUlp, worst: maxUlp > 2 ? worst : undefined, specialBad: specialBad.slice(0, 4) }; if (crossDiff) bad++; }
  console.log(JSON.stringify(rep, null, 1)); console.log('cross-engine identical:', bad === 0); process.exit(0);
})();
