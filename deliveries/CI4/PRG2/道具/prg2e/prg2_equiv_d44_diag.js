// CI4 PRG2 PRG-2.3：equiv（prg2_equiv_d44.js）の (1) 記録の文 の不合格（recDiff strict 57・legacy 60 / 80）のあとで書いた「診断」の道具。判定は変えない（正式の判定は prg2_equiv_d44.js の FAIL のまま）。
//  ゲームのコードは変えない（読むだけ）。prg2_equiv_d44.js と同じ種・球団・モードで新しいシーズンを 1 試合ずつ進め、記録の文（mode record）の答えの JSON を欄ごとに比べて、
//   ・ちがう欄の名前（行・理由の番号を外した道すじ）ごとの数
//   ・ちがいが cand（候補の数）だけのとき、O57zh4e の数が対照より多いか（新4 の文面が候補に入ったぶん。多い＝e>e0、同じ・少ないは別に数える）
//   ・記録の文の中身（意味 ID・文面 ID・文・full・orig・ok・why）がちがう理由の数（0 であることを見る）
//   ・prg2GameText(record) のちがい
//  を書く。node prg2_equiv_d44_diag.js <headless172e> <headless172e0> <out.json> [--games 20] [--seed 601] [--team G] [--modes strict,legacy]
//  書いた時刻はファイルの保存の時刻を見ること。
const fs = require('fs'), path = require('path');
const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf('--' + k); return i > 1 ? a[i + 1] : d; };
const [hdA, hdB, out] = a, maxG = Number(opt('games', 20)), seed = Number(opt('seed', 601)), team = opt('team', 'G'), modes = String(opt('modes', 'strict,legacy')).split(',');
const run = async (H, command, args) => { const r = await H.run({ command, args: args || {} }); if (!r || r.ok === false) throw new Error(command + ' ' + JSON.stringify(r && (r.error || r.err))); return r; };
const strip = r => { const o = Object.assign({}, r); delete o.ok; delete o.ms; delete o.elapsedMs; delete o.requestId; return o; };
const CONTENT = ['meaningId', 'variantId', 'text', 'full', 'orig', 'ok', 'why', 'rule', 'phase', 'actor', 'excluded', 'near'];
function walk(x, y, p, acc) {
  if (x === null || y === null || typeof x !== 'object' || typeof y !== 'object') { if (JSON.stringify(x) !== JSON.stringify(y)) acc.push([p, x, y]); return; }
  for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) walk(x[k], y[k], p + '.' + k, acc);
}
(async () => {
  const t0 = Date.now(), res = { tool: 'prg2_equiv_d44_diag', ver: 1, note: '診断。正式の判定は prg2_equiv_d44.js（FAIL）のまま', hdE: path.basename(hdA), hdE0: path.basename(hdB), seed, team, games: maxG, modes: {}, ex: [] };
  for (const mode of modes) {
    const mk = hd => { const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js'); return new DotHeadless({ seed, quiet: true }); };
    const HA = mk(hdA), HB = mk(hdB);
    const m = { games: 0, recCalls: 0, recCallsDiff: 0, byPath: {}, candDiff: 0, candUp: 0, candSameOrDown: 0, contentDiff: 0, rowsLenDiff: 0, gameTextCalls: 0, gameTextDiff: 0, reasonsCompared: 0 };
    for (const H of [HA, HB]) { await run(H, 'newSeason', { team }); await run(H, 'setCi4Mode', { mode }); }
    const seen = new Set();
    for (let step = 0; step < 400 && m.games < maxG; step++) {
      const rA = await run(HA, 'advanceExactGames', { n: 1 }), rB = await run(HB, 'advanceExactGames', { n: 1 });
      if (!rA.gamesAdvanced && !rB.gamesAdvanced) break;
      const recA = (HA._N().S.ai1035 && HA._N().S.ai1035.recent) || [], recB = (HB._N().S.ai1035 && HB._N().S.ai1035.recent) || [];
      for (const g of recA.filter(g => g && !seen.has(g.key))) {
        seen.add(g.key); m.games++;
        const gB = recB.find(z => z && z.key === g.key); if (!gB) throw new Error('STOP 対照に試合が無い ' + g.key);
        for (const tier of ['short', 'standard', 'detail']) {
          HA.ev('PRG2_MEMO.clear()'); HB.ev('PRG2_MEMO.clear()');
          const RA = strip(await run(HA, 'getPitchReasons', { game: g.key, tier, mode: 'record', limit: 5000 })), RB = strip(await run(HB, 'getPitchReasons', { game: g.key, tier, mode: 'record', limit: 5000 }));
          m.recCalls++;
          const acc = []; walk(RA, RB, '', acc); if (acc.length) m.recCallsDiff++;
          for (const [p, x, y] of acc) {
            const k = p.replace(/\.\d+(?=\.|$)/g, '[]'); m.byPath[k] = (m.byPath[k] || 0) + 1;
            if (/\.reasons\[\]\.cand$/.test(k)) { m.candDiff++; if (typeof x === 'number' && typeof y === 'number' && x > y) m.candUp++; else m.candSameOrDown++; }
            if (res.ex.length < 12 && !/\.cand$/.test(k)) res.ex.push({ mode, tier, game: g.key, path: p, e: JSON.stringify(x).slice(0, 200), e0: JSON.stringify(y).slice(0, 200) });
          }
          // 中身の欄（文そのもの）を理由ごとに数える
          const ra = (RA.games && RA.games[0] && RA.games[0].rows) || [], rb = (RB.games && RB.games[0] && RB.games[0].rows) || [];
          if (ra.length !== rb.length) m.rowsLenDiff++;
          for (let i = 0; i < Math.min(ra.length, rb.length); i++) {
            const xa = ra[i].reasons || [], xb = rb[i].reasons || [];
            if (xa.length !== xb.length) { m.contentDiff++; continue; }
            for (let j = 0; j < xa.length; j++) { m.reasonsCompared++; if (CONTENT.some(c => JSON.stringify(xa[j][c]) !== JSON.stringify(xb[j][c]))) m.contentDiff++; }
          }
        }
        const fA = HA.ev('((g, md) => { PRG2_MEMO.clear(); return JSON.stringify(prg2GameText(g, md)); })'), fB = HB.ev('((g, md) => { PRG2_MEMO.clear(); return JSON.stringify(prg2GameText(g, md)); })');
        m.gameTextCalls++; if (fA(g, 'record') !== fB(gB, 'record')) m.gameTextDiff++;
      }
    }
    m.onlyCand = Object.keys(m.byPath).every(k => /\.reasons\[\]\.cand$/.test(k));
    res.modes[mode] = m;
  }
  res.sec = Math.round((Date.now() - t0) / 1000);
  fs.writeFileSync(out, JSON.stringify(res, null, 1));
  process.stdout.write('PRG2_EQUIV_D44_DIAG ' + JSON.stringify(Object.fromEntries(Object.entries(res.modes).map(([k, m]) => [k, { games: m.games, recCalls: m.recCalls, recCallsDiff: m.recCallsDiff, byPath: m.byPath, onlyCand: m.onlyCand, candUp: m.candUp, candSameOrDown: m.candSameOrDown, contentDiff: m.contentDiff, reasonsCompared: m.reasonsCompared, rowsLenDiff: m.rowsLenDiff, gameTextDiff: m.gameTextDiff + '/' + m.gameTextCalls }]))) + '\n');
  process.exit(0);
})().catch(e => { console.error(e && e.stack || e); process.exit(1); });
