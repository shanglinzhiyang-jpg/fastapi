// I9 の補足（t_sel2 と同じ照合。WBC は1回ごとに新しい状態から） 代表監督が選んだ名簿・打順・先発の順・抑えが試合に効く：node t_sel.js <HD> <out.json>
const path = require('path'), fs = require('fs'); const [HD, OUT] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(HD, 'headless-api.js'));
const mkSel = (key, outsiders) => `(function(){ const N=window.__game.state.npb, I=window.__intl2, ai=I.aiSel('${key}');
  const bats=ai.bats.slice(), sps=ai.sps.slice(), rps=ai.rps.slice(); let ord=ai.ord.slice().reverse().map(x=>x.slice()); const out={};
  if(${outsiders ? 1 : 0}){ const av=p=>p&&!p.fr&&!(+p.inj>0)&&!p.syn&&p.team&&TEAM[p.team];
    const ob=Object.values(N.L.players).filter(p=>av(p)&&p.pos!=='P'&&!bats.includes(p.id)).sort((a,b)=>ovrOf(b)-ovrOf(a))[3];
    const op=Object.values(N.L.players).filter(p=>av(p)&&p.pos==='P'&&p.role!=='SP'&&!rps.includes(p.id)&&!sps.includes(p.id)).sort((a,b)=>rpvOf(b)-rpvOf(a))[3];
    const inOrd=new Set(ord.map(x=>x[0])); const bi=bats.findIndex(id=>!inOrd.has(id)); out.droppedBat=bats[bi]; bats[bi]=ob.id; out.ob=ob.id;
    const di=ord.findIndex(x=>x[1]==='DH'); out.oldDH=ord[di][0]; ord[di][0]=ob.id; out.droppedRp=rps[7]; rps[7]=op.id; out.op=op.id; }
  const s={ bats, sps, rps, ord, rot: sps.slice().reverse(), cl: rps[3] }; const r=I.setSel('${key}', s); return JSON.stringify({ok:r.ok, why:r.why, sel:r.sel, out}); })()`;
