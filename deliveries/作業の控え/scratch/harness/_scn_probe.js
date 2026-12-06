const path=require('path');const D=require(path.resolve(process.argv[2])+'/headless-api.js').DotHeadless;
(async()=>{const H=new D({seed:47,quiet:true});let r=await H.run({command:'newSeason',args:{team:process.argv[3]||'T'}});
r=await H.run({command:'getScenario'});process.stdout.write(JSON.stringify(r,null,1).slice(0,3000)+'\n');process.exit(0);})().catch(e=>{process.stdout.write('ERR '+e.stack+'\n');process.exit(1)});
