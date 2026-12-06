const { chromium } = require('playwright');
const FN = `(() => { let x = 88172645; const r = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
 const out = { sq: [], i3: [], i7: [], d74: [], p2: [] }; for (let i = 0; i < 20000; i++) { const a = r() * 10 - 5; out.sq.push(a ** 2); out.i3.push(a ** 3); out.i7.push(Math.pow(a, 7)); out.d74.push(.74 ** (i % 13)); out.p2.push(Math.pow(a, 2)); } return out; })()`;
(async () => { const n = eval(FN); const b = await chromium.launch(); const p = await b.newPage(); const c = await p.evaluate(FN); await b.close();
  const res = {}; for (const k in n) { let d = 0; for (let i = 0; i < n[k].length; i++) if (!Object.is(n[k][i], c[k][i])) d++; res[k] = d; } console.log(JSON.stringify(res)); process.exit(0); })();
