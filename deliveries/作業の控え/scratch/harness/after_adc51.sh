#!/bin/bash
# O51 の AI 用の試験が終わったら、ゲーム全体の回帰試験を始める
cd "$(dirname "$0")"; until [ -s ../out/adc51/done.txt ]; do sleep 30; done
echo start > ../out/reg51.start; bash run_all_O51.sh ../out/reg51 O51 > ../out/reg51.runner.log 2>&1; echo done > ../out/reg51.done
