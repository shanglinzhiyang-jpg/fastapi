kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/out/r101 && \
sed -i 's|^ tb s2_open 3600 node s2_open.js .*|&\n # モードの復元の再発防止の試験（S2 の計画 8章 M-1〜M-5。legacy・shadow・physics-v1。r101 から毎回）\n tb mode_restore 5400 node mode_restore.js $HD $H $S/work/s3/r101r_mr $O/mode_restore.json 41 after|' run.sh && \
sed -e 's#out/r100#out/r101#g; s#headless142#headless143#g; s#O57x#O57y#g' $S/out/r100/p61.sh > p61.sh && \
sed -e 's#out/r100#out/r101#g; s#r100 #r101 #g; s#headless142#headless143#g' $S/out/r100/go.sh > go.sh && chmod +x *.sh && diff $S/out/r100/run.sh run.sh; diff $S/out/r100/p61.sh p61.sh; cat go.sh