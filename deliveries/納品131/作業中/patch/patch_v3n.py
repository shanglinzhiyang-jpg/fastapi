# 納品131 直し 12（最終評価 FS W_L2018_0531_9103・9104 で見つけたこと）：版 3 の選択肢 searchOptions.injWait（既定 false）。
# HARD・HIGH の条件の選手が、その試行で新しくけがをした（試合の前は inj 0、あとで inj > 0）とき、その条件がまだ満たされておらず、
# 期間の中にこのあとの試合があるなら、その試行は「モデルの前の ideal」「ほしい出来事が全部ある（wants）」ですぐには決めない（ほかの試行と点数で比べる）。
# injWait を書かないとき（単純・版 1・版 2・版 3 の既定）は、どの行も前と同じに動く（新しい値はどこにも書かない）。
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
reps = [
 # 1. 選択肢を読む（true のときだけ書く。書かないときの searchOptions は 178 と同じ）
 ("laVerify: SO.laVerify === true } : null;",
  "laVerify: SO.laVerify === true, ...(SO.injWait === true ? { injWait: true } : {}) } : null;"),
 # 2. 試合の前のけが（injWait のときだけ覚える）
 ("    return { ids: [...ids], bs, ps, st: (S.st[my] || [0, 0, 0, 0, 0]).slice(), myGames: this._myGames(N), day: this.G.state.day, logLen: S.log.length };\n  };",
  "    const inj0 = OPT(Z, 'injWait') ? {} : null; if (inj0) for (const c of this._cmpCC || []) if (c.player) { const p = N.L.players[c.player]; inj0[c.player] = p ? num(p.inj) : 0; } /* 直し 12：試合の前のけが（injWait のときだけ） */\n"
  "    return { ids: [...ids], bs, ps, st: (S.st[my] || [0, 0, 0, 0, 0]).slice(), myGames: this._myGames(N), day: this.G.state.day, logLen: S.log.length, ...(inj0 ? { inj0 } : {}) };\n  };"),
 # 3. 試行の記録：この試行で新しくけがをした条件の選手（injN）
 ("if (any) GR.injR = inj; }\n",
  "if (any) GR.injR = inj; }\n"
  "    /* 直し 12（injWait）：この試行で新しくけがをした条件の選手（試合の前は inj 0、あとで inj > 0） */\n"
  "    if (OPT(Z, 'injWait') && this._cmpCC && base.inj0) { const injN = {}; let any = false; for (const c of this._cmpCC) { if (!c.player || injN[c.player]) continue; const p = N.L.players[c.player], v = p ? num(p.inj) : 0; if (v > 0 && !(num(base.inj0[c.player]) > 0)) { injN[c.player] = 1; any = true; } } if (any) GR.injN = injN; }\n"),
 # 4. 止めて再開しても同じになるように、小さい形の記録にも残す
 ("...(GR.capS ? { capS: GR.capS } : {}), date: GR.date,",
  "...(GR.capS ? { capS: GR.capS } : {}), ...(GR.injN ? { injN: GR.injN } : {}), date: GR.date,"),
 # 5. すぐ決めない判定
 ("  /* 候補（1試合の特徴）を点数にする：段ごとの Σ log Φ（HARD から順にくらべる）・HARD を破った数 */\n",
  "  /* 直し 12（injWait）：HARD・HIGH の条件の選手が、この試行で新しくけがをし、その条件がまだ満たされず、期間の中にこのあとの試合がある → すぐには決めない */\n"
  "  P._cmpInjHold = function (C, GR) { if (!OPT(C, 'injWait') || !GR || !GR.injN) return false; const CC = this._cmpCC, gi = C.gi;\n"
  "    for (let i = 0; i < CC.length; i++) { const c = CC[i]; if (c.tier > 1 || !c.player || !GR.injN[c.player]) continue; if (c.kind === 'rank' || (c.kind === 'count' && c.lo === -INF) || (c.kind === 'streak' && c.avoid)) continue;\n"
  "      let later = false; for (let g = gi + 1; g < c.inW.length; g++) if (c.inW[g]) { later = true; break; } if (!later) continue; if (this._cmpCheck(c, C.st[i], c.restFrom[gi]) === 'met') continue; return true; }\n"
  "    return false; };\n"
  "  /* 候補（1試合の特徴）を点数にする：段ごとの Σ log Φ（HARD から順にくらべる）・HARD を破った数 */\n"),
 ("if (last && last.t === x.t && last.sc.adm && last.w && last.w.have === last.w.want) { cur.best = last; return 'ideal'; }",
  "if (last && last.t === x.t && last.sc.adm && last.w && last.w.have === last.w.want && !this._cmpInjHold(C, last.GR)) { cur.best = last; return 'ideal'; }"),
 ("if (cand.sc.adm && cand.w.have === cand.w.want && !(SV(C) >= 3 && x.GR && x.GR.capS > 0)) { cur.best = cand; cur.allWants = true; }",
  "if (cand.sc.adm && cand.w.have === cand.w.want && !(SV(C) >= 3 && x.GR && x.GR.capS > 0) && !this._cmpInjHold(C, x.GR)) { cur.best = cand; cur.allWants = true; }"),
]
for a, b in reps:
    n = s.count(a)
    if n != 1: print('NOT ONCE', n, a[:90]); sys.exit(1)
    s = s.replace(a, b)
open(p, 'w', encoding='utf-8').write(s); print('ok', len(reps))
