kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cat > $S/work/s1/q6.sh <<'EOF'
#!/bin/bash
# S1：zh_a3 が 20:38 に node のヒープの上限（約 8 GB）で止まった（EXIT 134。legacy は全部・shadow は Z-5 lru3000 まで。1つのプロセスでエンジンを約40個作ったため）。
# 足りない physics-v1 と、最後に走る Z-1（純粋さ）を、physics-v1 だけのプロセスで走らせる（zh_a4）。shadow は zh_a2 で終わっている。heavy.sh zh を通す（優先なし）。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; T=$S/work/s1/t
echo "==> zh_a4 $(date +%T)"; bash heavy.sh zh timeout 7200 node s1_zh.js ../headless141a $T/zh_a4 $T/zh_a4.json 30 physics-v1 > $T/zh_a4.log 2>&1; echo "EXIT zh_a4 $?"; grep -c '^PASS' $T/zh_a4.log; grep -aE '^FAIL|^ERR|heap out' $T/zh_a4.log | head -3
echo "S1_ZH4_DONE $(date +%T)"
EOF
cd $S/work/s1 && setsid nohup bash q6.sh > q6.out 2>&1 < /dev/null & sleep 2; cat $S/work/s1/q6.out; cd $S/harness; sed -i "s/const ZF = \['zh_a.json', 'zh_a2.json', 'zh_a3.json'\];/const ZF = ['zh_a.json', 'zh_a2.json', 'zh_a3.json', 'zh_a4.json']; \/\/ zh_a4：zh_a3 がヒープの上限で止まったあとの physics-v1 だけの回（20:4x）/" s1_judge.js; grep -n "const ZF" s1_judge.js | cut -c1-200; node --check s1_judge.js && echo OK; echo "$(date +%H:%M) zh_a3 が node のヒープの上限（約 8 GB、EXIT 134）で Z-5[shadow] lru3000 のあとに止まった。legacy は全部合格（34 行で不合格 0）。physics-v1 と Z-1 を zh_a4（physics-v1 だけのプロセス、q6.sh）で入れなおした。判定 s1_judge の ZF に zh_a4 を足した。観察：1つのプロセスでエンジンを約40個作るとヒープが 8 GB に届く（試験の道具の作り。MPO で調べる候補）" >> $S/out/r101z3/notes.txt