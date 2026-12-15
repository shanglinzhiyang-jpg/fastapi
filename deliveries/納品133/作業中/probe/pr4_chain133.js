// 納品133 CMD-13（132 の pr4_chain.js に chainL・chainK を足したもの。pr4_run.js は 132 のものを使う）：止めずに流す（full）と、8 つの止め方で止めて再開する（chain・chainW）を比べる。
// 使い方: node pr4_chain.js <HD> <save> <spec.json> <workdir> <which: full|chain|chainW> [上書きJSON]
//  chain ：通常の探索中 PAUSE → 集中探索中 PAUSE → モード切りかえ直後 PAUSE → 先読みの途中 PAUSE → 確定の直前 kill -9 → 区切りを書く途中 kill -9 → 試行の途中 kill -9 → 先読みの途中 kill -9 → 最後まで
//  chainW：injWait の保留中 PAUSE → 試行の途中 kill -9 → 確定の直前 kill -9 → 最後まで
//  chainL：先読みの途中 PAUSE → 最後まで／chainK：先読みの途中 kill -9 → 最後まで（版 5 は先読みが少ないので、先読みのある開発用の組で先読みの止め方だけを別に試す）
//  止め方が来なかったときは tries の区切りで止まり、同じ止め方をもう一度（3 回まで）。来なかった止め方は記録に残す。
const path=require('path'),fs=require('fs'),cp=require('child_process');const [HD,SAVE,SPEC,WD,WHICH,OVR]=process.argv.slice(2);
const PR=path.join('/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/c132/probe','pr4_run.js');fs.mkdirSync(WD,{recursive:true});const log=[];const LOG=path.join(WD,WHICH+'.chain.json');
const run=(mode,act,tag)=>{const out=path.join(WD,`${WHICH}_${tag}.json`);try{fs.unlinkSync(out+'.kill');}catch(e){}
 const t0=Date.now();const r=cp.spawnSync('node',['--expose-gc','--max-old-space-size=2096',PR,HD,SAVE,SPEC,path.join(WD,WHICH+'_dir'),mode,out,act||'',OVR||''],{encoding:'utf8',maxBuffer:1<<26});
 const killed=r.signal==='SIGKILL';let res=null,kill=null;try{kill=JSON.parse(fs.readFileSync(out+'.kill','utf8'));}catch(e){}if(!killed){try{res=JSON.parse(fs.readFileSync(out,'utf8'));}catch(e){}}
 const row={tag,mode,act:act||null,exit:r.status,signal:r.signal,killed,kill,hit:res&&res.hit,sec:Math.round((Date.now()-t0)/1000),status:res&&res.status,stop:res&&res.stop&&res.stop.reason,tries:res&&res.used&&res.used.tries,games:res&&res.games,curMode:res&&res.curMode,curIw:res&&res.curIw,laPending:res&&res.laPending,stdout:(r.stdout||'').slice(-300),stderr:(r.stderr||'').slice(-300)};
 log.push(row);fs.writeFileSync(LOG,JSON.stringify(log,null,1));process.stdout.write(JSON.stringify(row)+'\n');return {row,res};};
const done=x=>x.res&&['achieved','partial','unmet','cancelled'].includes(x.res.status);const T=x=>(x.res?x.res.used.tries:(x.row.kill?x.row.kill.tries:0));
const got=(x,why)=>(x.row.killed&&x.row.kill&&x.row.kill.why===why)||(x.res&&x.res.hit&&String(x.res.hit.why).startsWith(why));
if(WHICH==='full'){run('full','','full');process.exit(0);}
let x=null;const step=(why,act,tag,first)=>{for(let k=0;k<3;k++){if(x&&done(x))return;x=run(first&&k===0?'start':'resume',act(),`${tag}_${k}`);if(got(x,why))return;}};
if(WHICH==='chainL'){step('pauseInLa',()=>'pauseInLa:1,tries:400','1_pauseInLa',true);}
else if(WHICH==='chainK'){step('killInLa',()=>'killInLa:1,tries:400','1_killInLa',true);}
else if(WHICH==='chainW'){step('pauseInHold',()=>'pauseInHold:1,tries:12','1_pauseInHold',true);step('killAtTry',()=>`killAtTry:${T(x)+6}`,'2_killAtTry');step('killBeforeCommit',()=>'killBeforeCommit:2,tries:40','3_killBeforeCommit');}
else{step('pauseMode:STANDARD',()=>'pauseMode:STANDARD,tries:200','1_pauseStd',true);step('pauseMode:INTENSIVE',()=>'pauseMode:INTENSIVE,tries:250','2_pauseInt');step('pauseAfterSwitch',()=>'pauseAfterSwitch:1,tries:250','3_pauseSw');
 step('pauseInLa',()=>'pauseInLa:1,tries:300','4_pauseInLa');step('killBeforeCommit',()=>'killBeforeCommit:2,tries:300','5_killCommit');step('killInCkpt',()=>'killInCkpt:1,tries:300','6_killCkpt');
 step('killAtTry',()=>`killAtTry:${T(x)+60}`,'7_killAtTry');step('killInLa',()=>'killInLa:1,tries:300','8_killInLa');}
for(let k=0;k<30&&!done(x);k++)x=run('resume','',`9_end_${k}`);process.exit(0);
