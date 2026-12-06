// 続けて進めたゲームの状態のうち、セーブ（JSON）で元に戻らないもの：Map・Set・NaN・Infinity・undefined・関数・同じものを2か所から参照
// node x_memwalk.js <headlessDir> <save.json> [days]
const path = require('path');
const [hdir, save, d0 = '2'] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js');
const H = new DotHeadless({ seed: 7, quiet: true }); H.loadSave(save); for (let i = 0; i < +d0; i++) H._day();
const st = H.G.state, seen = new Map(), bad = { map: [], set: [], nan: [], inf: [], undef: [], fn: [], date: [], shared: [], negz: [], proto: [] };
const push = (k, v) => { if (bad[k].length < 25) bad[k].push(v); else bad[k].more = (bad[k].more || 0) + 1; };
(function walk(v, p, d) {
  if (d > 40) return; if (v === null) return; const t = typeof v;
  if (t === 'number') { if (Number.isNaN(v)) push('nan', p); else if (!Number.isFinite(v)) push('inf', p); else if (Object.is(v, -0)) push('negz', p); return; }
  if (t === 'undefined') { push('undef', p); return; } if (t === 'function') { push('fn', p); return; } if (t !== 'object') return;
  if (seen.has(v)) { push('shared', p + '  ==  ' + seen.get(v)); return; } seen.set(v, p);
  if (v instanceof Map) { push('map', p + ` (${v.size})`); return; } if (v instanceof Set) { push('set', p + ` (${v.size})`); return; } if (v instanceof Date) { push('date', p); return; }
  if (Array.isArray(v)) { for (let i = 0; i < v.length; i++) walk(v[i], p + '[' + i + ']', d + 1); return; }
  const pr = Object.getPrototypeOf(v); if (pr && pr !== Object.prototype) push('proto', p + ' ' + (pr.constructor && pr.constructor.name));
  for (const k of Object.keys(v)) walk(v[k], p + '.' + k, d + 1);
})(st, 'state', 0);
for (const k of Object.keys(bad)) if (!bad[k].length) delete bad[k];
console.log(JSON.stringify(bad, null, 1).slice(0, 12000));
process.exit(0);
