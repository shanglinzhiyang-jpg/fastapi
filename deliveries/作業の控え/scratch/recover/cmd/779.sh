kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; mkdir -p $S/out/r101z $S/out/r101z3; cd $S/out/r101z
sed -e 's|dot-npb.O57y.html|dot-npb.O57z.html|g; s|\.\./headless143|../headless144|g; s|\$S/headless143|$S/headless144|g; s|out/r101\b|out/r101z|g; s|O=\$S/out/r101$|O=$S/out/r101z|; s|r101r_|r101zr_|g; s|work/bp10/r101map|work/bp10/r101zmap|; s|work/bp10/r101save|work/bp10/r101zsave|' $S/out/r101/run.sh > run.sh
sed -e 's|dot-npb.O57y.html|dot-npb.O57z.html|g; s|\.\./headless143|../headless144|g; s|O=\$S/out/r101;|O=$S/out/r101z;|' $S/out/r101/p61.sh > p61.sh
sed -e 's|out/r101/|out/r101z/|g; s|\.\./headless143|../headless144|g; s|r101 |r101z |g' $S/out/r101/go.sh > go.sh
# t() を heavy.sh hl に（ヘッドレスの試験も見積もりの合計に入れる。2回目の OOM の教訓）
python3 - run.sh p61.sh <<'PY'
import sys,re
for p in sys.argv[1:]:
    s=open(p,encoding='utf-8').read()
    old='t() { local name=$1 to=$2; shift 2; ( timeout $to "$@" > $O/$name.log 2>&1; echo EXIT $? >> $O/$name.log ); }'
    assert s.count(old)==1,p
    s=s.replace(old,'t() { local name=$1 to=$2; shift 2; ( bash $S/harness/heavy.sh hl timeout $to "$@" > $O/$name.log 2>&1; echo EXIT $? >> $O/$name.log ); }   # r101z：ヘッドレスの試験も heavy.sh を通す（2回目の OOM の教訓）')
    open(p,'w',encoding='utf-8').write(s)
print('ok')
PY
sed -i '3a # r101z：O57z（修正版 S3 版2：独立した審査の指摘の直し）・headless144 の全体の回帰試験。r100（O57x）とくらべる。S3 だけの試験は out/r101z3' run.sh
grep -n "O57y\|headless143\|r101[^z]" run.sh p61.sh go.sh | cut -c1-160; grep -c "heavy.sh" run.sh p61.sh; bash -n run.sh && bash -n p61.sh && bash -n go.sh && echo SYN_OK; head -6 run.sh | cut -c1-200