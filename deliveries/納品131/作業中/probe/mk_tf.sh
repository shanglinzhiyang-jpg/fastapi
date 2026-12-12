#!/bin/bash
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/c131; HD=$S/headless176k
mk() { node probe/mksave.js $HD "$@" > logs/mk_$(basename ${4%.json}).log 2>&1; }
mk D 2007 2007-05-31 saves/D2007_0531.json
mk H 2011 2011-05-31 saves/H2011_0531.json
mk H 2011 pre saves/H2011_pre.json
mk C 2016 2016-05-31 saves/C2016_0531.json
mk L 2018 2018-05-31 saves/L2018_0531.json
mk M 2010 2010-05-31 saves/M2010_0531.json
mk M 2010 2010-05-31 saves/M2010dh_0531.json on
mk S 2014 pre saves/S2014_pre.json
mk YB 2025 pre saves/YB2025_pre.json
mk BW 2000 2000-05-31 saves/BW2000_0531.json
mk D 2020 2020-05-31 saves/D2020_0531.json
(cd saves && sha256sum *.json > ../saves.sha256)
echo ALL DONE > logs/mk_tf.done
