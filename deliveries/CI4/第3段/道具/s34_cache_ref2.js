// CI4 第3段.4 の参考の道具 ref2（ref の結果を見たあとで書いた。判定に使わない）：s34_cache_ref.js の写し。ref は道具の変数 C04 が 2004 の列をつかんだままだったので、GC のあとも型つき配列が残り、キャッシュの差がメモリに出なかった。ref2 は列を関数の中だけで持つ。
// CI4 第3段.4 の参考の道具（結果を見たあとで書いた。判定に使わない）：s34_cache.js の写しに、process.memoryUsage() の arrayBuffers・external（型つき配列の中身は heapUsed に入らない）を足した。
// もとの説明：S34-T4 キャッシュの大きさとメモリ。計画 deliveries/CI4/第3段/CI4_S3_4_PLAN.md §2。ゲームのコードは変えない。
// 2年分のセーブ（2005 年の途中。2004・2005 の記録がある）を開き、2004・2005 の列を作ってから、試験の中だけで年を 2006 にして kmDaily（ゲームの毎日の処理。zplog の包みで 2004 の記録を消す）を呼ぶ。
// そのあと PLOG_CACHE の鍵・2004 の列が持つバイト数・GC のあとのヒープ・2005 の列の中身（キャッシュあり／消して作りなおし）を書く。書いた時刻はファイルの保存の時刻を見ること。
// node --expose-gc s34_cache.js <headlessDir> <save.json> <out.json>
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const [hd, saveF, outF] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
const sha = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 16);
const gcHeap = () => { if (typeof global.gc === 'function') { global.gc(); global.gc(); } const m = process.memoryUsage(), f = x => +(x / 1048576).toFixed(1); return { heapUsed: f(m.heapUsed), arrayBuffers: f(m.arrayBuffers || 0), external: f(m.external), rss: f(m.rss) }; };
const colBytes = C => { if (!C) return 0; let b = 0; for (const grp of [C.P, C.A]) if (grp && typeof grp === 'object') for (const v of Object.values(grp)) if (v && ArrayBuffer.isView(v)) b += v.byteLength; return b; };
const yChars = Y => (Y && Array.isArray(Y.g)) ? Y.g.reduce((s, G) => s + (G.s || '').length + (typeof G.x === 'string' ? G.x.length : 0), 0) : 0;
(async () => {
  const o = { hd: path.basename(hd), save: path.basename(saveF) };
  const H = new DotHeadless({ seed: 21, quiet: true }); const r = await H.run({ command: 'loadSave', args: { path: saveF } }); if (!r || r.ok === false) throw new Error('loadSave ' + JSON.stringify(r && r.error));
  const N = H._N(), plogCols = H.ev('plogCols'), plogRow = H.ev('plogRow'), plogYears = H.ev('plogYears'), CACHE = H.ev('PLOG_CACHE'), kmDaily = H.ev('kmDaily');
  const rowsHash = C => C ? sha(JSON.stringify([...Array(C.np).keys()].map(i => plogRow(C, i)))) : null;
  o.y0 = N.S.y; o.yearsBefore = plogYears(N);
  o.before = (() => { const C04 = plogCols(N, 2004), C05 = plogCols(N, 2005); return { cacheKeys: [...CACHE.keys()], np04: C04 && C04.np, np05: C05 && C05.np, bytes04: colBytes(C04), yChars04: yChars(C04 && C04.Y), bytes05: colBytes(C05), rows05: rowsHash(C05) }; })();   // ref2：列を関数の中だけで持つ（道具が 2004 の列をつかんだままにしない）
  o.before.heapMB = gcHeap();
  N.S.y = 2006; kmDaily(H.G);   // 試験の中だけ：年を 2006 にして毎日の処理を1回
  o.after = (() => { const c04 = CACHE.get('2004'); return { yearsInSave: Object.keys(N.plog.y), cacheKeys: [...CACHE.keys()], cached04: !!c04, bytes04: colBytes(c04), yChars04: yChars(c04 && c04.Y) }; })();
  o.after.heapMB = gcHeap();
  const C05c = plogCols(N, 2005); o.after.rows05cached = rowsHash(C05c); o.after.cacheKeysAfterRead05 = [...CACHE.keys()];
  CACHE.clear(); o.after.rows05rebuilt = rowsHash(plogCols(N, 2005)); o.after.heapAfterClearMB = gcHeap();
  o.gc = typeof global.gc === 'function';
  fs.writeFileSync(outF, JSON.stringify(o, null, 1)); console.log('S34_CACHE_REF2', JSON.stringify(o).slice(0, 1500)); process.exit(0);
})().catch(e => { console.log('ERR', e && e.stack || e); fs.writeFileSync(outF, JSON.stringify({ err: String(e && e.stack || e) })); process.exit(1); });
