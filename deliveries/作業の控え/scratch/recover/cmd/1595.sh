kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; G=$S/out/s31; node -e '
const fs=require("fs"); const out={at:"2026-12-06 '$(date +%H:%M)'",before:"O57z3 a667ccd2e7070efa",after:"O57z4 75529570cec205ba",checks:[
{id:"S31-4a",d:"ビルドのガード（1035 FINAL の区間）：build.py が止まらずに出力まで終わった（refused 0・WARNING 0、patches=281 modules=158）",st:"PASS",v:{log:"work/s3/build_O57z4.log"}},
{id:"S31-4b",d:"O57z3→O57z4 の HTML の差は S3 のモジュール（137904〜138087 行）の中だけ：4か所、書きかえ3行・追加3行、消した行0",st:"PASS",v:{hunks:["137917c137917","137955a137956,137957","137966c137968,137969","137981c137984"],diff:"out/s31/d4_O57z3_O57z4.diff"}},
{id:"S31-4c",d:"差にサッカーの語 0",st:"PASS",v:{n:0}},
{id:"S31-4d",d:"ヘッドレス：headless146→147 の差は engine.js の同じ4か所と、先頭・末尾のもとの HTML の名前とハッシュだけ。headless-api.js・headless-live.js・ai-direct.js・ai-physics.js は同じ",st:"PASS",v:{}}]};
fs.writeFileSync("'$G'/d4.json",JSON.stringify(out,null,1)); console.log("ok");'