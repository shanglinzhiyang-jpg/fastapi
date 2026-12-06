// ============================ P-1：配球の監査の集計のメモ（キャッシュ）。work/s1/CACHE_PRINCIPLES.md の C1〜C10 に従う ============================
// 試験 P-1（ブラウザ）で、欄を開いたまま画面を開きなおす描きなおしが 100 ms を超えた（全試合の欄 223 ms・保存中の試合の欄 121 ms）。
// 測った時間（ヘッドレス、2004 年の記録 270,057 球）：中央 ci4Center 69〜131 ms・12カウント ci4Count12 83〜90 ms・要求の達成（ci4Battery の一球の記録の部分）9〜86 ms・
//   理由の検査 ci4Audit 38〜53 ms・文面の反復 ci4Repeat 13〜16 ms。辞書 ci4DictStats 1〜2 ms・今季の発火 ci4DictFire 1〜6 ms は安いのでメモしない（C9）。
// 鍵（C1・C2：値を決める入力を全部、丸めずに）：
//   ci4Center(C, f, by)・ci4Count12(C, f)・ci4BatPlog(C, K)：値は C（plogCols が作る列の物）と f・by・K、定数（CI4_MIN・HRP_COUNTS・finalHigh などの純粋な関数）だけで決まる。
//     C は作ったあと P・A・id・tp・rk・g を書きかえない（plogPrep が足すのは別の欄）。記録がふえると plogCols は新しい C を作るので、C の物そのものを鍵にする（WeakMap）。
//     f は全部のキーを、値の型と文字で鍵にする（物の値があるときはメモしないで数える）。
//   ci4Audit(N, opt)・ci4Repeat(recent, opt)：値は S.ai1035.recent の中身・その中の投手の名前（N.L.players[id].n。理由の文面の差し込み）・FINAL_RULES（1035 の定数）・opt だけで決まる。
//     鍵＝recent の JSON の文字そのもの＋投手の名前の JSON＋opt（試合の途中で行が足されても、文字が変わるので古い値は使われない）。
// C3：消すのは時間だけ。上限 CI4_MEMO.max 件（全部の合計）を超えたら全部消す（いちばん単純な方式）。recent の鍵の値は、検査と反復でそれぞれ1組だけ持つ（新しい鍵が来たら入れかえる）。
// C4：返す値は凍結する（呼び出し元が書きかえられない）。ヘッドレスは ci4Clone の写しを返す。
// C5：乱数・時計を使わない。C6・C7：セーブに入れない（モジュールの変数）。C10：ci4MemoCtl({ off: true }) か window.__CI4_MEMO_OFF で正本（メモなし）。
const CI4_MEMO = { off: false, max: 256, n: 0, hit: 0, miss: 0, purge: 0, skip: 0, byC: new WeakMap(), rec: { audit: null, repeat: null } };
const ci4MemoOff = () => { if (CI4_MEMO.off) return true; try { return typeof window !== 'undefined' && !!window.__CI4_MEMO_OFF; } catch (e) { return false; } };
const ci4Freeze = o => { if (o && typeof o === 'object' && !Object.isFrozen(o)) { Object.freeze(o); for (const k of Object.keys(o)) ci4Freeze(o[k]); } return o; };
function ci4MemoPurge() { CI4_MEMO.byC = new WeakMap(); CI4_MEMO.rec = { audit: null, repeat: null }; CI4_MEMO.n = 0; CI4_MEMO.purge++; }
// 試験・測る用：{ off, max, purge, reset } を受けて、いまの数を返す（画面には出さない）
function ci4MemoCtl(o) { const a = o || {}; if ('off' in a) CI4_MEMO.off = !!a.off; if (a.max != null) { CI4_MEMO.max = Math.max(1, +a.max | 0); if (CI4_MEMO.n > CI4_MEMO.max) ci4MemoPurge(); } if (a.purge) ci4MemoPurge();
  if (a.reset) { CI4_MEMO.hit = CI4_MEMO.miss = CI4_MEMO.purge = CI4_MEMO.skip = 0; }
  return { off: CI4_MEMO.off, max: CI4_MEMO.max, n: CI4_MEMO.n, hit: CI4_MEMO.hit, miss: CI4_MEMO.miss, purge: CI4_MEMO.purge, skip: CI4_MEMO.skip, rec: Object.fromEntries(Object.entries(CI4_MEMO.rec).map(([k, r]) => [k, r ? { n: r.m.size, keyLen: r.key.length } : null])) }; }
