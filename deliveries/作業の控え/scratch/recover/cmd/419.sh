kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; mkdir -p $S/out/r100; cd $S/out/r100; for f in go.sh run.sh p61.sh; do sed -e 's/O57w/O57x/g; s/headless141\b/headless142/g; s#out/r99#out/r100#g; s/r99map/r100map/g; s/r99save/r100save/g; s/R99-DONE/R100-DONE/; s/r99 start/r100 start/; s/r99 end/r100 end/; s/r99（O57w）/r100（O57x）/' $S/out/r99/$f > $f; done
sed -i 's/^# r99：.*/# r100：O57x（修正版 S2：未知のモードの停止・ブラウザで開くときの物理のモードの反映・ヘッドレスのエラーの見はり）の全体の回帰試験。r99（O57w）とくらべる/' run.sh
sed -i 's#t p7_c 5400 node p7_c.js#t p7_c 5400 env BP_UNKNOWN=stop node p7_c.js#' run.sh
sed -i 's#t p7_a2 5400 node p7_a2.js $HD ../headless140#t p7_a2 5400 node p7_a2.js $HD ../headless141#' run.sh
grep -n "headless14\|O57\|BP_UNKNOWN\|r99\|r100" run.sh go.sh p61.sh | cut -c1-200 | head -30; grep -rn "bp2_api" $S/out/r99/*.sh | head -2