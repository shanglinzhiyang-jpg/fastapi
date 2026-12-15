#!/bin/bash
# 納品133：最終評価用の新しいセーブ（127〜132 の試験で一度も使っていない球団×年×日付）。作るだけで、版 5 のコードを固めるまでキャンペーンには使わない。
# 作るのは headless180（エンジンは 179・180 で同じ。セーブ作りはキャンペーンの層を使わない）。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/c133; HD=$S/headless180
mk() { node probe/mksave.js $HD "$@" > logs/mk_$(basename ${4%.json}).log 2>&1; }
( mk S 2009 2009-06-30 saves/S2009_0630.json; mk D 2016 2016-06-30 saves/D2016_0630.json; mk F 2025 2025-06-15 saves/F2025_0615.json; mk YB 2011 2011-05-31 saves/YB2011_0531.json; mk T 2010 open saves/T2010_open.json ) &
( mk G 2014 2014-06-30 saves/G2014_0630.json; mk H 2018 2018-05-31 saves/H2018_0531.json; mk L 2009 2009-05-31 saves/L2009_0531.json; mk C 2007 open saves/C2007_open.json ) &
( mk T 2016 2016-05-31 saves/T2016_0531.json; mk G 2018 2018-05-31 saves/G2018dh_0531.json on; mk S 2025 2025-05-31 saves/S2025_0531.json; mk T 2014 2014-05-31 saves/T2014_0531.json; mk M 2016 2016-05-31 saves/M2016_0531.json ) &
wait
(cd saves && sha256sum *.json > ../saves133.sha256)
echo ALL DONE > logs/mk133.done
