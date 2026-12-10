// 阪神の3つの特性の試験（ヘッドレス・1シーズン）：node hyr_hl.js <HD> <year> <on|off> <out.json> [seed] [inject]
// 作業の控え/scratch/harness/off_tora.js（ブラウザ版）と同じ記録の取り方。あなたの球団は中日。
const path = require('path'), fs = require('fs');
const [HD, yr, onoff, out, seed, inj] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(HD, 'headless-api.js'));
const h = new DotHeadless({ enginePath: path.resolve(HD, 'engine.js'), seed: +(seed || 31) });
h.newSeason({ team: 'D', year: +yr, leagueYear: +yr });
if (inj) h.ev(fs.readFileSync(inj, 'utf8'));
h.ev(`(()=>{ window.__HLOG = []; const f = tmAfterGame; tmAfterGame = function (N, S, cur, res, live) { try { if (cur.kind === 'R' && (cur.h === 'T' || cur.a === 'T')) { let ab=0,h=0,rab=0,rh=0,hr=0; for (const [id,b] of Object.entries(res.bl||{})) { const p=N.L.players[id]; if(!p||p.team!=='T') continue; ab+=b[1]; h+=b[2]; hr+=b[4]; const x=res.bx&&res.bx[id]; if(x){ rab+=x[7]; rh+=x[8]; } } const sd = cur.h === 'T' ? 0 : 1; let er = 0, out = 0; for (const [id, v] of Object.entries(res.pl || {})) { const q = N.L.players[id]; if (q && q.team === 'T') { out += num(v[1]); er += num(v[4]); } } window.__HLOG.push({ er, out, err: num(res.err && res.err[sd]), g: tmTeamGames(S,'T'), n: S.N, m: kmMonth(CUR_G), r: cur.h==='T'?res.hs:res.as, ab, h, rab, rh, hr }); } } catch (e) { window.__HERR = String(e); } return f.apply(this, arguments); }; const C = npbCfg(window.__game.state.npb); C.hinpa = C.tora = C.owarai = '${onoff}' === 'on' ? 'on' : 'off'; return 1; })()`);
h.finishSeason();
const G = h.ev('window.__HLOG'), sum = (L, k) => L.reduce((s, x) => s + x[k], 0);
const st = L => L.length ? { games: L.length, rpg: +(sum(L, 'r') / L.length).toFixed(2), avg: +(sum(L, 'h') / Math.max(1, sum(L, 'ab'))).toFixed(3), risp: +(sum(L, 'rh') / Math.max(1, sum(L, 'rab'))).toFixed(3), hr: sum(L, 'hr') } : null;
const n = G.length, first = G.filter(x => x.g === Math.min(...G.map(y => y.g))), last = G.filter(x => x.g === Math.max(...G.map(y => y.g))), f10 = G.filter(x => x.g <= 10), aug = G.filter(x => x.m === 8), rest = G.filter(x => x.g > 10 && x.m !== 8 && x.g < n);
const er = sum(aug, 'er'), outs = sum(aug, 'out'), e3 = G.filter(x => x.err >= 3).map(x => x.g);
let maxGap = 0, prev = 0; for (const g of e3) { maxGap = Math.max(maxGap, g - prev); prev = g; } maxGap = Math.max(maxGap, n - prev);
const win = []; for (let a = 1; a <= n; a += 30) win.push(e3.some(g => g >= a && g < a + 30) ? 1 : 0);
const R = { log: G.map(x => [x.g, x.m, x.r, x.h, x.err, x.er, x.out]), gmin: Math.min(...G.map(x => x.g)), gmax: Math.max(...G.map(x => x.g)), yr: +yr, onoff, hy: h.ev('hinpaYear()'), eligible: h.ev('hinpaEligible()'), labels: h.ev('[hinpaLabel(window.__game.state.npb), toraLabel(window.__game.state.npb), owaLabel(window.__game.state.npb)]'), games: n,
  opening: first.map(x => [x.r, x.h]), final: last.map(x => [x.r, x.h]), first10: st(f10), august: st(aug), rest: st(rest), season: st(G),
  augERA: outs ? +(er * 27 / outs).toFixed(2) : null, err3: e3, err3Windows: win, maxGap, errTotal: sum(G, 'err'), block: h.ev('HINPA_BLOCK.n'), herr: h.ev('window.__HERR || null'), nErr: h.errors.length };
fs.writeFileSync(out, JSON.stringify(R, null, 1)); console.log(JSON.stringify(R)); process.exit(0);
