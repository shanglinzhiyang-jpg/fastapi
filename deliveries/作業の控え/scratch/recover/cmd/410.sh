kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/headless142; cp headless-api.js headless-api.js.pre_s2; cp headless-live.js headless-live.js.pre_s2; python3 - <<'EOF'
p='headless-api.js'; s=open(p).read()
old="  _day() { this._act(); const G = this.G; G.soloNextDay(); G.morningNotes = []; this._chkFatal(); }"
new="""  _day() { this._act(); const G = this.G; this._watchFatal(() => G.soloNextDay()); G.morningNotes = []; this._chkFatal(); }
  /* 修正版 S2：1日・1節の処理の中のエラーの見はり。命令（run）の書きこみの間は run が見はる。AI DIRECT のように命令の外から _day を呼ぶときは、ここで同じ見はりを入れる
     （前は見はりがなく、エラーの日は試合をせずに過ぎ、そのままセーブされた）。拾うのは run と同じ文の形のエラーだけ。ログはそのまま出す */
  _watchFatal(fn) { if (this._fatalOn) return fn(); const ce0 = console.error; this._fatalOn = true;
    console.error = (...a) => { const m = a.map(x => x && x.stack ? String(x.message) : String(x)).join(' '); if (!this._fatal && /^\\[(npb\\] day|mgr\\] one|live\\] round)/.test(m)) this._fatal = m.slice(0, 300); return ce0.apply(console, a); };
    try { return fn(); } finally { console.error = ce0; this._fatalOn = false; } }"""
assert old in s; s=s.replace(old,new,1)
old="if (pend >= 2 || free) { const sc = { queue: [], say() { } }; this.ev('kmPlayOne')(sc, G, N); G.morningNotes = []; this._chkFatal(); return 'round'; }"
new="if (pend >= 2 || free) { const sc = { queue: [], say() { } }; this._watchFatal(() => this.ev('kmPlayOne')(sc, G, N)); G.morningNotes = []; this._chkFatal(); return 'round'; }"
assert old in s; s=s.replace(old,new,1)
old="    if (snap) console.error = (...a) => { const m = a.map(x => x && x.stack ? String(x.message) : String(x)).join(' '); if (!this._fatal && /^\\[(npb\\] day|mgr\\] one|live\\] round)/.test(m)) this._fatal = m.slice(0, 300); return ce0.apply(console, a); };"
new="    if (snap) { console.error = (...a) => { const m = a.map(x => x && x.stack ? String(x.message) : String(x)).join(' '); if (!this._fatal && /^\\[(npb\\] day|mgr\\] one|live\\] round)/.test(m)) this._fatal = m.slice(0, 300); return ce0.apply(console, a); }; this._fatalOn = true; }"
assert old in s, 'run hook'; s=s.replace(old,new,1)
old="    } finally { console.error = ce0; this._fatal = null; }\n    if (id) this.requests.set(id, true);"
new="    } finally { console.error = ce0; this._fatal = null; this._fatalOn = false; }\n    if (id) this.requests.set(id, true);"
assert old in s, 'finally'; s=s.replace(old,new,1)
open(p,'w').write(s)
p='headless-live.js'; s=open(p).read()
old="    this.w.__lv = null; L.prom = this.ev('kmLiveRound')(sc, G, N); L.V = this.w.__lv;"
new="    L.bpErr0 = this._bpErrN(); /* 修正版 S2：この試合の間に物理の処理が止めた理由を、失敗の文に足すため */\n    this.w.__lv = null; L.prom = this.ev('kmLiveRound')(sc, G, N); L.V = this.w.__lv;"
assert old in s; s=s.replace(old,new,1)
old="    if (!ok || !res) return this._liveFail('試合の記録に失敗しました');"
new="    if (!ok || !res) return this._liveFail('試合の記録に失敗しました' + this._bpErrWhy(L.bpErr0));"
assert old in s; s=s.replace(old,new,1)
old="  P._liveFail = function (msg) {"
new="""  /* 修正版 S2：物理の処理を止めたエラー（bp4Err）の最後の理由（物理のモジュールの BP_LASTERR。状態・乱数・セーブの外）。試合の中のエラーはゲームの側でのみこまれるので、理由はここから読む */
  P._bpErrN = function () { try { const B = this.ev('typeof BP_LASTERR === "undefined" ? null : BP_LASTERR'); return B ? B.n : null; } catch (e) { return null; } };
  P._bpErrWhy = function (n0) { try { const B = this.ev('typeof BP_LASTERR === "undefined" ? null : BP_LASTERR'); if (B && n0 != null && B.n !== n0 && B.msg) return '：' + B.msg; } catch (e) { } return ''; };
  P._liveFail = function (msg) {"""
assert old in s; s=s.replace(old,new,1)
open(p,'w').write(s)
EOF
node --check headless-api.js && node --check headless-live.js && echo ok; grep -n "ev(" headless-api.js | grep -n "ev(expr\|  ev(" | head -3