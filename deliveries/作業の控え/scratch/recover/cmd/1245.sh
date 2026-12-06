kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; O=$S/out/r101z3; cat $O/s3_idle.log | cut -c1-600; python3 -c "
import json; R=json.load(open('$O/s3_idle.json'))
for m,r in R['runs'].items():
  print('==',m,'day',r['day'],'scr',r['scr'],'errs',r['errs'])
  for x in r['idle']:
    print('  ',x['tag'],x['n'])
    for t in x['top'][:4]: print('     ',t['n'],t['at'][:400])
"