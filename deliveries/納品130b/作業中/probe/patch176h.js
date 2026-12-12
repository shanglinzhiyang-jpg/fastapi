// 納品130b 5 回目（176g ＋ 先の試合の見こみを予算と合わせる。版 2 だけ）。使い方：node patch176h.js <headless-campaign.js> <a|c>
//  直す不具合：モデルは「この先の試合は 残りの予算 ÷ 残りの試合 回ずつ探せる」として先の試合の選ぶ力（kc）を見こむが、
//  いまの試合は割り当ての 3 倍（終わりのほうでは 残りの予算 −（残りの試合 − 1））まで使える。いまの試合で探しきると、
//  先の試合は 1 回しか試せないのに、HARD の Φ はたくさん探せるものとして計算され、HARD を落とす候補を選ぶことがあった。
//  a：上限はそのまま。モデルの見こみを「いまの試合が上限まで使ったあとに残る予算 ÷ 先の試合の数」にする（新しい値なし）
//  c：a ＋ 上限を「先の試合に 1 試合あたり ⌈割り当て ÷ 3⌉ 回を残す」ところまでにする（先の試合で必ず探せる回数を残す）
const fs = require('fs'); const f = process.argv[2], V = process.argv[3]; if (V !== 'a' && V !== 'c') { process.stdout.write('BAD variant\n'); process.exit(1); }
let s = fs.readFileSync(f, 'utf8');
const rep = (a, b) => { if (s.split(a).length !== 2) { process.stdout.write('NOMATCH ' + a.slice(0, 80) + '\n'); process.exit(1); } s = s.replace(a, () => b); };
// 上限の計算を 1 か所に（版 1 は今までと同じ式）
const capFn = V === 'a'
  ? `  /* 1 試合の上限（smart）：割り当て（残りの予算 ÷ 残りの試合）の 3 倍まで、ただし先の試合に 1 回ずつ残す。版 1・版 2 とも同じ */
  const capOf = (C, Brem, Grem) => { const k = Math.max(1, Math.floor(Brem / Math.max(1, Grem))); return Math.max(1, Math.min(C.spec.perGameMax, Math.max(k, Math.min(3 * k, Brem - (Grem - 1))))); };
`
  : `  /* 1 試合の上限（smart）：割り当て（残りの予算 ÷ 残りの試合）の 3 倍まで。版 1 は先の試合に 1 回ずつ残す。
     版 2 は先の試合に 1 試合あたり ⌈割り当て ÷ 3⌉ 回を残す（モデルが見こむ先の試合の探しを、いまの試合が使いきらないように） */
  const capOf = (C, Brem, Grem) => { const k = Math.max(1, Math.floor(Brem / Math.max(1, Grem))), r = SV(C) >= 2 ? Math.ceil(k / 3) : 1; return Math.max(1, Math.min(C.spec.perGameMax, Math.max(k, Math.min(3 * k, Brem - (Grem - 1) * r)))); };
`;
rep(`  P._cmpModel = function (C, gi, Brem) {
    const CC = this._cmpCC, pool = C.pool, M = [], Grem = C.G - gi;
    const kfut = Math.max(1, Brem / Math.max(1, Grem));`,
capFn + `  /* 先の試合の 1 試合あたりの試行（選ぶ力の見こみ）。版 1：残りの予算 ÷ 残りの試合。
     版 2：いまの試合が上限まで使ったあとに残る予算 ÷ 先の試合の数（先の試合で必ず使える回数だけを見こむ。HARD の Φ が、使えない探しをあてにしないように） */
  const kfutOf = (C, Brem, Grem) => SV(C) >= 2 ? (Grem > 1 ? Math.max(1, (Brem - capOf(C, Brem, Grem)) / (Grem - 1)) : 1) : Math.max(1, Brem / Math.max(1, Grem));
  P._cmpModel = function (C, gi, Brem) {
    const CC = this._cmpCC, pool = C.pool, M = [], Grem = C.G - gi;
    const kfut = kfutOf(C, Brem, Grem);`);
rep(`      else { C.cur.kBase = Math.max(1, Math.floor(Brem / Math.max(1, Grem))); C.cur.cap = Math.max(1, Math.min(C.spec.perGameMax, Math.max(C.cur.kBase, Math.min(3 * C.cur.kBase, Brem - (Grem - 1))))); }`,
`      else { C.cur.kBase = Math.max(1, Math.floor(Brem / Math.max(1, Grem))); C.cur.cap = capOf(C, Brem, Grem); }`);
rep(` *   版 2 の率の条件は、この試合のあとの通算が範囲に入る・近づく試行を「ほしい出来事を持つ」とし、HARD・HIGH の率・連続の条件は、それを持つ候補が出るまで（上限まで）探す。\n`,
` *   版 2 の率の条件は、この試合のあとの通算が範囲に入る・近づく試行を「ほしい出来事を持つ」とし、HARD・HIGH の率・連続の条件は、それを持つ候補が出るまで（上限まで）探す。
 *   版 2 の先の試合の見こみは、いまの試合が上限まで使ったあとに残る予算だけをあてにする` + (V === 'c' ? `（上限は先の試合に ⌈割り当て ÷ 3⌉ 回ずつ残す）` : ``) + `。\n`);
fs.writeFileSync(f, s); process.stdout.write('OK ' + V + ' ' + s.length + '\n'); process.exit(0);
