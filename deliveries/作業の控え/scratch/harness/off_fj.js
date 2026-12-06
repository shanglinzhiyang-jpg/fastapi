// ファーム日本選手権（試合）と 1995年阪神・星野修のミート。node off_fj.js <html> <md76.json> <out.json>
const { boot, newMgrGame, days } = require('./lib'); const fs = require('fs');
async function load(file, json, seed) { const B = await boot(file, { seed }); await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, json); await B.p.waitForTimeout(300); return B; }
const R = {}; const rec = (id, status, ev) => { R[id] = { status, evidence: ev }; console.log(id, status, JSON.stringify(ev).slice(0, 900)); fs.writeFileSync(process.argv[4], JSON.stringify(R, null, 1)); };
(async () => {
  const [file, s76] = process.argv.slice(2); const B = await load(file, fs.readFileSync(s76, 'utf8'), 131);
  await B.ev(`(()=>{ window.__OFFPA = 0; const f = tmAfterGame; tmAfterGame = function (N, S, cur, res) { try { if (cur && cur.kind === 'R') for (const b of Object.values(res.bl || {})) window.__OFFPA += num(b[0]); } catch (e) { } return f.apply(this, arguments); }; return 1; })()`);
  const pa0 = await B.ev(`(()=>{ let pa=0; for(const a of Object.values(CUR_N.S.bs)) pa+=num(a[B.PA]); return pa; })()`);
  for (let i = 0; i < 40; i++) { const ok = await B.ev(`!!(CUR_N.S&&p2St(CUR_N.S).farmJ)`).catch(() => false); if (ok) break; await days(B.p, 1); }
  const fj = await B.ev(`(()=>{ const S=CUR_N.S,F=p2St(S).farmJ,E=farmStandings(S,'E')[0],W=farmStandings(S,'W')[0]; let pa=0; for(const a of Object.values(S.bs)) pa+=num(a[B.PA]); const ids=Object.keys(F.box?F.box.b:{}); const teams=[...new Set(ids.map(id=>CUR_N.L.players[id]&&CUR_N.L.players[id].team))]; const news=(S.news||[]).filter(n=>/ファーム日本選手権/.test(n.t)).map(n=>n.t); return { F: Object.assign({}, F, { box: F.box && { b: Object.keys(F.box.b).length, p: Object.keys(F.box.p).length } }), east: E.id, west: W.id, teams, pa, off: window.__OFFPA, news, md: ocpMd(CUR_N) }; })()`);
  const okScore = fj.F && fj.F.sim && (fj.F.score[0] !== fj.F.score[1] || /タイブレーク/.test(fj.F.s));
  rec('FARMJ', okScore && fj.F.e === fj.east && fj.F.w === fj.west && [fj.east, fj.west].includes(fj.F.win) && fj.F.box && fj.F.box.b >= 18 && fj.teams.every(t => t === fj.east || t === fj.west) && fj.pa - pa0 === fj.off && fj.news.length === 1 ? 'PASS' : 'FAIL', fj);
  const C = await boot(file, { seed: 132 }); const L = {}; for (const t of ['G', 'T', 'D', 'YB', 'C', 'S', 'H', 'L', 'F', 'M', 'Bu', 'BW']) L[t] = 1995; await newMgrGame(C.p, { team: 'T', league: L });
  const h = await C.ev(`(()=>{ const N=CUR_N,T=N.L.teams.T; const ids=[...T.bat,...T.pit,...(T.fb||[]),...(T.fp||[])]; const p=ids.map(id=>N.L.players[id]).find(p=>p&&/星野 ?修/.test(p.n)); return p&&{ n:p.n, pos:p.pos, con:p.con, pow:p.pow, eye:p.eye, age:p.age }; })()`);
  rec('HOSHINO-1995', h && h.con === 50 && h.pow === 46 ? 'PASS' : 'FAIL', h);
  rec('PAGE-ERR', B.errs.length + C.errs.length === 0 ? 'PASS' : 'FAIL', B.errs.concat(C.errs).slice(0, 3)); process.exit(0);
})();
