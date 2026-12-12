const path=require('path');const [HD,team,year]=process.argv.slice(2);const out=s=>process.stdout.write(s+"\n");
const {DotHeadless}=require(path.join(HD,'headless-api.js'));
(async()=>{const A=new DotHeadless({seed:7,quiet:true,logs:false});const r0=A.newSeason({team,year:+year,leagueYear:+year});out(JSON.stringify(r0.warnings)+' '+r0.date+' games '+JSON.stringify(r0.seasonGames));
A.advanceExactGames(1);const N=A._N(),S=N.S,ev=A.ev;const rp=ev('roundPairs'),rd=ev('rdMD');const cnt={};
for(let r=0;r<S.N;r++){const P=rp(S,r);for(const [h,a] of P){if(h===team||a===team){const d=rd(S,r);cnt[d.m]=(cnt[d.m]||0)+1;}}}
out('N '+S.N+' date '+A._date()+' '+JSON.stringify(cnt));process.exit(0);})().catch(e=>{out("ERR "+(e&&e.stack||e));process.exit(1)});
