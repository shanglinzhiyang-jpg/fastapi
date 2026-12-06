kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; R=$S/review_s2s3; mkdir -p $R; cd $S
diff -u work/s1/mods_s1/tm_O53_99_zzzcshadow.js work/s2/mods_s2/tm_O53_99_zzzcshadow.js > $R/01_zzzcshadow_S1_to_S2.diff
diff -u work/s1/mods_s1/tm_O53_99_zzzftx.js work/s2/mods_s2/tm_O53_99_zzzftx.js > $R/02_zzzftx_S1_to_S2.diff
cp work/s2/mods_s2/tm_O53_99_zzzzz2open.js $R/03_zzzzz2open_S2_new.js
diff -u headless141/headless-api.js headless142/headless-api.js > $R/04_headless-api_S1_to_S2.diff
diff -u headless141/headless-live.js headless142/headless-live.js > $R/05_headless-live_S1_to_S2.diff
cp work/s3/mods_s3/tm_O53_99_zzzzz3day.js $R/06_zzzzz3day_S3_new.js
diff -u headless142/headless-api.js headless143/headless-api.js > $R/07_headless-api_S2_to_S3.diff
diff -u headless142/headless-live.js headless143/headless-live.js > $R/08_headless-live_S2_to_S3.diff
cp work/s2/mods_s2/tm_O53_99_zzzcshadow.js work/s2/mods_s2/tm_O53_99_zzzftx.js $R/
for f in $R/*; do echo "$(wc -l < $f) $(basename $f)"; done