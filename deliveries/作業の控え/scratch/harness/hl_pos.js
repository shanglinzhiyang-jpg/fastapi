const { DotHeadless } = require('../headless/headless-api.js');
const H = new DotHeadless({ seed: 5 }); H.newSeason({ team: 'T', year: 1995 }); H.w.__ps = [];
H.ev(`{ const _a = apaHook; apaHook = function (ctx, x) { try { if (window.__ps.length < 6 && /^[遊中左]/.test(x.code)) { const T = x.f.T; window.__ps.push({ code: x.code, pos: JSON.stringify(T.pos).slice(0, 300), fdA: JSON.stringify(x.f._fdA).slice(0, 300), def: JSON.stringify(T.def).slice(0, 200), lineup: x.f.lineup }); } } catch (e) { window.__ps.push(String(e)); } return _a.apply(this, arguments); }; }`);
H._day(); console.log(JSON.stringify(H.w.__ps.slice(0, 3), null, 1).slice(0, 2500)); process.exit(0);
