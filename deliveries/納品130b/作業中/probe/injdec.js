// 1 試合（自分のチーム）ごとに、けがの日数がいくつ減るかを数える。使い方: node injdec.js <HD> <save> <games>
const path = require('path'); const [HD, SAVE, NG] = process.argv.slice(2);
const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
(async () => { const h = new DotHeadless({ seed: 5, quiet: true }); h.loadSave(SAVE); const N = h._N(), my = h._myTeam(N), T = N.L.teams[my]; const id = T.bat[T.bat.length - 1]; N.L.players[id].inj = 5000;
  const dec = []; let prev = 5000; for (let g = 0; g < +NG; g++) { h.advanceGames(1); const v = h._N().L.players[id].inj; dec.push(prev - v); prev = v; }
  const hist = {}; dec.forEach(d => hist[d] = (hist[d] || 0) + 1); process.stdout.write(JSON.stringify({ save: path.basename(SAVE), n: dec.length, min: Math.min(...dec), max: Math.max(...dec), hist, dec: dec.join('') }) + '\n'); process.exit(0);
})().catch(e => { process.stdout.write('ERR ' + (e && e.stack || e) + '\n'); process.exit(1); });
