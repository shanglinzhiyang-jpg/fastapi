kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/work/ci4; 
# build_mod.sh に出力先の引数を足す（既定は mods_c1 のまま）
cat > build_mod.sh <<'EOF'
#!/bin/bash
# CI4 のモジュールを部品から組み立てる（core＝集計・検査・ヘッドレスの入口、trk＝生中継の球跡タブ、aud＝AI戦略の監査の欄）
# build_mod.sh [出力のモジュールのフォルダ（既定 mods_c1）]
cd "$(dirname "$0")"; D=${1:-mods_c1}; cat src/core_ci4.js <(echo) src/trk_ci4.js <(echo) src/aud_ci4.js > $D/tm_O53_99_zzci4a.js && node --check $D/tm_O53_99_zzci4a.js && echo ASSEMBLED $D
EOF
sed -i 's#(cd headless144 \&\& tar#(cd ${TPL:-headless144} \&\& tar#; s#ヘッドレスの雛形は headless144＝S3#ヘッドレスの雛形は TPL（既定 headless144＝S3）#' rbc.sh; grep -n TPL rbc.sh | cut -c1-200
rm -rf mods_c2; cp -r ../s3/mods_s3c mods_c2; bash build_mod.sh mods_c2 && ls mods_c2 | wc -l; cd $S; TPL=headless145 bash work/ci4/rbc.sh O57zc2 $S/work/ci4/mods_c2 headless151c 2>&1 | tail -3; grep -c getLeadDictionary headless151c/headless-api.js; grep -c "ARCREL_VER\|ci4PlogSection" out/dot-npb.O57zc2.html