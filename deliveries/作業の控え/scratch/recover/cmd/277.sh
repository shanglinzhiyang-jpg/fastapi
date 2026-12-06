kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; python3 - <<EOF
p='$S/out/r99/run.sh'; s=open(p).read()
lane='''laneE() {
 mkdir -p \$O/p7
 t p7_a2 5400 node p7_a2.js \$HD ../headless140 \$O/p7/a2 41 3
 t p7_e4 3000 node p7_e4.js \$HD \$O/p7/e4.json
 t p7_b 5400 node p7_b.js \$HD \$O/p7/b \$O/p7/b.json
 t p7_d 3000 node p7_d.js \$HD \$O/p7/d.json
 t p7_c 5400 node p7_c.js \$HD \$O/p7/c \$O/p7/c.json
}
'''
s=s.replace('laneA & laneB & laneC & laneD & wait','laneA & laneB & laneC & laneD & wait\nlaneE')
s=s.replace('laneA & laneB', lane+'laneA & laneB',1)
open(p,'w').write(s)
EOF
tail -n 14 $S/out/r99/run.sh