kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S; mkdir -p work/s1/t/z9; cat > work/s1/z9.sh <<'EOF'
#!/bin/bash
# S1 Z-9（ブラウザ、2026-12-06 20:2x）：試合の画面が先に zoneHot を呼ぶ（ui・old）／呼ばない（none）で、6日の状態のハッシュと simRandPerDay が同じか。
#  S1 の版 O57w：legacy（work/trk/browser.json）・physics-v1（r98 の s0.browser.json）× none・ui・old。合格：同じ状態ファイルの3つが完全に同じ（計画 3章 Z-9）。
#  参考（合否なし、Z-12 と同じ）：直す前の O57v の legacy で none・old（直す前は画面が先に古い能力で作ると結果が変わるか）。
#  道具 s1_z9.js（11:50 に書いて、まだ動かしていなかった）。先着順・優先なし。timeout は heavy.sh の中。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; T=../work/s1/t/z9
node inputs_protect.js check > $T/inputs.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
run() { local n=$1; shift; echo "==> z9_$n $(date +%T)"; bash heavy.sh browser timeout 1800 node s1_z9.js "$@" > $T/$n.out 2> $T/$n.err; echo "EXIT z9_$n $?"; tail -1 $T/$n.out | cut -c1-200; }
for st in leg:../work/trk/browser.json ph:../out/r98/p61/three/s0.browser.json; do k=${st%%:*}; f=${st#*:}
  for pre in none ui old; do run O57w_${k}_$pre ../out/dot-npb.O57w.html $f 6 $pre; done; done
for pre in none old; do run O57v_leg_$pre ../out/dot-npb.O57v.html ../work/trk/browser.json 6 $pre; done
node -e '
const fs=require("fs"),T=process.argv[1];const rd=n=>{try{const L=fs.readFileSync(T+"/"+n+".out","utf8").trim().split("\n");return JSON.parse(L[L.length-1])}catch(e){return null}};
const R={checks:[]};const C=(id,d,ok,v)=>{const st=ok===null?"INFO":ok?"PASS":"FAIL";R.checks.push({id,d,st,v});console.log(st,id,JSON.stringify(v))};
for(const k of ["leg","ph"]){const xs=["none","ui","old"].map(p=>rd("O57w_"+k+"_"+p));const ok=xs.every(x=>x&&!x.errors.length)&&xs.every(x=>x.hash===xs[0].hash&&JSON.stringify(x.simRandPerDay)===JSON.stringify(xs[0].simRandPerDay))&&xs[1].nPre>0;
 C("Z-9["+(k==="leg"?"legacy":"physics-v1")+"]","画面が先に呼ぶ（ui・old）／呼ばない（none）で6日の状態のハッシュと simRandPerDay が同じ（O57w）",ok,xs.map(x=>x&&{pre:x.pre,nPre:x.nPre,hash:x.hash,sim:x.simRandPerDay,err:x.errors.length}))}
const v=["none","old"].map(p=>rd("O57v_leg_"+p));C("Z-9[参考 O57v]","直す前の版で none と old（合否なし）",null,v.map(x=>x&&{pre:x.pre,nPre:x.nPre,hash:x.hash,sim:x.simRandPerDay}));
fs.writeFileSync(T+"/z9.json",JSON.stringify(R,null,1));const f=R.checks.filter(c=>c.st==="FAIL").length;console.log("SUMMARY pass",R.checks.filter(c=>c.st==="PASS").length,"fail",f)' $T
echo "S1_Z9_DONE $(date +%T)"
EOF
chmod +x work/s1/z9.sh; cd work/s1 && setsid nohup bash z9.sh > z9.out 2>&1 < /dev/null & sleep 3; cat $S/work/s1/z9.out