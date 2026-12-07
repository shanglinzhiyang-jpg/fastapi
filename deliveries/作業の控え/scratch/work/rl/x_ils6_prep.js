// 直し版 RL1 の RL-6：x_ils6.js（セーブを2つ読み、2試合進めて比べる道具）に渡すセーブを作る。書いた時刻はファイルの保存の時刻を見ること。
// x_ils5.js と同じ手順（同じセーブ・seed 11・生中継を 70 手・3回表の区切りで ilsSave）でイニングのセーブを作り、
//   f  = イニングのセーブ（ilSave）が入ったセーブ、f2 = 同じセーブから ilSave だけを消したもの、を書く。
// 2版目：1版目（x_ils6_prep.js.v1_noilsave）は ilsSave のあとの B.saveText() を書いたが、いまのイニングのセーブは「ゲームのセーブ（g.save）のときだけ状態に入れる」作りなので、
//   書いたセーブにイニングのセーブが入っていなかった（ilSave false、f と f2 が同じ）。off_innsave.js と同じく g.save を外から包んで、そのとき書かれる中身を取る。入っていなければ止める。
// 使い方：node x_ils6_prep.js <headless のフォルダ> <元のセーブ> <f の出力> <f2 の出力>
const path = require('path'), fs = require('fs'), crypto = require('crypto');
const [hd, save, fo, fo2] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
const cmdOf = d => d.side === 'batting' ? { swing: 'power' } : { plan: 'low', ...(d.mustChoosePitcher ? { pit: d.bullpen.find(p => !p.used && !p.current).id } : {}) };
const h = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 16);
(async () => {
  const B = new DotHeadless({ seed: 11, quiet: true }); B.loadSave(save); let saved = null; B.G.save = async () => { saved = B.saveText(); return true; };
  let r = await B.run({ command: 'liveStart', args: { notify: ['every'] } }); const V = B._live.V;
  let n = 0; for (let i = 0; i < 70 && r.ok && !r.done; i++, n++) r = await B.run({ command: 'liveCommand', args: { command: cmdOf(r.decision) } });
  const k = V.ilJ.cks.findIndex(c => c.inn === 3 && !c.bottom); await B.ev('ilsSave')(V, k);
  if (!saved) { console.log('NO-SAVE g.save が呼ばれなかった'); process.exit(1); } const t = saved; const j = JSON.parse(t); const has = !!(j.state && j.state.npb && j.state.npb.ilSave);
  fs.writeFileSync(fo, t); delete j.state.npb.ilSave; const t2 = JSON.stringify(j); fs.writeFileSync(fo2, t2);
  if (!has) { console.log('NO-ILSAVE セーブにイニングのセーブが無い'); process.exit(1); }
  console.log('steps', n, 'ck', k, 'ilSave', has, 'f', h(t), t.length, 'f2', h(t2), t2.length);
  process.exit(0);
})().catch(e => { console.log(e.stack); process.exit(1); });
