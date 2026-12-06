kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cat > $S/work/s1/q3.sh <<'EOF'
#!/bin/bash
# S1：残りの試験の順番。いま走っている試験（zh・stat・q2）が終わってから始める
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; T=../work/s1/t
while pgrep -f "node s1_(zh|stat|z7|dr)" > /dev/null || [ ! -f $T/q2.done ]; do sleep 30; done
r() { local n=$1 to=$2; shift 2; timeout $to "$@" > $T/$n.log 2>&1; echo "EXIT $?" >> $T/$n.log; }
# 1) 数える測定（3シーズン）と成績の変化（並べて3本）
( r st_141a_leg 5400 node s1_stat.js ../headless141a $T/st_141a_leg.json legacy 41,42,43
  r st_141a_ph 5400 node s1_stat.js ../headless141a $T/st_141a_ph.json physics-v1 41
  r st_141a_sh 5400 node s1_stat.js ../headless141a $T/st_141a_sh.json shadow 41 ) &
( r st_140_ph 5400 node s1_stat.js ../headless140 $T/st_140_ph.json physics-v1 41
  r st_140_sh 5400 node s1_stat.js ../headless140 $T/st_140_sh.json shadow 41
  r m_P3 7200 node --expose-gc --max-old-space-size=7000 s1_meas.js ../headless141a $T/mw_P3 $T/m_P3.json P3 3 ) &
( r m_P0 7200 node --expose-gc --max-old-space-size=7000 s1_meas.js ../headless140 $T/mw_P0 $T/m_P0.json P0 3
  r m_P1 7200 node --expose-gc --max-old-space-size=7000 s1_meas.js ../headless141a $T/mw_P1 $T/m_P1.json P1 3
  r m_P2 7200 node --expose-gc --max-old-space-size=7000 s1_meas.js ../headless141a $T/mw_P2 $T/m_P2.json P2 3 ) &
wait
# 2) 時間だけ（1本ずつ・ほかを止めて・交互に2回）
for k in 1 2; do
  r t_P0_$k 3600 node --expose-gc s1_meas.js ../headless140 $T/tw $T/t_P0_$k.json P0t 1
  r t_P1_$k 3600 node --expose-gc s1_meas.js ../headless141a $T/tw $T/t_P1_$k.json P1t 1
  r t_P2_$k 3600 node --expose-gc s1_meas.js ../headless141a $T/tw $T/t_P2_$k.json P2t 1
done
# 3) 古いセーブ（B-4）
r b4 7200 node s1_b4.js $T/b4w $T/b4.json ../headless140 ../headless140,../headless141b,../headless141 "OFF:$T/base_leg/cur.json,../out/r98/r47.save.json,../out/r98/r46.save.json,../out/r98/r48_old.save.json,../out/r98/bp4_tmp/old_O57d.json,../out/r98/bp4_tmp/phys_d3.json,../out/r98/bp4_tmp/shadow_O57e.json,../work/bp10/r98save/old_physics-v1.json,$T/base_leg/cur.json,$T/dr_140/p/cur.json"
echo done > $T/q3.done
EOF
chmod +x $S/work/s1/q3.sh; nohup $S/work/s1/q3.sh > $S/work/s1/q3.out 2>&1 & echo queued