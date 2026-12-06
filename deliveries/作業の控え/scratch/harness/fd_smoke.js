const { boot, newMgrGame, days } = require('./lib');
(async () => {
  const { b, p, errs, ev } = await boot(process.argv[2]);
  await newMgrGame(p, { team: 'T', league: { T: 1987, Bu: 2004, BW: 2008, H: 2008, F: 2004, S: 2007 } });
  await days(p, 30);
  console.log(JSON.stringify(await ev(`(()=>{ const N=CUR_N, out={};
    out.teams = TEAMS.map(t=>{ const x=fdnaTeam(N,t.id); return x&&[t.id, x.fid, x.name, x.ry, x.era&&x.era.name, x.era&&x.era.clamped, FDNA_AX.map(([k])=>x.W[k]).join('/')]; });
    try { out.page = richLines(fdnaPage(N)).slice(0, 14); } catch(e) { out.page = 'ERR '+e.stack; }
    out.log = (N.S.tm.dnaLog||[]).slice(-6); out.compat = fdnaCompat(N) && fdnaCompat(N).score; out.mon = fdnaMonitors(N,'T'); out.fan = fdnaFanScore(N,'T');
    try { out.scout = richLines(tmPageScout(N)).slice(0,5); } catch(e) { out.scout='ERR '+e; }
    out.props = tmProposals(N).map(x=>x.role+':'+x.t);
    return out; })()`), null, 1).slice(0, 6000));
  console.log('ERRORS', errs.slice(0, 5).join('\n'));
  await b.close();
})();
