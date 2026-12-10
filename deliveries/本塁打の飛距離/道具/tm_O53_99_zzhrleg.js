// =============================================================================================
//  強打者の本塁打の飛距離（ユーザーの指示 2026-12-10）
//  ・カブレラ・バリー・ボンズ・ミッキー・マントル・サミー・ソーサ・マーク・マグワイア・アレックス・ロドリゲス：140〜180m
//  ・松井秀喜・プホルス・バース・ペタジーニ・ブランコ・秋山幸二・王貞治：130〜160m
//  ・当てはめるのは、レジェンドOB（MLB の枠をふくむ）のこの選手たちと、再現チームの同じ名前の選手だけ（ユーザーの指示 2026-12-10）。
//    OB は OB の番号（p.ob、例 mlb_bondsb2001）で決める。再現チームは選手の印（p.real と p.kkey「G2002|55|松井秀喜」）の名前で決める。
//    自分で作った選手・新人など（p.ob も p.kkey もない選手）は、名前が同じでも当てはめない。
//    再現チームの名前は空白・「・」・頭文字の「A.」などをそろえて比べる。「ロドリゲス」だけの名前は別人なので当てはめない
//  ・飛距離は記録・画面のための値で、試合の結果は変わらない（O34・O35 と同じく打者・投手・場面から作る数を使う。ゲームの乱数は使わない）
//  ・物理エンジン（physics-v1）の本塁打も同じ範囲にする（ユーザーの指示 2026-12-10。包みは名前の順で物理より後の tm_O53_99_zzzzzzzhrlp.js）
//  ・ラッキーゾーン（100〜112m）・「空調で入った」は、この飛距離ではありえないので、スタンド・空調の助けなしにする
// =============================================================================================
const HRL_A = [140, 180], HRL_B = [130, 160];
const HRL_NAMES = new Map();
{
  const add = (rg, list) => list.forEach(s => HRL_NAMES.set(s, rg));
  add(HRL_A, ['カブレラ', 'Aカブレラ', 'アレックスカブレラ', 'ボンズ', 'Bボンズ', 'バリーボンズ', 'マントル', 'Mマントル', 'ミッキーマントル',
    'ソーサ', 'Sソーサ', 'サミーソーサ', 'マグワイア', 'マグワイヤ', 'Mマグワイア', 'Mマグワイヤ', 'マークマグワイア', 'マークマグワイヤ', 'Aロドリゲス', 'アレックスロドリゲス']);
  add(HRL_B, ['松井秀喜', 'プホルス', 'Aプホルス', 'アルバートプホルス', 'バース', 'Rバース', 'ランディバース', 'ペタジーニ', 'Rペタジーニ', 'ロベルトペタジーニ',
    'ブランコ', 'Tブランコ', 'トニブランコ', 'トニーブランコ', '秋山幸二', '王貞治']);
}
function hrlNorm(s) { return String(s || '').normalize('NFKC').replace(/[\s・.．･]/g, ''); }
/* レジェンドOB の番号（年をのぞいた部分） */
const HRL_OB = new Map([
  ['cabrera', HRL_A], ['mlb_cabrera', HRL_A], ['mlb_bondsb', HRL_A], ['mlb_mantlm', HRL_A], ['mlb_sosasa', HRL_A], ['mlb_mcgwim', HRL_A], ['mlb_rodria', HRL_A],
  ['matsuih', HRL_B], ['mlb_matsuih', HRL_B], ['mlb_pujola', HRL_B], ['bass', HRL_B], ['petagine', HRL_B], ['blanco', HRL_B], ['akiyama', HRL_B], ['oh', HRL_B]]);
function hrlRange(b) {
  if (!b) return null;
  if (b.ob) return HRL_OB.get(String(b.ob).replace(/\d{4}$/, '')) || null; /* レジェンドOB */
  if (b.real && b.kkey) return HRL_NAMES.get(hrlNorm(String(b.kkey).split('|').pop())) || null; /* 再現チームの選手 */
  return null; /* 自分で作った選手など：当てはめない */
}
/* 範囲の中の値：打者・場面から作る数（三角分布：真ん中が多く、両はしは少ない）。打球速度も飛距離から計算しなおす */
function hrlFix(h, b, k) {
  if (!h) return h; const rg = hrlRange(b); if (!rg) return h;
  const u = s => (hashStr(k + '|hrl|' + s) >>> 0) / 4294967296;
  const d = Math.round(rg[0] + (rg[1] - rg[0]) * (u('a') + u('b')) / 2);
  h.d = d; h.raw = d; h.ev = Math.round(clamp(138 + (d - 100) * 1.0 + (u('ev') - 0.5) * 8, 135, 225)); h.hrl = rg[0];
  if (h.v) { if (h.v.in === 'lz') h.v.in = 'st'; if (h.v.ac && h.v.ac.help) h.v.ac.help = 0; }
  if (h.fence != null && h.fence > d - 2) h.fence = d - 2;
  return h;
}
{
  if (typeof hrdMake === 'function') {
    const _m = hrdMake; hrdMake = function (r, b, p, key) { const had = !!(r && r.hrd); const h = _m.apply(this, arguments); try { if (!had && h && !h.fin && !h.phys) hrlFix(h, b, h.k || `${b && b.id}`); } catch (e) { console.error('[hrl] make', e); } return h; };
  }
  if (typeof hrdSide === 'function') {
    const _s = hrdSide; hrdSide = function (ctx, r, side, Bt, bid) {
      const was = !!(r && r.hrd && r.hrd.fin); const h = _s.apply(this, arguments);
      try {
        if (!was && h && h.fin && !h.phys) {
          const N = ctx && ctx.N, b = (N && N.L && N.L.players[bid]) || (bid === 'ME' && N && N.me ? N.me.p : null);
          if (hrlRange(b)) { hrlFix(h, b, h.k || `${bid}`);
            try { const rec = r.hrdRec; if (rec) { rec[22] = [h.d, h.ev, h.ang, h.side]; rec[23] = h.v; } } catch (e) { }
            try { const t = num(ctx.S && ctx.S.done); for (let i = HRD_Q.length - 1; i >= 0; i--) if (HRD_Q[i].id === bid && HRD_Q[i].t === t) { HRD_Q[i].d = h.d; break; } } catch (e) { } }
        }
      } catch (e) { console.error('[hrl] side', e); }
      return h;
    };
  }
  const api = { range: hrlRange, norm: hrlNorm, names: () => [...HRL_NAMES.keys()], ob: () => [...HRL_OB.keys()] };
  if (typeof window !== 'undefined') window.__hrl = api; else if (typeof globalThis !== 'undefined') globalThis.__hrl = api;
}
