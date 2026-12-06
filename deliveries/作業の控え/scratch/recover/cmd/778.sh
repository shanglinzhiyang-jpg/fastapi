kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; F=$S/harness/heavy.sh; cp $F $S/work/s3/heavy.v2.bak; python3 - "$F" <<'PY'
import sys
p=sys.argv[1]; s=open(p,encoding='utf-8').read()
def rep(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:50]); s=s.replace(a,b)
rep("  zh) pc '^node s1_zh\\.js' ;;", "  zh) echo $(( $(pc '^node s1_zh\\.js') + $(pc '^node .*bp7_years\\.js') )) ;;   # bp7_years（年代の試験）は zh と同じくらいの大きさ（r101 から tz で動かす）")
rep("  hl) echo $(( $(pc '^node s3_fault_hl\\.js') + $(pc '^node .*bp7_years\\.js') )) ;;", "  hl) echo $(( $(pc '^node s3_fault_hl\\.js') + $(pc '^node s1_b4\\.js') )) ;;   # s1_b4（S1 の古いセーブの試験）は S1 の順番の道具がこの道具を通さずに動かす")
rep("# 決まり（この機械", "# 版2.1（2026-12-06 15:00）：bp7_years を hl でなく zh の大きさで数える（tz で動かすと hl と二重に数えていた）。S1 の s1_b4 を hl で数える。\n# 決まり（この機械")
open(p,'w',encoding='utf-8').write(s); print('ok')
PY
bash -n $F && echo SYNTAX_OK; grep -n "zh)\|hl)" $F | cut -c1-200