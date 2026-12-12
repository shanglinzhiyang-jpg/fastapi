// 開発用：区切りの状態（state-NNNN.json.gz）を読み、期間の中でまだできる試合の数（_cmpCap）と日程を出す。使い方: node dbg_cap.js <HD> <state.gz> <until> <G> <gi>
const path = require('path'), fs = require('fs'), zlib = require('zlib'); const HD = process.argv[2]; const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
(async () => { const h = new DotHeadless({ seed: 1, quiet: true }); const tmp = process.argv[3] + '.json'; fs.writeFileSync(tmp, zlib.gunzipSync(fs.readFileSync(process.argv[3]))); h.loadSave(tmp);
  const N = h._N(), my = h._myTeam(N), S = N.S; const Z = { until: process.argv[4], G: +process.argv[5], gi: +process.argv[6] };
  const sch = h._cmpSchedule(N, my); process.stdout.write(JSON.stringify({ date: h._date(), done: S.done, N: S.N, games: sch.games.slice(0, 10), postponed: sch.postponed, ppd: S.p5 && S.p5.ppd, dres: S.p5 && S.p5.dres, dhOff: h.ev('dhOff')(N), short: h._cmpShort(Z, N, my) }) + '\n');
  const f = h.ev('dhFree'); for (let r = S.done; r < S.done + 12; r++) { let fd = null; try { fd = f(S, r); } catch (e) { fd = 'ERR ' + e; } process.stdout.write(r + ' ' + JSON.stringify(h._cmpRdMD(S, r)) + ' free ' + JSON.stringify(fd) + '\n'); }
  process.exit(0); })().catch(e => { process.stdout.write('ERR ' + e.stack + '\n'); process.exit(1); });
