kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; H=$S/out/dot-npb.O57z.html; sed -n 27509,27540p $H > $S/work/ci4_facts.txt; cd $S && node -e '
const fs=require("fs");const t=fs.readFileSync("work/ci4_facts.txt","utf8");
const names=[...t.matchAll(/this\.(\w+)=p(\d+)/g)].map(m=>[+m[2],m[1]]);const nm=[];names.forEach(([i,n])=>nm[i]=n);
const s=t.indexOf("return new FinalFacts(")+"return new FinalFacts(".length;let d=0,cur="",args=[];for(let i=s;i<t.length;i++){const c=t[i];if(c==="("||c==="["||c==="{")d++;if(c===")"||c==="]"||c==="}"){if(d===0){args.push(cur);break;}d--;}if(c===","&&d===0){args.push(cur);cur="";continue;}cur+=c;}
console.log(nm.length,args.length);fs.writeFileSync("work/ci4_factmap.tsv",nm.map((n,i)=>i+"\t"+n+"\t"+(args[i]||"").trim()).join("\n"));
' && sed -n 117,224p work/ci4_factmap.tsv | cut -c1-200