# CI4 PRG2 PRG-2.2（計画 §10 D43）：equiv の「前」の zzci4r を作る。O57zh4d の zzci4r（後）から、既存の文面の文の当てはめを先にする形（C4 の (4) をもどし、D43 の差し込みの守り X.ts を外す）にした写しを書く。
#  python3 -I prg2_equiv_pre_d43.py <後の zzci4r.js> <前の zzci4r.js（書く）>
#  照らし PRG2_CLAIM・全部除かれる時の選び方は前も後も同じ（D43 の直しのうち、C4 と組み合わさる所だけを比べる）。前にだけ印の関数 prg2PreEagerD43 を置く（prg2_equiv.js --marker-pre）。
#  置きかえる所がちょうど 1 回ずつ無ければ止める。ゲームのコードは変えない（試験のための写し。納品しない）。書いた時刻はファイルの保存の時刻を見ること。
import sys
src, dst = sys.argv[1:3]
s = open(src, encoding='utf-8').read()
R = [
 ("    if (!X.newIds.has(id)) { let ks = X.ts.get(text); if (ks === undefined) { ks = [...String(text).matchAll(/\\{(\\w+)\\}/g)].map(m => m[1]); if (X.ts.size >= 4096) X.ts.clear(); X.ts.set(text, ks); } if (!ks.every(k => L[k] != null)) return;\n"
  "      if (cm && prg2ClaimBad(cm, F(), phase, () => prg2Fill(text, L))) { skipped++; PRG2_ST.claimSkip++; return; }\n"
  "      cands.push({ id, m: mid, t: null, src: text, L, k: prg2NK(id), h: prg2FnvAdd(h0, mid + '|' + id + '|' + PRG2_DICT) }); return; }\n",
  "    if (!X.newIds.has(id)) { const t = prg2Fill(text, L); if (t == null) return;\n"
  "      if (cm && prg2ClaimBad(cm, F(), phase, () => t)) { skipped++; PRG2_ST.claimSkip++; return; }\n"
  "      cands.push({ id, m: mid, t, k: prg2NK(id), h: prg2FnvAdd(h0, mid + '|' + id + '|' + PRG2_DICT) }); return; }\n"),
 ("function prg2ClaimMask(X, text) {", "function prg2PreEagerD43() { return 1; } function prg2ClaimMask(X, text) {"),
]
for a, b in R:
    n = s.count(a)
    if n != 1: sys.exit(f'STOP 置きかえる所が {n} 回：{a[:70]!r}')
    s = s.replace(a, b)
open(dst, 'w', encoding='utf-8').write(s)
print('PRE_D43 OK', dst)
