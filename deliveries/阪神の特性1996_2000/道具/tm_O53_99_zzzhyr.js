/* ==== 阪神の元祖貧打・虎の意地・お笑い球団を1996年・2000年の阪神にも — tm_O53_99_zzzhyr.js ==== */
// ・3つのチーム特性は、どれも hinpaEligible()（阪神が1987年か1995年なら真）で働くかを決めている。
//   その判定に1996年と2000年を足す（働き方・倍率・目標・設定のキーは1987年・1995年と同じ。設定のオン・オフもそのまま共通）。
// ・設定画面の説明の「1987年・1995年」を「1987年・1995年・1996年・2000年」に書きかえる（表示だけ）。
// ・元のモジュール（tm_O9_10_hinpa.js・tm_O10_30_tora.js）の中は変えない。乱数は使わない。
{
  const HYR_Y = [1987, 1995, 1996, 2000];
  if (typeof hinpaEligible === 'function' && typeof hinpaYear === 'function') {
    hinpaEligible = function () { return HYR_Y.includes(hinpaYear()); };
  }
  const HYR_T = ['チーム特性：阪神の元祖貧打', 'チーム特性：阪神の虎の意地', 'チーム特性：阪神のお笑い球団'];
  if (typeof npbStadiumMenu === 'function') { const _sm = npbStadiumMenu; npbStadiumMenu = async function (sc, g, N) {
    if (!sc || typeof sc.pick !== 'function') return _sm.apply(this, arguments);
    const own = Object.prototype.hasOwnProperty.call(sc, 'pick'), op = sc.pick;
    sc.pick = async function (title, items, o) {
      if (HYR_T.includes(title) && o && typeof o.note === 'string') o = Object.assign({}, o, { note: o.note.split('1987年・1995年').join('1987年・1995年・1996年・2000年') });
      return op.call(this, title, items, o);
    };
    try { return await _sm.apply(this, arguments); } finally { if (own) sc.pick = op; else delete sc.pick; }
  }; }
  if (typeof window !== 'undefined') window.__hyr = { years: HYR_Y };
}
