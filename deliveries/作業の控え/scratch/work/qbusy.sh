# 静かな時間の測り（B-2a-3 T12 の測りなおし・PRG-0 P12・PRG-1 の静かな測り）が動いていれば BUSY を出して 1 で終わる
if pgrep -f 'b2a3_quiet_v2\.sh|prg0_quiet(_p12)?\.sh|prg1_quiet\.sh' >/dev/null; then echo "QUIET_BUSY $(pgrep -af 'b2a3_quiet_v2\.sh|prg0_quiet(_p12)?\.sh|prg1_quiet\.sh' | cut -c1-120 | head -3)"; exit 1; fi
echo QUIET_FREE; exit 0
