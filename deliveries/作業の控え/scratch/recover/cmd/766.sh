kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; M=$S/work/s3/mods_s3b/tm_O53_99_zzzzz3day.js; python3 - "$M" <<'PY'
import sys
p=sys.argv[1]; s=open(p,encoding='utf-8').read()
def rep(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:50]); s=s.replace(a,b)
anchor="const daytxCal = g =>"
add=r'''// 審査 R4（続き）：開幕を待つ日の朝の処理（holdfix が名前で呼ぶ morningHook。ホストの1日の外）も、1日と同じに取り消す（advance のあとの deliverMorning のエラー [npb] morning を含む）。
//   毎日の処理（HOOKS）に登録した morningHook は登録したときの関数なので、この包みは通らない（ホストの1日の取り消しの中で動く）
{ const _mh = morningHook; morningHook = async function (g) {
  if (daytxOff() || BP4TXF.cur || !daytxOn(g)) return _mh.apply(this, arguments);
  const N = daytxN(g), pend = !!(N && g.state && (N.lastDay == null || !Number.isFinite(N.lastDay) || N.lastDay < Number(g.state.day)));
  if (!pend) return _mh.apply(this, arguments);
  const chk = daytxCheck(g); if (chk) { daytxStop(g, '朝の処理', chk, null); if (BP4TXF.depth > 0) BP4TXF.halt = true; return; }
  return daytxRunAsync(g, '朝の処理', () => _mh.apply(this, arguments), rec => { g.morningNotes = (Array.isArray(g.morningNotes) ? g.morningNotes : []).concat([daytxNote(rec)]); });
}; }
'''
rep(anchor, add+anchor)
rep("  if (!daytxOn(g)) return _l.apply(this, arguments);\n  daytxStale('試合采配の試合');",
    "  if (!daytxOn(g)) return _l.apply(this, arguments);\n  if (BP4TXF.halt && BP4TXF.depth > 0) return false; // 同じ操作の中で、エラーのあとは試合采配を始めない（審査 R4）\n  daytxStale('試合采配の試合');")
open(p,'w',encoding='utf-8').write(s); print('ok')
PY
node --check $M && echo OK && cd $S && bash work/s3/rb.sh O57z work/s3/mods_s3b headless144 2>&1 | tail -2