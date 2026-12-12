const path=require('path');const [HD,team,year]=process.argv.slice(2);
const {DotHeadless}=require(path.join(HD,'headless-api.js'));
(async()=>{const A=new DotHeadless({seed:7,quiet:true,logs:false});A.newSeason({team,year:+year});
const r=A.getRoster(team);const all=[...r.batters,...r.pitchers,...r.farm];
console.log(team,year,'n',all.length);console.log(all.filter(p=>/[ァ-ヶー]{3,}/.test(p.name)&&!/[一-龥]/.test(p.name)||/新庄/.test(p.name)).map(p=>p.id+':'+p.name+':'+p.group+':'+p.pos).join(' '));
process.exit(0);})().catch(e=>{console.error(e);process.exit(1)});