// f の鍵：全部のキーを並べ、値の型と文字。物の値（文字・数・真偽・null 以外）があれば null（メモしない）
const ci4MemoKeyF = f => { if (f == null) return 'nil'; if (typeof f !== 'object') return null; const ks = Object.keys(f).sort(), out = [];
  for (const k of ks) { const v = f[k], t = v === null ? 'null' : typeof v; if (!(t === 'string' || t === 'number' || t === 'boolean' || t === 'null' || t === 'undefined')) return null; out.push(k + '\u0001' + t + '\u0001' + String(v)); } return out.join('\u0002'); };
const ci4MemoC = (C, key, calc) => {
  if (ci4MemoOff() || !C || typeof C !== 'object' || key == null) { CI4_MEMO.skip++; return calc(); }
  let m = CI4_MEMO.byC.get(C); if (m && m.has(key)) { CI4_MEMO.hit++; return m.get(key); }
  const v = ci4Freeze(calc()); CI4_MEMO.miss++;
  if (CI4_MEMO.n + 1 > CI4_MEMO.max) ci4MemoPurge();
  m = CI4_MEMO.byC.get(C); if (!m) { m = new Map(); CI4_MEMO.byC.set(C, m); } m.set(key, v); CI4_MEMO.n++; return v;
};
// recent の鍵：recent の JSON＋その中の投手の名前＋（呼び出しの種類と opt）
const ci4MemoRecKey = (N, recent) => { let pn = null; try { const ps = N && N.L && N.L.players, ids = new Set(); for (const g of (Array.isArray(recent) ? recent : [])) for (const x of (g && Array.isArray(g.rows) ? g.rows : [])) if (x && x.p != null) ids.add(x.p);
  pn = JSON.stringify([...ids].sort().map(id => [id, ps && ps[id] ? ps[id].n : undefined])); } catch (e) { pn = null; }
  let rj = null; try { rj = JSON.stringify(recent === undefined ? null : recent); } catch (e) { rj = null; } return rj == null || pn == null ? null : rj + '\u0003' + pn; };
const ci4MemoRec = (slot, key, sub, calc) => {
  if (ci4MemoOff() || key == null || sub == null) { CI4_MEMO.skip++; return calc(); }
  let r = CI4_MEMO.rec[slot]; if (r && r.key === key && r.m.has(sub)) { CI4_MEMO.hit++; return r.m.get(sub); }
  const v = ci4Freeze(calc()); CI4_MEMO.miss++;
  if (!r || r.key !== key) { if (r) CI4_MEMO.n -= r.m.size; r = CI4_MEMO.rec[slot] = { key, m: new Map() }; }
  if (CI4_MEMO.n + 1 > CI4_MEMO.max) { ci4MemoPurge(); r = CI4_MEMO.rec[slot] = { key, m: new Map() }; }
  r.m.set(sub, v); CI4_MEMO.n++; return v;
};
// 包み（元の関数＝正本を、メモの外れのときと off のときに呼ぶ）
{
  const _ce = ci4Center, _c12 = ci4Count12, _bp = ci4BatPlog, _au = ci4Audit, _rp = ci4Repeat;
  ci4Center = function (C, f, by) { const kf = ci4MemoKeyF(f); return ci4MemoC(C, kf == null ? null : 'center\u0004' + kf + '\u0004' + (typeof by) + ':' + String(by), () => _ce.call(this, C, f, by)); };
  ci4Count12 = function (C, f) { const kf = ci4MemoKeyF(f); return ci4MemoC(C, kf == null ? null : 'count12\u0004' + kf, () => _c12.call(this, C, f)); };
  ci4BatPlog = function (C, K) { return ci4MemoC(C, 'bat\u0004' + (typeof K) + ':' + String(K), () => _bp.call(this, C, K)); };
  // 理由の検査・文面の反復：S.ai1035.recent が同じ中身で、同じ opt なら同じ値
  ci4Audit = function (N, opt) { const S = N && N.S, book = S && S.ai1035, rec = book && Array.isArray(book.recent) ? book.recent : []; const ko = ci4MemoKeyF(opt);
    if (ci4MemoOff() || ko == null) { CI4_MEMO.skip++; return _au.call(this, N, opt); } return ci4MemoRec('audit', ci4MemoRecKey(N, rec), 'audit\u0004' + ko, () => _au.call(this, N, opt)); };
  ci4Repeat = function (recent, opt) { const ko = ci4MemoKeyF(opt);
    if (ci4MemoOff() || ko == null) { CI4_MEMO.skip++; return _rp.call(this, recent, opt); }
    let rj = null; try { rj = JSON.stringify(recent === undefined ? null : recent); } catch (e) { rj = null; }
    return ci4MemoRec('repeat', rj, 'repeat\u0004' + ko, () => _rp.call(this, recent, opt)); };
}
