kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/headless143; python3 - <<'PY'
f='headless-live.js'; t=open(f,encoding='utf-8').read()
a="if (!L.V) { const ok = await L.prom; this._live = null; throw bad('NO_GAME', `試合を始められませんでした（${ok}）` + this._bpErrWhy(L.bpErr0)); } /* 修正版 S3：始める前の検査で止めたときの理由 */"
assert t.count(a)==1
b="if (!L.V) { const ok = await L.prom; const why = this._bpErrWhy(L.bpErr0); if (why) return this._liveFail(`試合を始められませんでした（${ok}）` + why); this._live = null; throw bad('NO_GAME', `試合を始められませんでした（${ok}）`); } /* 修正版 S3：始める前の検査で止めたとき（理由があるとき）は、試合采配を始める前の状態にもどして、理由を出す。理由がないときは今までどおり */"
t=t.replace(a,b); open(f,'w',encoding='utf-8').write(t)
PY
diff headless-live.js.pre_s3 headless-live.js | cut -c1-200; cd $S/harness; timeout 3000 node s2_mode.js ../headless143 ../work/s3/t/mode_w ../work/s3/t/mode.json 41 > ../work/s3/t/mode.log 2>&1; echo EXIT $?; grep -E "^(FAIL|SUMMARY)" ../work/s3/t/mode.log | cut -c1-300