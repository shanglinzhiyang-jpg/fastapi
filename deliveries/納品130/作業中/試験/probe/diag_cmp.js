// CM-11 で smart が blocked になった1本（F2005 Y 種3）を、同じ条件で流しなおして、止まった理由と各試合を出す（調べるためだけ）
// 使い方: node diag_cmp.js <HD> <save> <set> <seed> <strategy> <out.json>
const path = require('path'), fs = require('fs'); const [HD, SAVE, SET, SEED, STRAT, OUT] = process.argv.slice(2);
const src = fs.readFileSync(path.join(__dirname, 'cmp.js'), 'utf8');
const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
(async () => { const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave(SAVE); const N = h._N(), my = h._myTeam(N), T = N.L.teams[my], S = N.S, B = h.ev('B'), Pp = h.ev('Pp');
  const bats = T.bat.slice().sort((a, b) => ((S.bs[b] || [])[B.PA] || 0) - ((S.bs[a] || [])[B.PA] || 0)), pits = T.pit.slice().sort((a, b) => ((S.ps[b] || [])[Pp.GS] || 0) - ((S.ps[a] || [])[Pp.GS] || 0));
  const top = bats[0], sec = bats[1], ace = pits[0];
  const sets = eval('({' + src.split('const sets = {')[1].split('};')[0] + '})');
  const spec = { period: { games: 8 }, maxTries: 200, seed: +SEED, strategy: STRAT, onBudget: 'playOut', signals: false, conditions: sets[SET] };
  const r = await h.run({ command: 'campaignStart', args: spec }); const rep = await h.run({ command: 'campaignReport', args: {} });
  const R = rep.report || rep; const o = { top, sec, ace, status: r.status, stop: r.stop, tries: r.tries, blocked: R.blocked, conds: (R.final && R.final.conditions || []).map(c => [c.id, c.status, c.value, c.need, c.slack, c.remainingGames]), progress: R.progress && { budget: R.progress.budget, current: R.progress.current }, games: R.games };
  fs.writeFileSync(OUT, JSON.stringify(o, null, 1)); process.stdout.write(JSON.stringify({ status: o.status, tries: o.tries, blocked: o.blocked }).slice(0, 1500) + '\n'); process.exit(0);
})().catch(e => { process.stdout.write('ERR ' + (e && e.stack || e) + '\n'); process.exit(1); });
