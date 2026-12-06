kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; python3 -c "
import json;R=json.load(open('$S/work/s2/t/open.json'))
for c in R['checks']:
  if c['id'].startswith('U-4a'): print(json.dumps(c['v'],ensure_ascii=False,indent=0)[:1500])
u=R['runs']['after']['UK'];print({k:u[k] for k in ['nHashSame','digSameAsBefore','bpMode']}); print(u['day']); print(u['errs'])
b=R['runs']['before']['UK'];print('before UK day',b['day'],b['after'])"