kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; cat > $S/work/s3/t/mark_diag.js <<'EOF'
const path=require('path');const {DotHeadless}=require(path.resolve(process.argv[2])+'/headless-api.js');
(async()=>{const base=process.argv[3];const get=async()=>{const H=new DotHeadless({seed:41,quiet:true});await H.run({command:'loadSave',args:{path:base}});await H.run({command:'advanceGames',args:{n:1}});H._act();return H.ev('BP2').mark();};
const a=await get(),b=await get();const out=[];const diff=(x,y,p)=>{if(JSON.stringify(x)===JSON.stringify(y))return;if(x&&y&&typeof x==='object'&&typeof y==='object'){for(const k of new Set([...Object.keys(x),...Object.keys(y)]))diff(x[k],y[k],p+'.'+k);}else out.push(p+' : '+JSON.stringify(x).slice(0,100)+' | '+JSON.stringify(y).slice(0,100));};
diff(a,b,'mark');console.log('keys',Object.keys(a).join(','));console.log('diffs',out.length);console.log(out.slice(0,20).join('\n'));})();
EOF
timeout 600 node $S/work/s3/t/mark_diag.js ../headless143 ../work/s3/t/fhl_shadow/base.json 2>&1 | cut -c1-300 | head -30