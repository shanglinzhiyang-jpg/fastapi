// 調べ：A2-T3 の 2011 年 shadow で rebuilt 3 になった試合（どの試合の鍵が重なったか）。2011 日本ハム 種 22（ci4_shB.js と同じ始め方）→ shadow → finishSeason。
// 試験の包みで、試合の入れ物ごとに gid・1035 の鍵・種類・球の数を数え、鍵が同じで入れ物がちがう試合の組を出す。node diag_2011.js <headlessDir> <out.json>
const fs = require('fs'), path = require('path'); const { DotHeadless } = require(path.resolve(process.argv[2]) + '/headless-api.js');
const run = (H, c, a) => H.run({ command: c, args: a || {} });
(async () => { const H = new DotHeadless({ seed: 22, quiet: true }); const ns = await run(H, 'newSeason', { team: 'F', leagueYear: 2011 }); if (ns.ok === false) throw new Error(JSON.stringify(ns.error));
  const s = await run(H, 'setCi4Mode', { mode: 'shadow' }); if (!s.ok) throw new Error('mode');
  H.ev(`(function(){ const o = leadCommit; const W = window.__DW = { list: [] }; leadCommit = function (st) { const out = o.apply(this, arguments); try { const g = st && st.g; if (g && W.curG !== g) { W.curG = g; const cur = typeof TM_CUR !== 'undefined' ? TM_CUR : null; W.list.push({ gid: cur && cur.gid ? String(cur.gid) : null, key: g.final ? String(g.final.key) : null, kind: (cur && cur.kind) || (st.ctx && st.ctx.kind) || '?', hasN: !!(st.ctx && st.ctx.N), md: st.ctx ? st.ctx.md : null, n: 0 }); } if (g) W.list[W.list.length - 1].n++; } catch (e) { } return out; }; })()`);
  const fs1 = await run(H, 'finishSeason'); const L = JSON.parse(H.ev('JSON.stringify(window.__DW.list)')); const f = await run(H, 'getCi4Shadow', { limit: 1 });
  const by = {}; for (const x of L.filter(x => x.hasN)) (by[x.key] = by[x.key] || []).push(x);
  const coll = Object.entries(by).filter(([k, v]) => v.length > 1).map(([k, v]) => ({ key: k, games: v }));
  const out = { hd: path.basename(path.resolve(process.argv[2])), finish: fs1.ok !== false, games: L.length, withN: L.filter(x => x.hasN).length, collisions: coll, coverage: f.summary && f.summary.coverage ? { rebuilt: f.summary.coverage.rebuilt, rebuiltDrop: f.summary.coverage.rebuiltDrop, byKind: f.summary.coverage.byKind } : null, n: f.summary && f.summary.n };
  fs.writeFileSync(process.argv[3], JSON.stringify(out, null, 1)); console.log('DIAG games', out.games, 'withN', out.withN, 'collisions', coll.length, JSON.stringify(coll).slice(0, 900), 'cov', JSON.stringify(out.coverage).slice(0, 300)); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
