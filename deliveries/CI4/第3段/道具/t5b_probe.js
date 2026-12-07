// CI4 第3段.1 S3-T5b の原因の調べ（判定に使わない）。書いた時刻はファイルの保存の時刻を見ること。
// node t5b_probe.js <新 headlessDir> <前 headlessDir> <作業フォルダ>
//   前の版：newSeason（2004 巨人 種21）→ advanceGames 2 → liveStart → 4回表の頭まで → その時点の G（試合の記録）→ ilsSave（3回表の頭）→ f1
//   新しい版：f1 を開く → liveStart 前・liveStart 後・数手後・最後の G と、hrpPitch が呼ばれた数（試合の記録を書く関数）を出す。
const fs = require('fs'), path = require('path');
const [hdNew, hdOld, wd] = process.argv.slice(2);
const NEW = require(path.resolve(hdNew) + '/headless-api.js').DotHeadless, OLD = require(path.resolve(hdOld) + '/headless-api.js').DotHeadless;
const run = (H, command, args) => H.run({ command, args: args || {} });
const must = (r, w) => { if (!r || r.ok === false) throw new Error(w + ' ' + JSON.stringify(r && r.error)); return r; };
const V = H => H._live && H._live.V;
const Yof = H => { const N = H._N(); return N.plog && N.plog.y ? N.plog.y[String(N.S.y)] : null; };
const Gs = (H, gid) => { const Y = Yof(H); if (!Y) return null; return Y.g.map((G, i) => [i, G]).filter(([, G]) => G && G.g === gid).map(([i, G]) => ({ i, n: G.n, p: G.p, sl: G.s ? G.s.length : 0, x: typeof G.x === 'string' ? G.x.length : G.x === undefined ? 'undef' : G.x, xo: G.xo, xs: G.xs, xb: G.xb })); };
const liveTo = async (H, pred, max) => { let r = null; for (let i = 0; i < (max || 600); i++) { if (pred && pred(r)) return r; r = await run(H, 'liveCommand', { command: {} }); if (r.ok === false || r.done) return r; } return r; };
const atInn4 = r => r && r.decision && r.decision.inning >= 4;
const cnt = (H, nm) => { H.ev('(()=>{ if (globalThis.' + nm + ') return; const C = globalThis.' + nm + ' = { n: 0, gids: {} }; const o = hrpPitch; hrpPitch = function (ctx) { C.n++; try { const c = typeof TM_CUR !== "undefined" ? TM_CUR : null; const k = c && c.gid ? String(c.gid) : "nocur"; C.gids[k] = (C.gids[k] || 0) + 1; } catch (e) { } return o.apply(this, arguments); }; })()'); };
const hp = (H, nm) => JSON.parse(JSON.stringify(H.ev('globalThis.' + nm) || null));
(async () => {
  fs.mkdirSync(wd, { recursive: true }); const f0 = path.join(wd, 'p_f0o.json'), f1 = path.join(wd, 'p_f1.json');
  let O = new OLD({ seed: 21, quiet: true }); must(await run(O, 'newSeason', { team: 'G' }), 'ns'); must(await run(O, 'advanceGames', { n: 2 }), 'adv'); must(await run(O, 'exportSave', { path: f0 }), 'exp0');
  cnt(O, '__hpO');
  let r = must(await run(O, 'liveStart', { notify: ['every'] }), 'old liveStart');
  let gidv = null; const gid0 = TM(O); console.log('gid0 (前の試合)', gid0, 'Y.g', Yof(O).g.length, 'hp', JSON.stringify(hp(O, '__hpO')));
  r = await liveTo(O, atInn4); const gid2 = TM(O); console.log('gid at inn4', gid2, 'Y.g', Yof(O).g.length); gidv = gid2; console.log('old at inn4 G', JSON.stringify(Gs(O, gidv)), 'hp', JSON.stringify(hp(O, '__hpO')), 'decision', JSON.stringify(r && r.decision && [r.decision.inning, r.decision.half]));
  const k = V(O).ilJ.cks.findIndex(c => c.inn === 3 && !c.bottom); let saved = null; const g0 = O.G.save; O.G.save = async () => { saved = O.saveText(); return true; };
  try { await O.ev('ilsSave')(V(O), k); } finally { O.G.save = g0; } fs.writeFileSync(f1, saved); O = null;
  const sv = JSON.parse(fs.readFileSync(f1, 'utf8')); console.log('save keys', Object.keys(sv).slice(0, 20).join(','));
  let H = new NEW({ seed: 21, quiet: true }); must(await run(H, 'loadSave', { path: f1 }), 'load f1'); cnt(H, '__hpN');
  console.log('new after load G', JSON.stringify(Gs(H, gidv)));
  r = must(await run(H, 'liveStart', { notify: ['every'] }), 'new liveStart');
  console.log('new after liveStart G', JSON.stringify(Gs(H, gidv)), 'hp', JSON.stringify(hp(H, '__hpN')), 'decision', JSON.stringify(r.decision && [r.decision.inning, r.decision.half, r.decision.outs]));
  for (let i = 0; i < 3; i++) { r = await run(H, 'liveCommand', { command: {} }); console.log('new step', i, 'G', JSON.stringify(Gs(H, gidv)), 'hp', JSON.stringify(hp(H, '__hpN')), JSON.stringify(r.decision && [r.decision.inning, r.decision.half, r.decision.outs])); }
  r = await liveTo(H, null, 900); console.log('new end G', JSON.stringify(Gs(H, gidv)), 'hp', JSON.stringify(hp(H, '__hpN')), 'done', !!(r && r.done));
  console.log('T5B_PROBE_DONE'); process.exit(0);
})().catch(e => { console.error('ERR', e.stack); process.exit(1); });
function TM(H) { const Y = Yof(H), N = H._N(), my = H._myTeam(N); if (!Y) return null; for (let i = Y.g.length - 1; i >= 0; i--) { const G = Y.g[i]; if (G && (G.h === my || G.a === my)) return G.g; } return null; }
