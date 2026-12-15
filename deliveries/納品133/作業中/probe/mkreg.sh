#!/bin/bash
# 納品133：回帰用の組（データの分け方 5.）を 1 つの方法で流すキューを書く。使い方: bash mkreg.sh <outdir> <label> '<上書きJSON>' > q.txt
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; O=$1; L=$2; J=$3
c=$S/camp; d=$S/c131; e=$S/c132
echo "$d/saves/S2014_open.json $d/spec/final/EA_S2014_open_9401.json $O/FEreg__$L.json $J"
echo "$c/saves/T2000_0430.json $d/spec/tune/B_T2000_2001.json $O/B2001__$L.json $J"
echo "$c/saves/T2000_0430.json $d/spec/tune/B_T2000_2002.json $O/B2002__$L.json $J"
echo "$c/saves/T2000_0430.json $c/spec/B.json $O/devB__$L.json $J"
echo "$e/saves/Bu2004_0531.json $e/spec/final132/BL_Bu2004_0531_13202.json $O/BL13202__$L.json $J"
echo "$d/saves/D2020dh_0531.json $d/spec/final2/FF_D2020dh_0531_9801.json $O/FFreg__$L.json $J"
echo "$d/saves/M2010dh_0531.json $d/spec/final/FF_M2010dh_0531_9601.json $O/FFreg2__$L.json $J"
echo "$d/saves/M2010_0531.json $d/spec/final/CL_M2010_0531_9301.json $O/TC9301__$L.json $J"
echo "$d/saves/L2018_0531.json $d/spec/final/W_L2018_0531_9103.json $O/W9103__$L.json $J"
echo "$d/saves/L2018_0531.json $d/spec/final/W_L2018_0531_9104.json $O/W9104__$L.json $J"
echo "$c/saves/T2000_0430.json $c/spec/C.json $O/devC__$L.json $J"
