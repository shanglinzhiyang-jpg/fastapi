// S1-A の測定：zoneHot のキャッシュの方式ごとに、件数・削除の回数・命中率・再計算の回数・時間・メモリ（S1_PLAN.md 3章・4章）
// node --expose-gc s1_meas.js <headlessDir> <workDir> <out.json> <policy> [seasons=1] [mode=legacy] [seed=41]
//   policy：P0（修正前の版のいまの方式。O57v のヘッドレスで使う）・P1（丸めない鍵＋全件削除）・P2（丸めない鍵＋LRU）・P3（丸めない鍵＋上限なし。比べるためだけ）
//   P0c / P1t など末尾に t をつけると、数える差しこみをしない（時間だけ）
const __ms = () => Number(process.hrtime.bigint() / 1000000n); // ヘッドレスの中では Date.now が止まった時計になるので、実際の時間は hrtime で測る
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const [hdir, wdir, outF, polA, seasA, modeA, seedA] = process.argv.slice(2), HD = path.resolve(hdir);
const POL = polA.replace(/t$/, ''), TIME_ONLY = /t$/.test(polA), SEAS = +(seasA || 1), MODE = modeA || 'legacy', SEED = +(seedA || 41);
fs.rmSync(wdir, { recursive: true, force: true }); fs.mkdirSync(wdir, { recursive: true });
const { AiDirect } = require(HD + '/ai-direct.js');
const h = o => crypto.createHash('sha256').update(typeof o === 'string' ? o : JSON.stringify(o)).digest('hex').slice(0, 16);
const save = path.join(wdir, 'cur.json');
const out = { policy: POL, timeOnly: TIME_ONLY, seasons: SEAS, mode: MODE, seed: SEED, steps: [] };
const put = () => fs.writeFileSync(outF, JSON.stringify(out, null, 1));
const heap = () => { if (global.gc) { global.gc(); global.gc(); } return process.memoryUsage().heapUsed; };
(async () => {
  const D = new AiDirect({ save, mode: 'continuous', resident: true, diag: () => {} });
  let r = await D.run('init', { save, team: 'G', seed: SEED }); if (!r.ok) throw new Error('init ' + JSON.stringify(r.error));
  if (MODE !== 'legacy') { r = await D.run('physics', { save, set: MODE }); if (!r.ok) throw new Error('physics ' + JSON.stringify(r.error)); }
  const H = () => D._cache && D._cache.H; if (!H()) throw new Error('no resident engine');
  const eng0 = H();
  if (POL === 'P0') { if (!TIME_ONLY) H().ev(`(function(){ const f = zoneHot, C = { calls: 0, hit: 0, miss: 0, purge: 0, evict: 0, peak: 0, size: 0 };
      zoneHot = function (id, b) { C.calls++; const key = id + '|' + Math.round(num(b.pow) / 10) + '|' + Math.round(num(b.con) / 10) + '|' + (b.bt || 'R');
        if (ZH_CACHE[key]) C.hit++; else { C.miss++; if (C.size > 3000) { C.purge++; C.size = 0; } C.size++; if (C.size > C.peak) C.peak = C.size; } return f(id, b); }; zoneHot.C = C; })()`); }
  else { const m = { P1: ['clear', 3000], P2: ['lru', 3000], P3: ['none', 3000] }[POL]; if (!m) throw new Error('policy?');
    H().ev(`zs1Clear(); ZS1.off = false; ZS1.mode = '${m[0]}'; ZS1.cap = ${m[1]}; zs1Reset();`); }
  const st = () => { try { if (POL === 'P0') { const C = TIME_ONLY ? null : H().ev('zoneHot.C'); return { ...(C || {}), size: Object.keys(H().ev('ZH_CACHE')).length }; } return H().ev('zs1Stats()'); } catch (e) { return { err: String(e) }; } };
  const t00 = __ms();
  for (let s = 0; s < SEAS; s++) {
    let n = 0, t0 = __ms(), days = 0; const d0 = H()._N().S && H()._N().S.day;
    do { r = await D.run('advance', { save, mode: 'continuous', until: 'season-end', report: 'none' }); n++; } while (r.ok && r.stopReason !== 'season-end' && n < 40);
    if (!r.ok) throw new Error('advance ' + JSON.stringify(r.error));
    const tSeason = __ms() - t0;
    const N = H()._N(); out.steps.push({ s, what: 'season', ms: tSeason, y: N.S.y, cmds: n, zs: st(), heap: heap() }); put();
    if (s < SEAS - 1 || SEAS > 1) { let k = 0; t0 = __ms(); let x; for (; k < 40; k++) { x = await D.run('offseason', { save, mode: 'continuous', _: ['advance'], until: 'opening' }); if (!x.ok || /opening/.test(String(x.stopReason || ''))) break; }
      out.steps.push({ s, what: 'offseason', ms: __ms() - t0, y: H()._N().S.y, cmds: k + 1, zs: st(), heap: heap() }); put(); }
  }
  out.totalMs = __ms() - t00; out.sameEngine = H() === eng0; out.stats = D.stats;
  // キャッシュのメモリ：GC のあとのヒープと、キャッシュを全部消して GC したあとのヒープの差
  const hA = heap(); if (POL === 'P0') H().ev('for (const q in ZH_CACHE) delete ZH_CACHE[q]'); else H().ev('zs1Clear()'); const hB = heap();
  out.cacheBytes = hA - hB; out.heapEnd = hA;
  const j = JSON.parse(fs.readFileSync(save, 'utf8')); out.final = { state: h(j.state), rng: j.meta && j.meta.rng, clock: j.meta && j.meta.clock, saveBytes: fs.statSync(save).size };
  put(); console.log(JSON.stringify(out)); process.exit(0);
})().catch(e => { console.error(e); out.err = String(e && e.stack || e); put(); process.exit(1); });
