const path=require('path'),fs=require('fs'); const [hd, html, save, dir]=process.argv.slice(2);
const { boot } = require('./lib');
(async()=>{ const { DotHeadless } = require(path.resolve(hd)+'/headless-api.js'); const H=new DotHeadless({seed:7,quiet:true}); H.loadSave(save); for(let i=0;i<15;i++) H._day(); const f=dir+'/team_save.json'; H.exportSave(f);
 const N=H._N(), S=N.S; const chk={ fha:S.fha, vsT: S.fvs&&S.fvs.T, fst:S.fst.T };
 const bl=H.ev('fsTeamBlocks')({sub:{},page:{},act(f){f()},card(){},say(){},rows(){return []}}, N, 'T'); chk.blocks=bl.map(b=>b.t==='sec'?'#'+b.title:b.t+(b.items?':'+b.items.length:'')+(b.rows?':'+b.rows.length:'')).join(' ');
 // 本拠地・ビジター・対戦成績の合計が順位の勝敗と合う
 const ha=S.fha.T, v=Object.values(S.fvs.T).reduce((a,x)=>[a[0]+x[0],a[1]+x[1],a[2]+x[2]],[0,0,0]); chk.match = ha[0]+ha[3]===S.fst.T[0] && ha[1]+ha[4]===S.fst.T[1] && v[0]===S.fst.T[0] && v[1]===S.fst.T[1] && v[2]===S.fst.T[2];
 console.log(JSON.stringify(chk));
 const st=JSON.stringify(JSON.parse(fs.readFileSync(f,'utf8')).state); const B=await boot(html,{seed:7}); await B.p.setViewportSize({width:390,height:844});
 await B.p.evaluate(s=>{const G=window.__game; G.state=JSON.parse(s); G.stack=[]; G.morningNotes=[]; window.__tmEval('openNPB')(G); for(const id of ['title','tbg','flash']){const e=document.getElementById(id); if(e) e.style.display='none';}}, st); await B.p.waitForTimeout(1500);
 await B.p.evaluate(()=>{const ev=window.__tmEval, sc=window.__game.stack[window.__game.stack.length-1]; sc.tab=ev('TABS').findIndex(t=>t.id==='stand'); sc.sub.stand=2;}); await B.p.waitForTimeout(900); await B.p.screenshot({path:dir+'/stand.png'});
 const r=await B.p.evaluate(async()=>{const ev=window.__tmEval, PT=ev('PT'), sc=window.__game.stack[window.__game.stack.length-1]; const hs=(PT.hits||[]).filter(h=>h.w>300&&Math.abs(h.h-74)<2).sort((a,b)=>a.y-b.y); if(!hs.length) return {ok:false}; hs[0].fn(); await new Promise(r=>setTimeout(r,500)); const m=sc.modal; return {ok:!!m, kind:m&&m.kind, title:m&&m.title, rows:hs.length};});
 await B.p.waitForTimeout(900); await B.p.screenshot({path:dir+'/team1.png'});
 await B.p.mouse.move(195,600); for(const [k,n] of [[2,'team2'],[3,'team3'],[4,'team4']]){ await B.p.mouse.wheel(0,700); await B.p.waitForTimeout(700); await B.p.screenshot({path:`${dir}/${n}.png`}); }
 console.log(JSON.stringify({r, errs:B.errs.slice(0,3)})); await B.b.close(); process.exit(0); })().catch(e=>{console.log(e.stack);process.exit(1)});
