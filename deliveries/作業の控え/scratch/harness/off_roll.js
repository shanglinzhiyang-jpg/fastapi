// OFFSEASON 2.0 P2a — the year change agrees with the contract ledger. node off_roll.js <html> <save md105> <out.json>
const { boot, days } = require('./lib'); const fs = require('fs');
async function load(file, json, seed) { const B = await boot(file, { seed }); await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, json); await B.p.waitForTimeout(300); return B; }
const R = {}; const rec = (id, status, ev) => { R[id] = { status, evidence: ev }; console.log(id, status, JSON.stringify(ev).slice(0, 900)); fs.writeFileSync(process.argv[4], JSON.stringify(R, null, 1)); };
(async () => {
  const [file, save] = process.argv.slice(2);
  const B = await load(file, fs.readFileSync(save, 'utf8'), 7);
  const md = () => B.ev(`CUR_N.S.curMd`);
  let g = 0; while ((await md()) < 119 && g++ < 40) await days(B.p, 1);
  const pre = await B.ev(`(()=>{ const N=CUR_N,S=N.S,y=S.y,o=offConStore(N),my=N.mgr.team; const conf=[], leave=[], retFut=[], mine=[];
    for (const c of Object.values(o.con)) { const p=N.L.players[c.pid]; if(!p||!p.team) continue; const r=c.yrs[y+1]; if (r && ((r.sal!=null && !['推定','新規（推定）','不明'].includes(r.how)) || r.how==='調停中')) conf.push(c.pid); if (p.conLeave===y) leave.push([c.pid,p.team,p.fr?1:0,c.leave&&c.leave.why]); if (p.retAnn===y && Object.keys(c.yrs).some(k=>+k>y)) retFut.push(c.pid); if (p.team===my && p.relN!==y && p.retAnn!==y) mine.push(c.pid); }
    const leaveMine = leave.filter(x=>x[1]===my).length; const tab = offRelTab(N); const sec = tab.blocks.find(b=>b.t==='sec'&&/年度替わりで退団|他球団の退団/.test(b.title));
    return { y, md:S.curMd, conf, leave, retFut, mine, leaveMine, tabTitle: sec&&sec.title }; })()`);
  g = 0; while (g++ < 12) { await days(B.p, 1); const m = await md(); if (m >= 2 && m < 50) break; }
  const post = await B.ev(`(()=>{ const N=CUR_N,S=N.S,my=N.mgr.team; const conf=${JSON.stringify(pre.conf)}, leave=${JSON.stringify(pre.leave.map(x=>x[0]))}, mine=${JSON.stringify(pre.mine)}; const n={};
    for (const t in N.L.teams){ const T=N.L.teams[t]; n[t]=[...T.bat,...T.pit,...(T.fb||[]),...(T.fp||[])].filter(i=>i!=='ME').length; }
    const why = id => { const p=N.L.players[id]; if(!p) return '削除'; if(!p.team) return '所属なし'; return p.team; };
    const lost = conf.filter(id=>{ const p=N.L.players[id]; return !p || !p.team; }).map(id=>[id, why(id)]);
    const stayed = leave.filter(id=>{ const p=N.L.players[id]; return p && p.team; });
    const trimmed = (offP2(N).d && offP2(N).d.trim) || null;
    const mineGone = mine.filter(id=>{ const p=N.L.players[id]; return !p || p.team!==my; }).map(id=>[id, why(id), (N.L.players[id]&&N.L.players[id].relY)||null]);
    const a = offAudit(N); return { y:S.y, md:S.curMd, lost, stayed, n, mineGone, audit:(a.err||a.issues||[]).length, auditSample:(a.err||a.issues||[]).slice(0,3) }; })()`);
  rec('OFF-ROLL', pre.y === 2004 && post.y === 2005 && pre.conf.length > 500 && post.lost.length === 0 && post.stayed.length === 0 && pre.retFut.length === 0 && pre.leaveMine === 0 && post.audit === 0 && Object.values(post.n).every(v => v <= 70) && pre.tabTitle ? 'PASS' : 'FAIL',
    { confirmed: pre.conf.length, lostAtRollover: post.lost, decidedLeave: pre.leave.length, leaveForeign: pre.leave.filter(x => x[2]).length, leaveSample: pre.leave.slice(0, 4), leaveStayed: post.stayed, retiringWithFutureContract: pre.retFut, myTeamDecidedByCpu: pre.leaveMine, myTeamGone: post.mineGone, myTeamGoneNote: '引退表明・戦力外通告以外で監督の球団から外れた選手（年度替わりの登録上限70人の調整で自由契約になった選手を含む。relY=自由契約の年）', rosters: post.n, audit: post.audit, auditSample: post.auditSample, tab: pre.tabTitle });
  process.exit(0);
})();
