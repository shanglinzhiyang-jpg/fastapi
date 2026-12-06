#!/bin/bash
# CI4（S3 の上）：版を組み立て、ヘッドレスのエンジンを作る。rb.sh <NAME> <MODDIR> <HEADLESSDIR>（ヘッドレスの雛形は TPL（既定 headless144＝S3）。CI4 の命令5つを patch_hl.js で足す）
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad
NAME=$1; MOD=$2; HD=$3; cd $S
DOTNPB_ROOT=$S/root90 nice -n 10 bash /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/recover/fakerepo/.claude/skills/dot-npb-design/scripts/build_variant.sh $NAME $MOD > work/ci4/build_$NAME.log 2>&1 || { echo BUILD_FAIL; tail -5 work/ci4/build_$NAME.log; exit 1; }
grep -q "refused\|WARNING" work/ci4/build_$NAME.log && { echo BUILD_WARN; grep "refused\|WARNING" work/ci4/build_$NAME.log; exit 1; }
cp root90/var/$NAME/out/dot-npb.$NAME.html out/ || exit 1
[ -d $HD ] || { mkdir -p $HD && (cd ${TPL:-headless144} && tar cf - --exclude=engine.js --exclude=.ok --exclude="*.pre_s3b" .) | (cd $HD && tar xf -) && node work/ci4/patch_hl.js $HD || exit 1; }
rm -f $HD/.ok; cd $HD && nice -n 10 node headless-cli.mjs build ../out/dot-npb.$NAME.html > ../work/ci4/hlbuild_$NAME.log 2>&1 || { echo HL_FAIL; tail -5 ../work/ci4/hlbuild_$NAME.log; exit 1; }
echo "$NAME $(sha256sum ../out/dot-npb.$NAME.html | cut -c1-16)"
