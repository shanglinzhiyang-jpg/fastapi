#!/bin/bash
cd "$(dirname "$0")"
rm -rf ../out/reg53s ../out/reg53s.done; date +%H:%M > ../out/reg53s.start; bash run_all_O53s.sh ../out/reg53s O53 > ../out/reg53s.runner.log 2>&1; date +%H:%M > ../out/reg53s.done
