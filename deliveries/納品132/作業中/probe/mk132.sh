#!/bin/bash
# 納品132：最終評価用の新しいセーブ。130〜131 で使っていない年（全球団がそろう 1986・1990・1991・1997・2004・2008）と、使っていない球団 Bu。
# 作るだけで、コードを固めるまで試験（キャンペーン）には使わない
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/c132; HD=$S/headless179
mk() { node probe/mksave.js $HD "$@" > logs/mk_$(basename ${4%.json}).log 2>&1; }
mk Bu 2004 2004-05-31 saves/Bu2004_0531.json
mk G 1990 1990-05-31 saves/G1990_0531.json
mk T 1986 1986-05-31 saves/T1986_0531.json
mk C 1991 1991-05-31 saves/C1991_0531.json
mk YB 2008 2008-05-31 saves/YB2008_0531.json
mk H 2008 2008-05-31 saves/H2008dh_0531.json on
mk S 1997 open saves/S1997_open.json
mk L 1991 open saves/L1991_open.json
mk F 2008 2008-05-31 saves/F2008_0531.json
mk M 1997 1997-05-31 saves/M1997_0531.json
(cd saves && sha256sum *.json > ../saves.sha256)
echo ALL DONE > logs/mk132.done
