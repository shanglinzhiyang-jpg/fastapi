const path = require('path'), fs = require('fs'), crypto = require('crypto');
const [hdir, save] = process.argv.slice(2); const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js');
const src = fs.readFileSync(path.resolve(hdir) + '/engine.js', 'utf8'), s0 = src.indexOf('function NPB_factory(E)'); const names = new Set(); const re = /(?:^|[;{}\s,])(let|var|const)?\s*([A-Z][A-Z0-9_]{2,})\s*=[^=]/gm; let m; while ((m = re.exec(src))) { if (m.index < s0) continue; names.add(m[2]); }
const enc = v => v instanceof Map ? { __map: [...v.entries()] } : v instanceof Set ? { __set: [...v] } : v;
const snap = H => { const o = {}; for (const n of names) { let v; try { v = H.ev(n); } catch (e) { continue; } if (typeof v === 'function' || v instanceof WeakMap) continue; try { const j = JSON.stringify(enc(v)); if (j !== undefined) o[n] = j; } catch (e) { } } return o; };
(async () => {
  const X = new DotHeadless({ seed: 11, quiet: true }); await X.run({ command: 'loadSave', args: { path: save } });
  const Y = new DotHeadless({ seed: 11, quiet: true }); await Y.run({ command: 'loadSave', args: { path: save } });
  const o = X.w.__injO = X.ev('simGameBody'), oa = X.w.__injA = X.ev('ensureAb'); let games = 0, inG = 0, k = 0;
  X.w.__inj = function* (...a) { const gi = ++games; const it = o.apply(this, a); let x; inG = gi; k = 0; try { x = it.next(); } finally { inG = 0; } while (!x.done) { const v = yield x.value; inG = gi; try { x = it.next(v); } finally { inG = 0; } } return x.value; };
  X.w.__injE = function () { if (inG === 3 && ++k === 80) throw new Error('inject'); return oa.apply(this, arguments); };
  X.ev('simGameBody = window.__inj'); X.ev('ensureAb = window.__injE');
  const r = await X.run({ command: 'advanceGames', args: { n: 6 } }); X.ev('simGameBody = window.__injO'); X.ev('ensureAb = window.__injA'); console.log('failed', !r.ok, r.error && r.error.code);
  const a = snap(X), b = snap(Y); const vd = Object.keys(a).filter(k => a[k] !== b[k]); console.log('VARDIFF', JSON.stringify(vd.map(k => [k, a[k].length, (b[k] || '').length, a[k].slice(0, 150), (b[k] || '').slice(0, 150)])).slice(0, 3000));
  const ia = JSON.parse(X.saveText()), ib = JSON.parse(Y.saveText()); console.log('image same', JSON.stringify(ia.state) === JSON.stringify(ib.state), ia.meta.rng === ib.meta.rng);
  process.exit(0);
})().catch(e => { console.log('ERR', e.stack); process.exit(1); });
