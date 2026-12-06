#!/bin/bash
# 区切り1〜5の AI DIRECT COMMAND の試験を O52 のエンジン（headless53）で流し直す（暫定21）＋区切り7の試験
cd "$(dirname "$0")"; O=${1:-../out/adc53}; H=../out/dot-npb.O53.html; HD=../headless55
rm -rf $O; mkdir -p $O; echo start > $O/start.txt
(timeout 3000 node off_headless.js $HD $O/hlw $O/headless.json > $O/headless.log 2>&1) &
(timeout 7000 node off_aidc.js $HD $O/aidcw $O/aidc.json full > $O/aidc.log 2>&1) &
(timeout 7000 node off_adoff.js $HD $O/adoffw $O/adoff.json > $O/adoff.log 2>&1; timeout 3000 node off_adoff_sel.js $HD $O/adoffw/seasonEnd/cur.json $O/adselw $O/adsel.json > $O/adsel.log 2>&1) &
(timeout 3000 node off_adoff_eq.js $H $HD ../cache/adc_md104.json $O/adoff_eq.json > $O/adoff_eq.log 2>&1; timeout 3000 node off_adros_eq.js $H $HD ../cache/adc_apr.json $O/adros_eq.json > $O/adros_eq.log 2>&1) &
(timeout 7000 node off_adros.js $HD $O/adrosw $O/adros.json > $O/adros.log 2>&1) &
(timeout 5000 node off_adteam.js $HD ../headless47 ../cache/adc_apr.json $O/adteamw $O/adteam.json 20 > $O/adteam.log 2>&1; timeout 1500 node off_adteam_eq.js $H $HD $O/adteamw/a/cur.json $O/adteam_eq.json 6 > $O/adteam_eq.log 2>&1) &
(timeout 5000 node off_addev.js $HD ../headless48 ../cache/adc_apr.json $O/addevw $O/addev.json > $O/addev.log 2>&1; timeout 2400 node off_addev_eq.js $H $HD $O/addevw/a/cur.json $O/addev_eq.json 6 > $O/addev_eq.log 2>&1) &
(timeout 5400 node off_adana.js $HD ../headless49 ../cache/adc_apr.json $O/adanaw $O/adana.json 8 > $O/adana.log 2>&1) &
(timeout 5400 node off_rngsep.js $HD ../cache/adc_apr.json $O/rngsepw $O/rngsep.json 6 > $O/rngsep.log 2>&1; timeout 3600 node off_rngsep_browser.js $H ../cache/adc_apr.json $O/rngsep_browser.json 4 > $O/rngsep_browser.log 2>&1) &
(timeout 3000 node off_recover.js $HD ../work/hl6b_a.json $O/recover.json 6 ../headless51 > $O/recover.log 2>&1; timeout 3600 node off_resident.js $HD $O/resw $O/resident.json > $O/resident.log 2>&1; timeout 3600 node off_step.js $H $HD ../cache/adc_apr.json $O/stepw $O/step.json 6 > $O/step.log 2>&1) &
(timeout 5400 node off_live.js $H $HD ../work/hl6b_a.json ../cache/adc_apr.json $O/livew $O/live.json > $O/live.log 2>&1; timeout 1800 node off_midday.js $HD ../work/hl6b_a.json $O/midday.json 8 O52 > $O/midday.log 2>&1) &
wait
{
echo "headless: $(grep -oE "^(PASS|FAIL|INFO) HL-[0-9a-z]+" $O/headless.log | tr "\n" " ")"
echo "ADC: $(cat $O/aidc.log $O/adoff.log $O/adsel.log $O/adros.log $O/adteam.log $O/addev.log $O/adana.log $O/rngsep.log $O/recover.log $O/resident.log $O/step.log $O/live.log 2>/dev/null | grep -o "^[A-Z]*-[A-Z0-9-]* [A-Z]*" | tr "\n" " ")"
echo "EQ: $(grep -o '"same":[a-z]*' $O/adoff_eq.log | head -1) $(grep -o '"same":[a-z]*' $O/adros_eq.log | head -1) $(grep -o '"same":[a-z]*' $O/adteam_eq.log | head -1) $(grep -o '"same":[a-z]*' $O/addev_eq.log | head -1) browserSave:$(grep -o '"same":[a-z]*' $O/rngsep_browser.log | head -1)"
} > $O/summary.txt
echo done > $O/done.txt
