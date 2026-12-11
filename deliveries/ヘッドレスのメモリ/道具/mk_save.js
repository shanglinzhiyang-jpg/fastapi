// 大きなセーブを作る：2004 巨人 → 1年目を最後まで → オフ → 2年目を途中まで。目標の大きさ（MB）を超えたら止めて書き出す
const path = require('path'); const HD = process.argv[2], out = process.argv[3], targetMB = Number(process.argv[4] || 18.4);
const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
const H = new DotHeadless({ seed: 501, logs: false, quiet: true });
const t0 = Date.now(), lg = m => console.log(((Date.now() - t0) / 1000).toFixed(0) + 's', m, JSON.stringify(process.memoryUsage()));
let r = H.newSeason({ team: 'G' }); lg('new');
const size = () => H.saveText().length;
H.finishSeason(); lg('season1 ' + size());
try { H.finishPostseason(); } catch (e) { lg('post err ' + e.message); } lg('post1 ' + size());
const y0 = H._y(H._N()); let days = 0;
while (days < 600) { const N = H._N(); if (H._y(N) > y0 && H._phase(N) === 'regularSeason') break; H._day(); days++; }
lg('to y2 days=' + days + ' y=' + H._y(H._N()) + ' phase=' + H._phase(H._N()));
let s = size();
while (s < targetMB * 1e6) { H.advanceGames(5); s = size(); lg('adv ' + H._myGames(H._N()) + ' ' + s); if (H._phase(H._N()) !== 'regularSeason') break; }
H.exportSave(out); lg('saved ' + require('fs').statSync(out).size + ' err=' + H.errors.length);
console.log(H.errors.slice(0, 5));
process.exit(0);
