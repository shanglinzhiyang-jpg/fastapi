// 開発用の種（11・12）の結果を、版ごとに並べる
const fs=require('fs'),d=process.argv[2]||'res10';const R={};
for(const f of fs.readdirSync(d)){const m=f.match(/^dev_(\w)\d+_\d+_(X|Y)_(\d+)_(\w+)\.json$/);if(!m)continue;const r=JSON.parse(fs.readFileSync(d+'/'+f));const k=m[1]+' '+m[2]+m[3];(R[k]=R[k]||{})[m[4]]=r;}
const vs=['naive','smart','smartb','smartv1','smartc','smartd','smartg','smarth','smarti','smartj','smartk'];const ab=r=>!r?'-':(r.result==='achieved'?'A':r.result==='achievedHardHigh'?'HH':r.result)+':'+r.tries;
for(const k of Object.keys(R).sort())process.stdout.write(k.padEnd(6)+vs.map(v=>(v+'='+ab(R[k][v])).padEnd(18)).join('')+'\n');
for(const v of vs.slice(1)){let a=0,an=0,t=0,tn=0,n=0;for(const k in R){const s=R[k][v],nv=R[k].naive;if(!s||!nv)continue;n++;if(s.result==='achieved')a++;if(nv.result==='achieved')an++;if(s.result==='achieved'&&nv.result==='achieved'){t+=s.tries;tn+=nv.tries;}}if(n)process.stdout.write(`${v}: groups ${n} achieved ${a} vs naive ${an}; both-achieved tries ${t}/${tn} = ${(t/tn).toFixed(3)}\n`);}
process.exit(0);
