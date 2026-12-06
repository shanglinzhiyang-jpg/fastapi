const path = require('path'), crypto = require('crypto');
const [hdir, save, nA] = process.argv.slice(2); const half = Number(nA || 40);
const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js');
const h = o => crypto.createHash('sha256').update(JSON.stringify(o)).digest('hex').slice(0, 12);
const diff = (a, b, p, out) => { if (out.length > 10) return; if (JSON.stringify(a) === JSON.stringify(b)) return; if (a && b && typeof a === 'object' && typeof b === 'object') { for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) diff(a[k], b[k], p + '.' + k, out); } else out.push([p, String(JSON.stringify(a)).slice(0, 80), String(JSON.stringify(b)).slice(0, 80)]); };
const hm = H => { const s = H.ev('hmSnap')(H.G.state); return s.data; };
(async () => {
  const C = new DotHeadless({ seed: 11, quiet: true }); await C.run({ command: 'loadSave', args: { path: save } });
  let r = await C.run({ command: 'liveStart', args: { notify: ['every'] } }); for (let i = 0; i < half && r.ok && !r.done; i++) r = await C.run({ command: 'liveCommand', args: { command: {} } });
  const X = (await C.run({ command: 'liveExport' })).live;
  const D = new DotHeadless({ seed: 11, quiet: true }); const rs = await D.run({ command: 'liveResume', args: { live: X } }); console.log('stamp', rs.decision.stamp === r.decision.stamp);
  const d1 = []; diff(JSON.parse(JSON.stringify(C.G.state)), JSON.parse(JSON.stringify(D.G.state)), 'st', d1); console.log('STATE DIFF at pause', JSON.stringify(d1));
  const a = hm(C), b = hm(D); const ks = Object.keys(a).filter(k => h(a[k]) !== h(b[k])); console.log('HM DIFF keys', ks);
  for (const k of ks.slice(0, 4)) { const dd = []; diff(a[k], b[k], k, dd); console.log(k, JSON.stringify(dd).slice(0, 600)); }
  console.log('fxr', C._N().fxr, D._N().fxr);
  const fs = require('fs'); const src = fs.readFileSync(path.resolve(hdir) + '/engine.js', 'utf8'), s0 = src.indexOf('function NPB_factory(E)'); const names = new Set(); const re = /(?:^|[;{}\s,])(let|var|const)?\s*([A-Z][A-Z0-9_]{2,})\s*=[^=]/gm; let m; while ((m = re.exec(src))) { if (m.index < s0) continue; names.add(m[2]); }
  const enc = v => v instanceof Map ? { __map: [...v.entries()] } : v instanceof Set ? { __set: [...v] } : v; const snap = H => { const o = {}; for (const n of names) { let v; try { v = H.ev(n); } catch (e) { continue; } if (typeof v === 'function' || v instanceof WeakMap) continue; try { const j = JSON.stringify(enc(v)); if (j !== undefined) o[n] = j; } catch (e) { } } return o; };
  const sa = snap(C), sb = snap(D); const vd = Object.keys(sa).filter(k => sa[k] !== sb[k] && !/^(PT|HM_LAST|SV_UNDO|FX_N|ALOG_MEM)$/.test(k)); console.log('VARDIFF', vd.length, JSON.stringify(vd.map(k => [k, sa[k].slice(0, 120), (sb[k] || '').slice(0, 120)])).slice(0, 2500));
  process.exit(0);
})().catch(e => { console.log('ERR', e.stack); process.exit(1); });
