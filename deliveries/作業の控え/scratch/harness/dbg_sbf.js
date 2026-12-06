const path=require('path'),fs=require('fs');const [hd,save]=process.argv.slice(2);const {DotHeadless}=require(path.resolve(hd)+'/headless-api.js');
(async()=>{const j=JSON.parse(fs.readFileSync(save,'utf8')),stJson=JSON.stringify(j.state||j);
const Hb=new DotHeadless({seed:7,det:true,quiet:true});Hb.G.state=JSON.parse(stJson);Hb.G.stack=[];Hb.G.morningNotes=[];Hb.API.openNPB(Hb.G);Hb.resetRng();
console.log('wrap',Hb.ev('(sbTeamF = (function(o){ return function(T,P){ const f=o(T,P); const N=sbNpb(); (globalThis.__sbl=globalThis.__sbl||[]).push([T.id,+f.toFixed(3),!!N, N&&N.S&&N.S.curMd]); return f; } })(sbTeamF), typeof sbTeamF)'));
let r=await Hb.run({command:'liveStart',args:{notify:['every'],plan:{lim:100}}});let n=0;while(r.ok&&!r.done&&n<3000){r=await Hb.run({command:'liveCommand',args:{command:{}}});n++;}
const L=Hb.ev('globalThis.__sbl||[]');console.log('calls',L.length,JSON.stringify(L.slice(0,30)));process.exit(0);})();