function check(e, sel, tag) {
  const bad = [], ri = {}; (e.ro || []).forEach((r, i) => ri[r[0]] = i); const R = id => ri[id] != null ? ri[id] : -9;
  const want = new Set([...sel.bats, ...sel.sps, ...sel.rps]); const roIds = (e.ro || []).map(r => r[0]);
  for (const id of roIds) if (!want.has(id)) bad.push(`${tag}: 名簿の外の選手 ${id}`);
  for (const id of want) if (!roIds.includes(id)) bad.push(`${tag}: 選んだ選手が名簿にいない ${id}`);
  const rot = sel.rot, lu = sel.ord.map(x => R(x[0])); let clApp = 0, sv = 0, games = 0;
  (e.gd || []).forEach((d, i) => { if (!d || !d.jb) { bad.push(`${tag}: 試合${i + 1} の詳細がない`); return; } games++;
    if (JSON.stringify(d.lu) !== JSON.stringify(lu)) bad.push(`${tag}: 試合${i + 1} 打順 ${JSON.stringify(d.lu)} ≠ ${JSON.stringify(lu)}`);
    sel.ord.forEach(([id, pos], k) => { const row = d.jb.find(r => r[0] === R(id)); if (!row) bad.push(`${tag}: 試合${i + 1} ${k + 1}番の打撃記録がない`); else if (row[1] !== k || row[2] !== pos) bad.push(`${tag}: 試合${i + 1} ${k + 1}番 slot${row[1]}/${row[2]} ≠ slot${k}/${pos}`); });
    const sp = R(rot[i % rot.length]); if (d.sp !== sp) bad.push(`${tag}: 試合${i + 1} 先発 ${d.sp} ≠ ${sp}`);
    const gs = (d.jp || []).find(r => +r[10] === 1); if (!gs || gs[0] !== sp) bad.push(`${tag}: 試合${i + 1} 先発の投手記録 ${gs && gs[0]} ≠ ${sp}`);
    if (d.cl !== R(sel.cl)) bad.push(`${tag}: 試合${i + 1} 抑え ${d.cl} ≠ ${R(sel.cl)}`);
    if ((d.jp || []).some(r => r[0] === R(sel.cl))) clApp++;
    if (d.s && d.s[0] === 0) { sv++; if (d.s[1] !== R(sel.cl)) bad.push(`${tag}: 試合${i + 1} セーブ ${d.s[1]} ≠ 抑え ${R(sel.cl)}`); }
    for (const r of [...d.jb, ...(d.jp || [])]) if (!(r[0] >= 0 && r[0] < roIds.length)) bad.push(`${tag}: 試合${i + 1} 名簿にない出場 ${r[0]}`);
  });
  return { games, clApp, sv, fixes: e.fixes || [], bad };
}
const P = {}, R = {};
// A3：WBC 2023 を4回。前の回の大会のけがが残らないように、1回ごとに新しい状態（同じ種）から始める（補足の試験）
{ const runs = [], allBad = []; let okAll = true;
  for (const salt of ['i9a', 'i9b', 'i9c', 'i9d']) { const h = new DotHeadless({ enginePath: path.resolve(HD, 'engine.js'), seed: 91 }); h.newSeason({ team: 'G', year: 2009, leagueYear: 2009 }); h.advanceExactGames(1);
    h.ev(`(function(){ const N=window.__game.state.npb; N.mgr.hist=[{y:2021,t:'G',w:88,l:52,rank:1,lc:1,jp:1},{y:2022,t:'G',w:85,l:55,rank:1,lc:1,jp:0}]; return 1; })()`);
    const M = JSON.parse(h.ev(`JSON.stringify(window.__intl2.decide(2023,'wbc'))`)); const acc = JSON.parse(h.ev(`JSON.stringify(window.__intl2.accept('2023:wbc', true))`));
    const s = JSON.parse(h.ev(mkSel('2023:wbc', true)));
    const e = JSON.parse(h.ev(`JSON.stringify(window.__intl2.run('wbc', 2023, '${salt}').e)`)); const c = check(e, s.sel, `WBC2023/${salt}`);
    const ri = {}; (e.ro || []).forEach((r, i) => ri[r[0]] = i); const cl = ri[s.sel.cl];
    const svInfo = (e.gd || []).map((d, i) => d && d.s && d.s[0] === 0 ? { g: i + 1, s: d.s[1], cl, clPitched: (d.jp || []).some(r => r[0] === cl) } : null).filter(Boolean);
    runs.push({ salt, user: M.user, acc: acc.ok, set: s.ok, out: s.out, result: e.result, mgr: e.mgr && { n: e.mgr.n, user: e.mgr.user, st: e.mgr.st }, games: c.games, clApp: c.clApp, sv: c.sv, svInfo, fixes: c.fixes, nbad: c.bad.length, err: h.errors.slice(0, 3) });
    allBad.push(...c.bad); if (!(M.user === 1 && acc.ok && s.ok && c.bad.length === 0 && e.mgr && e.mgr.user === 1)) okAll = false; }
  R.A3 = { runs, bad: allBad.slice(0, 200) }; P.A3 = okAll; }
// B：2008年五輪（シーズン中の招集・1球団3人まで）
{ const h = new DotHeadless({ enginePath: path.resolve(HD, 'engine.js'), seed: 92 }); h.newSeason({ team: 'G', year: 2008, leagueYear: 2008 });
  h.ev(`(function(){ const N=window.__game.state.npb; N.mgr.hist=[{y:2006,t:'G',w:88,l:52,rank:1,lc:1,jp:1},{y:2007,t:'G',w:85,l:55,rank:1,lc:1,jp:0}]; return 1; })()`);
  h.advanceTo('07-08'); const acc = JSON.parse(h.ev(`JSON.stringify(window.__intl2.accept('2008:oly', true))`)); const s = JSON.parse(h.ev(mkSel('2008:oly', false)));
  h.advanceTo('08-31'); const e = JSON.parse(h.ev(`JSON.stringify((window.__game.state.npb.IH||[]).find(x=>x.y===2008&&x.kind==='oly'))`)); const c = check(e, s.sel, 'OLY2008');
  R.B = { acc: acc.ok, set: s.ok, why: s.why, result: e.result, mgr: e.mgr, games: c.games, clApp: c.clApp, sv: c.sv, fixes: c.fixes, bad: c.bad.slice(0, 200), err: h.errors.slice(0, 3) };
  P.B = acc.ok && s.ok && c.bad.length === 0 && e.mgr && e.mgr.user === 1 && e.mgr.st === 'accepted'; }
P.I9sup = !!(P.A3 && P.B); fs.writeFileSync(OUT, JSON.stringify({ pass: P, R }, null, 1)); console.log(JSON.stringify(P)); process.exit(0);
