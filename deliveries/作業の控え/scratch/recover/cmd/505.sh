kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/headless143; python3 - <<'PY'
f='headless-api.js'; t=open(f,encoding='utf-8').read()
a="_chkFatal() { if (this._fatal) { const m = this._fatal; this._fatal = null; throw new HeadlessError('ENGINE_ERROR', `ゲームの処理の途中でエラーになったので、命令の前の状態にもどした：${m}`); } }"
assert t.count(a)==1
b="_chkFatal() { if (this._fatal) { const m = this._fatal; this._fatal = null; if (/^\\[daytx\\] stop/.test(m)) throw new HeadlessError('ENGINE_ERROR', `始める前の検査で止めた（日付・練習・試合・成績・乱数は何も進めていない）：${m.replace(/^\\[daytx\\] stop\\s*/, '')}`); throw new HeadlessError('ENGINE_ERROR', `ゲームの処理の途中でエラーになったので、命令の前の状態にもどした：${m}`); } } /* 修正版 S3：始める前の検査で止めたときは、その文にする */"
t=t.replace(a,b); open(f,'w',encoding='utf-8').write(t)
PY
node -e "require('./headless-api.js'); console.log('ok')"