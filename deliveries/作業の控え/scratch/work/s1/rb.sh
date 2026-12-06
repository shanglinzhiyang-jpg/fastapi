#!/bin/bash
# S1：版を組み立て、ヘッドレスのエンジンを作る。rb.sh <NAME> <MODDIR> <HEADLESSDIR>（ヘッドレスの雛形は headless140＝納品93）
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad
NAME=$1; MOD=$2; HD=$3; cd $S
DOTNPB_ROOT=$S/root90 nice -n 10 bash /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/recover/fakerepo/.claude/skills/dot-npb-design/scripts/build_variant.sh $NAME $MOD > work/s1/build_$NAME.log 2>&1 || { echo BUILD_FAIL; tail -5 work/s1/build_$NAME.log; exit 1; }
grep -q "refused\|WARNING" work/s1/build_$NAME.log && { echo BUILD_WARN; grep "refused\|WARNING" work/s1/build_$NAME.log; exit 1; }
cp root90/var/$NAME/out/dot-npb.$NAME.html out/ || exit 1
[ -d $HD ] || { mkdir -p $HD && (cd headless140 && tar cf - --exclude=engine.js --exclude=.ok .) | (cd $HD && tar xf -); }
rm -f $HD/.ok; cd $HD && nice -n 10 node headless-cli.mjs build ../out/dot-npb.$NAME.html > ../work/s1/hlbuild_$NAME.log 2>&1 || { echo HL_FAIL; tail -5 ../work/s1/hlbuild_$NAME.log; exit 1; }
echo "$NAME $(sha256sum ../out/dot-npb.$NAME.html | cut -c1-16)"
