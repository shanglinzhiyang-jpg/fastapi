const { DotHeadless } = require('../headless/headless-api.js');
const H = new DotHeadless({ seed: 5 }); H.newSeason({ team: 'T', year: 1995 }); H.w.__cs = {}; H.w.__fk = null;
H.ev(`{ const _a = apaHook; apaHook = function (ctx, x) { try { const k = x.c + '|' + x.code; window.__cs[k] = (window.__cs[k] || 0) + 1; if (!window.__fk) { const f = x.f || {}; window.__fk = { f: Object.keys(f), x: Object.keys(x), samp: Object.fromEntries(Object.keys(f).map(k => { let v = f[k]; let d; try { d = Array.isArray(v) ? 'arr' + v.length + ':' + JSON.stringify(v.slice(0, 3)).slice(0, 160) : v && typeof v === 'object' ? 'obj:' + Object.keys(v).slice(0, 12).join(',') : String(v).slice(0, 40); } catch (e) { d = 'ERR'; } return [k, d]; })) }; } } catch (e) { } return _a.apply(this, arguments); }; }`);
H._day();
console.log(JSON.stringify(H.w.__fk)); console.log(Object.entries(H.w.__cs).sort((a, b) => b[1] - a[1]).slice(0, 60).map(x => x.join(':')).join('  '));
process.exit(0);
