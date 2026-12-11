// I3 WBC の方式・I4(2021) 五輪・I5 プレミア12・I7 試合内容の記録・I13 乱数の分離・I14 大きさ
// node t_fmt.js <HD>   （2009年の巨人のリーグで、各年の方式の大会を run(kind, yy) で行う）
const path = require('path'); const [HD] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(HD, 'headless-api.js'));
const mk = () => { const h = new DotHeadless({ enginePath: path.resolve(HD, 'engine.js'), seed: 7 }); h.newSeason({ team: 'G', year: 2009, leagueYear: 2009 }); h.advanceExactGames(1); return h; };
const h = mk(), R = { I3: [], I4b: [], I5: [], I7: { games: 0, bad: [] }, I13: null, I14: [] };
const CASES = [['wbc', 2006], ['wbc', 2009], ['wbc', 2013], ['wbc', 2017], ['wbc', 2023], ['wbc', 2026], ['oly', 2021], ['p12', 2015], ['p12', 2019], ['p12', 2024]];
const PICK = `(function(e){ return { result: e.result, champ: e.champ, champTeam: e.champTeam, games: e.games, gd: e.gd, stages: e.stages, size: JSON.stringify(e).length, mgr: e.mgr, ro: e.ro }; })`;
for (const [k, y] of CASES) {
  const e = JSON.parse(h.ev(`JSON.stringify(${PICK}(window.__intl2.run('${k}', ${y}, 'f1').e))`));
  const out = { k, y, result: e.result, ng: e.games.length, size: e.size, ok: true, why: [] };
  const fail = w => { out.ok = false; out.why.push(w); };
  // 各ステージ：総当たりは全チーム「チーム数−1」試合、ダブルエリミネーションは6試合
  for (const s of e.stages) {
    if (s.type === 'rr') { const teams = s.st.map(r => r[0]), n = teams.length; const cnt = {}; for (const r of s.g) { cnt[r[0]] = (cnt[r[0]] || 0) + 1; cnt[r[1]] = (cnt[r[1]] || 0) + 1; }
      const exp = s.carry ? null : n - 1; for (const t of teams) { const c = cnt[t] || 0, wl = s.st.find(r => r[0] === t); if (exp != null && c !== exp) fail(`${s.lab} ${t} ${c}試合（${exp}のはず）`); if (!s.carry && wl[1] + wl[2] !== c) fail(`${s.lab} ${t} 勝敗${wl[1]}+${wl[2]}≠${c}`); }
      if (!s.carry && s.g.length !== n * (n - 1) / 2) fail(`${s.lab} 試合数 ${s.g.length}`); }
    if (s.type === 'de') { if (s.g.length !== 6) fail(`${s.lab} DE ${s.g.length}試合`); if (!s.ord || s.ord.length !== 4) fail(`${s.lab} DE 順位なし`); }
    if (s.type === 'ko' && s.g.length !== 1) fail(`${s.lab} KO ${s.g.length}`);
  }
  // 日本の結果の文字と試合の勝敗
  const G = e.games, last = G[G.length - 1] || {}, champ = e.champ;
  if (champ !== (e.champTeam === '日本')) fail('champ と champTeam が合わない');
  if (/^優勝$|金メダル/.test(e.result) && !(champ && last.win)) fail('優勝なのに最後の試合が負け'); // 道具の修正（1回目は「準優勝」も拾っていた）
  if (/準優勝|銀メダル/.test(e.result) && (last.win || !/決勝/.test(last.lab))) fail('準優勝の最後の試合');
  if (/銅メダル|3位$/.test(e.result) && !last.win) fail('3位なのに最後が負け');
  if (/^4位$/.test(e.result) && last.win) fail('4位なのに最後が勝ち');
  if (/敗退/.test(e.result) && last.win && !/予選|ラウンド/.test(e.result)) fail('敗退なのに最後が勝ち');
  if (champ && G.some(g => /決勝$/.test(g.lab) && !/準/.test(g.lab) && !g.win)) fail('優勝で決勝が負け');
  // 上位が次のラウンドへ（日本の試合のステージの順）：日本が出たステージで日本の順位が下位なのに次のステージに出ていたら不合格
  { const js = e.stages.filter(s => s.g.some(r => r[0] === '日本' || r[1] === '日本')); for (let i = 0; i + 1 < js.length; i++) { const s = js[i]; if (s.type === 'rr' && s.st) { const rk = s.st.findIndex(r => r[0] === '日本'); const adv = k === 'wbc' && y >= 2023 ? 2 : k === 'wbc' ? 2 : k === 'oly' && y <= 2008 ? 4 : k === 'p12' ? (y === 2019 ? 2 : y === 2024 ? 2 : 4) : 4; const nx = js[i + 1]; const bronze = nx && /3位決定戦|銅メダル/.test(nx.lab) && rk < 4; if (rk >= adv && !bronze && !(k === 'oly' && y >= 2021)) fail(`${s.lab}で${rk + 1}位なのに次へ`); } } } // 道具の修正（1回目は3位決定戦への進出を見ていなかった）
  // I7：日本の試合の記録
  e.gd.forEach((d, i) => { R.I7.games++; const g = G[i], tag = `${k}${y} ${g.lab}`;
    const sum = a => a.reduce((s, v) => s + (v === 'x' ? 0 : +v || 0), 0);
    if (sum(d.ls[0]) !== d.r[0] || sum(d.ls[1]) !== d.r[1]) R.I7.bad.push(`${tag} 回の合計≠得点 ${sum(d.ls[0])}/${d.r[0]} ${sum(d.ls[1])}/${d.r[1]}`);
    if (d.r[0] !== g.hs || d.r[1] !== g.as) R.I7.bad.push(`${tag} 得点が試合の結果と違う`);
    const jh = d.jb.reduce((s, r) => s + (+r[4] || 0), 0); if (jh !== d.h[0]) R.I7.bad.push(`${tag} 日本の安打 ${jh}≠${d.h[0]}`);
    const oh = d.ob.reduce((s, r) => s + (+r[4] || 0), 0), oph = d.jp.reduce((s, r) => s + (+r[2] || 0), 0); if (oh !== d.h[1] || oph !== d.h[1]) R.I7.bad.push(`${tag} 相手の安打 打者${oh}・日本の投手の被安打${oph}≠${d.h[1]}`);
    // 日本の投手のアウト＝相手の攻撃のアウト（相手の回数×3。サヨナラの最後の回は途中）
    const jo = d.jp.reduce((s, r) => s + (+r[1] || 0), 0), oppInn = d.ls[1].filter(v => v !== 'x').length;
    const walk = d.home === 0 && (d.ls[1].length === d.inn) && d.r[1] > d.r[0]; // 相手がホームでサヨナラ勝ち
    if (!walk && jo !== oppInn * 3) R.I7.bad.push(`${tag} 日本の投手のアウト ${jo}≠${oppInn * 3}`);
    if (walk && (jo > oppInn * 3 || jo < (oppInn - 1) * 3)) R.I7.bad.push(`${tag} サヨナラのアウト ${jo}`);
    const hrJ = d.jb.reduce((s, r) => s + (+r[7] || 0), 0), hrO = d.ob.reduce((s, r) => s + (+r[5] || 0), 0);
    if (d.hr.filter(r => r[0] === 0).length !== hrJ || d.hr.filter(r => r[0] === 1).length !== hrO) R.I7.bad.push(`${tag} 本塁打の一覧 ${d.hr.length} vs 打者 ${hrJ}+${hrO}`);
    if (!g.tb && (!d.w || !d.l)) R.I7.bad.push(`${tag} 勝ち投手・負け投手がない`);
    if (d.w && d.l && d.w[0] === d.l[0]) R.I7.bad.push(`${tag} 勝ちと負けが同じ側`);
    if (d.w && ((d.w[0] === 0) !== !!g.win)) R.I7.bad.push(`${tag} 勝ち投手の側が勝敗と違う`);
    // 出場した日本の選手は名簿の中だけ
    for (const r of d.jb) if (!(r[0] >= 0 && r[0] < e.ro.length)) R.I7.bad.push(`${tag} 名簿にない打者`);
    for (const r of d.jp) if (!(r[0] >= 0 && r[0] < e.ro.length)) R.I7.bad.push(`${tag} 名簿にない投手`);
  });
  out.stages = e.stages.map(s => `${s.lab}:${s.type}${s.st ? '(' + s.st.length + ')' : ''}:${s.g.length}`).join(' / ');
  (k === 'wbc' ? R.I3 : k === 'oly' ? R.I4b : R.I5).push(out);
  if (k === 'wbc') R.I14.push([y, e.size, e.games.length]);
}
// I13：大会の前と後でゲームの乱数の状態（window.__rng.getState）が同じ。大会を行った版と行わない版でも同じ
// （道具の修正：1回目は ev の中の Math.random を比べていたが、それはゲームの乱数ではない。続けて6試合の状態も比べていたが、大会の故障（元の機能）で変わるので参考）
{ const a = mk(), b = mk(), st = x => x.ev('JSON.stringify(window.__rng.getState())'); const per = {};
  for (const [k, y] of [['wbc', 2023], ['p12', 2019], ['oly', 2021], ['wbc', 2009], ['oly', 2008]]) { const s0 = st(a); a.ev(`window.__intl2.run('${k}', ${y}, 'rng'); 1`); per[k + y] = s0 === st(a); }
  const crypto = require('crypto'), hs = x => crypto.createHash('sha256').update(x.ev('JSON.stringify([window.__game.state.npb.S.st, window.__game.state.npb.S.bs, window.__game.state.npb.S.ps])')).digest('hex').slice(0, 12);
  const inj = x => x.ev('JSON.stringify(Object.values(window.__game.state.npb.L.players).filter(p => p.inj > 0).map(p => p.n).sort())');
  R.I13 = { per, sameVsNoEvent: st(a) === st(b), statsSameRightAfter: hs(a) === hs(b), injA: inj(a), injB: inj(b), errA: a.errors.length, errB: b.errors.length }; }
const pass = { I3: R.I3.every(o => o.ok), I4b: R.I4b.every(o => o.ok && /メダル|位/.test(o.result)), I5: R.I5.every(o => o.ok), I7: R.I7.bad.length === 0 && R.I7.games > 0, I13: Object.values(R.I13.per).every(Boolean) && R.I13.sameVsNoEvent, I14: R.I14.every(r => r[1] <= 15360) };
console.log(JSON.stringify({ pass, R, errors: h.errors.slice(0, 5) }, null, 1));
process.exit(0);
