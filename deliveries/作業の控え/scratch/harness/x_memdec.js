// 最初に違った1球（G-YB の2打席目・7球目）で、配球の判断の入力のどれが違うかを調べる
const path = require('path'), fs = require('fs'), crypto = require('crypto');
const [hdir, save, d0 = '2', bid = 'p211', pid = 'p41'] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js');
const mk = () => new DotHeadless({ seed: 7, quiet: true });
const A = mk(); A.loadSave(save); for (let i = 0; i < +d0; i++) A._day();
const tmp = path.join(path.dirname(path.resolve(save)), 'memdec_mid.json'); A.exportSave(tmp);
const B = mk(); B.loadSave(tmp);
const h = s => crypto.createHash('sha1').update(s).digest('hex').slice(0, 10);
const inst = H => { H.w.__decLog = []; H.ev(`(()=>{ const _ld = leadDecision; leadDecision = function (st, policy, seed, rates) { const d = _ld.apply(this, arguments);
  try { if (st && st.b && st.p && st.b.id === ${JSON.stringify(bid)} && st.p.id === ${JSON.stringify(pid)} && window.__decLog.length < 40) { const enc = v => { try { return JSON.stringify(v, (k, x) => x instanceof Map ? { __map: [...x.entries()] } : x instanceof Set ? { __set: [...x] } : (typeof x === 'function' ? 'fn' : (ArrayBuffer.isView(x) ? Array.from(x) : x))); } catch (e) { return 'ERR ' + e.message; } };
    const parts = {}; for (const k of Object.keys(st)) { if (k === 'ctx' || k === 'g' || k === 'F' || k === 'Bt') continue; parts[k] = enc(st[k]); } const F = st.F || {}, Bt = st.Bt || {}; for (const k of Object.keys(F)) { if (k === 'T') { for (const k2 of Object.keys(F.T || {})) parts['F.T.' + k2] = enc(F.T[k2]); continue; } parts['F.' + k] = enc(F[k]); } for (const k of Object.keys(Bt)) { if (k === 'T') { for (const k2 of Object.keys(Bt.T || {})) parts['Bt.T.' + k2] = enc(Bt.T[k2]); continue; } parts['Bt.' + k] = enc(Bt[k]); } parts.__ENV = enc(typeof ENV_CUR !== 'undefined' ? ENV_CUR : null); parts.__UMP = enc(typeof UMP_CUR !== 'undefined' ? UMP_CUR : null); parts.__BALL = enc(BALL_CUR); parts.__ctxkeys = enc(Object.keys(st.ctx || {})); const cx = st.ctx || {}; for (const k of ['ball','md','kind','round','dh','park','wind','temp','env','lz']) parts['ctx.' + k] = enc(cx[k]);
    const g = st.g || {}; const gp = {}; for (const k of Object.keys(g)) { if (k === 'final') { const f = g.final || {}; for (const k2 of Object.keys(f)) gp['final.' + k2] = enc(f[k2]); continue; } gp['g.' + k] = enc(g[k]); }
    window.__decLog.push({ n: st.cnt && st.cnt.n, cnt: st.cnt, parts, gp, d: enc({ i: d.initial, a: d.agreed, rj: d.rejects, src: d.source }) }); } } catch (e) { window.__decLog.push({ err: String(e) }); }
  return d; }; return 1; })()`); };
inst(A); inst(B); A._day(); B._day();
const la = A.w.__decLog, lb = B.w.__decLog; const out = { na: la.length, nb: lb.length, rows: [] };
for (let i = 0; i < Math.min(la.length, lb.length, 12); i++) { const a = la[i], b = lb[i]; if (a.err || b.err) { out.rows.push({ i, err: a.err || b.err }); continue; }
  const dk = [...new Set([...Object.keys(a.parts), ...Object.keys(b.parts)])].filter(k => a.parts[k] !== b.parts[k]); const gk = [...new Set([...Object.keys(a.gp), ...Object.keys(b.gp)])].filter(k => a.gp[k] !== b.gp[k]);
  out.rows.push({ i, n: a.n, cnt: a.cnt, sameDecision: a.d === b.d, dA: a.d, dB: b.d, diffSt: dk.map(k => [k, String(a.parts[k]).slice(0, 160), String(b.parts[k]).slice(0, 160)]), diffG: gk.map(k => [k, String(a.gp[k]).length, String(b.gp[k]).length, h(String(a.gp[k])), h(String(b.gp[k]))]) }); if (dk.length || gk.length) break; }
console.log(JSON.stringify(out, null, 1).slice(0, 10000));
process.exit(0);
