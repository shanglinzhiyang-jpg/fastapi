kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; H=$S/headless144/headless-api.js; cp $H $H.pre_s3b; python3 - "$H" <<'PY'
import sys
p=sys.argv[1]; s=open(p,encoding='utf-8').read()
a="        for (const h of self.HOOKS) { try { const r = h(this); if (r && r.catch) r.catch(e => self.errors.push('hook ' + e)); } catch (e) { self.errors.push('hook ' + (e && e.stack || e)); } }"
assert s.count(a)==1
b="        /* 修正版 S3 版2：ブラウザのホストと同じに、毎日の処理（HOOKS）が投げたエラーを '[host] hook' の印でログにも出す（命令の見はりにかかる。前は errors に入れるだけで、その日の途中の状態のまま命令が ok になった） */\n        for (const h of self.HOOKS) { try { const r = h(this); if (r && r.catch) r.catch(e => { self.errors.push('hook ' + e); console.error('[host] hook', e); }); } catch (e) { self.errors.push('hook ' + (e && e.stack || e)); console.error('[host] hook', e); } }"
s=s.replace(a,b); open(p,'w',encoding='utf-8').write(s); print('ok')
PY
node --check $H && echo OK