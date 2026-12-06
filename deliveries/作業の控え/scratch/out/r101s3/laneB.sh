# 修正版 S3 の最終の試験（ブラウザの列。heavy.sh で同時の数を守る）
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; O=$S/out/r101s3
tb() { n=$1; to=$2; shift 2; echo "==> $n $(date +%T)"; timeout $to bash heavy.sh browser "$@" > $O/$n.log 2>&1; echo "EXIT $n $?"; grep -E "^SUMMARY" $O/$n.log | tail -1; }
tb s3_browser 7200 node s3_browser.js ../out/dot-npb.O57x.html ../out/dot-npb.O57y.html ../out/r98/p61/three/s0.browser.json $O/s3_browser.json legacy,shadow,physics-v1 7
tb s3_b30 7200 node s3_b30.js ../out/dot-npb.O57x.html ../out/dot-npb.O57y.html ../out/r98/p61/three/s0.browser.json $O/s3_b30.json 30
tb s2_open 3600 node s2_open.js ../out/dot-npb.O57x.html ../out/dot-npb.O57y.html ../out/r98/p61/three/s0.browser.json ../work/trk/browser.json $O/s2_open.json
echo LANEB_DONE $(date +%T)
