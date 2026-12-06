const { boot, newMgrGame, days } = require('./lib');
(async () => {
  const { b, p, errs, ev } = await boot(process.argv[2]);
  await newMgrGame(p, { team: 'T', league: { T: 1987 } });
  await ev(`(()=>{ const N=CUR_N,K=N.mgr; K.ord.dh = kmAutoOrder(N, K.team, true); K.ord.nodh = kmAutoOrder(N, K.team, false); kmSetRotation(N, kmRotation(N)); K.cl = kmCloser(N); K.su = kmSetups(N).slice(0,2); return 1; })()`);
  await days(p, +(process.argv[3] || 28));
  const r = await ev(`(()=>{ const N=CUR_N, out={};
    const pages = { cond: tmPageCondition, pen: tmPageBullpen, rot: tmPageRotation, rec: tmPageRecords, ana: tmPageAnalysis, opp: tmPageOpp, cat: tmPageCatcher, aud: tmPageAudit, scout: tmPageScout, rev: tmPageReview, season: tmPageSeason };
    for (const k in pages) { try { const pg = pages[k](N); const L = richLines(pg); out[k] = { lines: L.length, sample: L.slice(0, 4) }; } catch (e) { out[k] = { err: String(e.stack || e).slice(0, 300) }; } }
    try { const P = tmProposals(N); out.props = P.map(x => x.role + '：' + x.t + ' ／ ' + x.why); } catch (e) { out.props = 'ERR ' + e; }
    try { out.issues = tmPregameIssues(N).map(x => x.t); } catch (e) { out.issues = 'ERR ' + e; }
    try { out.rows = kmRows(CUR_G, N).map(r => r.id).filter(Boolean); } catch (e) { out.rows = 'ERR ' + e; }
    try { out.race = tmRace(N); out.ev = (N.tm.ev||[]).slice(-5); out.fr = FR_MAX; out.rmeet = (N.S.tm.rmeet||[]).length; out.rev = (N.S.tm.rev||[]).length; } catch (e) { out.race = 'ERR ' + e; }
    return out; })()`);
  console.log(JSON.stringify(r, null, 1).slice(0, 7000));
  console.log('PAGE ERRORS', errs.slice(0, 6).join('\n'));
  await b.close();
})();
