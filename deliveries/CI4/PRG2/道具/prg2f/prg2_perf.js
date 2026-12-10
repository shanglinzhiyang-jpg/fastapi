// PRG-2：prg0_perf.js の写し（prg0_perf.js は変えない）。mem に --warmAll 1 を足した（計画 §10 D30。照らしの控えを全部の文面について作ってから測る。toolVer 3）。書いた時刻はファイルの保存の時刻を見ること。
// CI4 PRG2 PRG-0：性能・メモリの道具（計画 deliveries/CI4/PRG2/CI4_PRG2_PLAN.md §6 P12、§10 D8 の P12）。ゲームのコードは変えない（読むだけ）。書いた時刻はファイルの保存の時刻を見ること。
// node prg0_perf.js <headlessDir> time <nocall|call> <out.json> [--seed 601] [--year 2004]
//   ・新しいシーズン（巨人）→ strict → 自分の試合を1試合ずつ（advanceExactGames 1）シーズンの終わりまで。実時間（hrtime）と CPU 時間。
//     call：新しく S.ai1035.recent に入った試合ごとに getPitchReasons（既定の表示の量・確かめつき）を呼ぶ（呼んだ時間も別に出す）。nocall：呼ばない（土台の版は nocall だけ）。
//     1回ごとに別のプロセス。列の台本（prg0_quiet.sh）が静かな時間に順を入れかえて3周回し、3回の中央値の比を出す。
// node prg0_perf.js <headlessDir> row <out.json> [--games 30] [--seed 601]
//   ・strict で自分の試合を進め、新しく入った試合（--games まで）の全部の行で、1行の文を作る時間（prg2RowOut。直前8行の窓は prg2Game と同じ作り方）を hrtime で測る。
//     p50・p95・p99・最大。あわせて1試合の確かめ（prg2AuditGame）の時間。
// node --expose-gc prg0_perf.js <headlessDir> mem <out.json> [--games 12] [--seed 601]
//   ・strict で自分の試合を進めながら毎試合 getPitchReasons を呼ぶ（メモが上限 8 試合まで埋まる）。gc → heapUsed(A) → メモを消し辞書の索引を捨てる → gc → heapUsed(B)
//     → 辞書の索引だけ作りなおす → gc → heapUsed(C)。辞書＝C−B、メモ＝A−C、合計＝A−B。メモの試合の数と、メモの結果を JSON にした大きさも出す。
//   版2（正式の試験の前の試しで直した。合格の線は計画 §6 のまま）：A を測る前にメモの JSON の文字を手放す。照らしの控え（rx）→ メモ → 索引の順に消して、それぞれの大きさを出す（合計＝A−B）。
const fs = require('fs'), path = require('path');
const a = process.argv.slice(2), hd = a[0], what = a[1], opt = (k, d) => { const i = a.indexOf('--' + k); return i > 1 ? a[i + 1] : d; };
const run = async (H, command, args) => { const r = await H.run({ command, args: args || {} }); if (!r || r.ok === false) throw new Error(command + ' ' + JSON.stringify(r && (r.error || r.err))); return r; };
const hr = () => Number(process.hrtime.bigint()) / 1e6, MB = x => Math.round(x / 1048576 * 1000) / 1000;
const q = xs => { const s = xs.slice().sort((p, r) => p - r); const at = f => s.length ? s[Math.min(s.length - 1, Math.floor(f * s.length))] : null; return { n: s.length, p50: at(0.5), p95: at(0.95), p99: at(0.99), max: s.length ? s[s.length - 1] : null, mean: s.length ? s.reduce((p, r) => p + r, 0) / s.length : null }; };
(async () => {
  const seed = Number(opt('seed', 601)), year = Number(opt('year', 2004));
  const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
  const H = new DotHeadless({ seed, quiet: true }), cfg = { team: 'G' }; if (year !== 2004) cfg.leagueYear = year;
  await run(H, 'newSeason', cfg); await run(H, 'setCi4Mode', { mode: 'strict' });
  const fresh = (seen) => { const rec = (H._N().S.ai1035 && H._N().S.ai1035.recent) || []; const o = rec.filter(g => g && !seen.has(g.key)); for (const g of o) seen.add(g.key); return o; };
  if (what === 'time') {
    const mode = a[2], outF = a[3]; if (!['nocall', 'call'].includes(mode)) throw new Error('nocall か call');
    const seen = new Set(); let steps = 0, games = 0, calls = 0, callMs = 0;
    const c0 = process.cpuUsage(), t0 = hr();
    for (let i = 0; i < 400; i++) { const r = await run(H, 'advanceExactGames', { n: 1 }); steps++; if (!r.gamesAdvanced) break; games += r.gamesAdvanced;
      if (mode === 'call') for (const g of fresh(seen)) { const k0 = hr(); await run(H, 'getPitchReasons', { game: g.key }); callMs += hr() - k0; calls++; } }
    const t1 = hr(), c1 = process.cpuUsage(c0);
    const out = { hd: path.basename(path.resolve(hd)), what, mode, seed, year, ms: Math.round(t1 - t0), cpuMs: Math.round((c1.user + c1.system) / 1000), steps, games, calls, callMs: Math.round(callMs), saveBytes: Buffer.byteLength(H.saveText()) };
    fs.writeFileSync(outF, JSON.stringify(out)); console.log('PRG0_PERF', JSON.stringify(out));
  } else if (what === 'row') {
    const outF = a[2], maxG = Number(opt('games', 30)); const f = H.ev('prg2RowOut'), au = H.ev('prg2AuditGame'), win = H.ev('PRG2_WIN');
    const seen = new Set(), rowMs = [], audMs = []; let games = 0, rows = 0, reasons = 0;
    for (let i = 0; i < 400 && games < maxG; i++) { const r = await run(H, 'advanceExactGames', { n: 1 }); if (!r.gamesAdvanced) break;
      for (const g of fresh(seen)) { if (games >= maxG) break; games++; const W = new Map();
        for (const x of g.rows) { if (!x) continue; const w = W.get(x.team) || []; const k0 = hr(); const out = f(x, w, 'select'); rowMs.push(hr() - k0); rows++; reasons += out.length;
          w.push(out.map(o => o.text)); if (w.length > win) w.shift(); W.set(x.team, w); }
        const k0 = hr(); au(g); audMs.push(hr() - k0); } }
    const out = { hd: path.basename(path.resolve(hd)), what, seed, games, rows, reasons, rowMs: q(rowMs), auditGameMs: q(audMs), note: '1行の文を作る時間（prg2RowOut。その行の全部の理由）。node から VM の関数を直接呼ぶ（命令の包みの時間はふくまない）' };
    fs.writeFileSync(outF, JSON.stringify(out)); console.log('PRG0_ROW', JSON.stringify(out));
  } else if (what === 'mem') {
    const outF = a[2], maxG = Number(opt('games', 12)); if (typeof global.gc !== 'function') throw new Error('--expose-gc が要る');
    const seen = new Set(); let games = 0;
    for (let i = 0; i < 400 && games < maxG; i++) { const r = await run(H, 'advanceExactGames', { n: 1 }); if (!r.gamesAdvanced) break; for (const g of fresh(seen)) { games++; await run(H, 'getPitchReasons', { game: g.key }); } }
    // PRG-2（計画 §10 D30・P15 の9）：--warmAll 1 で、照らしの控え（文面ごとの正規表現 rx）を全部の文面について作ってから測る（12 試合では埋まりきらないので、上限の値を測る）
    if (opt('warmAll', '0') === '1') H.ev('(() => { const X = prg2Index(); for (const T of X.tpl.values()) prg2Capture(T, ""); return X.rx.size; })()');
    const memo = H.ev('PRG2_MEMO.size'); let memoJson = Buffer.byteLength(H.ev('JSON.stringify([...PRG2_MEMO.values()].map(M => [M.key, [...M.res.values()]]))'), 'utf8');
    H.ev('0'); H.ev('0');   // 版2：直前の大きな答え（メモの JSON の文字）を持たないようにしてから測る（版1は A に約 3 MB 余計に入っていた）
    const rxN = H.ev('PRG2_IDX ? PRG2_IDX.rx.size : 0'), tplN = H.ev('PRG2_IDX ? PRG2_IDX.tpl.size : 0');
    const heap = () => { global.gc(); global.gc(); return process.memoryUsage().heapUsed; };
    const hA = heap(); H.ev('PRG2_IDX.rx = new Map(); 0'); const hR = heap(); H.ev('PRG2_MEMO.clear(); 0'); const hM = heap(); H.ev('PRG2_IDX = null; 0'); const hB = heap(); H.ev('prg2Index(); 0'); const hC = heap();
    const out = { toolVer: 3, warmAll: opt('warmAll', '0') === '1', hd: path.basename(path.resolve(hd)), what, seed, games, memoGames: memo, tpl: tplN, rxEntries: rxN, memoJsonMB: MB(memoJson),
      rxMB: MB(Math.max(0, hA - hR)), memoMB: MB(Math.max(0, hR - hM)), idxMB: MB(Math.max(0, hM - hB)), idxFreshMB: MB(Math.max(0, hC - hB)), totalMB: MB(Math.max(0, hA - hB)),
      heapA: MB(hA), heapR: MB(hR), heapM: MB(hM), heapB: MB(hB), heapC: MB(hC),
      note: '辞書とメモ（計画 §6 P12）＝照らしの控え（rx。文面ごとの正規表現。文面の数で上限）＋メモ（試合の数 8 で上限）＋辞書の索引。判定は totalMB と（memoJsonMB＋rxMB＋idxMB）の大きいほう' };
    memoJson = null;
    out.judgeMB = Math.max(out.totalMB, Math.round((out.memoJsonMB + out.rxMB + out.idxMB) * 1000) / 1000);
    fs.writeFileSync(outF, JSON.stringify(out)); console.log('PRG0_MEM', JSON.stringify(out));
  } else throw new Error('time・row・mem');
  process.exit(0);
})().catch(e => { fs.writeSync(2, 'ERR ' + (e && e.stack || e) + '\n'); process.exit(1); });   // D46 の追記 10（審査 6 回目の軽 8）：ヘッドレスの quiet が console.error を差しかえるので、止まった理由は fd 2 に書く（季節の道具と同じ）
