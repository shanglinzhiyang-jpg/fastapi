// P6（校正）：1つの条件を走らせて結果を JSON に書く
// node bp7_job.js <base headless> <out.json> '<job json>'
// job：{ over:{表:{係数:値}}, team, leagueYear, seed, mode, days, extras, luckyZone, label }
const path = require('path'), fs = require('fs');
const L = require('./bp7_lib.js');
const [base, outF, js] = process.argv.slice(2);
const job = JSON.parse(js);
(async () => {
  const root = path.resolve(__dirname, '..', 'work', 'bp7', 'v');
  const hdir = job.over && Object.keys(job.over).length ? L.variant(base, job.over, root) : path.resolve(base);
  const t0 = Date.now();
  try {
    const r = await L.run({ ...job, hdir });
    const out = { label: job.label || '', over: job.over || {}, hdir: path.basename(hdir), ...r, pair: r.phys && r.phys.play ? L.pair(r.phys.play.cross) : null, wall: (Date.now() - t0) / 1000 };
    fs.writeFileSync(outF, JSON.stringify(out, null, 1));
    const s = r.stats, p = out.pair;
    process.stdout.write(`OK ${job.label || ''} ${r.cfg.mode} ${r.cfg.leagueYear || 2004} ${r.cfg.team} s${r.cfg.seed} AVG ${s.AVG} BABIP ${s.BABIP} HR/PA ${s.HRPA} 2B/PA ${s.D2PA} 3B/PA ${s.D3PA} E/G ${s.EperG} GDP/G ${s.GDPperG} R/G ${s.RperG}${p ? ` | pair H ${p.H} BABIP ${p.BABIPlike}` : ''} ${r.sec}s\n`);
  } catch (e) { fs.writeFileSync(outF, JSON.stringify({ label: job.label, err: String(e && e.stack || e) })); process.stdout.write('ERR ' + (job.label || '') + ' ' + String(e && e.message || e).slice(0, 300) + '\n'); process.exit(1); }
  process.exit(0);
})();
