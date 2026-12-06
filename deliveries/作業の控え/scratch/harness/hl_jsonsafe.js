const { DotHeadless } = require('../headless/headless-api.js');
const H = new DotHeadless({ seed: 11 }); H.newSeason({ team: 'T', year: 1995, luckyZone: true, games: 130 }); for (let i = 0; i < 6; i++) H._day();
const out = []; const seen = new Set();
const walk = (v, p) => { if (out.length > 5000) return; if (typeof v === 'number') { if (!Number.isFinite(v)) out.push([p, String(v)]); return; } if (typeof v === 'function') { out.push([p, 'function']); return; } if (v === undefined) { out.push([p, 'undefined']); return; } if (!v || typeof v !== 'object') return; if (seen.has(v)) { out.push([p, 'shared-ref']); return; } seen.add(v);
  if (v instanceof Map || v instanceof Set || v instanceof Date || ArrayBuffer.isView(v)) { out.push([p, v.constructor.name]); return; }
  if (Array.isArray(v)) { for (let i = 0; i < v.length; i++) { if (!(i in v)) { out.push([p + '[' + i + ']', 'hole']); continue; } walk(v[i], p + '[' + i + ']'); } return; }
  for (const k of Object.getOwnPropertyNames(v)) { const d = Object.getOwnPropertyDescriptor(v, k); if (!d.enumerable) { if (k === "__tr5ex") { (globalThis.TR5 = (globalThis.TR5 || 0) + 1); continue; } out.push([p + '.' + k, 'non-enumerable']); continue; } if (d.get) { out.push([p + '.' + k, 'getter']); continue; } if (v[k] === undefined) continue; walk(v[k], p + '.' + k); }
  if (Object.getPrototypeOf(v) !== Object.prototype && !Array.isArray(v) && Object.getPrototypeOf(v) !== null) out.push([p, 'proto:' + (v.constructor && v.constructor.name)]); };
walk(H.G.state, 'state');
const byKind = {}; for (const [p, k] of out) (byKind[k] = byKind[k] || []).push(p);
for (const [k, ps] of Object.entries(byKind)) console.log(k, ps.length, JSON.stringify(ps.slice(0, 12)));
process.exit(0);
