# 静かな時間の測り（B-2a-3 T12 の測りなおし・PRG-0 P12・PRG-1 の静かな測り・B-2a-3 の静かな時間のプロファイル）が動いていれば BUSY を出して 1 で終わる
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad
if pgrep -f 'b2a3_quiet_v2\.sh|prg0_quiet(_p12)?\.sh|prg1_quiet\.sh|prg2_quiet\.sh' >/dev/null; then echo "QUIET_BUSY $(pgrep -af 'b2a3_quiet_v2\.sh|prg0_quiet(_p12)?\.sh|prg1_quiet\.sh|prg2_quiet\.sh' | cut -c1-120 | head -3)"; exit 1; fi
if [ -f $S/out/ci4b2a3/qprof/HOLD ] && pgrep -f 'b2a3_qprof\.sh' >/dev/null; then echo "QUIET_BUSY b2a3_qprof.sh（静かな時間のプロファイル）"; exit 1; fi
echo QUIET_FREE; exit 0
