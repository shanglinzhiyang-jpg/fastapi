#!/bin/bash
# O53：AI用の試験（headless54）→ ゲーム全体の回帰試験、の順に（同時に動かすとメモリが足りない）
cd "$(dirname "$0")"
bash run_adc_O53.sh ../out/adc53 > ../out/adc53.runner.log 2>&1
echo start > ../out/reg53.start; bash run_all_O53.sh ../out/reg53 O53 > ../out/reg53.runner.log 2>&1; echo done > ../out/reg53.done
