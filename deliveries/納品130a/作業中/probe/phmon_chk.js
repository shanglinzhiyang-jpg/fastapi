// PH_G が空のときと、いまのゲームのときの phMon（記事が見る月）を出す（調べるためだけ）
const path = require('path'); const [HD, SAVE] = process.argv.slice(2); const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave(SAVE);
const r = h.ev('(function(G){ const a = phMon(); const keep = PH_G; PH_G = G; const b = phMon(); PH_G = keep; return { nullPH: keep == null, monWhenNull: a, monWithGame: b, crDay: CR_DAY, day: G.state.day }; })')(h.G);
process.stdout.write(JSON.stringify(r) + '\n'); process.exit(0);
