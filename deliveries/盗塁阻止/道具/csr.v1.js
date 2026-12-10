/* ==== CPU球団の捕手の盗塁阻止の補正 — tm_O53_99_zzzcsr.js ==== */
// ・あなたが監督の球団「以外」の球団（CPUの球団）の、試合の盗塁阻止の値（チームの csA）を少し上げる。
//   弱い捕手ほど大きく上げる：上げ幅 = 6 + (64 - csA) × 0.5 を 3〜14 におさめる。
// ・prepTeam（試合の前にチームを組む関数）を外から包み、できたチームの csA を足すだけ。エンジンの中は変えない。乱数は使わない。
// ・あなたの球団（tmMyTeam）には働かない。設定（球場・リーグ設定のいちばん下）でオン・オフ（初期設定はオン）。設定は npbCfg(N).csr。
{
  const CSR_K = { base: 6, ref: 64, k: 0.5, lo: 3, hi: 14 };
  const CSR_CNT = { apply: 0, skipMine: 0, sum: 0 };
  const csrOn = N => !!N && (isObj(npbCfg(N).csr) ? npbCfg(N).csr.on : 'on') !== 'off';
  const csrAdd = v => Math.max(CSR_K.lo, Math.min(CSR_K.hi, CSR_K.base + (CSR_K.ref - v) * CSR_K.k));
  if (typeof prepTeam === 'function') {
    const _pt = prepTeam; prepTeam = function (ctx, teamId) {
      const r = _pt.apply(this, arguments);
      try {
        const N = ctx && ctx.N;
        if (r && typeof r === 'object' && N && csrOn(N)) {
          if (teamId === tmMyTeam(N)) CSR_CNT.skipMine++;
          else { const v = num(r.csA, 50), a = csrAdd(v); r.csA = v + a; CSR_CNT.apply++; CSR_CNT.sum += a; }
        }
      } catch (e) { console.error('[csr]', e); }
      return r;
    };
  }
  const csrMenu = async (sc, N) => {
    for (;;) {
      const on = csrOn(N);
      const j = await sc.pick('CPU球団の盗塁阻止の補正', [{ label: '補正', right: on ? 'あり' : 'なし' }], { note: 'あなたの球団以外の捕手の盗塁阻止を少し強くする（弱い捕手ほど強く）。あなたの球団には働かない。初期設定は「あり」。' });
      if (j < 0 || j == null) return;
      const c = npbCfg(N); c.csr = { on: on ? 'off' : 'on' }; sc.say(`盗塁阻止の補正：${on ? 'なし' : 'あり'}`);
    }
  };
  if (typeof npbStadiumMenu === 'function') { const _sm = npbStadiumMenu; npbStadiumMenu = async function (sc, g, N) {
    if (!sc || typeof sc.pick !== 'function') return _sm.apply(this, arguments);
    const own = Object.prototype.hasOwnProperty.call(sc, 'pick'), op = sc.pick;
    sc.pick = async function (title, items, o) {
      if (title === '球場・リーグ設定' && Array.isArray(items)) {
        const it = items.concat([{ label: 'CPU球団の盗塁阻止の補正', right: csrOn(N) ? 'あり' : 'なし' }]), k = await op.call(this, title, it, o);
        if (k === it.length - 1) { try { await csrMenu(sc, N); } catch (e) { console.error('[csr] menu', e); } }
        return k;
      }
      return op.apply(this, arguments);
    };
    try { return await _sm.apply(this, arguments); } finally { if (own) sc.pick = op; else delete sc.pick; }
  }; }
  if (typeof window !== 'undefined') window.__csr = { cnt: CSR_CNT, k: CSR_K, on: N => csrOn(N), set: (N, v) => { npbCfg(N).csr = { on: v ? 'on' : 'off' }; } };
}
