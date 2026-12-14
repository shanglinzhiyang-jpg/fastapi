# 納品132：説明の記録だけの直し（判断は変えない）。patch_v4b.py の後に当てる。
# 版 4 の ledger の asc.la に、先読みをしなかった理由が無い試合があった（候補が 1 つ・HARD を破る候補・最後の試合・モデルの前・先読みを切った）。
# CMD-19（すべての確定した試合に、先読みをした／しない・理由がある）のため、その理由も書く。
# あわせて、前の試合の先読みを試行に使いまわした数（ru）を書く（残りの予算 b が台帳の試行・先読みの試合と合うかを確かめるため）。
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
reps = [
 ("    if (!ASC(C, 'laGate')) return this._cmpLaNeed(C);\n"
  "    const cur = C.cur, gi = C.gi, CC = this._cmpCC, O = C.spec.searchOptions, b = cur.best; if (!this._cmpMD || !b || !b.sc || !b.sc.adm) return null;\n"
  "    const Grem = C.G - gi; if (Grem < 2) return null;\n"
  "    const P01 = sc => sc.sums[0] + sc.sums[1], near = (cur.top || []).filter(x => x.sig !== b.sig && x.sc.adm && P01(x.sc) >= P01(b.sc) + Math.log(0.5)); if (!near.length) return null;\n",
  "    if (!ASC(C, 'laGate')) return this._cmpLaNeed(C);\n"
  "    const cur = C.cur, gi = C.gi, CC = this._cmpCC, O = C.spec.searchOptions, b = cur.best;\n"
  "    const q = k => { cur.laSkip = cur.laSkip ? cur.laSkip + ',' + k : k; if (C.asc) C.asc.laSkip[k + ':'] = (C.asc.laSkip[k + ':'] || 0) + 1; return null; }; /* 説明の記録だけ：先読みをしなかった理由 */\n"
  "    if (!this._cmpMD || !b || !b.sc) return q('noModel'); if (!b.sc.adm) return q('hardViolated');\n"
  "    const Grem = C.G - gi; if (Grem < 2) return q('last');\n"
  "    const P01 = sc => sc.sums[0] + sc.sums[1], near = (cur.top || []).filter(x => x.sig !== b.sig && x.sc.adm && P01(x.sc) >= P01(b.sc) + Math.log(0.5)); if (!near.length) return q('noNear');\n"),
 ("    const la = cur.la ? `run:${cur.la.why.join('+')}/${cur.la.games}/${cur.la.changed ? 1 : 0}${cur.la.stage ? '/s' + cur.la.stage : ''}` : cur.laSkip ? 'skip:' + cur.laSkip : null;\n",
  "    const la = cur.la ? `run:${cur.la.why.join('+')}/${cur.la.games}/${cur.la.changed ? 1 : 0}${cur.la.stage ? '/s' + cur.la.stage : ''}` : cur.laSkip ? 'skip:' + cur.laSkip : 'skip:' + (!OPT(C, 'lookahead') ? 'off' : !this._cmpMD ? 'noModel' : ASC(C, 'laGate') ? 'other' : 'v3rule');\n"),
 ("    if (!why.length) { for (const k of skip) note(k); return null; }\n",
  "    if (!why.length) { if (!skip.length) skip.push('noReason'); for (const k of skip) note(k); return null; } /* 説明の記録だけ：近い候補はあるが、先読みの理由（連続・けが・日程・起用）がどれも無い */\n"),
 ("        cur.t = t; C.used.laReused = (C.used.laReused || 0) + 1; this._cmpLastSeed = null; const pt = smp.pt;\n",
  "        cur.t = t; C.used.laReused = (C.used.laReused || 0) + 1; if (C.asc) cur.ru = (cur.ru || 0) + 1; this._cmpLastSeed = null; const pt = smp.pt; /* 版 4：説明の記録だけ（この試合で、前の試合の先読みを使いまわした試行の数） */\n"),
 ("    return { m: cur.mode, m0: cur.mode0, p, why: cur.mwhy, ...(sw.length ? { sw } : {}), ...(cur.mswOver ? { swOver: cur.mswOver } : {}), la, b: C.spec.maxTries - C.used.tries, cw: how + (cur.cwhy ? ':' + cur.cwhy : ''),",
  "    return { m: cur.mode, m0: cur.mode0, p, why: cur.mwhy, ...(sw.length ? { sw } : {}), ...(cur.mswOver ? { swOver: cur.mswOver } : {}), la, b: C.spec.maxTries - C.used.tries, ...(cur.ru ? { ru: cur.ru } : {}), cw: how + (cur.cwhy ? ':' + cur.cwhy : ''),"),
]
for a, b in reps:
    n = s.count(a)
    if n != 1: raise SystemExit(f'置きかえ元が {n} 個：{a[:90]}')
    s = s.replace(a, b)
open(p, 'w', encoding='utf-8').write(s); print('ok', len(reps))
