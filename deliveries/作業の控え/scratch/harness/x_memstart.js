// 試合のはじめ（finalStart のあと）の 1035 の状態が、続けた場合と読み直した場合で違うか
const path = require('path'), crypto = require('crypto');
const [hdir, save, d0 = '2', H0 = 'G', A0 = 'YB'] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js');
const mk = () => new DotHeadless({ seed: 7, quiet: true });
const A = mk(); A.loadSave(save); for (let i = 0; i < +d0; i++) A._day();
const tmp = path.join(path.dirname(path.resolve(save)), 'memstart_mid.json'); A.exportSave(tmp);
const B = mk(); B.loadSave(tmp);
const inst = H => { H.w.__st = []; H.ev(`(()=>{ const f0 = finalStart; finalStart = function (g, ctx, home, away) { const r = f0.apply(this, arguments);
  try { if (home && away && ((home.id || (home.T && home.T.id)) === ${JSON.stringify(H0)} || ctx.home === ${JSON.stringify(H0)})) { const enc = v => { try { return JSON.stringify(v, (k, x) => x instanceof Map ? { __map: [...x.entries()] } : x instanceof Set ? { __set: [...x] } : typeof x === 'function' ? 'fn' : (ArrayBuffer.isView(x) ? Array.from(x) : x)); } catch (e) { return 'ERR' + e.message; } };
    const o = {}; for (const k of Object.keys(g)) { if (k === 'final' || k === 'duel') { const s = g[k] || {}; for (const k2 of Object.keys(s)) o[k + '.' + k2] = enc(s[k2]); } else o[k] = enc(g[k]); }
    o.__home = enc(home); o.__away = enc(away); window.__st.push(o); } } catch (e) { window.__st.push({ err: String(e) }); } return r; }; return 1; })()`); };
inst(A); inst(B); A._day(); B._day();
const a = A.w.__st[0] || {}, b = B.w.__st[0] || {}; const h = s => crypto.createHash('sha1').update(String(s)).digest('hex').slice(0, 10);
const ks = [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(k => a[k] !== b[k]);
console.log(JSON.stringify({ na: A.w.__st.length, nb: B.w.__st.length, diffKeys: ks.map(k => [k, String(a[k]).length, String(b[k]).length, h(a[k]), h(b[k])]) }, null, 1));
for (const k of ks.slice(0, 3)) { const x = String(a[k]), y = String(b[k]); let i = 0; while (i < x.length && x[i] === y[i]) i++; console.log(k, 'at', i, '\nA:', x.slice(Math.max(0, i - 150), i + 150), '\nB:', y.slice(Math.max(0, i - 150), i + 150)); }
process.exit(0);
