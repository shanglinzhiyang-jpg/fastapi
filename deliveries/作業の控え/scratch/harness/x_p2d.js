const path=require('path'),fs=require('fs'); const [hd, f, seed]=process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hd)+'/headless-api.js');
(async()=>{ const H=new DotHeadless({seed:+seed||51,quiet:true}); H.G.state=JSON.parse(fs.readFileSync(f,'utf8')); H.G.stack=[];H.G.morningNotes=[]; H.API.openNPB(H.G);
 const md=()=>H._N().S.curMd; for(let i=0;i<80;i++){ const m=md(); if(m>=117&&m<120)break; H._day(); }
 for(let i=0;i<40;i++){ const m=md(); if(m>=2&&m<50)break; H._day(); }
 const r=H.ev(`(()=>{ const N=CUR_N,F=offFm(N); return { y:N.S.y, cpu:F.cpu.map(x=>({t:x.t,n:x.n,id:x.id,team:N.L.players[x.id]?N.L.players[x.id].team:'(なし)',ret:N.L.players[x.id]&&N.L.players[x.id].ret,cheap:!!(x.cheap||(N.L.players[x.id]&&N.L.players[x.id].frCheap)),why:x.why,mk:x.mk})) }; })()`);
 console.log(JSON.stringify(r,null,0)); process.exit(0); })().catch(e=>{console.log(e.stack);process.exit(1)});
