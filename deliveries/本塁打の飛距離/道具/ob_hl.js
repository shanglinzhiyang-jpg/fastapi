// レジェンドOBを入団させて試合を進め、本塁打の飛距離を見る。node ob_hl.js <HD> <games> <out> [物理のモード]
const path = require('path'), fs = require('fs');
const [HD, n, out, mode, idl] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(HD, 'headless-api.js'));
const h = new DotHeadless({ enginePath: path.resolve(HD, 'engine.js'), seed: 7 });
h.newSeason({ team: 'G', year: 2002 }); if (mode) h.setPhysicsMode({ mode });
const IDS = idl.split(',');
const sign = h.ev(`(function(){ const N = window.__game.state.npb, o = {}; const ids = ${JSON.stringify(IDS)}; const all = OB_DATA.map(v => v.id);
  for (const id of ids) { const v = obVer(id) || OB_DATA.find(x => x.id.startsWith(id.replace(/\\d{4}$/, ''))); if (!v) { o[id] = 'なし'; continue; } N.mgr.money = 1e13; N.mgr.trust = 100; let r; try { r = obSign(N, v); } catch (e) { r = 'err ' + e.message; } o[v.id] = r === '' ? 'ok' : String(r).slice(0, 80); if (r === '') { const T = N.L.teams[N.mgr.team]; const p = Object.values(N.L.players).find(q => q.ob === v.id && q.team === N.mgr.team); const out = T.bat.map(id => N.L.players[id]).filter(q => q && q.pos !== 'C' && !q.ob).sort((a, b) => ovrOf(a) - ovrOf(b))[0]; o[v.id + '_swap'] = (kmSwap(N, out.id, p.id) || 'ok') + ' out=' + out.n; } }
  const my = N.L.teams[N.mgr.team]; o.__obOnTeam = [...my.bat, ...my.pit].map(id => N.L.players[id]).filter(p => p && p.ob).map(p => p.ob + ':' + p.n);
  o.__allNamedOb = OB_DATA.filter(v => window.__hrl.range({ ob: v.id })).map(v => v.id + ':' + v.n); o.__user = window.__hrl.range({ n: 'バリー・ボンズ' }); return o; })()`);
console.log(JSON.stringify(sign));
h.advanceExactGames(+n);
const r = h.ev(`(function(){ const N = window.__game.state.npb, S = N.S, H = hrpStore(N), L = (H.y[String(S.y)] || {}).r || [], P = id => N.L.players[id], B = {};
  for (const rec of L) { const p = P(rec[8]); if (!p || !p.ob) continue; const d = rec[22] && rec[22][0]; const o = B[p.ob + ':' + p.n] || (B[p.ob + ':' + p.n] = { rg: (window.__hrl.range(p) || []).join('-'), n: 0, min: 999, max: 0 }); o.n++; if (d) { o.min = Math.min(o.min, d); o.max = Math.max(o.max, d); } }
  return B; })()`);
const o = { sign, hr: r, nErr: h.errors.length, errors: h.errors.slice(0, 5) }; fs.writeFileSync(out, JSON.stringify(o, null, 1)); console.log(JSON.stringify({ hr: r, nErr: o.nErr }));
process.exit(0);
