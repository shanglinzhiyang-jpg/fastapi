const path=require('path'),fs=require('fs');const {DotHeadless}=require(path.resolve(process.argv[2])+'/headless-api.js');
const f=process.argv[3];
(async()=>{const V=new DotHeadless({seed:41,quiet:true}); await V.run({command:'loadSave',args:{path:f}});
 const s0=JSON.parse(V.saveText()); const ls=await V.run({command:'liveStart',args:{notify:['every']}}); const s1=JSON.parse(V.saveText());
 console.log('liveStart', ls.ok, ls.error&&ls.error.code); console.log('meta', JSON.stringify({rng0:s0.meta.rng,rng1:s1.meta.rng,clk0:s0.meta.clock,clk1:s1.meta.clock}));
 const d=(a,b,p,o)=>{ if(o.length>30) return; if(JSON.stringify(a)===JSON.stringify(b)) return; if(a&&b&&typeof a==='object'&&typeof b==='object'){ for(const k of new Set([...Object.keys(a),...Object.keys(b)])) d(a[k],b[k],p+'.'+k,o); } else o.push(p+': '+JSON.stringify(a).slice(0,80)+' -> '+JSON.stringify(b).slice(0,80)); };
 const o=[]; d(s0.state,s1.state,'state',o); console.log(o.slice(0,30).join('\n')); process.exit(0);})();
