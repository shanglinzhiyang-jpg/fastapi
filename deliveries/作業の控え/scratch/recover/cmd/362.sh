kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S; python3 -c "
import json
for f in ['work/trk/browser.json','work/cres/browser.json']:
  j=json.load(open(f));n=j.get('npb') or j['state']['npb'];S=n.get('S') or {};print(f,n.get('bpMode'),S.get('done'),S.get('y'),j.get('day'),n.get('lastDay'),'mgr' in n)"