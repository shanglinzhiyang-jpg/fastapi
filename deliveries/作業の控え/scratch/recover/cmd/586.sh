kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cat > $S/work/s3/t/force_diag.js <<'EOF'
const path=require('path');const {DotHeadless}=require(path.resolve(process.argv[2])+'/headless-api.js');
(async()=>{const base=process.argv[3];for(const K of process.argv.slice(4).map(Number)){const H=new DotHeadless({seed:41,quiet:true});await H.run({command:'loadSave',args:{path:base}});H._act();const D=H.ev('DAYTX');D.force=true;const n0=D.n;const day0=H.G.state.day;const f=H.w.__rng;let c=0;f.tr=()=>{if(++c===K){f.tr=null;throw new Error('diag K='+K);}};H.errors.length=0;let thrown=null;try{H.G.soloNextDay();}catch(e){thrown=e.message;}f.tr=null;
console.log('K',K,'rollback',D.n-n0,'day',day0,'->',H.G.state.day,'thrown',thrown,'cur',String(H.ev('BP4TXF.cur')),'log',JSON.stringify(D.log.slice(-1)).slice(0,300),'errs',JSON.stringify(H.errors.slice(0,3)).slice(0,300));}})();
EOF
cd $S/harness; timeout 900 node $S/work/s3/t/force_diag.js ../headless143 ../work/s3/t/fhl_legacy/base.json 1 638 1274 2>&1 | cut -c1-700