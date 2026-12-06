#!/bin/bash
# O52 の AI 用の試験と O51 の全体の回帰試験が終わったら、O52 のゲーム全体の回帰試験を始める
cd "$(dirname "$0")"; until [ -s ../out/adc52/done.txt ] && [ -s ../out/reg51.done ]; do sleep 30; done
echo start > ../out/reg52.start; bash run_all_O52.sh ../out/reg52 O52 > ../out/reg52.runner.log 2>&1; echo done > ../out/reg52.done
