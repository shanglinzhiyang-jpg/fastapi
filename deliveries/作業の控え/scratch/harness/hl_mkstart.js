// ヘッドレスで新しいシーズンを作り、ブラウザ版でも読めるセーブ（開幕前）を書き出す。レギュラーシーズンの日数も数える
const [hdir, out, team, year, lz, games] = process.argv.slice(2);
const { DotHeadless } = require(hdir + '/headless-api.js');
const H = new DotHeadless({ seed: 7, det: true, quiet: true });
const r = H.newSeason({ team, year: +year, luckyZone: lz === '1', games: +games });
H.exportBrowserSave(out);
const H2 = new DotHeadless({ seed: 7, det: true, quiet: true }); H2.G.state = JSON.parse(require('fs').readFileSync(out, 'utf8')); H2.G.stack = []; H2.G.morningNotes = []; H2.API.openNPB(H2.G); H2.resetRng();
const f = H2.finishSeason();
console.log(JSON.stringify({ newSeason: { ok: r.ok, team: r.team, year: r.year, warnings: r.warnings }, finish: { days: f.daysAdvanced, games: f.gamesPlayed, record: f.record, phase: f.phase, toDate: f.toDate } }));
process.exit(0);
