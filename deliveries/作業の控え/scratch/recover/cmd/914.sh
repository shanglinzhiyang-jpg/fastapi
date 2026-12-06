kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; H=$S/out/dot-npb.O57z.html; cd $S; n=27051; e=$(awk -v s=$n 'NR>s && /^(function |const |let )/ {print NR; exit}' $H); echo $e; sed -n "${n},$((e-1))p" $H > work/ci4_appl.txt; node -e '
const fs=require("fs");const src=fs.readFileSync("work/ci4_rules.txt","utf8");const FINAL_RULES=eval(src.replace(/^const FINAL_RULES=/,"").replace(/;\s*$/,""));
const t=fs.readFileSync("work/ci4_appl.txt","utf8");let lines=t.split("\n"),phase=null,style=-1,bad=0,cnt=0,other=[],seen=new Set();
for(const L of lines){let m;if(m=L.match(/phase==="(\w+)"/)){phase=m[1];style=-1;}if(m=L.match(/^if\(main===(\d+)\|\|sub===\d+\)\{/))style=+m[1];if(L==="}"&&style>=0){}
 for(const mm of L.matchAll(/if\(([^)]*)\)use\((\d+)\)/g)){cnt++;const i=+mm[2],cond=mm[1];seen.add(i);const fs2=[],o=[];for(const p of cond.split("&&")){const q=p.match(/^f\.(\w+)$/);if(q)fs2.push(q[1]);else o.push(p);}
  const r=FINAL_RULES[i];if(JSON.stringify(fs2)!==JSON.stringify(r[4])||r[3]!==phase){bad++;if(bad<5)console.log("MISMATCH",i,cond,r[4],r[3],phase);} if(o.length)other.push(i+":"+o.join("&&"));}}
console.log("uses",cnt,"distinct",seen.size,"rules",FINAL_RULES.length,"bad",bad,"nonf",other.length);
const miss=FINAL_RULES.map((r,i)=>i).filter(i=>!seen.has(i));console.log("never used",miss.length,miss.slice(0,10));
'; grep -c "^if(main===" work/ci4_appl.txt