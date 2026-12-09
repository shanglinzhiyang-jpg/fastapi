// 追記 8 の下調べ（読むだけ）：表示した理由の文の「終わりの語」と、同じ球の 1035 の打席の計画（plan.intent）を照らす。
// 審査役の chk4.js の形を写した。node chkfin.js <headlessDir> <out.json> [試合の数] [種]
const fs = require('fs'), path = require('path');
const [hd, outF, ngS, seedS] = process.argv.slice(2); const NG = +ngS || 40, SEED = +seedS || 601, hr = () => Number(process.hrtime.bigint() / 1000000n), T0 = hr(), TMAX = 30 * 60 * 1000;
const run = async (H, command, args) => { const r = await H.run({ command, args: args || {} }); if (!r || r.ok === false) throw new Error(command + ' ' + JSON.stringify(r && (r.error || r.err))); return r; };
(async () => {
  const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
  const H = new DotHeadless({ seed: SEED, quiet: true });
  await run(H, 'newSeason', { team: 'G' }); await run(H, 'setCi4Mode', { mode: 'strict' });
  H.ev(`globalThis.__RF = { games: 0, rows: 0, shown: 0, fin: {}, setup: {}, finAll: {}, setupAll: {}, ex: {}, plan: {} }; 'ok'`);
  const seen = new Set(); let tries = 0;
  while (seen.size < NG && tries < NG * 3 && hr() - T0 < TMAX) { tries++;
    await run(H, 'advanceExactGames', { n: 1 });
    const rec = H._N().S.ai1035.recent; if (!rec || !rec.length) continue;
    const g = rec[rec.length - 1]; if (!g || seen.has(g.key)) continue; seen.add(g.key);
    H.w.__GF = JSON.parse(JSON.stringify(g));
    H.ev(`(() => { const G = window.__GF, A = globalThis.__RF, M = prg2Game({ key: G.key + '#rf', rows: G.rows }, 'select'); A.games++;
      const FIN = /打ち取|決めにいく|決めに行|決めにかか|仕留め|勝負を決め|決着をつけ|決め球|とどめ|勝負球/, SET = /布石|見せ球|見せておく|伏線|遠回り|次の球への|次への準備|撒き餌/;
      const inc = (o, k) => { o[k] = (o[k] || 0) + 1; };
      for (const x of G.rows) { if (!x) continue; A.rows++; const it = x.plan ? (x.plan.intent || '-') : 'none', bf = Array.isArray(x.before) ? x.before.join('-') : '?';
        inc(A.plan, it + '|' + bf);
        const R = M.res.get(String(x.id)); if (!R) continue;
        for (const y of R.out) { if (!y || y.hidden) continue; A.shown++; const t = String(y.text || ''), v = y.variantId || '(記録)';
          if (FIN.test(t)) { inc(A.finAll, v + '|' + it); if (it === '布石') { inc(A.fin, v); if (!A.ex[v]) A.ex[v] = { text: t, before: bf, plan: it + '/' + (x.plan && x.plan.phase), code: y.code || y.ruleId || null }; } }
          if (SET.test(t)) { inc(A.setupAll, v + '|' + it); if (it === '決着') inc(A.setup, v); } } }
      return 'ok'; })()`);
  }
  const out = H.ev('JSON.parse(JSON.stringify(globalThis.__RF))'); out.seenGames = seen.size; out.tries = tries; out.ms = hr() - T0; out.seed = SEED;
  fs.writeFileSync(outF, JSON.stringify(out, null, 1));
  const sum = o => Object.values(o).reduce((a, b) => a + b, 0);
  console.log('CHKFIN', JSON.stringify({ games: out.games, rows: out.rows, shown: out.shown, finVsSetup: sum(out.fin), finVariants: Object.keys(out.fin).length, setupVsFinish: sum(out.setup), setupVariants: Object.keys(out.setup).length, ms: out.ms }));
  process.exit(0);
})().catch(e => { console.error('ERR', e && e.stack || e); process.exit(1); });
