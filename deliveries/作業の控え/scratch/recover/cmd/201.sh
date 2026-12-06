kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S; python3 -c "
import json
for n in ['O57v','O57wa','O57wb','O57w']:
  j=json.load(open('root90/var/'+n+'/out/manifest.O53.json'))
  ks=[k for k in j if '1035' in k.lower() or 'final' in k.lower()]
  print(n, {k:(str(j[k])[:20]) for k in ks})
"