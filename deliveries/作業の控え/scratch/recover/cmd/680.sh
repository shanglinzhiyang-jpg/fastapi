kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; sed -i "s/module.exports = { h, items, diffKeys, deepPaths, sameItems, dropMsKeys, normMark };/module.exports = { h, items, diffKeys, deepPaths, sameItems, dropMsKeys, dropArcAt, normMark };/" s3_lib.js; node -e '
const L=require("./s3_lib.js"); const st={day:1,npb:{__hm:{data:{K69_STAT:{ms:3,n:1}}},ai1035Arc:{id:"L1",g:[{k:"a",st:"ok",at:5},{k:"b",st:"saving",at:9}]}}};
const st2=JSON.parse(JSON.stringify(st)); st2.npb.__hm.data.K69_STAT.ms=7; st2.npb.ai1035Arc.g[0].at=99;
const a=L.items(st,{dropMs:true}), b=L.items(st2,{dropMs:true}); console.log("same with dropMs:", L.sameItems(a,b));
const st3=JSON.parse(JSON.stringify(st)); st3.npb.ai1035Arc.g[1].st="ok"; console.log("st differs:", L.sameItems(a,L.items(st3,{dropMs:true})));
console.log("headless(no opt) at differs:", L.sameItems(L.items(st),L.items(st2)));'