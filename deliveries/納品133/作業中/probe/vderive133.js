// 部品を切った版の写し（derivedFrom）と、実際に流した確かめ（__real）を比べる。
const fs=require("fs"),S=process.env.S;
const dir=S+"/c133/tn";
let ok=0,ng=0;
for(const f of fs.readdirSync(dir).filter(x=>x.endsWith("__real.json"))){
 const r=JSON.parse(fs.readFileSync(dir+"/"+f));
 const d=JSON.parse(fs.readFileSync(dir+"/"+f.replace("__real","")));
 const sig=j=>JSON.stringify((j.ledger||[]).map(x=>[x.g,x.seed,x.sig,x.tried,x.try]));
 const fin=j=>JSON.stringify(j.start&&j.start.final);
 const same=r.E===d.E&&(r.start&&r.start.status)===(d.start&&d.start.status)&&sig(r)===sig(d)&&fin(r)===fin(d);
 same?ok++:ng++;
 console.log(f,"E",r.E,d.E,"st",r.start&&r.start.status,d.start&&d.start.status,"ledger",sig(r)===sig(d),"final",fin(r)===fin(d),"from",d.derivedFrom,same?"SAME":"DIFF");
}
console.log("same",ok,"diff",ng);
process.exit(0);
