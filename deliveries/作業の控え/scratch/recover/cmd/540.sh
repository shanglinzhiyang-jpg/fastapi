kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cat > $S/work/s3/t/hm_diag.js <<'EOF'
const path=require('path');const {chromium}=require('playwright');const fs=require('fs');
const [file,physF]=process.argv.slice(2);
(async()=>{const b=await chromium.launch({args:['--js-flags=--max-old-space-size=6144']});const p=await (await b.newContext({viewport:{width:390,height:844}})).newPage();
await p.addInitScript(()=>{let x=1;window.__rcnt=0;window.__reseed=s=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)>>>0;}x=h||1;};window.__rget=()=>x;window.__reseed('boot61');Math.random=()=>{window.__rcnt++;x^=x<<13;x>>>=0;x^=x>>>17;x^=x<<5;x>>>=0;return x/4294967296;};window.__TM_TEST=1;window.confirm=()=>true;window.alert=()=>{};});
await p.goto('file://'+path.resolve(file),{waitUntil:'load',timeout:180000});await p.waitForTimeout(1200);
const j=JSON.stringify((o=>o.state||o)(JSON.parse(fs.readFileSync(physF,'utf8'))));
const one=async()=>p.evaluate(j=>{window.__reseed('load');const G=window.__game;G.state=JSON.parse(j);G.stack=[];G.morningNotes=[];window.__tmEval('openNPB')(G);const N=G.state.npb;if(N.mgr&&N.mgr.hold)N.mgr.hold=0;const s0=window.__tmEval('bp4TxSnap')(G);window.__reseed('b1');G.soloNextDay();G.morningNotes=[];const s=window.__tmEval('bp4TxSnap')(G);return {h0:JSON.parse(s0.json).npb.__hm,h:JSON.parse(s.json).npb.__hm,bpm0:s0.bpm,vol:s.vol};},j);
const a=await one(),c=await one();
const diff=(x,y,p,out)=>{if(JSON.stringify(x)===JSON.stringify(y))return;if(x&&y&&typeof x==='object'&&typeof y==='object'){for(const k of new Set([...Object.keys(x),...Object.keys(y)]))diff(x[k],y[k],p+'.'+k,out);}else out.push(p+' : '+JSON.stringify(x).slice(0,120)+' | '+JSON.stringify(y).slice(0,120));};
let o=[];diff(a.h0,c.h0,'hm0',o);console.log('BEFORE-DAY diffs',o.length,o.slice(0,15).join('\n'));o=[];diff(a.h,c.h,'hm',o);console.log('AFTER-DAY diffs',o.length,o.slice(0,25).join('\n'));o=[];diff(a.vol,c.vol,'vol',o);console.log('VOL diffs',o.length,o.slice(0,10).join('\n'));
await b.close();})();
EOF
cd $S/harness; timeout 900 bash heavy.sh browser node $S/work/s3/t/hm_diag.js ../out/dot-npb.O57y.html ../out/r98/p61/three/s0.browser.json 2>&1 | cut -c1-400 | head -60