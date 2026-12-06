kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/headless143; cp headless-api.js headless-api.js.pre_s3; cp headless-live.js headless-live.js.pre_s3; python3 - <<'PY'
f='headless-api.js'; t=open(f,encoding='utf-8').read()
lit="/^\\[(npb\\] day|mgr\\] one|live\\] round)/.test(m)"
n=t.count(lit); print('literal count',n); assert n==2
t=t.replace(lit,"this._fre.test(m)")
a="this.API = eng.NPB_factory(E); this.API.install(); this.ev = this.w.__tmEval;"
assert t.count(a)==1
t=t.replace(a,a+" /* 修正版 S3：命令のエラーとみなす印は、エンジンの一覧（DAYTX_TAG：毎日の処理ののみこまれたエラーすべて）にそろえる。無い古いエンジンは前の3つ */ try { const re = this.ev('typeof DAYTX_TAG === \"undefined\" ? null : DAYTX_TAG'); this._fre = re && typeof re.test === 'function' ? re : null; } catch (e) { this._fre = null; } if (!this._fre) this._fre = /^\\[(npb\\] day|mgr\\] one|live\\] round)/;")
open(f,'w',encoding='utf-8').write(t)
f='headless-live.js'; t=open(f,encoding='utf-8').read()
a="throw bad('NO_GAME', `試合を始められませんでした（${ok}）`); }"
assert t.count(a)==1, t.count(a)
t=t.replace(a,"throw bad('NO_GAME', `試合を始められませんでした（${ok}）` + this._bpErrWhy(L.bpErr0)); } /* 修正版 S3：始める前の検査で止めたときの理由 */")
open(f,'w',encoding='utf-8').write(t)
PY
grep -n "_fre" headless-api.js | cut -c1-160; node -e "require('./headless-api.js'); require('./headless-live.js'); console.log('load ok')" 2>&1 | tail -2