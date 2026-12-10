// 盗塁の場面の守る側の値を球団ごとに平均する：node probe.js <HD> <seed> <自分の球団> <試合数>
const path = require('path');
const [HD, seed, team, n] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(HD, 'headless-api.js'));
const h = new DotHeadless({ enginePath: path.resolve(HD, 'engine.js'), seed: +seed });
h.newSeason({ team });
h.ev(`(function(){ window.__PR = {}; const _b = sbBase; sbBase = function (Bt, F, rp, st, qk, kn, m0, P) { const r = _b.apply(this, arguments);
  try { const t = F.T.id, o = window.__PR[t] || (window.__PR[t] = { n: 0, carm: 0, csA: 0, pop: 0, cthr: 0, qk: 0, st: 0, sp: 0, r: 0, keys: '' }); o.n++; o.carm += num(F.T.carm, 50); o.csA += num(F.T.csA, 50); o.pop += num(F.T.pop, 50); o.cthr += num(F.T.cthr, 50); o.qk += num(qk); o.st += num(st); const spv = sbSp(rp, st, qk, F.T); o.sp += spv; o.r += r; o.ecs = num(o.ecs) + r * (1 - spv); o.er = num(o.er) + r; if (!o.keys) o.keys = Object.keys(F.T).filter(k => /c|arm|pop|thr/.test(k)).slice(0, 30).join(','); } catch (e) { }
  return r; };
  window.__AC = {}; const _f = fdEv; fdEv = function (ctx, F, kind, o) { try { if ((kind === 'SB' || kind === 'CS') && F && F.T) { const a = window.__AC[F.T.id] || (window.__AC[F.T.id] = [0, 0, 0, 0]); a[kind === 'CS' ? 1 : 0]++; if (ctx.live) a[2]++; if (typeof LV !== 'undefined' && (ctx.home === tmMyTeam(window.__game.state.npb) || ctx.away === tmMyTeam(window.__game.state.npb))) a[3]++; } } catch (e) { } return _f.apply(this, arguments); }; })()`);
h.advanceExactGames(+n);
const r = h.ev(`(function(){ const o = {}; for (const [t, v] of Object.entries(window.__PR)) o[t] = ['carm', 'csA', 'pop', 'cthr', 'qk', 'st', 'sp', 'r'].map(k => +(v[k] / v.n).toFixed(k === 'sp' || k === 'r' ? 3 : 1)).concat([v.n, 'expCS', +(v.ecs / v.er).toFixed(3), 'act', JSON.stringify(window.__AC[t] || [])]); return { my: tmMyTeam(window.__game.state.npb), o, keys: window.__PR.G && window.__PR.G.keys }; })()`);
console.log('my', r.my, 'cols carm csA pop cthr qk st sp attemptP n'); for (const [t, v] of Object.entries(r.o)) console.log(t, v.join(' '));
process.exit(0);
