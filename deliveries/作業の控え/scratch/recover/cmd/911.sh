kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; H=$S/out/dot-npb.O57z.html; cd $S && n=$(grep -n "^function finalApplicable" $H | cut -d: -f1); e=$(awk -v s=$n 'NR>s && /^}$/ {print NR; exit}' $H); echo $n $e; sed -n "${n},${e}p" $H > work/ci4_appl.txt; sed -n 27050p $H > work/ci4_rules.txt; node -e '
const fs=require("fs");const src=fs.readFileSync("work/ci4_rules.txt","utf8");const FINAL_RULES=eval(src.replace(/^const FINAL_RULES=/,"").replace(/;\s*$/,""));
const t=fs.readFileSync("work/ci4_appl.txt","utf8");let lines=t.split("\n"),phase=null,bad=0,cnt=0,other=[];
for(const L of lines){let m;if(m=L.match(/phase==="(\w+)"/))phase=m[1];
 for(const mm of L.matchAll(/if\(([^)]*)\)use\((\d+)\)/g)){cnt++;const i=+mm[2],cond=mm[1];const parts=cond.split("&&");const fs2=[],o=[];for(const p of parts){const q=p.match(/^f\.(\w+)$/);if(q)fs2.push(q[1]);else o.push(p);}
  const r=FINAL_RULES[i];if(JSON.stringify(fs2)!==JSON.stringify(r[4])||r[3]!==phase){bad++;if(bad<5)console.log("MISMATCH",i,cond,r[4],r[3],phase);} if(o.length)other.push(i+":"+o.join("&&"));}}
console.log("uses",cnt,"rules",FINAL_RULES.length,"bad",bad,"nonf",other.length,other.slice(0,5));
const conds=new Set();FINAL_RULES.forEach(r=>r[4].forEach(c=>conds.add(c)));console.log("conds",conds.size);fs.writeFileSync("work/ci4_conds.txt",[...conds].join("\n"));
'