kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; python3 - <<'EOF'
p='/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/harness/ci4_ledger.js'
t=open(p,encoding='utf8').read()
old="原因は 1035 の文（凍結のため直さず、画面で印を付けた）` };"
new="原因は 1035 の記録${(C6KIND[ci] || []).includes('stage.manual') ? '（手動・作戦の球に自動の理由が付いている）' : ''}。1035 FINAL は凍結のため直さず、画面と命令で印を付けた` };"
assert old in t; t=t.replace(old,new); open(p,'w',encoding='utf8').write(t); print('ok')
EOF
node --check ci4_ledger.js && echo OK; rm -rf $S/work/ci4/ledtry; echo "$(date +%H:%M) CI4 の台帳を結果から書く道具 harness/ci4_ledger.js を作った（計画 3.2 の済・未・未確認の決め方。古い結果で試した：34 項目が対応。最後の結果で動かす）" >> $S/out/r101z3/notes.txt