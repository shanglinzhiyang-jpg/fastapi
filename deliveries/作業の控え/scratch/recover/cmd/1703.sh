kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; python3 - <<'EOF'
p='ci4_fix.js'; s=open(p,encoding='utf8').read()
old="const A = run(g), fl = flagOf(A, x.id), ex = A.checks.flatMap(c => c.ex).filter(e => e.row === x.id).map(e => e.text);"
new="const A = run(g), fl = flagOf(A, x.id), A1 = run({ ...g, rows: [x] }), ex = A1.checks.flatMap(c => c.ex).filter(e => e.row === x.id).map(e => e.text); // 例は検査ごとに 8 件までなので、この行だけの試合でも数える"
assert s.count(old)==1; s=s.replace(old,new); open(p,'w',encoding='utf8').write(s)
EOF
node --check ci4_fix.js && echo OK; grep -n "ci4_fix" $S/out/ci4/ci4_final.sh