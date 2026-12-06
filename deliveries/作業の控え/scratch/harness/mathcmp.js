const { chromium } = require('playwright');
const FN = `(() => { let x = 2463534242; const r = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
 const fs = { exp: a => Math.exp(a * 20 - 10), log: a => Math.log(a * 100 + 1e-9), pow: (a, b) => Math.pow(a * 3, b * 4 - 2), pow2: (a, b) => (a * 3) ** (b * 4 - 2), sqrt: a => Math.sqrt(a * 50), sin: a => Math.sin(a * 10), cos: a => Math.cos(a * 10), tan: a => Math.tan(a), atan: a => Math.atan(a * 10 - 5), atan2: (a, b) => Math.atan2(a - .5, b - .5), tanh: a => Math.tanh(a * 6 - 3), log10: a => Math.log10(a * 1000), log2: a => Math.log2(a * 1000), cbrt: a => Math.cbrt(a * 100), hypot: (a, b) => Math.hypot(a * 9, b * 7), exp1: a => Math.expm1(a * 2 - 1), log1p: a => Math.log1p(a * 4), asin: a => Math.asin(a * 2 - 1), acos: a => Math.acos(a * 2 - 1), sinh: a => Math.sinh(a * 4 - 2), cosh: a => Math.cosh(a * 4 - 2) };
 const out = {}; for (const k in fs) { const v = []; for (let i = 0; i < 20000; i++) v.push(fs[k](r(), r())); out[k] = v; } return out; })()`;
(async () => {
  const n = eval(FN); const b = await chromium.launch(); const p = await b.newPage(); const c = await p.evaluate(FN); await b.close();
  const res = {}; for (const k in n) { let d = 0, ex = null; for (let i = 0; i < n[k].length; i++) if (!Object.is(n[k][i], c[k][i])) { d++; if (!ex) ex = [n[k][i], c[k][i]]; } res[k] = d ? [d, ex] : 0; }
  console.log(JSON.stringify(res)); process.exit(0);
})();
