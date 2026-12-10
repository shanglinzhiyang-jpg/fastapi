/* ==== CPU球団の捕手の盗塁阻止の補正 — tm_O53_99_zzzcsr.js ==== */
// ・あなたが監督の球団「以外」の球団（CPUの球団）の、試合の盗塁阻止の値（チームの csA）を少し上げる。
//   弱い捕手ほど大きく上げる：上げ幅 = 6 + (64 - csA) × 0.5 を 3〜14 におさめる。
// ・sbBase（盗塁の企図の確率）・fdEv（守備の記録）・tmAfterGame を外から包む。エンジンの中は変えない。乱数は使わない。
// ・試合中は、リードの仕組みがチームの csA を捕手の値で上書きするので、判定の直前に足して、すぐもとにもどす。
// ・あなたの球団（tmMyTeam）には働かない。設定（球場・リーグ設定のいちばん下）でオン・オフ（初期設定はオン）。設定は npbCfg(N).csr。
{
  const CSR_K = { base: 6, ref: 64, k: 0.5, lo: 3, hi: 14 };
  const CSR_CNT = { apply: 0, skipMine: 0, sum: 0 };
  const csrOn = N => !!N && (isObj(npbCfg(N).csr) ? npbCfg(N).csr.on : 'on') !== 'off';
  const csrAdd = v => Math.max(CSR_K.lo, Math.min(CSR_K.hi, CSR_K.base + (CSR_K.ref - v) * CSR_K.k));
  // 盗塁（一塁→二塁、sbBase を通る判定）の直前だけ、守る側（CPUの球団）のチームの csA を上げる。
  // 企図の確率（sbBase の戻り値）は元の値のまま計算し、成功の判定（直後の式）だけが上げた値を読む。
  // 上げた値は、次の守備の記録（fdEv）・次の sbBase・試合のあと（tmAfterGame）でもとにもどす（ほかの処理が値を書きかえていたらそのまま）。
  let CSR_PEND = null;
  const csrRestore = () => { const p = CSR_PEND; CSR_PEND = null; if (p && p.T && p.T.csA === p.val) p.T.csA = p.raw; };
  const csrN = () => { try { return typeof window !== 'undefined' && window.__game && window.__game.state ? window.__game.state.npb : null; } catch (e) { return null; } };
  if (typeof sbBase === 'function') {
    const _sb = sbBase; sbBase = function (Bt, F) {
      csrRestore();
      const r = _sb.apply(this, arguments);
      try {
        const N = csrN(), T = F && F.T;
        if (T && N && csrOn(N)) {
          if (T.id === tmMyTeam(N)) CSR_CNT.skipMine++;
          else { const raw = num(T.csA, 50), a = csrAdd(raw); T.csA = raw + a; CSR_PEND = { T, raw, val: T.csA }; CSR_CNT.apply++; CSR_CNT.sum += a; }
        }
      } catch (e) { console.error('[csr]', e); }
      return r;
    };
  }
  if (typeof fdEv === 'function') { const _fe = fdEv; fdEv = function () { csrRestore(); return _fe.apply(this, arguments); }; }
  if (typeof tmAfterGame === 'function') { const _ag = tmAfterGame; tmAfterGame = function () { csrRestore(); return _ag.apply(this, arguments); }; }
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
  if (typeof window !== 'undefined') window.__csr = { cnt: CSR_CNT, pend: () => CSR_PEND, k: CSR_K, on: N => csrOn(N), set: (N, v) => { npbCfg(N).csr = { on: v ? 'on' : 'off' }; } };
}
