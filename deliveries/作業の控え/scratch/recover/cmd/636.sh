kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; mkdir -p $S/out/r101 && cd $S/out/r101 && \
sed -e 's#H=../out/dot-npb.O57x.html HD=../headless142 O=$S/out/r100#H=../out/dot-npb.O57y.html HD=../headless143 O=$S/out/r101#' \
 -e 's@^# r100：O57x.*@# r101：O57y（修正版 S3：1日の処理を始める前の検査・1日まるごとの取り消し）の全体の回帰試験。r100（O57x）とくらべる。S3 だけの試験（C・B・A・F・E）は out/r101s3（同じ版 c78ad8c193d48f2f）@' \
 -e 's#off_hl_equiv.js $S/out/dot-npb.O57x.html $S/headless142#off_hl_equiv.js $S/out/dot-npb.O57y.html $S/headless143#' \
 -e 's#r100map#r101map#; s#r100save#r101save#; s#work/s2/r100_mode#work/s3/r101r_mode#; s#work/s2/r100_h1#work/s3/r101r_h1#' \
 -e 's#^echo R100-DONE#echo R101-DONE#' $S/out/r100/run.sh > run.sh && \
sed -i 's#^ tb s2_open 3600 node s2_open.js .*#&\n # モードの復元の再発防止の試験（S2 の計画 8章 M-1〜M-5。legacy・shadow・physics-v1。r101 から毎回）\n tb mode_restore 5400 node mode_restore.js $HD $H $S/work/s3/r101r_mr $O/mode_restore.json 41 after#' run.sh && \
sed -e 's#out/r100#out/r101#g; s#headless142#headless143#g; s#O57x#O57y#g; s#r100（O57x）#r101（O57y）#' $S/out/r100/p61.sh > p61.sh && \
sed -e 's#out/r100#out/r101#g; s#r100 #r101 #g; s#headless142#headless143#g; s#out/r100/#out/r101/#g' $S/out/r100/go.sh > go.sh && chmod +x *.sh && diff $S/out/r100/run.sh run.sh; diff $S/out/r100/p61.sh p61.sh; cat go.sh