#!/bin/bash
cd "$(dirname "$0")"
bash run_adc_O53.sh ../out/adc53b > ../out/adc53b.runner.log 2>&1
echo start > ../out/reg53.start; bash run_all_O53.sh ../out/reg53 O53 > ../out/reg53.runner.log 2>&1; echo done > ../out/reg53.done
