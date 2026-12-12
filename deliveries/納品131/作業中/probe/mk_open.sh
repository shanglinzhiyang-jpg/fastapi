#!/bin/bash
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/c131; HD=$S/headless176k
mk() { node probe/mksave.js $HD "$@" > logs/mk_$(basename ${4%.json}).log 2>&1; }
mk H 2011 open saves/H2011_open.json
mk S 2014 open saves/S2014_open.json
mk YB 2025 open saves/YB2025_open.json
(cd saves && sha256sum *.json > ../saves.sha256)
echo ALL DONE > logs/mk_open.done
