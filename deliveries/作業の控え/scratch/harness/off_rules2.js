// プロ志願届・国内FA権による日本人扱い・外国人の一軍の投手と野手の制限。node off_rules2.js <html> <md105.json> <out.json>
const { boot, newMgrGame, days } = require('./lib'); const fs = require('fs');
const R = {}; let OUT; const rec = (id, status, ev) => { R[id] = { status, evidence: ev }; console.log(id, status, JSON.stringify(ev).slice(0, 800)); fs.writeFileSync(OUT, JSON.stringify(R, null, 1)); };
(async () => {
  const [file, s105, out] = process.argv.slice(2); OUT = out;
  const A = await boot(file, { seed: 291 }); await newMgrGame(A.p, { team: 'T', league: { T: 2004 } }); await A.ev(`(()=>{ CUR_N.mgr.liveOff = true; return 1; })()`); await days(A.p, 2);
  // プロ志願届
  const a1 = await A.ev(`(()=>{ const N=CUR_N,S=N.S,y0=S.y,r={}; for(const y of [2000,2004,2008]){ S.y=y; const C=draftClass(N); const k=x=>C.filter(c=>c.kind===x); const st=shgStore(N)[String(y)]; r[y]={ hs:k('hs').length, univ:k('univ').length, corp:k('corp').length, hsShg:k('hs').every(c=>c.shg&&/志願届/.test(c.from)), univShg:k('univ').every(c=>c.shg), univNone:k('univ').every(c=>!c.shg), corpNone:k('corp').every(c=>!c.shg), rec: st?{ hs:st.hs, univ:st.univ, no:st.no.length }:null }; } S.y=y0; return r; })()`);
  const ok1 = !a1[2000].rec && a1[2000].hs === 26 && a1[2004].hsShg && a1[2004].univNone && a1[2004].corpNone && a1[2004].hs < 26 && a1[2004].rec.no > 0 && a1[2008].hsShg && a1[2008].univShg && a1[2008].univ <= 20 && a1[2008].rec.no > 0 && a1[2008].corp === 12;
  rec('SHG-DRAFT', ok1 ? 'PASS' : 'FAIL', a1);
  // 外国人の一軍の投手・野手の制限（2004年＝外国人枠4人）
  const a2 = await A.ev(`(()=>{ const N=CUR_N,me=N.mgr.team,T=N.L.teams[me],P=id=>N.L.players[id]; const fmax=FR_MAX; const nonFrPit=T.pit.filter(id=>P(id)&&!P(id).fr); for(const id of T.bat) if(P(id)&&P(id).fr) P(id).fr=false; let k=frSideN(N,me,true); for(const id of nonFrPit){ if(k>=4) break; P(id).fr=true; k++; } const before={ frP:frSideN(N,me,true), pit:T.pit.length, fp:(T.fp||[]).length }; const n=frSideTrim(N); const after={ frP:frSideN(N,me,true), pit:T.pit.length, fp:(T.fp||[]).length };
    const fpFr=(T.fp||[]).find(id=>P(id)&&P(id).fr), upNon=T.pit.find(id=>P(id)&&!P(id).fr); const sw=fpFr&&upNon?kmSwap(N,upNon,fpFr):null; return { fmax, before, n, after, swap: sw, frP2: frSideN(N,me,true) }; })()`);
  rec('FR-SIDE', a2.fmax === 4 && a2.before.frP === 4 && a2.n >= 1 && a2.after.frP === 3 && a2.after.pit === a2.before.pit && typeof a2.swap === 'string' && /3人まで/.test(a2.swap) && a2.frP2 === 3 ? 'PASS' : 'FAIL', a2);
  // 国内FA権による日本人扱い（オフ・md118）
  const B = await boot(file, { seed: 292 }); await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, fs.readFileSync(s105, 'utf8')); await B.p.waitForTimeout(400);
  const a3 = await B.ev(`(()=>{ const N=CUR_N,S=N.S,y=S.y,P=Object.values(N.L.players).filter(p=>p&&p.team&&p.fr&&p.id!=='ME'); if(P.length<2) return null; const vet=P[0], nw=P[1]; vet.joinY=y-12; vet.yrs=12; nw.joinY=y; nw.yrs=1; const t=vet.team, c0=frCount(N,t); window.__tmEval("{ const _o = offFaStatus; window.__FAS0 = _o; offFaStatus = function (N2, id, y2) { const r = _o.apply(this, arguments); if (id === '"+vet.id+"' && r) return { ...r, dom: true }; return r; }; }"); const st0=offFaStatus(N,vet.id,y); /* 試験：在籍年数が足りるとみなす */ tmLeague(N).frjY=0; const md0=S.curMd; S.curMd=118; frjDaily(N); S.curMd=md0; const c1=frCount(N,t); return { vet:{ n:vet.n, fr:vet.fr, frJ:vet.frJ, dom: st0&&st0.dom, yrs: st0&&st0.yrs }, nw:{ n:nw.n, fr:nw.fr }, onTop: [...N.L.teams[t].bat,...N.L.teams[t].pit].includes(vet.id), c0, c1, log:(tmLeague(N).frj||[]).slice(-1), again: (frjDaily(N), vet.fr) }; })()`); await B.ev(`(()=>{ offFaStatus = window.__FAS0; return 1; })()`);
  rec('FR-JAPANESE', a3 && a3.vet.dom && a3.vet.fr === false && a3.vet.frJ === 2005 && !!a3.nw.fr && (!a3.onTop || a3.c1 === a3.c0 - 1) && a3.log.length === 1 ? 'PASS' : 'FAIL', a3);
  rec('PAGE-ERR', A.errs.length + B.errs.length === 0 ? 'PASS' : 'FAIL', A.errs.concat(B.errs).slice(0, 3));
  process.exit(0);
})();
