kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; F=$S/out/r101f; pkill -f "out/r101f/final.sh"; sleep 0.5; for p in $(pgrep -f 'heavy.sh .*(headless146|O57z3)'); do kill $p 2>/dev/null; done; sleep 1; pgrep -af 'heavy.sh' | grep -cE 'headless146|O57z3'; ls $S/locks/run; ls $S/locks/wait
cd $S/harness; cp -p heavy.sh bak_v3/heavy.sh.v2.4; python3 - <<'EOF'
p='heavy.sh'; s=open(p,encoding='utf-8').read()
def rep(a,b):
    global s
    assert s.count(a)==1,(a[:50],s.count(a)); s=s.replace(a,b)
rep("# 決まり（この機械：4 CPU・16 GB。cgroup の上限も 16 GB）：",
"# 版2.5（2026-12-06 17:05）：優先の順。環境変数 HEAVY_PRIO=1 の試験（修正版 S3 の最終の試験＝ユーザーの指示「独立した優先修正版」）は、\n"
"#   待ち始めの時刻を 1 日前として印に書く（版2.4 のまま待っているものからも、先に待っているものに見える）。ほかは 2.4 と同じ先着順。\n"
"# 決まり（この機械：4 CPU・16 GB。cgroup の上限も 16 GB）：")
rep("mkdir -p $L/wait; MYT=$(date +%s%N); echo",
    "mkdir -p $L/wait; MYT=$(date +%s%N); [ \"${HEAVY_PRIO:-5}\" -le 1 ] 2>/dev/null && MYT=$((MYT - 86400000000000)); echo")
open(p+'.new','w',encoding='utf-8').write(s); print('OK')
EOF
bash -n heavy.sh.new && mv heavy.sh.new heavy.sh && echo INSTALLED; grep -n 'HEAVY_PRIO' heavy.sh | head