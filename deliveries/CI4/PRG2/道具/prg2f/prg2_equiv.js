// CI4 PRG2 PRG-2（計画 §10 D30）：zzci4r の速さの直しの前と後で、出る文が同じかを比べる（ちがい 0 が決まり）。
// node prg2_equiv.js <headless（直しの後）> <headless（直しの前。prg2_equiv_mk.py で作った物）> <out.json> [--games 20] [--seed 601] [--team G] [--modes strict,legacy]
//  2つのヘッドレスで同じ種・同じ球団・同じモードの新しいシーズンを始め、1試合ずつ進める。試合ごとに、新しく記録に入った試合（S.ai1035.recent は直近3つだけなので、そのたびに）について
//   ・記録の行（g.rows）の JSON が2つで同じか（同じ記録を比べていることの確かめ。ちがえば比べられないので数える）
//   ・getPitchReasons（tier short・standard・detail × mode select・record、audit つき）の答えの JSON 全部（意味 ID・文面 ID・文・照らしの成否 ok・why・cand・数の欄 n・rowsAll など）
//   ・prg2GameText（select・record：[球の ID, [意味 ID, 文面 ID, 文, ok]]）
//  を比べる。最後に PRG2_ST（数え）も比べる（参考：作る回数の数えは直しで変わってよい物があれば info に書く）。ゲームのコードは変えない（読むだけ）。
//  書いた時刻はファイルの保存の時刻を見ること。
//  D42（PRG-2.2 の C4 の確かめの前）：--marker <関数名>（既定 prg2LazyRc）を足した。後のヘッドレスにだけある関数の名前で、前と後を取りちがえていないことを確かめる（C4 は prg2Clone）。
//  D43（O57zh4d の確かめの前）：--marker-pre <関数名> を足した。前のヘッドレスにだけある関数の名前（D43 の前の写しは prg2_equiv_pre_d43.py で作り、prg2PreEagerD43 を持つ）。
//    渡したときは、後で undefined・前で function を要る。--marker-pre だけを渡したときは --marker の確かめをしない（D43 の前の写しは prg2LazyRc も持つため）。両方渡せば両方を要る。
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf('--' + k); return i > 1 ? a[i + 1] : d; };
const [hdA, hdB, out] = a, maxG = Number(opt('games', 20)), seed = Number(opt('seed', 601)), team = opt('team', 'G'), modes = String(opt('modes', 'strict,legacy')).split(','), markerPre = opt('marker-pre', null), marker = opt('marker', markerPre != null ? null : 'prg2LazyRc');
const hh = s => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16);
const run = async (H, command, args) => { const r = await H.run({ command, args: args || {} }); if (!r || r.ok === false) throw new Error(command + ' ' + JSON.stringify(r && (r.error || r.err))); return r; };
const strip = r => { const o = Object.assign({}, r); delete o.ok; delete o.ms; delete o.elapsedMs; return o; };
(async () => {
  const t0 = Date.now(), res = { tool: 'prg2_equiv', ver: 1, hdPost: path.basename(hdA), hdPre: path.basename(hdB), seed, team, games: maxG, modes: {}, diff: 0, recDiff: 0, compared: 0, ex: [] };
  for (const mode of modes) {
    const mk = hd => { const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js'); return new DotHeadless({ seed, quiet: true }); };
    const HA = mk(hdA), HB = mk(hdB), m = { games: 0, rows: 0, reasons: 0, calls: 0, diff: 0, recDiff: 0, textHash: null };
    for (const H of [HA, HB]) { await run(H, 'newSeason', { team }); await run(H, 'setCi4Mode', { mode }); const g = await run(H, 'getCi4Mode', {}); if (g.mode !== mode) throw new Error('STOP モード ' + g.mode); }
    const vA = HA.ev('PRG2_V'), vB = HB.ev('PRG2_V'); m.v = [vA, vB];
    if (marker != null) { if (!/^[A-Za-z_$][\w$]*$/.test(marker)) throw new Error('STOP marker の名前'); const lazyA = HA.ev('typeof ' + marker), lazyB = HB.ev('typeof ' + marker); m.lazy = [lazyA, lazyB]; m.marker = marker; }
    if (markerPre != null) { if (!/^[A-Za-z_$][\w$]*$/.test(markerPre)) throw new Error('STOP marker-pre の名前'); m.pre = [HA.ev('typeof ' + markerPre), HB.ev('typeof ' + markerPre)]; m.markerPre = markerPre; }   // 後は function・前は undefined のはず
    const seen = new Set(), allText = crypto.createHash('sha256');
    for (let step = 0; step < 400 && m.games < maxG; step++) {
      const rA = await run(HA, 'advanceExactGames', { n: 1 }), rB = await run(HB, 'advanceExactGames', { n: 1 });
      if (!rA.gamesAdvanced && !rB.gamesAdvanced) break;
      const NA = HA._N(), NB = HB._N(), recA = (NA.S.ai1035 && NA.S.ai1035.recent) || [], recB = (NB.S.ai1035 && NB.S.ai1035.recent) || [];
      for (const g of recA.filter(g => g && !seen.has(g.key))) {
        seen.add(g.key); m.games++;
        const gB = recB.find(z => z && z.key === g.key);
        if (!gB || JSON.stringify(g.rows) !== JSON.stringify(gB.rows)) { m.recDiff++; if (res.ex.length < 20) res.ex.push({ mode, game: g.key, what: '記録の行がちがう（比べられない）' }); continue; }
        m.rows += g.rows.filter(Boolean).length;
        for (const md of ['select', 'record']) for (const tier of ['short', 'standard', 'detail']) {
          HA.ev('PRG2_MEMO.clear()'); HB.ev('PRG2_MEMO.clear()');
          const A = JSON.stringify(strip(await run(HA, 'getPitchReasons', { game: g.key, tier, mode: md, limit: 5000 }))), B = JSON.stringify(strip(await run(HB, 'getPitchReasons', { game: g.key, tier, mode: md, limit: 5000 })));
          m.calls++; allText.update(A);
          if (md === 'select' && tier === 'standard') { const P = JSON.parse(A); for (const G of P.games) for (const x of G.rows) m.reasons += x.reasons.length; }
          if (A !== B) { m.diff++; if (res.ex.length < 20) { let i = 0; while (i < A.length && A[i] === B[i]) i++; res.ex.push({ mode, game: g.key, md, tier, at: i, post: A.slice(Math.max(0, i - 120), i + 120), pre: B.slice(Math.max(0, i - 120), i + 120) }); } }
        }
        for (const md of ['select', 'record']) {
          // N はエンジンの中の名前で ev から見えないので、関数を受け取り、_N() の記録を渡す
          const fA = HA.ev('((g, md) => { PRG2_MEMO.clear(); return JSON.stringify(prg2GameText(g, md)); })'), fB = HB.ev('((g, md) => { PRG2_MEMO.clear(); return JSON.stringify(prg2GameText(g, md)); })');
          const A = fA(g, md), B = fB(gB, md); m.calls++; allText.update(A);
          if (A !== B) { m.diff++; if (res.ex.length < 20) res.ex.push({ mode, game: g.key, md, what: 'prg2GameText がちがう' }); }
        }
      }
    }
    m.textHash = allText.digest('hex').slice(0, 16);
    m.st = [HA.ev('JSON.stringify(PRG2_ST)'), HB.ev('JSON.stringify(PRG2_ST)')];
    res.modes[mode] = m; res.diff += m.diff; res.recDiff += m.recDiff; res.compared += m.calls;
  }
  res.sec = Math.round((Date.now() - t0) / 1000);
  res.pass = res.diff === 0 && res.recDiff === 0 && res.compared > 0 && Object.values(res.modes).every(m => m.games >= Math.min(maxG, 1) && (marker == null || (m.lazy && m.lazy[0] === 'function' && m.lazy[1] === 'undefined')) && (markerPre == null || (m.pre && m.pre[0] === 'undefined' && m.pre[1] === 'function')));
  fs.writeFileSync(out, JSON.stringify(res, null, 1));
  process.stdout.write('PRG2_EQUIV ' + (res.pass ? 'PASS' : 'FAIL') + ' ' + JSON.stringify({ diff: res.diff, recDiff: res.recDiff, compared: res.compared, modes: Object.fromEntries(Object.entries(res.modes).map(([k, m]) => [k, { games: m.games, rows: m.rows, reasons: m.reasons, lazy: m.lazy, pre: m.pre }])) }));
  process.exit(0);
})().catch(e => { process.stderr.write('ERR ' + (e && e.stack || e) + '\n'); process.exit(1); });   // quiet のヘッドレスは console.error を飲むので stderr に直に書く
