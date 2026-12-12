const zlib=require('zlib'),fs=require('fs');
const ld=p=>JSON.parse(zlib.gunzipSync(fs.readFileSync(p)).toString());
const a=ld(process.argv[2]),b=ld(process.argv[3]);
const g=o=>{let s=o; if(s.state) s=s.state; if(s.npb) s=s.npb; return s;};
const A=g(a),B=g(b);
process.stdout.write(Object.keys(a).join(',')+'\n');
const na=A.S.news, nb=B.S.news;
process.stdout.write('news len '+na.length+' '+nb.length+'\n');
for(let i=0;i<Math.max(na.length,nb.length);i++){const x=na[i],y=nb[i]; if(JSON.stringify(x)!==JSON.stringify(y)){process.stdout.write(i+' A '+JSON.stringify(x).slice(0,200)+'\n  B '+JSON.stringify(y).slice(0,200)+'\n'); if(i>6) break;}}
const pa=A.sns.posts,pb=B.sns.posts;
process.stdout.write('posts len '+pa.length+' '+pb.length+'\n');
for(let i=0;i<5;i++){process.stdout.write(i+' A '+JSON.stringify(pa[i]).slice(0,250)+'\n  B '+JSON.stringify(pb[i]).slice(0,250)+'\n');}
process.stdout.write('att '+JSON.stringify(A.S.pn.att).slice(0,300)+'\n'+JSON.stringify(B.S.pn.att).slice(0,300)+'\n');
process.exit(0);
