# 納品131 直し 8：率の条件の EI を、出来事の分布（いまの試合の試行と過去の見本）からも計算する（版 3 のどの組み合わせにも入る）
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
def rep(old, new, cnt=1):
    global s
    n = s.count(old)
    assert n == cnt, (n, old[:80])
    s = s.replace(old, new)
rep("""    /* 版 3：いまの試合の試行の 1 つ抜きの見積もり。""", """    /* 版 3（直し 8）：率の条件（打率・防御率など）も、出来事の分布から計算する。分布は、いまの試合の試行（1 回 1）と、過去の見本（合計の重さ κ）をまぜたもの。
       選手の条件は、過去の見本はその選手が出た試行だけを使い、いまの試合で出た割合をかけ、出ない分は「変わらない」とする。いまの試合のどの試行にも出ていなければ数えない。
       1 つ抜きの見積もりだけだと、上の 2 つが同じ値のときに 0 になり、まだ出ていない良い出来事（例：4 打数 3 安打）を数えないため */
    if (SV(C) >= 3) for (let i = 0; i < CC.length; i++) { const c = CC[i], m = MD && MD.M[i]; if (c.kind !== 'rate' || !c.inW[gi] || !m) continue;
      const pl = !!(c.player && c.type !== 'usage'), pni = pn[i]; if (pl && pni && !(pni[0] > 0)) continue;
      const t = c.tier, st = C.st[i], R = c.restAfter[gi], base = b.sc.ph[i]; if (base == null) continue; let oth = 1; for (let j = 0; j < CC.length; j++) if (j !== i && CC[j].tier === t) oth *= b.sc.ph[j];
      const curV = [], pastV = []; for (const r of C.pool) { if (r.f[i] == null) continue; if (r.g === gi) curV.push(r.f[i]); else if (r.g < gi && (!pl || (r.pt && r.pt[i] === 1))) pastV.push(r.f[i]); }
      if (!curV.length) continue; const kap = pastV.length ? Math.min(pastV.length, kapOf(m.rho || 0, m.wsum || pastV.length)) : 0, fr = pl && pni ? pni[0] / Math.max(1, pni[0] + pni[1]) : 1;
      const cnt = new Map(), add = (f, w) => { if (!(w > 0)) return; const k = f.join(','); const e = cnt.get(k); if (e) e.w += w; else cnt.set(k, { f, w }); };
      for (const f of curV) add(f, 1); for (const f of pastV) add(f, kap * fr / pastV.length); if (pl && kap > 0 && fr < 1) add(new Array(c.parts.length * 2).fill(0), kap * (1 - fr));
      const tw = curV.length + kap; let e = 0;
      for (const { f, w } of cnt.values()) { const st1 = this._cmpStep(c, st, f, null), s2 = this._cmpCheck(c, st1, R); const ph = s2 === 'violated' ? 0 : s2 === 'met' ? 1 : this._cmpPhi(c, m, st1, i); if (ph > base) e += (w / tw) * (ph - base); }
      eiA[t] += e * oth; }
    /* 版 3：いまの試合の試行の 1 つ抜きの見積もり。""")
open(p, 'w', encoding='utf-8').write(s)
print('ok')
