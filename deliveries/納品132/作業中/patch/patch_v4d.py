# 納品132：危険度の blk（状態で出られない）の直し。patch_v4c.py の後に当てる。版 4 のときだけ動く（版 1〜3 の判断は変えない）。
# 不具合：設計（ASC設計書 §2）では blk は「数学的には残るが、けがで出られないなどで見こみ 0」。実装は「前の試合のあとの見こみ φ ≤ 1e-9」だけで決めていた。
#   けがの見こみ（版 3 の state）は見こみを 1e-6 より下げないので、けがのときには立たず、見本から見た確率がとても低いだけのときに立っていた。
#   defer はこれを「満たせない（impossible）」として外し、ECONOMY・laGate も満たせないと同じに扱った＝「見こみが低いだけで不可能にしない」（指示・設計 §2）に反する。
#   調整用（t1）の TS2_Z_BW2000_9802・9803 で、HIGH の打点の条件を 1 回で確定して落とした（G−defer は探し続けて満たした）。
# 直し：blk を状態だけで決める。確定した候補の点数（_cmpScore）で、
#   (a) 版 2 の「けがで確かに休む試合を引くと満たせない」で破ったとした条件、
#   (b) 版 3 の state で、期間の残りに出られる試合が 0 になり（けがで休む見こみ・期間の中でできなくなる試合）、見こみが下限（1e-6）まで下がった条件
#   を bk に残し、次の試合の危険度で blk にする。
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
reps = [
 ("    const CC = this._cmpCC, sums = [0, 0, 0, 0], loss = [0, 0, 0, 0], ph = new Array(CC.length), stat = new Array(CC.length); let vH = 0, vAny = 0;\n",
  "    const CC = this._cmpCC, sums = [0, 0, 0, 0], loss = [0, 0, 0, 0], ph = new Array(CC.length), stat = new Array(CC.length); let vH = 0, vAny = 0;\n"
  "    const bk = SV(C) >= 4 ? [] : null; /* 版 4：状態（けが・日程）で期間の残りに出られない条件（危険度の blk）。判断には使わない */\n"),
 ("if (mw > 0 && this._cmpCheck(c, st1, R - mw) === 'violated') s = 'violated'; }",
  "if (mw > 0 && this._cmpCheck(c, st1, R - mw) === 'violated') { s = 'violated'; if (bk) bk.push(i); } }"),
 ("if (R2 < R1) p = Math.min(p, Math.max(1e-6, this._cmpPhiR(c, MD.M[i], st1, i, R2))); }",
  "if (R2 < R1) p = Math.min(p, Math.max(1e-6, this._cmpPhiR(c, MD.M[i], st1, i, R2))); if (bk && R2 === 0 && p <= 1e-6) bk.push(i); }"),
 ("    return { adm: vH === 0, vH, vAny, sums, loss, ph, stat, oop };\n",
  "    return { adm: vH === 0, vH, vAny, sums, loss, ph, stat, oop, ...(bk && bk.length ? { bk } : {}) };\n"),
 ("    C.lastPhi = best.sc ? best.sc.ph : null; C.gi++; C.cur = null; this._cmpMD = null;\n",
  "    C.lastPhi = best.sc ? best.sc.ph : null; if (SV(C) >= 4) C.lastBk = best.sc && best.sc.bk ? best.sc.bk.slice() : null; C.gi++; C.cur = null; this._cmpMD = null;\n"),
 ("short = Brem < 2 * Grem, blk = phi != null && phi <= 1e-9;",
  "short = Brem < 2 * Grem, blk = !!(C.lastBk && C.lastBk.includes(i)); /* blk は状態だけで決める（見こみが低いだけでは立てない。patch_v4d） */"),
]
for a, b in reps:
    n = s.count(a)
    if n != 1: raise SystemExit(f'置きかえ元が {n} 個：{a[:90]}')
    s = s.replace(a, b)
open(p, 'w', encoding='utf-8').write(s); print('ok', len(reps))
