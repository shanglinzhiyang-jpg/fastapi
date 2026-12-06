// 読みこみ直した直後に、エンジンの中の変数が、続けているゲームと同じか（キャッシュもふくめて全部を表示）
const path = require('path'), fs = require('fs');
const [hdir, save, d0 = '1'] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js');
const mk = () => new DotHeadless({ seed: 7, quiet: true });
const tmp = path.join(path.dirname(path.resolve(save)), 'memat_mid.json'); const A = mk(); A.loadSave(save); let B = mk(); B.loadSave(save); for (let i = 0; i < +d0; i++) { A._day(); B._day(); B.exportSave(tmp); B = mk(); B.loadSave(tmp); }
const src = fs.readFileSync(path.resolve(hdir) + '/engine.js', 'utf8'), s0 = src.indexOf('function NPB_factory(E)'); const names = new Set(); const re = /(?:^|[;{}\s,(])(?:let|var|const)?\s*([A-Za-z_$][A-Za-z0-9_$]{2,})\s*=[^=>]/gm; let m; while ((m = re.exec(src))) { if (m.index < s0) continue; names.add(m[1]); }
const enc = v => v instanceof Map ? { __map: [...v.entries()] } : v instanceof Set ? { __set: [...v] } : (ArrayBuffer.isView(v) ? { __ta: Array.from(v.length > 4096 ? v.subarray(0, 4096) : v), n: v.length, h: (() => { let x = 0; for (let i = 0; i < v.length; i++) x = (x * 31 + v[i]) >>> 0; return x; })() } : v);
const SKIP = /^(CUR_N|CUR_G|CUR_OUT|HM_LAST_N|HM_LAST)$/;
const snap = H => { const o = {}; for (const n of names) { if (SKIP.test(n)) continue; let v; try { v = H.ev(n); } catch (e) { continue; } if (typeof v === 'function' || v instanceof WeakMap || v === undefined) continue; try { const j = JSON.stringify(v, (k, x) => (x && typeof x === 'object') ? enc(x) : x); if (j !== undefined) o[n] = j; } catch (e) { } } return o; };
const sa = snap(A), sb = snap(B); const d = Object.keys(sa).filter(k => sa[k] !== sb[k]).map(k => [k, sa[k].length, (sb[k] || '').length]);
if (process.env.SHOW) for (const n of process.env.SHOW.split(',')) { console.log(n, 'A', String(sa[n]).slice(0, 300)); console.log(n, 'B', String(sb[n]).slice(0, 300)); }
console.log('scanned', names.size, 'compared', Object.keys(sa).length, 'differ', JSON.stringify(d));
process.exit(0);
