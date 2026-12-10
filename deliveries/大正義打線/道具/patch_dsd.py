
# ---- チーム特性「大正義打線」：エンジンの口2つ（tm_O53_99_zzdsd.js が使う。モジュールがなければ何もしない） ----
_DSD_A1 = "      if (!r) r = paResult(b, p, F, bases, inn, { Bt, outs, bottom, bh: bl(bid).h, pbf: pl(F.pit).bf });"
_DSD_A2 = "    if (typeof toraBlock === 'function' && toraBlock(ctx, Bt, F, runner, pg)) { TORA_BLOCK.n++; return; }"
PATCHES = PATCHES + [
    ('大正義打線：打席の結果の口', _DSD_A1, _DSD_A1 + "\n      if (r && typeof dsdConv === 'function') { try { r = dsdConv(ctx, Bt, F, bases, inn, outs, bottom, r) || r; } catch (e) { console.error('[dsd] conv', e); } } // チーム特性：大正義打線（巨人の打席だけ）"),
    ('大正義打線：得点の口', _DSD_A2, _DSD_A2 + "\n    if (typeof dsdBlock === 'function' && dsdBlock(ctx, Bt, F, runner)) return; // チーム特性：大正義打線（その試合は13本のソロ本塁打のほかの得点を入れない。13点は自責点にしない）"),
]
