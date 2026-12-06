kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; F=$S/out/r101f; python3 - <<EOF
p='$F/final.sh'; s=open(p,encoding='utf-8').read()
a='S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd \$S/harness\n'
assert s.count(a)==1
s=s.replace(a, a+'export HEAVY_PRIO=1   # heavy.sh 版2.5：S3 は独立した優先修正版（17:02 の1回目は優先なしで起こし、何も始まらないうちに止めて起こしなおした）\n')
open(p,'w',encoding='utf-8').write(s)
EOF
bash -n $F/final.sh && mkdir -p $F/try1 && mv $F/*.log $F/*.out $F/try1/ 2>/dev/null; setsid nohup bash $F/final.sh > $F/final.out 2>&1 < /dev/null & sleep 10; cat $F/final.out; for f in $S/locks/wait/*; do echo "$(basename $f) $(cat $f)"; done