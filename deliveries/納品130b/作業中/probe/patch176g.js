// 納品130b 4 回目（headless176g＝176f ＋ 率の条件の直し。版 2 だけ）：
//  1) 率の条件の「この試合でほしい出来事」を、1 試合の率でなく、この試合のあとの通算で見る（範囲に入る・範囲に近づく。出ていなければ変わらないのでよい）
//  2) HARD・HIGH の率・連続の条件で、一番よい候補がほしい出来事を持たない間は、EI が小さくても確定しない（上限・予算までは探す）
const fs = require('fs'); const f = process.argv[2]; let s = fs.readFileSync(f, 'utf8');
const a0 = s.indexOf('  P._cmpWanted2 = function (C, gi, f, GR, pt) {'); const a1 = s.indexOf('\n  };', a0) + 5; if (a0 < 0 || a1 < 5) { process.stdout.write('NO _cmpWanted2\n'); process.exit(1); }
let body = s.slice(a0, a1); const rb = (a, b) => { if (body.split(a).length !== 2) { process.stdout.write('NOMATCH body ' + a.slice(0, 70) + '\n'); process.exit(1); } body = body.replace(a, () => b); };
rb(`let have = 0, want = 0;`, `let have = 0, want = 0; const miss = [];`);
rb(`want++; if (dMiss(c, gi, GR)) continue;`, `want++; if (dMiss(c, gi, GR)) { miss.push(i); continue; }`);
rb(`else if (c.kind === 'rate') { let n = 0, d = 0, v = 0; for (let j = 0; j < c.parts.length; j++) { n = num(f[i][2 * j]); d = num(f[i][2 * j + 1]); if (!(d > 0)) { v = NaN; break; } v += c.parts[j][2] * n / d; } ok = !Number.isFinite(v) || (v >= c.lo && v <= c.hi); }`,
`else if (c.kind === 'rate') { /* 版 2：この試合のあとの通算が範囲に入る、または範囲に近づけばよい。出ていなければ（分子も分母も 0）変わらないのでよい。まだ通算が無ければ範囲に入ること */
        const N = st.n.slice(), D = st.d.slice(); let any = false; for (let j = 0; j < c.parts.length; j++) { const n = num(f[i][2 * j]), d = num(f[i][2 * j + 1]); if (d > 0 || n > 0) any = true; N[j] += n; D[j] += d; }
        if (any) { const dist = v => (!Number.isFinite(v) ? INF : v < c.lo ? c.lo - v : v > c.hi ? v - c.hi : 0), v0 = rateVal(c, st.n, st.d), v1 = rateVal(c, N, D); ok = dist(v1) === 0 || (Number.isFinite(v0) && dist(v1) < dist(v0) - 1e-12); } }`);
rb(`if (ok) have++; }\n    return { have, want };`, `if (ok) have++; else miss.push(i); }\n    return { have, want, miss };`);
s = s.slice(0, a0) + body + s.slice(a1);
const rep = (a, b) => { if (s.split(a).length !== 2) { process.stdout.write('NOMATCH ' + a.slice(0, 70) + '\n'); process.exit(1); } s = s.replace(a, () => b); };
rep(`const ei = this._cmpEI(C, b); cur.ei = ei.map(v => +v.toPrecision(4)); if (ei.every((v, t) => v <= LAM[t])) return 'enough';`,
`const ei = this._cmpEI(C, b); cur.ei = ei.map(v => +v.toPrecision(4));
      if (ei.every((v, t) => v <= LAM[t])) { /* HARD・HIGH の率・連続の条件は、EI の計算（標本・分布）で見こみにくいので、一番よい候補がこの試合でほしい出来事を持つまでは、上限・予算まで探す */
        const CC = this._cmpCC, hm = ((b.w && b.w.miss) || []).filter(i => CC[i].tier <= 1 && (CC[i].kind === 'rate' || CC[i].kind === 'streak')); if (!hm.length || cur.t >= cur.cap || Brem <= 0) return 'enough'; }`);
// ファイルの頭の説明
rep(` *   1＝納品130a と同じ探索（searchVersion の無い古い campaign.json は 1 として再開する）。単純探索（naive）はどちらでも同じ。\n`,
` *   1＝納品130a と同じ探索（searchVersion の無い古い campaign.json は 1 として再開する）。単純探索（naive）はどちらでも同じ。
 *   版 2 の率の条件は、この試合のあとの通算が範囲に入る・近づく試行を「ほしい出来事を持つ」とし、HARD・HIGH の率・連続の条件は、それを持つ候補が出るまで（上限まで）探す。\n`);
fs.writeFileSync(f, s); process.stdout.write('OK ' + s.length + '\n'); process.exit(0);
