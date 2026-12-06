kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; H=$S/headless144/headless-live.js; python3 - "$H" <<'PY'
import sys
p=sys.argv[1]; s=open(p,encoding='utf-8').read()
def rep(a,b):
    global s
    assert s.count(a)==1, (s.count(a), a[:60]); s=s.replace(a,b)
rep("      if (pend >= 2) this.ev('kmPlayOne')({ queue: [], say() { } }, G, N); else this._day(); G.morningNotes = []; steps++; }",
    "      /* 修正版 S3 版2（審査 R2）：「次の試合へ」の1節も、「次の日へ」の1日（_day）と同じに見はる（前は見はらず、[mgr] one・始める前の検査の停止がのみこまれて 400 回まわり NO_GAME になった）。投げたら liveStart が pre にもどす */\n      if (pend >= 2) { this._watchFatal(() => this.ev('kmPlayOne')({ queue: [], say() { } }, G, N)); G.morningNotes = []; this._chkFatal(); } else this._day(); G.morningNotes = []; steps++; }")
rep("    if (L.pend === 1) this._day(); G.morningNotes = [];",
    "    /* 修正版 S3 版2（審査 R1）：その日の最後の試合のあとの1日の処理がエラーなら、試合采配を始める前の状態にもどして LIVE_FAILED（前は _live が残り、状態ももどらず、run() は stateUnchanged: true と返していた） */\n    if (L.pend === 1) { try { this._day(); } catch (e) { G.morningNotes = []; return this._liveFail('試合のあとの、その日の残りの処理がエラーになりました：' + String((e && e.message) || e).replace(/^ゲームの処理の途中でエラーになったので、命令の前の状態にもどした：/, '')); } } G.morningNotes = [];")
open(p,'w',encoding='utf-8').write(s); print('ok')
PY
node --check $H && echo OK; diff $S/headless143/headless-live.js $H | head -20 | cut -c1-160