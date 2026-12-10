// 敬遠の記録の試験（ヘッドレス）。node ibb_hl.js <headless dir> <seed> <team> <year> <stop: month|season> <out.json>
// 調べること：(1) 打者の配列 43（敬遠）の合計＝投手の配列 Pp.IBB（修正22）の合計（公式戦の S.bs・S.ps）
//             (2) 打者の配列 44（数えた試合）＝ B.G（新しく始めたペナントなので全部の試合を数えている）
//             (3) 打者の敬遠は四球の内数（43 ≦ B.BB）
const path = require('path'), fs = require('fs');
const [HD, seed, team, year, stop, out] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(HD, 'headless-api.js'));
const h = new DotHeadless({ enginePath: path.resolve(HD, 'engine.js'), seed: +seed });
const r0 = h.newSeason({ team, year: +year });
if (stop === 'season') h.finishSeason(); else { h.advanceMonth(); h.advanceMonth(); }
const res = h.ev(`(function(){ const N = window.__game.state.npb, S = N.S; let bI = 0, pI = 0, gBad = 0, bbBad = 0, nB = 0, nRec = 0, top = [];
  for (const [id, a] of Object.entries(S.bs || {})) { nB++; if (!a) continue; const i = num(a[43]), g = num(a[44]); bI += i; if (g > 0) nRec++; if (g !== num(a[B.G])) gBad++; if (i > num(a[B.BB])) bbBad++; if (i) top.push([id, i, num(a[B.BB]), num(a[B.PA])]); }
  for (const a of Object.values(S.ps || {})) pI += num(a && a[Pp.IBB]);
  top.sort((x, y) => y[1] - x[1]);
  // 画面の部品：タイル・年度別の列・指標の行
  let tile = null, col = null, mt = null; try { const id = top[0] && top[0][0]; const a = id && S.bs[id]; tile = psDetailTiles(a, false).map(t => t.lab + ':' + t.val).join(' '); const v = PT_YRV_B.find(q => q.n === '選球・走塁'); col = v.c.map(q => q[0] + '/' + (q[2] || '-')).join(' '); const m = MT_B.find(q => q[0] === 'bibb'); mt = [m[1], m[3](a)]; } catch (e) { tile = 'ERR ' + e.message; }
  return { y: S.y, done: S.done, nB, nRec, bI, pI, same: bI === pI, gBad, bbBad, top: top.slice(0, 5), tile, col, mt, len: Object.values(S.bs).map(a => a.length).reduce((m, x) => (m[x] = (m[x] || 0) + 1, m), {}) }; })()`);
res.errors = h.errors.slice(0, 10); res.nErr = h.errors.length;
fs.writeFileSync(out, JSON.stringify(res, null, 1)); console.log(JSON.stringify(res)); process.exit(0);
