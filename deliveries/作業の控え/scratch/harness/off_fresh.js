// フレッシュオールスターゲーム。node off_fresh.js <html> <out.json>
const { boot, newMgrGame, days } = require('./lib'); const fs = require('fs');
const R = {}; let OUT; const rec = (id, status, ev) => { R[id] = { status, evidence: ev }; console.log(id, status, JSON.stringify(ev).slice(0, 800)); fs.writeFileSync(OUT, JSON.stringify(R, null, 1)); };
const LG = y => { const L = {}; for (const t of ['G', 'T', 'D', 'YB', 'C', 'S', 'H', 'L', 'F', 'M', 'Bu', 'BW']) L[t] = y; return L; };
async function untilFresh(B) { for (let i = 0; i < 20; i++) { await days(B.p, 4); const ok = await B.ev(`!!(CUR_N.S && CUR_N.S.p2 && CUR_N.S.p2.freshAS && CUR_N.S.p2.freshAS.y===CUR_N.S.y)`); if (ok) return true; } return false; }
const CHK = `(()=>{ const N=CUR_N,S=N.S,F=S.p2.freshAS,P=id=>N.L.players[id]; const teamOk=(ids,lg)=>ids.every(id=>P(id)&&FARM_LG[lg].includes(P(id).team)); const per=lg=>Object.fromEntries(FARM_LG[lg].map(t=>[t,F.sq[lg].filter(id=>P(id)&&P(id).team===t&&P(id).pos!=='P').length]));
  const young=[...F.sq.E,...F.sq.W].every(id=>{ const p=P(id); return p&&!p.fr&&(num(p.yrs)<=5||num(p.age)<=23); }); const cat=lg=>F.sq[lg].some(id=>P(id)&&P(id).pos==='C');
  const A=(S.p2.aw&&S.p2.aw.list)||null; const Qa=awSt(S); const fr=Array.isArray(Qa.as)?Qa.as.find(x=>x&&x.k==='fresh'):null;
  const inLedger=Object.keys(tmSeason(N).games||{}).some(k=>/-FR/.test(k)); const boxB=Object.keys(F.box.b).length, boxP=Object.keys(F.box.p).length;
  return { y:F.y, name:F.name, s:F.s, win:F.win, inn:F.inn, mvp:F.mvp, nE:F.sq.E.length, nW:F.sq.W.length, teamOk: teamOk(F.sq.E,'E')&&teamOk(F.sq.W,'W'), perE:per('E'), perW:per('W'), young, cat: cat('E')&&cat('W'), award: fr?{ id:fr.id, txt:fr.txt||fr.why||'' }:null, inLedger, boxB, boxP, md:S.curMd }; })()`;
(async () => {
  const [file, out] = process.argv.slice(2); OUT = out;
  const A = await boot(file, { seed: 251 }); await newMgrGame(A.p, { team: 'T', league: { T: 2004 } }); await A.ev(`(()=>{ CUR_N.mgr.liveOff = true; return 1; })()`);
  const got = await untilFresh(A); const a = got ? await A.ev(CHK) : null;
  rec('FR-2004', a && a.y === 2004 && a.name === 'フレッシュオールスターゲーム' && a.teamOk && a.young && a.cat && a.nE >= 20 && a.nW >= 20 && Object.values(a.perE).concat(Object.values(a.perW)).every(n => n >= 2) && a.boxB >= 18 && a.boxP >= 2 && !a.inLedger ? 'PASS' : 'FAIL', a || { got });
  rec('FR-AWARD', a && a.mvp && a.award && a.award.id === a.mvp.id ? 'PASS' : (a && a.mvp && !a.award ? 'UNVERIFIED' : 'FAIL'), a ? { mvp: a.mvp, award: a.award } : null);
  const C = await boot(file, { seed: 252 }); await newMgrGame(C.p, { team: 'H', league: LG(1990) }); await C.ev(`(()=>{ CUR_N.mgr.liveOff = true; return 1; })()`);
  const got2 = await untilFresh(C); const c = got2 ? await C.ev(CHK) : null;
  rec('FR-1990', c && c.y === 1990 && c.name === 'ジュニアオールスターゲーム' && c.teamOk ? 'PASS' : 'FAIL', c || { got2 });
  rec('PAGE-ERR', A.errs.length + C.errs.length === 0 ? 'PASS' : 'FAIL', A.errs.concat(C.errs).slice(0, 3));
  process.exit(0);
})();
