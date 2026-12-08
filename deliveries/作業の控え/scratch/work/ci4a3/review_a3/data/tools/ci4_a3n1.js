// CI4 本体A-3 の前の確かめ：審査 A2-T14 の N1（紅白戦の試合の鍵が同じ年で全部同じになり、前の紅白戦の記録を「作りなおし」とみなして消す）を動かして確かめる。
// node ci4_a3n1.js <headlessDir> <out.json> [--seed 31]
// ゲームの N は H._N()（ヘッドレスでは CUR_N を使わない）。newSeason（2004 巨人）→ 1試合進める（N.S を作る）→ shadow → 紅白戦（oopKsRun）を3試合（巨人1・巨人2・阪神1）回し、要約と記録を読む。セーブは書かない。
const fs = require('fs'), path = require('path');
const a = process.argv.slice(2), hd = a[0], outF = a[1], opt = k => { const i = a.indexOf('--' + k); return i > 0 ? a[i + 1] : null; };
const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
const run = (H, command, args) => H.run({ command, args: args || {} });
(async () => {
  const H = new DotHeadless({ seed: +(opt('seed') || 31), quiet: true });
  const r = await run(H, 'newSeason', { team: 'G' }); if (r.ok === false) throw new Error('newSeason ' + JSON.stringify(r.error));
  const adv = await run(H, 'advanceGames', { n: 1 }); if (adv.ok === false) throw new Error('advanceGames ' + JSON.stringify(adv.error)); // N.S（その年の入れ物）を作るため
  const s = await run(H, 'setCi4Mode', { mode: 'shadow' }); if (!s.ok) throw new Error('setCi4Mode ' + JSON.stringify(s.error));
  H.ev(`(function(){ if (window.__N1W) return; const o = leadCommit; const W = window.__N1W = { per: [], cur: null };
    leadCommit = function (st) { const out = o.apply(this, arguments); try { const g = st && st.g; if (W.curG !== g) { W.curG = g; W.per.push({ gid: typeof TM_CUR !== 'undefined' && TM_CUR ? TM_CUR.gid : null, key: g && g.final ? g.final.key : null, n: 0 }); } W.per[W.per.length - 1].n++; } catch (e) { } return out; }; })()`);
  const steps = [];
  for (const [tid, no] of [['G', 1], ['G', 2], ['T', 1]]) {
    let res = null, err = null; try { H.w.__N1N = H._N(); res = H.ev(`JSON.stringify(oopKsRun(window.__N1N, ${JSON.stringify(tid)}, ${no}))`); } catch (e) { err = String(e); }
    const f = await run(H, 'getCi4Shadow', { limit: 1, offset: 0 });
    steps.push({ tid, no, res, err, total: f.total, summary: f.summary ? { games: f.summary.games, n: f.summary.n } : null, coverage: f.summary && f.summary.coverage ? { rebuilt: f.summary.coverage.rebuilt, rebuiltDrop: f.summary.coverage.rebuiltDrop, byKind: f.summary.coverage.byKind, evaluated: f.summary.coverage.evaluated } : null, per: JSON.parse(H.ev('JSON.stringify(window.__N1W.per)')) });
    console.log(JSON.stringify(steps[steps.length - 1]).slice(0, 600));
  }
  const last = steps[steps.length - 1], sumN = last.per.reduce((t, x) => t + x.n, 0);
  const out = { hd: path.basename(path.resolve(hd)), steps, games: last.per.length, pitches: sumN, live: last.total, rebuilt: last.coverage ? last.coverage.rebuilt : null, summaryGames: last.summary ? last.summary.games : null,
    // （版3：coverage は summary.coverage の中。版1 は summary.rebuilt、版2 は f.coverage を読んで、判定をまちがえた）
    reproduced: !!(last.coverage && last.coverage.rebuilt > 0 && last.total < sumN && last.summary && last.summary.games < last.per.length) };
  fs.writeFileSync(outF, JSON.stringify(out, null, 1)); console.log('N1', out.reproduced ? 'REPRODUCED' : 'NOT_REPRODUCED', 'games', out.games, 'pitches', sumN, 'live', last.total, 'rebuilt', out.rebuilt);
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
