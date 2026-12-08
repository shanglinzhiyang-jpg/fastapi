#!/bin/bash
# CI4 第3段.5：2年分のセーブの中身と時間の内わけの調べ（道具だけ。計画 CI4_S3_5_PLAN.md）。s33_save_abba.sh の写し。
# s33_quiet.sh と同じ作り方：heavy.sh の予算の印を2つ（zh 2つ）、この台本が起こした見張りの子の pid で置き、heavy.sh を通す新しい試験を始めさせない（heavy.sh は変えない）。
#   ほかの印（第3段.4 の静かな時間の印をふくむ）と道具の外のブラウザが 0 になるのを待ってから、heavy.sh を通さずに回す。待つのは最大 3 時間。
#   静かにならなければ、印を消して heavy.sh を通して回し、quiet=0 と書く（その結果では決めない。計画 §6）。
# 回し方：道具 s35_save_probe.js（セーブ5回）・同じ2年分のセーブで、O57zg1・O57zg2・O57zg1 の2つ目（zg1b）を4周、周ごとに順を1つずらす。出力 out/s35/q。
# 書いた時刻はファイルの保存の時刻を見ること。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; H=$S/out/s35/q; mkdir -p $H; L=$S/locks
D3=/home/user/fastapi/deliveries/CI4/第3段/道具; IN=$S/work/s32/in/s32_2y.json; G1=$S/out/dot-npb.O57zg1.html; G2=$S/out/dot-npb.O57zg2.html
P1=; P2=
cleanup() { rm -f $L/run/zh.$P1 $L/run/zh.$P2; [ -n "$P1" ] && kill $P1 2>/dev/null; [ -n "$P2" ] && kill $P2 2>/dev/null; echo "S35_Q_RELEASE $(date +%T)"; }
trap 'cleanup; echo "S35_Q_DONE $(date +%T)"' EXIT
node inputs_protect.js check > $H/inputs.log 2>&1 || { echo "EXIT inputs FAIL"; exit 1; }
echo "SHA_BEFORE $(sha256sum $G1 $G2 $IN | awk '{print substr($1,1,16)}' | tr '\n' ' ')"
ME=$$; holder() { local t=0; while kill -0 $ME 2>/dev/null && [ $t -lt 14400 ]; do sleep 5; t=$((t+5)); done; }
holder & P1=$!; holder & P2=$!; touch $L/run/zh.$P1 $L/run/zh.$P2; echo "S35_Q_HOLD $(date +%T) markers zh.$P1 zh.$P2"
others() { local n=0 f p; for f in $L/run/*; do [ -e "$f" ] || continue; p=${f##*.}; [ "$p" = "$P1" ] || [ "$p" = "$P2" ] && continue; kill -0 "$p" 2>/dev/null && n=$((n+1)); done
  local c; c=$(pgrep -f 'chrome-headless-shell\.real' 2>/dev/null | while read q; do tr '\0' ' ' < /proc/$q/cmdline 2>/dev/null | grep -q -- '--type=' || echo x; done | wc -l); echo $((n + c)); }
t0=$(date +%s); quiet=0
while :; do o=$(others); [ "$o" = 0 ] && { quiet=1; break; }; [ $(( $(date +%s) - t0 )) -ge 10800 ] && break; sleep 20; done
echo "S35_Q_WAIT quiet=$quiet waited=$(( $(date +%s) - t0 ))s others=$(others) $(date +%T)"
[ $quiet = 1 ] || cleanup
f_of() { case $1 in zg2) echo $G2;; *) echo $G1;; esac; }
L3=(zg1 zg2 zg1b)
for k in 1 2 3 4; do for j in 0 1 2; do B=${L3[$(( (j + k - 1) % 3 ))]}; n=s35_${B}_$k
  echo "==> $n $(date +%T) others=[$(others)] quiet=$quiet load=$(cut -d' ' -f1 /proc/loadavg)"
  if [ $quiet = 1 ]; then timeout 2400 node $D3/s35_save_probe.js $(f_of $B) $IN $H/$n.json 5 > $H/$n.log 2>&1; else bash heavy.sh browser timeout 2400 node $D3/s35_save_probe.js $(f_of $B) $IN $H/$n.json 5 > $H/$n.log 2>&1; fi
  echo "EXIT $n $? end=$(date +%T) others_end=[$(others)] load=$(cut -d' ' -f1 /proc/loadavg)"
  python3 -I -c "import json;j=json.load(open('$H/$n.json'));s=j.get('save') or {};c=j.get('content1') or {};print('SAVE $n', s.get('ms'), 'str', s.get('strMs'), 'ret', s.get('ret'), 'ls', s.get('ls'), 'len', c.get('len'), c.get('sha'), 'errN', j.get('errN'))" 2>&1 | cut -c1-260
done; done
echo "SHA_AFTER $(sha256sum $G1 $G2 $IN | awk '{print substr($1,1,16)}' | tr '\n' ' ')"
