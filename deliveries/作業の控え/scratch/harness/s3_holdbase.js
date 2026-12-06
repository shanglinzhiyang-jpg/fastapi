// 修正版 S3 版2 の G-4 の入力：監督モードの新しいシーズンを始めたところ（開幕を待つ日）のブラウザのセーブを作る
// node s3_holdbase.js <headless dir> <out.browser.json> [seed=41]
const path = require('path'); const [hd, out, sA] = process.argv.slice(2); const D = require(path.resolve(hd) + '/headless-api.js').DotHeadless;
(async () => { const H = new D({ seed: +(sA || 41), quiet: true }); const r = await H.run({ command: 'newSeason', args: { team: 'G' } }); if (!r.ok) throw new Error('newSeason ' + JSON.stringify(r).slice(0, 300));
  H._act(); const G = H.G, N = H._N(); console.log(JSON.stringify({ day: G.state.day, lastDay: N.lastDay, hold: N.mgr && N.mgr.hold, done: N.S && N.S.done, y: N.S && N.S.y, pend: +H.ev('kmPending')(G, N), me: !!N.me, built: !!(N.mgr && N.mgr.custom && N.mgr.custom.built) }));
  H.exportBrowserSave(out); console.log("wrote", out); process.exit(0); })().catch(e => { console.error(e); process.exit(1); });
