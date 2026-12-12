// けがの日数（inj）と、休む試合の数の関係を見る。いくつかの選手に inj=k を入れて 1 試合ずつ進め、inj と出場を記録。使い方: node injgames.js <HD> <save>
const path = require('path'); const [HD, SAVE] = process.argv.slice(2);
const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
(async () => { const h = new DotHeadless({ seed: 3, quiet: true }); h.loadSave(SAVE); const N = h._N(), my = h._myTeam(N), T = N.L.teams[my], S = N.S, B = h.ev('B');
  const ids = T.bat.slice().sort((a, b) => ((S.bs[b] || [])[B.PA] || 0) - ((S.bs[a] || [])[B.PA] || 0)).slice(0, 4); const K = [3, 6, 12, 18];
  ids.forEach((id, j) => { N.L.players[id].inj = K[j]; });
  const pa0 = id => ((h._N().S.bs[id] || [])[B.PA] || 0); const rows = [];
  for (let g = 1; g <= 14; g++) { const before = ids.map(pa0); const d0 = h.G.state.day; h.advanceGames(1); const N2 = h._N(); rows.push({ g, dDay: h.G.state.day - d0, inj: ids.map(id => N2.L.players[id].inj), played: ids.map((id, j) => pa0(id) > before[j] ? 1 : 0) }); }
  process.stdout.write(JSON.stringify({ K, rows }) + '\n'); process.exit(0);
})().catch(e => { process.stdout.write('ERR ' + (e && e.stack || e) + '\n'); process.exit(1); });
