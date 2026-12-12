// 納品130b 6 回目（176h ＋ 見こみの低い上の段の条件をあきらめない。版 2 だけ）。使い方：node patch176j.js <headless-campaign.js>
//  直す不具合：止め方（EI ≤ λ）は Φ の積の絶対の増え方で見るので、上の段（HARD・HIGH）の見こみが小さい（例：B の HIGH 完封負け 10 の Φ 0.001〜0.1）と、
//  1 回の改善が λ より小さくなり、予算が残っていても探さずに確定し、その段を落とした（B：HIGH 1/2、予算 5,000 のうち 1,225 で終わり）。
//  直し：HARD・HIGH の条件で、一番よい候補の Φ が 0.5 より小さく、その候補がこの試合でほしい出来事を持たないときは、EI が小さくても確定せず、上限・予算まで探す（率・連続の条件の直しを、見こみの低い数の条件にも広げる）
const fs = require('fs'); const f = process.argv[2]; let s = fs.readFileSync(f, 'utf8');
const rep = (a, b) => { if (s.split(a).length !== 2) { process.stdout.write('NOMATCH ' + a.slice(0, 80) + '\n'); process.exit(1); } s = s.replace(a, () => b); };
rep(`if (ei.every((v, t) => v <= LAM[t])) { /* HARD・HIGH の率・連続の条件は、EI の計算（標本・分布）で見こみにくいので、一番よい候補がこの試合でほしい出来事を持つまでは、上限・予算まで探す */
        const CC = this._cmpCC, hm = ((b.w && b.w.miss) || []).filter(i => CC[i].tier <= 1 && (CC[i].kind === 'rate' || CC[i].kind === 'streak'));`,
`if (ei.every((v, t) => v <= LAM[t])) { /* HARD・HIGH の率・連続の条件は、EI の計算（標本・分布）で見こみにくいので、一番よい候補がこの試合でほしい出来事を持つまでは、上限・予算まで探す。
          HARD・HIGH のほかの条件も、その条件の見こみ（Φ）が 0.5 より小さい間は同じにする（Φ が小さいと 1 回の改善の絶対の量が λ より小さくなり、予算が残っていてもあきらめてしまうため） */
        const CC = this._cmpCC, ph = (b.sc && b.sc.ph) || [], hm = ((b.w && b.w.miss) || []).filter(i => CC[i].tier <= 1 && (CC[i].kind === 'rate' || CC[i].kind === 'streak' || (ph[i] != null && ph[i] < 0.5)));`);
rep(` *   版 2 の先の試合の見こみは、いまの試合が上限まで使ったあとに残る予算だけをあてにする。\n`,
` *   版 2 の先の試合の見こみは、いまの試合が上限まで使ったあとに残る予算だけをあてにする。
 *   版 2 は、HARD・HIGH の条件の見こみが 0.5 より小さい間は、その条件のほしい出来事を持つ候補が出るまで（上限まで）探す。\n`);
fs.writeFileSync(f, s); process.stdout.write('OK ' + s.length + '\n'); process.exit(0);
