#!/bin/bash
# S1 の Z-11 を1シーズンで（2026-12-06 20:4x）。headless141（S1 の版）・3モード。stat の枠（優先なし）。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; T=$S/work/s1/t
echo "==> z11 $(date +%T)"; bash heavy.sh stat timeout 5400 node s1_z11.js ../headless141 $T/z11_season.json > $T/z11_season.log 2>&1; echo "EXIT z11 $?"; grep -aE '^SUMMARY|^ERR' $T/z11_season.log | tail -1
echo "S1_Z11_DONE $(date +%T)"
