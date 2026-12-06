const path=require('path'),crypto=require('crypto'); const [hd, save]=process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hd)+'/headless-api.js');
const h=o=>crypto.createHash('sha256').update(typeof o==='string'?o:JSON.stringify(o)).digest('hex').slice(0,16);
const cmdOf=d=>d.side==='batting'?{swing:'power'}:{plan:'low',...(d.mustChoosePitcher?{pit:d.bullpen.find(p=>!p.used&&!p.current).id}:{})};
async function go(H,n){ let r=await H.run({command:'liveStart',args:{notify:['every']}}); for(let i=0;i<n&&r.ok&&!r.done;i++) r=await H.run({command:'liveCommand',args:{command:cmdOf(r.decision)}}); return r; }
const st=H=>{const j=JSON.parse(H.saveText()); delete j.state.npb.ilSave; return j.state;};
const diff=(a,b,p,out)=>{ if(out.length>25)return; if(JSON.stringify(a)===JSON.stringify(b))return; if(a&&b&&typeof a==='object'&&typeof b==='object'){for(const k of new Set([...Object.keys(a),...Object.keys(b)]))diff(a[k],b[k],p+'.'+k,out);} else out.push([p,String(JSON.stringify(a)).slice(0,80),String(JSON.stringify(b)).slice(0,80)]); };
const fin=H=>{const j=JSON.parse(H.saveText()); delete j.state.npb.ilSave; return h(j.state);};
(async()=>{
 const A=new DotHeadless({seed:11,quiet:true}); A.loadSave(save); let ra=await go(A,40); const VA=A._live.V; console.log('cks', VA.ilJ.cks.map(c=>`${c.inn}${c.bottom?'b':'t'}@${c.n}`).join(' '), 'off', VA.ilOff);
 while(ra.ok&&!ra.done) ra=await A.run({command:'liveCommand',args:{command:cmdOf(ra.decision)}});
 const inA=VA.ilJ.inputs, fA=fin(A), sA=st(A); console.log('A done', ra.game.score, 'inputs', inA.length);
 const B=new DotHeadless({seed:11,quiet:true}); B.loadSave(save); await go(B,40); const V=B._live.V; const k=2, ck=V.ilJ.cks[k];
 const s0=h(B.G.state.npb.S);
 const r=B.ev('ilsRestore')(V,k,{rng:'same'}); console.log('restore', JSON.stringify(r), 'cur', V.cur&&V.cur.inn, V.cur&&V.cur.bottom, V.outs, 'S changed', h(B.G.state.npb.S)!==s0);
 let rr=await B._liveRun(); while(rr.ok&&!rr.done) rr=await B.run({command:'liveCommand',args:{command:cmdOf(rr.decision)}});
 const rb=rr; console.log('B done', rb.game.score, 'same final', fin(B)===fA); const sB=st(B); const my=(S0,h,a)=>{ const L=S0.npb.L, ids=Object.keys(L.players).filter(id=>[h,a].includes(L.players[id].team)); const S=S0.npb.S; const g=(S.log||[]).filter(e=>e&&((e.h===h&&e.a===a)||(e.h===a&&e.a===h))).slice(-1)[0]; return { bs:ids.map(id=>S.bs[id]||null), ps:ids.map(id=>S.ps[id]||null), log:g }; };
 const gA=my(sA,ra.game.home,ra.game.away), gB=my(sB,ra.game.home,ra.game.away); console.log('my game same: log', JSON.stringify(gA.log)===JSON.stringify(gB.log), 'bs', JSON.stringify(gA.bs)===JSON.stringify(gB.bs), 'ps', JSON.stringify(gA.ps)===JSON.stringify(gB.ps), 'used', JSON.stringify(ra.game.used)===JSON.stringify(rb.game.used));
 process.exit(0); })().catch(e=>{console.log('ERR',e.stack);process.exit(1)});
