kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cat > $S/work/s1/chain_base.sh <<'EOF'
#!/bin/bash
# legacy のセーブができたら、shadow・physics-v1 のシーズンの終わりのセーブを順に作る（O57v＝headless140 で作る。S1 の版には古いセーブとして読ませる）
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; T=$S/work/s1/t; cd $S/harness
until grep -q "^EXIT" $T/base_leg.log 2>/dev/null; do sleep 20; done
timeout 3600 node s1_base.js ../headless140 $T/base_sh shadow 27 > $T/base_sh.log 2>&1; echo "EXIT $?" >> $T/base_sh.log
timeout 3600 node s1_base.js ../headless140 $T/base_ph physics-v1 27 > $T/base_ph.log 2>&1; echo "EXIT $?" >> $T/base_ph.log
EOF
nohup bash $S/work/s1/chain_base.sh > /dev/null 2>&1 & echo started