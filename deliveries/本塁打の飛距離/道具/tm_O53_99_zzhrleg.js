// =============================================================================================
//  強打者の本塁打の飛距離（ユーザーの指示 2026-12-10）
//  ・カブレラ・バリー・ボンズ・ミッキー・マントル・サミー・ソーサ・マーク・マグワイア・アレックス・ロドリゲス：140〜180m
//  ・松井秀喜・プホルス・バース・ペタジーニ・ブランコ・秋山幸二・王貞治：130〜160m
//  ・OB・再現チーム・自分で作った選手など、同じ名前の選手すべて（名前の空白・「・」・頭文字の「A.」などはそろえて比べる）
//    「ロドリゲス」だけの名前は別人が多い（ボイ・ロドリゲスなど）ので、頭文字 A. か「アレックス」がつくときだけ
//  ・飛距離は記録・画面のための値で、試合の結果・乱数は変わらない（O34・O35 と同じく打者・投手・場面から作る数を使う）
//  ・物理エンジン（physics-v1）の本塁打は物理の軌道の値なので変えない（P7 の決まり：物理の値を公式の値として出す）
//  ・ラッキーゾーン（100〜112m）・「空調で入った」は、この飛距離ではありえないので、スタンド・空調の助けなしにする
// =============================================================================================
{
  const HRL_A = [140, 180], HRL_B = [130, 160];
  const HRL_NAMES = new Map();
  const add = (rg, list) => list.forEach(s => HRL_NAMES.set(s, rg));
  add(HRL_A, ['カブレラ', 'Aカブレラ', 'アレックスカブレラ', 'ボンズ', 'Bボンズ', 'バリーボンズ', 'マントル', 'Mマントル', 'ミッキーマントル',
    'ソーサ', 'Sソーサ', 'サミーソーサ', 'マグワイア', 'マグワイヤ', 'Mマグワイア', 'Mマグワイヤ', 'マークマグワイア', 'マークマグワイヤ', 'Aロドリゲス', 'アレックスロドリゲス']);
  add(HRL_B, ['松井秀喜', 'プホルス', 'Aプホルス', 'アルバートプホルス', 'バース', 'Rバース', 'ランディバース', 'ペタジーニ', 'Rペタジーニ', 'ロベルトペタジーニ',
    'ブランコ', 'Tブランコ', 'トニブランコ', 'トニーブランコ', '秋山幸二', '王貞治']);
  const norm = s => String(s || '').normalize('NFKC').replace(/[\s・.．･]/g, '');
  const range = b => { if (!b) return null; for (const s of [b.n, b.k, b.nm, b.name]) { const r = s && HRL_NAMES.get(norm(s)); if (r) return r; } return null; };
  /* 範囲の中の値：打者・場面から作る数（三角分布：真ん中が多く、両はしは少ない） */
  const pickD = (k, rg) => { const u = s => (hashStr(k + '|hrl|' + s) >>> 0) / 4294967296; return Math.round(rg[0] + (rg[1] - rg[0]) * (u('a') + u('b')) / 2); };
  const evOf = (k, d) => Math.round(clamp(138 + (d - 100) * 1.0 + ((hashStr(k + '|hrl|ev') >>> 0) / 4294967296 - 0.5) * 8, 135, 225));
  function hrlApply(h, b) {
    if (!h || h.phys) return h; const rg = range(b); if (!rg) return h;
    const k = h.k || `${b && b.id}`; const d = pickD(k, rg);
    h.d = d; h.raw = d; h.ev = evOf(k, d); h.hrl = rg[0];
    if (h.v) { if (h.v.in === 'lz') h.v.in = 'st'; if (h.v.ac && h.v.ac.help) h.v.ac.help = 0; }
    return h;
  }
  if (typeof hrdMake === 'function') {
    const _m = hrdMake; hrdMake = function (r, b, p, key) { const had = !!(r && r.hrd); const h = _m.apply(this, arguments); try { if (!had && h && !h.fin) hrlApply(h, b); } catch (e) { console.error('[hrl] make', e); } return h; };
  }
  if (typeof hrdSide === 'function') {
    const _s = hrdSide; hrdSide = function (ctx, r, side, Bt, bid) {
      const was = !!(r && r.hrd && r.hrd.fin); const h = _s.apply(this, arguments);
      try {
        if (!was && h && h.fin && !h.phys) {
          const N = ctx && ctx.N, b = (N && N.L && N.L.players[bid]) || (bid === 'ME' && N && N.me ? N.me.p : null);
          if (range(b)) { hrlApply(h, b); if (h.fence > h.d - 2) h.fence = Math.min(h.fence, h.d - 2);
            try { const rec = r.hrdRec; if (rec) { rec[22] = [h.d, h.ev, h.ang, h.side]; rec[23] = h.v; } } catch (e) { }
            try { const t = num(ctx.S && ctx.S.done); for (let i = HRD_Q.length - 1; i >= 0; i--) if (HRD_Q[i].id === bid && HRD_Q[i].t === t) { HRD_Q[i].d = h.d; break; } } catch (e) { } }
        }
      } catch (e) { console.error('[hrl] side', e); }
      return h;
    };
  }
  if (typeof window !== 'undefined') window.__hrl = { range, norm, names: () => [...HRL_NAMES.keys()] };
  else if (typeof globalThis !== 'undefined') globalThis.__hrl = { range, norm, names: () => [...HRL_NAMES.keys()] };
}
