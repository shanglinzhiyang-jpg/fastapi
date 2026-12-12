// 納品130b 7 回目（176j ＋ 条件の選手のけがで満たせなくなる候補を確定しない。版 2 だけ）。使い方：node patch176k.js <headless-campaign.js>
//  直す不具合：取り置きの種 15 の G Y（HARD：top の安打の連続 8）で、smart が 3 試合目に選んだ試行の中で top 打者がけが（日数 18）をした。
//  4 試合目からはどの試行にも出られず、PLAYER_ABSENT で止まった（HARD を落とした）。試行のあとの選手のけがを、候補の点数で見ていなかった。
//  直し：試行のあとに条件の選手がけがをしていれば、休むことが確かな試合の数（けがの日数 −1 を 8 で割った切り捨て。
//  けがの日数は自分の試合 1 つの間に 4 か 6 減る〔2 つのセーブの 120 試合で測った〕ので、少なめに見る）を、その条件の期間の残りの試合から引き、
//  それで満たせないなら、その候補ではその条件を「破った」とする（実現可能性の確かめ。見こみ Φ そのものは直さない）。
//  候補の保存（campaign.json）にも、けがの情報を残す（止めて再開しても同じ判断になるように）。
//  単純な探索（naive）には使わない（くらべる基準の naive は、版 1・版 2 で同じままにする）。
const fs = require('fs'); const f = process.argv[2]; let s = fs.readFileSync(f, 'utf8');
const rep = (a, b) => { if (s.split(a).length !== 2) { process.stdout.write('NOMATCH ' + a.slice(0, 80) + '\n'); process.exit(1); } s = s.replace(a, () => b); };
rep(`hrRows: (e.bx && e.bx.hr) || [], B, Pp, paBad: {} };`,
`hrRows: (e.bx && e.bx.hr) || [], B, Pp, paBad: {} };
    /* 版 2：条件の選手がこの試合のあとでけがをしているか。休むことが確かな試合の数＝（けがの日数 − 1）÷ 8 の切り捨て
       （けがの日数は自分の試合 1 つの間に 4 か 6 減る〔測った値〕。8 で割って少なめに見る）。0 なら残さない。単純な探索（naive）には使わない（naive は版 1 と同じ） */
    if (SV(Z) >= 2 && !(Z.spec && Z.spec.strategy === 'naive') && this._cmpCC) { const inj = {}; let any = false; for (const c of this._cmpCC) { if (!c.player || inj[c.player] != null) continue; const p = N.L.players[c.player], v = p ? num(p.inj) : 0, m = v > 0 ? Math.floor((v - 1) / 8) : 0; if (m > 0) { inj[c.player] = m; any = true; } } if (any) GR.injG = inj; }`);
rep(`if (inW && dMiss(c, gi, GR)) s = 'violated';`,
`if (inW && dMiss(c, gi, GR)) s = 'violated';
      /* 版 2：この試行で条件の選手がけがをした：休むことが確かな試合（その条件の期間の中のもの）を残りの試合から引くと満たせないなら、破ったとする */
      if (s === 'pending' && GR && GR.injG && c.player && GR.injG[c.player] && R > 0) { let mw = 0; for (let g = gi + 1; g <= Math.min(c.inW.length - 1, gi + GR.injG[c.player]); g++) if (c.inW[g]) mw++; if (mw > 0 && this._cmpCheck(c, st1, R - mw) === 'violated') s = 'violated'; }`);
rep(`GR: c.GR ? { rank: c.GR.rank, std: c.GR.std } : null`,
`GR: c.GR ? { rank: c.GR.rank, std: c.GR.std, ...(c.GR.injG ? { injG: c.GR.injG } : {}) } : null`);
rep(` *   版 2 は、HARD・HIGH の条件の見こみが 0.5 より小さい間は、その条件のほしい出来事を持つ候補が出るまで（上限まで）探す。\n`,
` *   版 2 は、HARD・HIGH の条件の見こみが 0.5 より小さい間は、その条件のほしい出来事を持つ候補が出るまで（上限まで）探す。
 *   版 2 は、試行の中で条件の選手がけがをし、休むことが確かな試合を引くと満たせなくなる候補を、その条件を破ったものとして扱う。\n`);
fs.writeFileSync(f, s); process.stdout.write('OK ' + s.length + '\n'); process.exit(0);
