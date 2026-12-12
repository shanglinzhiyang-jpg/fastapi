# 納品131 版 3 の直し 5（開発用データ C：雨天中止の振替が期間の後になり、「毎試合」の HARD が満たせなくなった）
# 版 3（state）：試行のあとの状態から、期間の中でまだできる自分の試合の数（日程の残り＋翌日のダブルヘッダー＋予備日に入る振替待ち）を数え、
# 計画の残りより少ないなら、その差（capS）を、期間の終わりまでを窓に持つ条件の残りの試合から引いて見こみを出す（確かではないので破ったとはしない）。
# その試行は「ほしい出来事を全部持つのですぐ決める」にも入れない。版 1・2 は変えない
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
def rep(old, new, cnt=1):
    global s
    n = s.count(old)
    if n != cnt: print('count', n, '!=', cnt, 'for', old[:120]); sys.exit(1)
    s = s.replace(old, new)
rep("""inj[c.player] = this._cmpInjGames(N, my, Math.ceil(v / 2)); any = true; } if (any) GR.injR = inj; }""",
    """inj[c.player] = this._cmpInjGames(N, my, Math.ceil(v / 2)); any = true; } if (any) GR.injR = inj; }
    /* 版 3（state）：期間の中でまだできる試合の数が、計画の残りより少ない（雨天中止の振替が期間の後になる） */
    if (SV(Z) >= 3 && OPT(Z, 'state') && Z.until && Z.G != null && Z.gi != null) { const cap = this._cmpCap(Z, N, my), plan = Z.G - (Z.gi + 1); if (cap != null && cap < plan) GR.capS = plan - cap; }""")
rep("""  /* 版 3（state）：これから nr 節の中の自分の試合の数 */""",
    """  /* 版 3（state）：期間（until まで）の中でまだできる自分の試合の数＝日程の残りの節の試合＋翌日のダブルヘッダー（期間の中に節があれば）
     ＋振替待ち（ダブルヘッダーなしの設定では、期間の中の予備日〔dhFree〕の数まで。ありなら次の節）。これからの雨は数えない（試行ごとに見える） */
  P._cmpCap = function (Z, N, my) {
    const S = N.S; let sch; try { sch = this._cmpSchedule(N, my); } catch (e) { return null; }
    const inP = sch.games.filter(g => g.date <= Z.until).length; let cap = inP + (inP > 0 ? sch.postponed : 0);
    const Q = S.p5, dres = Q && Array.isArray(Q.dres) ? Q.dres.filter(x => x && x.y === S.y && (x.h === my || x.a === my)).length : 0;
    if (dres > 0) { let off = true; try { off = !!this.ev('dhOff')(N); } catch (e) { off = true; }
      if (!off) cap += inP > 0 ? dres : 0;
      else { let f = null; try { f = this._cmpDhFree || (this._cmpDhFree = this.ev('dhFree')); } catch (e) { f = null; } const y = num(S.y), ds = d => `${y}-${String(d.m).padStart(2, '0')}-${String(d.d).padStart(2, '0')}`; let free = 0;
        if (f) for (let r = num(S.done); r < num(S.N); r++) { let d = null; try { d = this._cmpRdMD(S, r); } catch (e) { d = null; } if (!d || ds(d) > Z.until) break; let fd = null; try { fd = f(S, r); } catch (e) { fd = null; } if (fd && ds(fd) <= Z.until) free++; }
        cap += Math.min(dres, free); } }
    return cap;
  };
  /* 版 3（state）：これから nr 節の中の自分の試合の数 */""")
rep("""      let p; if (SV(C) >= 3 && s === 'pending' && MD && GR && GR.injR && c.player && GR.injR[c.player] > 0 && R > 0) { let mw = 0; for (let g = gi + 1; g <= Math.min(c.inW.length - 1, gi + GR.injR[c.player]); g++) if (c.inW[g]) mw++; p = mw > 0 ? Math.max(1e-6, this._cmpPhiR(c, MD.M[i], st1, i, Math.max(0, R - mw))) : this._cmpPhi(c, MD.M[i], st1, i); } /* 版 3（state）：休む見こみの試合を引いた見こみ（確かではないので破ったとはしない） */""",
    """      const cs = SV(C) >= 3 && GR && GR.capS > 0 && R > 0 && c.inW[c.inW.length - 1] ? Math.min(R, GR.capS) : 0; /* 版 3（state）：期間の中でできなくなる試合（期間の終わりまでを窓に持つ条件） */
      let p; if (SV(C) >= 3 && s === 'pending' && MD && GR && ((GR.injR && c.player && GR.injR[c.player] > 0) || cs > 0) && R > 0) { let mw = 0; if (GR.injR && c.player && GR.injR[c.player] > 0) for (let g = gi + 1; g <= Math.min(c.inW.length - 1, gi + GR.injR[c.player]); g++) if (c.inW[g]) mw++; const R2 = Math.max(0, R - mw - cs); p = R2 < R ? Math.max(1e-6, this._cmpPhiR(c, MD.M[i], st1, i, R2)) : this._cmpPhi(c, MD.M[i], st1, i); } /* 版 3（state）：休む見こみの試合・期間の中でできなくなる試合を引いた見こみ（確かではないので破ったとはしない） */""")
rep("""...(GR.injR ? { injR: GR.injR } : {}), date: GR.date,""", """...(GR.injR ? { injR: GR.injR } : {}), ...(GR.capS ? { capS: GR.capS } : {}), date: GR.date,""")
rep("""if (cand.sc.adm && cand.w.have === cand.w.want) { cur.best = cand; cur.allWants = true; }""",
    """if (cand.sc.adm && cand.w.have === cand.w.want && !(SV(C) >= 3 && x.GR && x.GR.capS > 0)) { cur.best = cand; cur.allWants = true; }""")
rep("""    if (cands.some(x => x.GR && (x.GR.injG || x.GR.injR))) why.push('injury');""",
    """    if (cands.some(x => x.GR && (x.GR.injG || x.GR.injR))) why.push('injury');
    if (cands.some(x => x.GR && x.GR.capS)) why.push('schedule');""")
rep(""" *   範囲の率の条件は、選ばないときのずれを先の試合で直せる量まで直せるとする（一方の向きに全部かけない）。""",
    """ *   範囲の率の条件は、選ばないときのずれを先の試合で直せる量まで直せるとする（一方の向きに全部かけない）。
 *   state：期間の中でまだできる試合の数が計画より少なくなる試行（雨天中止の振替が期間の後）は、その分の試合を引いて見こみを出す（_cmpCap）。""")
open(p, 'w', encoding='utf-8').write(s); print('ok', len(s))
