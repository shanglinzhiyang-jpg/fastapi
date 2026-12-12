# 納品131 版 3 の直し 6（直し 5 の数え方の不具合）：節の途中では、振替の試合がその節の組み合わせ（予備日）に入っていて、日程の表（roundPairs）にない。
# 日程の表は使わず、「期間の中でできなくなる試合の数」を直接数える：振替待ち（ダブルヘッダーなし）のうち期間の中の予備日に入れない数
# ＋翌日のダブルヘッダー待ち（ありの設定）で次の節が期間の後のもの。組み合わせが決まった節（Q.cur）の予備日は使い終わっているので、その次の節から数える
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
def rep(old, new, cnt=1):
    global s
    n = s.count(old)
    if n != cnt: print('count', n, '!=', cnt, 'for', old[:120]); sys.exit(1)
    s = s.replace(old, new)
i0 = s.index("  /* 版 3（state）：期間（until まで）の中でまだできる自分の試合の数"); i1 = s.index("  /* 版 3（state）：これから nr 節の中の自分の試合の数 */")
s = s[:i0] + """  /* 版 3（state）：期間（until まで）の中でできなくなる自分の試合の数。振替待ち（ダブルヘッダーなしの設定）は、期間の中の予備日（dhFree）1 日に 1 試合まで入る。
     翌日のダブルヘッダー待ち（ありの設定）は、次の節が期間の中なら入る。組み合わせの決まった節（Q.cur）の予備日はもう使ったので、その次の節から数える。これからの雨は数えない（試行ごとに見える） */
  P._cmpShort = function (Z, N, my) {
    const S = N.S, Q = S.p5; if (!Q || typeof Q !== 'object') return 0; const y = num(S.y), ds = d => `${y}-${String(d.m).padStart(2, '0')}-${String(d.d).padStart(2, '0')}`;
    let rs = num(S.done); if (Q.cur && Q.cur.y === S.y && num(Q.cur.r) >= rs) rs = num(Q.cur.r) + 1;
    let d0 = null; try { d0 = rs < num(S.N) ? this._cmpRdMD(S, rs) : null; } catch (e) { d0 = null; } const inNext = !!(d0 && ds(d0) <= Z.until);
    const ppd = Array.isArray(Q.ppd) ? Q.ppd.filter(x => x && (x[0] === my || x[1] === my)).length : 0; let short = ppd && !inNext ? ppd : 0;
    const dres = Array.isArray(Q.dres) ? Q.dres.filter(x => x && x.y === S.y && (x.h === my || x.a === my)).length : 0;
    if (dres > 0) { let off = true; try { off = !!this.ev('dhOff')(N); } catch (e) { off = true; }
      if (!off) { if (!inNext) short += dres; }
      else { let f = null; try { f = this._cmpDhFree || (this._cmpDhFree = this.ev('dhFree')); } catch (e) { f = null; } let free = 0;
        if (f) for (let r = rs; r < num(S.N); r++) { let d = null; try { d = this._cmpRdMD(S, r); } catch (e) { d = null; } if (!d || ds(d) > Z.until) break; let fd = null; try { fd = f(S, r); } catch (e) { fd = null; } if (fd && ds(fd) <= Z.until) free++; }
        short += Math.max(0, dres - free); } }
    return short;
  };
""" + s[i1:]
rep("""{ const cap = this._cmpCap(Z, N, my), plan = Z.G - (Z.gi + 1); if (cap != null && cap < plan) GR.capS = plan - cap; }""",
    """{ const sh = this._cmpShort(Z, N, my); if (sh > 0) GR.capS = sh; }""")
rep("""if (SV(Z) >= 3 && OPT(Z, 'state') && Z.until && Z.G != null && Z.gi != null) {""", """if (SV(Z) >= 3 && OPT(Z, 'state') && Z.until) {""")
rep("""（_cmpCap）。""", """（_cmpShort）。""")
assert '_cmpCap' not in s
open(p, 'w', encoding='utf-8').write(s); print('ok', len(s))
