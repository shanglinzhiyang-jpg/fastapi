const path=require('path');const [HD,team,year]=process.argv.slice(2);const out=s=>process.stdout.write(s+"\n");
const {DotHeadless}=require(path.join(HD,'headless-api.js'));
(async()=>{const A=new DotHeadless({seed:7,quiet:true,logs:false});const r=A.newSeason({team,year:+year});
out(JSON.stringify(r).slice(0,600));const st=A.getState();out(JSON.stringify(st).slice(0,800));process.exit(0);})().catch(e=>{out("ERR "+(e&&e.stack||e));process.exit(1)});
