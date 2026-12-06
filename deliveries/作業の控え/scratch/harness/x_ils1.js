const path=require('path'); const [hd, save]=process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hd)+'/headless-api.js');
const snap = H => { const st = JSON.parse(JSON.stringify(H.G.state)); const S = st.npb.S; delete st.npb.S; return { st, S }; };
const diff=(a,b,p,out)=>{ if(out.length>40)return; if(JSON.stringify(a)===JSON.stringify(b))return; if(a&&b&&typeof a==='object'&&typeof b==='object'&&p.split('.').length<5){for(const k of new Set([...Object.keys(a),...Object.keys(b)]))diff(a[k],b[k],p+'.'+k,out);} else out.push(p); };
(async()=>{ const H=new DotHeadless({seed:7,quiet:true}); H.loadSave(save);
 let r=await H.run({command:'liveStart',args:{notify:['every']}}); const a=snap(H); const V=H._live.V; const ck0={inn:V.inn};
 for(let i=0;i<45 && r.ok && !r.done;i++) r=await H.run({command:'liveCommand',args:{command:{}}});
 const b=snap(H); const o=[]; diff(a.st,b.st,'state',o); const os=[]; diff(a.S,b.S,'S',os); console.log('inning', H._live.V.inn, 'nonS diffs', JSON.stringify(o)); console.log('S diffs', JSON.stringify(os.slice(0,40)));
 process.exit(0); })().catch(e=>{console.log('ERR',e.stack);process.exit(1)});
