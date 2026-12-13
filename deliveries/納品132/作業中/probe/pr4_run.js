// 納品132 CMD-13：止めて再開しても、止めずに流したものと同じか（8 つの止め方）。131 の pr_run.js に止め方を足した。
// 使い方: node pr4_run.js <HD> <save> <spec.json> <dir> <mode: full|start|resume> <out.json> [action] [上書きJSON]
//  action（止める仕組みは本物：区切りのフォルダの PAUSE ファイル・SIGKILL・tries の区切り）。「,」でつなぐ：
//   pauseMode:STANDARD|INTENSIVE … 試合の 3 回目より後の試行の前で、いまのモードがそれなら PAUSE（通常の探索中・集中探索中）
//   pauseAfterSwitch:1  … モードが切りかわった直後に PAUSE
//   pauseInLa:K / killInLa:K … この実行の K 回目の先読みの候補の前で PAUSE ／ 候補のエンジンの試合の途中で SIGKILL
//   pauseInHold:1       … injWait で確定を保留している間（cur.iw があるとき）の次の試行の前で PAUSE
//   killBeforeCommit:K  … この実行の K 回目の試合の確定（_cmpCommit）の直前で SIGKILL
//   killInCkpt:K        … この実行の K 回目の区切り（試合）で、状態のファイルを書いたあと campaign.json を書きかえる前に SIGKILL
//   killAtTry:N         … 試行の合計が N になったエンジンの試合の途中で SIGKILL
//   tries:N             … この実行で N 回試したら止める（止め方が来なかったときの区切り）
const path=require('path'),fs=require('fs'),crypto=require('crypto');const [HD,SAVE,SPEC,DIR,MODE,OUT,ACT,OVR]=process.argv.slice(2);
const {DotHeadless}=require(path.join(HD,'headless-api.js'));const sha=t=>crypto.createHash('sha256').update(t).digest('hex');
const P=DotHeadless.prototype;const AC={};for(const x of (ACT||'').split(',').filter(Boolean)){const [k,v]=x.split(':');AC[k]=isNaN(+v)?v:+v;}let laK=0,inLa=false,nCommit=0,nCk=0,hit=null;
const tries=h=>(h._camp&&h._camp.used?h._camp.used.tries:0);let H=null;
const info=(h,why)=>({why,laK,inLa,tries:tries(h),la:h._camp&&h._camp.used.la,game:h._camp&&h._camp.gi+1,mode:h._camp&&h._camp.cur&&h._camp.cur.mode,curT:h._camp&&h._camp.cur&&h._camp.cur.t});
const kill=(h,why)=>{try{fs.writeFileSync(OUT+'.kill',JSON.stringify(info(h,why)));}catch(e){}process.kill(process.pid,'SIGKILL');};
const pause=(h,why)=>{if(hit||!h._camp||!h._camp.dir)return;hit=info(h,why);fs.writeFileSync(path.join(h._camp.dir,'PAUSE'),'x');};
const la0=P._cmpLaCand;P._cmpLaCand=async function(...a){laK++;inLa=true;if(AC.pauseInLa&&laK===AC.pauseInLa)pause(this,'pauseInLa');try{return await la0.apply(this,a);}finally{inLa=false;}};
const sw0=P._ascSwitch;P._ascSwitch=function(C,to,why){const m=C.cur&&C.cur.mode;const r=sw0.call(this,C,to,why);if(AC.pauseAfterSwitch&&C.cur&&C.cur.mode!==m)pause(this,'pauseAfterSwitch:'+m+'>'+C.cur.mode);return r;};
const cm0=P._cmpCommit;P._cmpCommit=async function(C,best,how){nCommit++;if(AC.killBeforeCommit&&nCommit===AC.killBeforeCommit)kill(this,'killBeforeCommit');return cm0.call(this,C,best,how);};
const ck0=P._cmpCheckpoint;P._cmpCheckpoint=function(C,why){if(why==='game'){nCk++;if(AC.killInCkpt&&nCk===AC.killInCkpt){const rn=fs.renameSync,me=this;fs.renameSync=function(a,b){if(/campaign\.json\.tmp$/.test(a))kill(me,'killInCkpt');return rn.call(fs,a,b);};}}return ck0.call(this,C,why);};
const adv0=P.advanceExactGames;P.advanceExactGames=function(n){let why=null;if(AC.killAtTry&&this._camp&&tries(this)+1>=AC.killAtTry)why='killAtTry';if(AC.killInLa&&inLa&&laK===AC.killInLa)why='killInLa';if(why){const st0=this._stepGame;const me=this;this._stepGame=function(){const k=st0.call(me);kill(me,why);return k;};}return adv0.call(this,n);};
(async()=>{const h=new DotHeadless({seed:1,quiet:true});H=h;h.loadSave(SAVE);const spec=Object.assign(JSON.parse(fs.readFileSync(SPEC,'utf8')),OVR?JSON.parse(OVR):{});let r;
 const tr0=P.trialRun;h.trialRun=async function(o){const C=this._camp,cur=C&&C.cur;if(C&&cur&&!inLa){if(AC.pauseMode&&cur.mode===AC.pauseMode&&cur.t>=3)pause(this,'pauseMode:'+cur.mode);if(AC.pauseInHold&&cur.iw)pause(this,'pauseInHold');}return tr0.call(this,o);};
 const extra=AC.tries?{tries:AC.tries}:{};
 if(MODE==='full'||MODE==='start')r=await h.run({command:'campaignStart',args:{...spec,dir:DIR,overwrite:true,...extra}});else r=await h.run({command:'campaignResume',args:{dir:DIR,...extra}});
 const C=h._camp;const asc=C&&C.asc?JSON.stringify({...C.asc}):null;
 const o={mode:MODE,action:ACT||null,hit,ok:r.ok,err:r.error||null,status:r.status,stop:r.stop,tries:r.tries,games:r.gamesCommitted,laRuns:laK,used:C&&C.used,final:r.final?{result:r.final.result,conds:r.final.conditions.map(c=>[c.id,c.status,c.value])}:null,
  ledger:C?C.ledger.map(g=>[g.g,g.seed,g.try,g.tried,g.how,g.rebuilt?1:0,g.sig,JSON.stringify(g.asc||null)]):null,ascSha:asc?sha(asc):null,stateSha:C?sha(h._cmpStateText()):null,resumes:C&&C.resumes,laPending:!!(C&&C.cur&&C.cur.laPending),curGame:C&&C.cur?C.cur.gi+1:null,curTries:C&&C.cur?C.cur.t:null,curMode:C&&C.cur?C.cur.mode:null,curIw:!!(C&&C.cur&&C.cur.iw)};
 fs.writeFileSync(OUT,JSON.stringify(o));process.stdout.write(JSON.stringify({mode:o.mode,action:o.action,hit:hit&&hit.why,status:o.status,stop:o.stop&&o.stop.reason,tries:o.tries,games:o.games,la:C&&C.used.la,curMode:o.curMode,curIw:o.curIw,laPending:o.laPending,sha:o.stateSha&&o.stateSha.slice(0,12)})+'\n');process.exit(0);
})().catch(e=>{process.stdout.write('ERR '+(e&&e.stack||e)+'\n');process.exit(1);});
