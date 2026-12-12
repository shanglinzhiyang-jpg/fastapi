const path=require('path');const [HD,SAVE]=process.argv.slice(2);
const {DotHeadless}=require(path.join(HD,'headless-api.js'));
(async()=>{const A=new DotHeadless({seed:501,quiet:true});A.loadSave(SAVE);
const N=A._N();console.log('team',N.mgr.team,'y',N.S.y,'date',A._date(),'myGames',A._myGames(N));
A.advanceExactGames(1);const L=N.S.log;const e=A._N().S.log[A._N().S.log.length-1];
const s=JSON.stringify(e);console.log('keys',Object.keys(e));console.log(s.slice(0,3000));
process.exit(0);})().catch(e=>{console.error(e);process.exit(1)});
