R=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/work/csr
until { grep -q "^Bu\|^BW" $R/probe_G140.txt && grep -q "^Bu\|^BW" $R/probe_S140.txt; } 2>/dev/null || ! pgrep -f "probe.js" >/dev/null; do sleep 5; done; sleep 2; cat $R/probe_G140.txt; echo ===; cat $R/probe_S140.txt
