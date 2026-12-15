#!/bin/bash
# 納品133：回帰用の組と調整用の組で、セーブ・spec・種・上書きがまったく同じもの（7 組）は、回帰用の結果を調整用の名前に写す（同じ実行を 2 回しない。結果は決まった値になる）。使い方: bash dupcp.sh <回帰用のフォルダ> <ラベル>
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; R=$1; L=$2; T=$S/c133/tn
for p in FEreg:TE_EA_S2014_9401 BL13202:BL_Bu2004_0531_13202 B2001:TB_B_T2000_2001 B2002:TB_B_T2000_2002 TC9301:TC_CL_M2010_9301 W9103:TS_W_L2018_9103 W9104:TS_W_L2018_9104; do
  a=${p%%:*}; b=${p##*:}; [ -f $R/${a}__$L.json ] && [ ! -f $T/${b}__$L.json ] && cp $R/${a}__$L.json $T/${b}__$L.json && echo "copied $a -> $b"; done
