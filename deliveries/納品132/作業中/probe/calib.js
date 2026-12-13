// 納品132：見こみ（Φ）の当たり方。台帳の試合ごとの phi（確定したあとの、条件ごとの見こみ）と、終わりの status（met か）を比べる。
// 使い方: node calib.js out.json a.json b.json ...（未確定 pending・unverified の条件は数えない）
const fs=require('fs'); const [out,...files]=process.argv.slice(2); const B=[0,0.01,0.1,0.3,0.5,0.7,0.9,0.99,1.0001];
const bins=()=>B.slice(0,-1).map((lo,k)=>({lo,hi:B[k+1],n:0,sumP:0,met:0})); const T={all:bins(),early:bins(),late:bins(),lowConf:bins(),conf:bins()}; let brier={all:[0,0],early:[0,0],late:[0,0],lowConf:[0,0],conf:[0,0]}; let nFiles=0, low={n:0,met:0};
for (const f of files) { let r; try { r=JSON.parse(fs.readFileSync(f,'utf8')); } catch(e){ continue; } const fin=r.start&&r.start.final; if(!fin||!fin.conditions) continue; nFiles++;
  const st=fin.conditions.map(c=>c.status); const L=r.ledger||[]; const G=L.length;
  L.forEach((g,gi)=>{ if(!g.phi) return; const nx=L[gi+1]&&L[gi+1].asc&&L[gi+1].asc.risk; g.phi.forEach((p,i)=>{ if(p==null||(st[i]!=='met'&&st[i]!=='violated')) return; if(gi===G-1) return; const y=st[i]==='met'?1:0;
    const lc=nx&&nx[i]?/~/.test(nx[i]):null; const keys=['all',gi<G/3?'early':'late']; if(lc!=null) keys.push(lc?'lowConf':'conf');
    for(const k of keys){ const bb=T[k].find(b=>p>=b.lo&&p<b.hi); bb.n++; bb.sumP+=p; bb.met+=y; brier[k][0]+=(p-y)**2; brier[k][1]++; }
    if(p<0.1){low.n++; low.met+=y;} }); }); }
const R={files:nFiles, brier:Object.fromEntries(Object.entries(brier).map(([k,v])=>[k,{n:v[1],brier:v[1]?+(v[0]/v[1]).toFixed(4):null}])), lowPhiUnder0_1:{n:low.n,laterMet:low.met,rate:low.n?+(low.met/low.n).toFixed(3):null},
  bins:Object.fromEntries(Object.entries(T).map(([k,v])=>[k,v.filter(b=>b.n).map(b=>({range:`${b.lo}-${b.hi>1?1:b.hi}`,n:b.n,meanPhi:+(b.sumP/b.n).toFixed(3),metRate:+(b.met/b.n).toFixed(3)}))]))};
fs.writeFileSync(out,JSON.stringify(R,null,1)); console.log(JSON.stringify({files:R.files,brier:R.brier,low:R.lowPhiUnder0_1})); process.exit(0);
