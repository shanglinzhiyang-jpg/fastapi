kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; python3 -c "
import json;R=json.load(open('$S/work/s2/t/mode.json'))
for r in R:
  if r['id'] in ('U-2b','U-2c') : print(r['id'], json.dumps(r['v'],ensure_ascii=False)[:900]); 
" | head -4; ls $S/work/s2/t/mode_w/ | head