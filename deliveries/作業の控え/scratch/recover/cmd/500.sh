kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; cat > ../work/s3/t/u2c_diag.js <<'EOF'
const path=require('path'),fs=require('fs');const {DotHeadless}=require(path.resolve(process.argv[2])+'/headless-api.js');
const f=process.argv[3];
(async()=>{const V=new DotHeadless({seed:41,quiet:true}); await V.run({command:'loadSave',args:{path:f}});
 const s0=JSON.parse(V.saveText()); const ls=await V.run({command:'liveStart',args:{notify:['every']}}); const s1=JSON.parse(V.saveText());
 console.log('liveStart', ls.ok, ls.error&&ls.error.code); console.log('meta', JSON.stringify({rng0:s0.meta.rng,rng1:s1.meta.rng,clk0:s0.meta.clock,clk1:s1.meta.clock}));
 const d=(a,b,p,o)=>{ if(o.length>30) return; if(JSON.stringify(a)===JSON.stringify(b)) return; if(a&&b&&typeof a==='object'&&typeof b==='object'){ for(const k of new Set([...Object.keys(a),...Object.keys(b)])) d(a[k],b[k],p+'.'+k,o); } else o.push(p+': '+JSON.stringify(a).slice(0,80)+' -> '+JSON.stringify(b).slice(0,80)); };
 const o=[]; d(s0.state,s1.state,'state',o); console.log(o.slice(0,30).join('\n')); process.exit(0);})();
EOF
ls ../work/s3/t/mode_w/ | head; timeout 900 node ../work/s3/t/u2c_diag.js ../headless143 ../work/s3/t/mode_w/bad_1.json 2>&1 | tail -35