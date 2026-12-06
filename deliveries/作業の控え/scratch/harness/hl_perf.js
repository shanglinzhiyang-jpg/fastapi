// ヘッドレスモードの性能：起動・1か月・1シーズン・ポストシーズンと表彰・セーブ・読みこみ・最大メモリ・セーブの大きさ・コマンドライン1回
// node hl_perf.js <headlessDir> <workDir> <out.json>
const fs = require('fs'), path = require('path'), cp = require('child_process');
const [hdir, wdir, outF] = process.argv.slice(2); fs.rmSync(wdir, { recursive: true, force: true }); fs.mkdirSync(wdir, { recursive: true });
const ms = t => Number((process.hrtime.bigint() - t) / 1000000n), now = () => process.hrtime.bigint();
const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js');
const R = {};
let t = now(); const H = new DotHeadless({ seed: 7, logDir: path.join(wdir, 's.logs') }); R.bootMs = ms(t);
t = now(); H.newSeason({ team: 'T', year: 1995, luckyZone: true }); R.newSeasonMs = ms(t);
t = now(); const m = H.advanceMonth(); R.firstMonth = { ms: ms(t), days: m.daysAdvanced, games: m.gamesAdvanced, msPerDay: Math.round(ms(t) / Math.max(1, m.daysAdvanced)) };
t = now(); const f = H.finishSeason(); R.restOfSeason = { ms: ms(t), days: f.daysAdvanced, games: f.gamesPlayed };
R.fullSeasonMs = R.firstMonth.ms + R.restOfSeason.ms;
t = now(); const p = H.finishPostseason(); R.postseasonAndAwardsMs = ms(t); R.awardsDone = p.awardsDone;
const sv = path.join(wdir, 'season.json'); t = now(); const e = H.exportSave(sv); R.exportSave = { ms: ms(t), bytes: e.bytes, mb: +(e.bytes / 1048576).toFixed(1) };
R.logFiles = fs.readdirSync(path.join(wdir, 's.logs')).length; R.logBytes = fs.readdirSync(path.join(wdir, 's.logs')).reduce((a, x) => a + fs.statSync(path.join(wdir, 's.logs', x)).size, 0);
t = now(); const H2 = new DotHeadless({ seed: 7 }); const b2 = ms(t); t = now(); H2.loadSave(sv); R.loadSave = { bootMs: b2, loadMs: ms(t) };
R.peakRssMB = Math.round(process.resourceUsage().maxRSS / 1024);
// コマンドライン1回（起動からセーブまで）：1995年阪神・ラッキーゾーンあり・固定打順・月末まで
const cdir = path.join(wdir, 'cli'); fs.mkdirSync(cdir); const inp = path.join(cdir, 'cmd.json');
fs.writeFileSync(inp, JSON.stringify({ save: path.join(cdir, 'k.json'), seed: 7, commands: [{ command: 'newSeason', args: { team: 'T', year: 1995, luckyZone: true } }, { command: 'setLineup', args: { team: 'T', lineup: ['p75', 'p74', 'p76', 'p77', 'p78', 'p79', 'p80', 'p81', 'p72'] } }, { command: 'advanceMonth' }] }));
t = now(); const r = cp.spawnSync(process.execPath, [path.resolve(hdir, 'headless-cli.mjs'), 'run', '--input', inp, '--out', path.join(cdir, 'out.json')], { encoding: 'utf8', maxBuffer: 1 << 28 }); R.cliFirstCondition = { ms: ms(t), exit: r.status, saveMB: +(fs.statSync(path.join(cdir, 'k.json')).size / 1048576).toFixed(1) };
R.node = process.version; R.cpu = require('os').cpus()[0].model; R.cpus = require('os').cpus().length;
fs.writeFileSync(outF, JSON.stringify(R, null, 1)); console.log(JSON.stringify(R)); process.exit(0);
