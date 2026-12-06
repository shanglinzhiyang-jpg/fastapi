#!/bin/bash
# 区切り7（1試合単位・常駐・復旧）の試験：headless52
S=$(cd $(dirname $0)/.. && pwd); cd $S/harness; O=$S/out/m7; HD=../headless52
timeout 3000 node off_recover.js $HD $S/work/hl6b_a.json $O/recover.json 6 ../headless51 > $O/recover.log 2>&1; echo "exit $?" >> $O/recover.log
timeout 3600 node off_resident.js $HD $S/work/m7res $O/resident.json > $O/resident.log 2>&1; echo "exit $?" >> $O/resident.log
timeout 3600 node off_step.js ../out/dot-npb.O51.html $HD ../cache/adc_apr.json $S/work/m7step $O/step.json 6 > $O/step.log 2>&1; echo "exit $?" >> $O/step.log
echo done > $O/done.txt
