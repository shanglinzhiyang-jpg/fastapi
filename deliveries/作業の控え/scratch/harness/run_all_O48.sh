#!/bin/bash
# Full suite on the O1 build. ./run_all_o1.sh <outdir>
PH=${2:-O1}; H=../out/dot-npb.$PH.html; O=$1; mkdir -p $O
(node off_p1b.js $H ../cache/o1b_md100.json $O/p1b.json > $O/p1b.log 2>&1) &
(node off_p1c.js $H ../cache/o1b_md100.json $O/p1c.json > $O/p1c.log 2>&1) &
(timeout 3000 node off_p1d.js $H ../cache/o1d_md76.json $O/p1d.json > $O/p1d.log 2>&1) &
(timeout 3000 node off_p2a.js $H ../cache/o1d_md76.json $O/p2a.json > $O/p2a.log 2>&1) &
(node off_p1a.js $H ../cache/o1_md105.json $O/p1a.json > $O/p1a.log 2>&1) &
(node off_roll.js $H ../cache/o1_md105.json $O/roll.json > $O/roll.log 2>&1) &
case "$PH" in O4|O5|O6|O7|O8|O9|O10|O11|O12|O13|O14|O15|O16|O17|O18|O19|O20|O21|O22|O23|O24|O25|O26|O27|O28|O29|O30|O31|O32|O33|O34|O35|O36|O37|O38|O39|O40|O41|O42|O43|O44|O45|O46|O47|O48) (timeout 3600 node off_p2c.js $H ../cache/o1d_md76.json ../cache/o1b_md100.json $O/p2c.json > $O/p2c.log 2>&1) & ;; esac
[ "$PH" != "O2" ] && (timeout 3000 node off_p2b.js $H ../cache/o1b_md100.json $O/p2b.json > $O/p2b.log 2>&1) &
(node off_p0.js $H $O/off_p0.json > $O/off_p0.log 2>&1) &
(node scen_p0.js $H $O/scen_p0.json ../out/dot-npb.BASE.html > $O/scen_p0.log 2>&1) &
wait
(node fd_scen.js $H $O/fd_scen.json $O ../build > $O/fd_scen.log 2>&1) &
(node ui_test.js $H $O > $O/ui.log 2>&1) &
(node off_compat1.js ../out/dot-npb.O0.html $H > $O/compat.log 2>&1) &
(node off_flow1.js $H ../cache/o1_md105.json $O/flow1.json > $O/flow1.log 2>&1) &
(node off_flow1b.js $H ../cache/o1b_md100.json $O/flow1b.json $O > $O/flow1b.log 2>&1) &
(node off_flow1c.js $H ../cache/o1b_md100.json $O/flow1c.json $O > $O/flow1c.log 2>&1) &
(node off_p1c_ovs.js $H ../cache/o1b_md100.json $O/ovs.json > $O/ovs.log 2>&1) &
(node off_flow1d.js $H ../cache/o1d_md76.json $O/flow1d.json $O > $O/flow1d.log 2>&1) &
(node off_flow2a.js $H ../cache/o1d_md76.json $O/flow2a.json $O > $O/flow2a.log 2>&1) &
case "$PH" in O6|O7|O8|O9|O10|O11|O12|O13|O14|O15|O16|O17|O18|O19|O20|O21|O22|O23|O24|O25|O26|O27|O28|O29|O30|O31|O32|O33|O34|O35|O36|O37|O38|O39|O40|O41|O42|O43|O44|O45|O46|O47|O48) (timeout 3600 node off_p2d.js $H ../cache/o1b_md100.json ../cache/o1d_md76.json $O/p2d.json $O > $O/p2d.log 2>&1) & ;; esac
case "$PH" in O5|O6|O7|O8|O9|O10|O11|O12|O13|O14|O15|O16|O17|O18|O19|O20|O21|O22|O23|O24|O25|O26|O27|O28|O29|O30|O31|O32|O33|O34|O35|O36|O37|O38|O39|O40|O41|O42|O43|O44|O45|O46|O47|O48) (timeout 3000 node off_p2c3.js $H ../cache/o1d_md76.json $O/p2c3.json $O > $O/p2c3.log 2>&1) & ;; esac
case "$PH" in O4|O5|O6|O7|O8|O9|O10|O11|O12|O13|O14|O15|O16|O17|O18|O19|O20|O21|O22|O23|O24|O25|O26|O27|O28|O29|O30|O31|O32|O33|O34|O35|O36|O37|O38|O39|O40|O41|O42|O43|O44|O45|O46|O47|O48) (node off_flow2c.js $H ../cache/o1d_md76.json $O/flow2c.json $O > $O/flow2c.log 2>&1) & ;; esac
[ "$PH" != "O2" ] && (node off_flow2b.js $H ../cache/o1b_md100.json $O/flow2b.json $O > $O/flow2b.log 2>&1) &
wait
(timeout 7200 node off_intl1.js $H $O/intl_A.json $O A > $O/intl_A.log 2>&1) &
(timeout 7200 node off_intl1.js $H $O/intl_B.json $O B > $O/intl_B.log 2>&1) &
(timeout 7200 node off_intl1.js $H $O/intl_C.json $O C > $O/intl_C.log 2>&1) &
(timeout 7200 node off_intl1.js $H $O/intl_D.json $O D > $O/intl_D.log 2>&1) &
(node off_ovs.js $H ../cache/o1b_md100.json $O/ovs2.json $O > $O/ovs2.log 2>&1) &
(node off_openday.js $H $O/openday.json > $O/openday.log 2>&1) &
(node off_fj.js $H ../cache/o1d_md76.json $O/fj.json > $O/fj.log 2>&1) &
(node off_p3c1.js $H ../cache/o1d_md76.json $O/p3c1.json $O > $O/p3c1.log 2>&1) &
(node off_p3c2.js $H ../cache/o1d_md76.json $O/p3c2.json $O > $O/p3c2.log 2>&1) &
(node off_p3b2.js $H ../cache/o1d_md76.json $O/p3b2.json $O > $O/p3b2.log 2>&1) &
(node off_p3b3.js $H ../cache/o1d_md76.json $O/p3b3.json $O > $O/p3b3.log 2>&1) &
(node off_p3b1.js $H ../cache/o1d_md76.json $O/p3b1.json $O > $O/p3b1.log 2>&1) &
(node off_p3a2.js $H ../cache/o1b_md100.json $O/p3a2.json $O > $O/p3a2.log 2>&1) &
(node off_p3a1.js $H ../cache/o1b_md100.json $O/p3a1.json $O > $O/p3a1.log 2>&1) &
(node off_hrp.js $H ../cache/o1d_md76.json $O/hrp.json $O > $O/hrp.log 2>&1) &
for t in il_p0 il_p1 il_p2 il_p3 il_fix; do (node $t.js $H $O/$t.json > $O/$t.log 2>&1) & done
(node off_p0.js $H $O/off_p0_2.json > $O/off_p0_2.log 2>&1) &
wait
(timeout 6000 node off_games.js $H $O/games.json > $O/games.log 2>&1) &
(timeout 4000 node off_yokoku.js $H $O/yokoku.json > $O/yokoku.log 2>&1) &
(timeout 3000 node off_tedit.js $H $O/tedit.json > $O/tedit.log 2>&1) &
(timeout 3000 node off_sale.js $H $O/sale.json > $O/sale.log 2>&1) &
(timeout 3000 node off_nin.js $H ../cache/o1b_md100.json $O/nin.json > $O/nin.log 2>&1) &
(timeout 3000 node off_rsh.js $H ../cache/o1b_md100.json $O/rsh.json > $O/rsh.log 2>&1) &
wait
(timeout 2000 node off_farmname.js $H $O/farmname.json > $O/farmname.log 2>&1) &
(timeout 4000 node off_dhdbl.js $H $O/dhdbl.json > $O/dhdbl.log 2>&1) &
(timeout 3000 node off_ftb.js $H $O/ftb.json > $O/ftb.log 2>&1) &
(timeout 3000 node off_fresh.js $H $O/fresh.json > $O/fresh.log 2>&1) &
(timeout 2000 node off_fwl.js $H ../cache/o1b_md100.json $O/fwl.json > $O/fwl.log 2>&1) &
(timeout 3000 node off_contract.js $H ../cache/o1_md105.json $O/contract.json > $O/contract.log 2>&1) &
(timeout 2000 node off_rules2.js $H ../cache/o1_md105.json $O/rules2.json > $O/rules2.log 2>&1) &
(timeout 3000 node off_fanclub.js $H $O/fanclub.json > $O/fanclub.log 2>&1) &
wait
(timeout 3000 node off_tva.js $H ../cache/o1d_md76.json $O/tva.json $O > $O/tva.log 2>&1) &
(timeout 3000 node off_tva_local.js $H ../cache/o1d_md76.json $O/tva_local.json $O > $O/tva_local.log 2>&1) &
(timeout 3000 node off_aiui.js $H ../cache/o1d_md76.json $O/aiui.json $O > $O/aiui.log 2>&1) &
(timeout 3000 node off_hrvenue.js $H ../cache/o1d_md76.json $O/hrvenue.json $O > $O/hrvenue.log 2>&1) &
(timeout 3000 node off_hrbat.js $H ../cache/o1d_md76.json $O/hrbat.json $O > $O/hrbat.log 2>&1) &
(timeout 3000 node off_alog.js $H ../cache/o1d_md76.json $O/alog.json $O > $O/alog.log 2>&1) &
(timeout 3000 node off_apa.js $H ../cache/o1d_md76.json $O/apa.json $O > $O/apa.log 2>&1) &
wait
# O39〜O40：ヘッドレスモードと、間合い・守備の反応時間・ファン投票の記録
(timeout 3000 node off_headless.js ../headless48 $O/hlw $O/headless.json > $O/headless.log 2>&1) &
(timeout 3000 node off_trk.js ../headless ../headless40 ../out/dot-npb.O40.html $O/trkw $O/trk.json $O > $O/trk.log 2>&1) &
(timeout 3000 node off_cres.js ../headless40 ../headless41 ../out/dot-npb.O41.html $O/cresw $O/cres.json $O > $O/cres.log 2>&1) &
(timeout 3000 node off_lnu.js ../headless41 ../headless42 ../out/dot-npb.O42.html $O/lnuw $O/lnu.json $O > $O/lnu.log 2>&1) &
(timeout 5400 node off_spx.js ../headless42 ../headless48 $H $O/spxw $O/spx.json $O > $O/spx.log 2>&1) &
wait
# O45〜O46：AI DIRECT COMMAND（区切り1・2）
(timeout 7000 node off_aidc.js ../headless48 $O/aidcw $O/aidc.json full > $O/aidc.log 2>&1) &
(timeout 7000 node off_adoff.js ../headless48 $O/adoffw $O/adoff.json > $O/adoff.log 2>&1; timeout 3000 node off_adoff_sel.js ../headless48 $O/adoffw/seasonEnd/cur.json $O/adselw $O/adsel.json > $O/adsel.log 2>&1) &
(timeout 3000 node off_adoff_eq.js $H ../headless48 ../cache/adc_md104.json $O/adoff_eq.json > $O/adoff_eq.log 2>&1; timeout 3000 node off_adros_eq.js $H ../headless48 ../cache/adc_apr.json $O/adros_eq.json > $O/adros_eq.log 2>&1) &
(timeout 7000 node off_adros.js ../headless48 $O/adrosw $O/adros.json > $O/adros.log 2>&1) &
(timeout 5000 node off_adteam.js ../headless48 ../headless47 ../cache/adc_apr.json $O/adteamw $O/adteam.json 20 > $O/adteam.log 2>&1; timeout 1500 node off_adteam_eq.js $H ../headless48 $O/adteamw/a/cur.json $O/adteam_eq.json 6 > $O/adteam_eq.log 2>&1) &
wait
{
echo "NEW(O39-O44): $(cat $O/headless.log $O/trk.log $O/cres.log $O/lnu.log $O/spx.log 2>/dev/null | grep -o "^[A-Za-z0-9-]* [A-Z]*" | tr "\n" " ")"
echo "NEW(O45-O48): $(cat $O/aidc.log $O/adoff.log $O/adsel.log $O/adros.log $O/adteam.log 2>/dev/null | grep -o "^[A-Z]*-[A-Z0-9-]* [A-Z]*" | tr "\n" " ") EQ: $(grep -o '"same":[a-z]*' $O/adoff_eq.log | head -1) $(grep -o '"same":[a-z]*' $O/adros_eq.log | head -1) $(grep -o '"same":[a-z]*' $O/adteam_eq.log | head -1)"
echo "NEW(O31-O38): $(cat $O/tva.log $O/tva_local.log $O/aiui.log $O/hrvenue.log $O/hrbat.log $O/alog.log $O/apa.log 2>/dev/null | grep -o "^[A-Za-z0-9-]* [A-Z]*" | tr "\n" " ")"
echo "NEW(O22-O30): $(cat $O/farmname.log $O/dhdbl.log $O/ftb.log $O/fresh.log $O/fwl.log $O/contract.log $O/rules2.log $O/fanclub.log 2>/dev/null | grep -o "^[A-Za-z0-9-]* [A-Z]*" | tr "\n" " ")"
echo "NEW(O16-O21): $(cat $O/games.log $O/yokoku.log $O/tedit.log $O/sale.log $O/nin.log $O/rsh.log 2>/dev/null | grep -o "^[A-Za-z0-9-]* [A-Z]*" | tr "\n" " ")"
echo "INTL: $(cat $O/intl_*.log 2>/dev/null | grep -o "^[A-Za-z0-9-]* [A-Z]*" | tr "\n" " ")"
echo "OVS: $(grep -o "^[A-Za-z0-9-]* [A-Z]*" $O/ovs2.log 2>/dev/null | tr "\n" " ")"
echo "OPENDAY: $(node -e "const R=require('$O/openday.json'); const a=R.liveOn.liveCalls[0], b=R.liveOff.log[1]; console.log((a&&a.day===1&&a.done===0?'PASS':'FAIL')+' live:'+JSON.stringify(a)+' off:'+JSON.stringify(b))" 2>/dev/null)"
echo "FJ: $(grep -o "^[A-Za-z0-9-]* [A-Z]*" $O/fj.log 2>/dev/null | tr "\n" " ")"
echo "P3c1: $(grep -o "^[A-Za-z0-9-]* [A-Z]*" $O/p3c1.log 2>/dev/null | tr "\n" " ")"
echo "P3c2: $(grep -o "^[A-Za-z0-9-]* [A-Z]*" $O/p3c2.log 2>/dev/null | tr "\n" " ")"
echo "P3b2: $(grep -o "^[A-Za-z0-9-]* [A-Z]*" $O/p3b2.log 2>/dev/null | tr "\n" " ")"
echo "P3b3: $(grep -o "^[A-Za-z0-9-]* [A-Z]*" $O/p3b3.log 2>/dev/null | tr "\n" " ")"
echo "P3b1: $(grep -o "^[A-Za-z0-9-]* [A-Z]*" $O/p3b1.log 2>/dev/null | tr "\n" " ")"
echo "P3a2: $(grep -o "^[A-Za-z0-9-]* [A-Z]*" $O/p3a2.log 2>/dev/null | tr "\n" " ")"
echo "P3a1: $(grep -o "^[A-Za-z0-9-]* [A-Z]*" $O/p3a1.log 2>/dev/null | tr "\n" " ")"
echo "HRP: $(grep -o "^[A-Za-z0-9-]* [A-Z]*" $O/hrp.log 2>/dev/null | tr "\n" " ")"
echo "P2d: $(grep -o '^[A-Za-z0-9-]* [A-Z]*' $O/p2d.log 2>/dev/null | tr '\n' ' ')"
echo "P2c: $(grep -o '^[A-Za-z0-9-]* [A-Z]*' $O/p2c.log 2>/dev/null | tr '\n' ' ') $(grep -o '^[A-Za-z0-9-]* [A-Z]*' $O/p2c3.log 2>/dev/null | tr '\n' ' ')"
echo "P2b: $(grep -o '^[A-Za-z0-9-]* [A-Z]*' $O/p2b.log 2>/dev/null | tr '\n' ' ')"
echo "P2a: $(grep -o '^[A-Za-z0-9-]* [A-Z]*' $O/p2a.log | tr '\n' ' ') $(grep -o '^OFF-ROLL [A-Z]*' $O/roll.log)"
echo "P1d: $(grep -o '^[A-Za-z0-9-]* [A-Z]*' $O/p1d.log | tr '\n' ' ')"
echo "P1c: $(grep -o '^[A-Za-z0-9-]* [A-Z]*' $O/p1c.log | tr '\n' ' ')"
echo "P1b: $(grep -o '^[A-Za-z0-9-]* [A-Z]*' $O/p1b.log | grep -v '^bid' | tr '\n' ' ')"
echo "P1a: $(grep -o '^[A-Za-z0-9-]* [A-Z]*' $O/p1a.log | grep -v '^setup' | tr '\n' ' ')"
echo "P0#1: $(grep -o '^[A-Za-z0-9-]* [A-Z]*' $O/off_p0.log | tr '\n' ' ') $(grep 'OFF-REAL' $O/off_p0.log | grep -o '"err":\[[^]]*\]')"
echo "P0#2: $(grep -o '^[A-Za-z0-9-]* [A-Z]*' $O/off_p0_2.log | tr '\n' ' ') $(grep 'OFF-REAL' $O/off_p0_2.log | grep -o '"err":\[[^]]*\]')"
echo "scen: $(grep -c ' PASS ' $O/scen_p0.log) pass; $(grep -v ' PASS ' $O/scen_p0.log | cut -c1-40 | tr '\n' '|')"
echo "fd: $(grep -c ' PASS ' $O/fd_scen.log) pass"
echo "il: $(cat $O/il_p*.log $O/il_fix.log 2>/dev/null | grep -c ' PASS ') pass, $(cat $O/il_p*.log $O/il_fix.log 2>/dev/null | grep -c ' FAIL ') fail"
node -e "const r=require('$O/ui_test.json'); console.log('ui visited', r.walk.visited, 'errs', JSON.stringify(r.pageErrors))"
echo "compat: $(cut -c1-15 $O/compat.log)  flow1: $(cut -c1-5 $O/flow1.log)  flow1b: $(cut -c1-5 $O/flow1b.log)  flow1c: $(cut -c1-5 $O/flow1c.log)  ovsFA: $(cut -c1-5 $O/ovs.log)  flow1d: $(cut -c1-5 $O/flow1d.log)  flow2a: $(cut -c1-5 $O/flow2a.log)  flow2b: $(cut -c1-5 $O/flow2b.log 2>/dev/null)  flow2c: $(cut -c1-5 $O/flow2c.log 2>/dev/null)"
} > $O/SUMMARY.txt
cat $O/SUMMARY.txt
