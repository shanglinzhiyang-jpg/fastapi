/* ==== 納品126：チーム特性「バースの再来」（1987年・1995年・2000年の阪神） — tm_O53_99_zzzbass.js ====
 * ・対象：阪神の年（hinpaYear）が 1987・1995・2000 のときだけ。設定「チーム特性：阪神のバースの再来」（あり＝初期設定／なし）。
 * ・阪神が獲得した外国人（シーズンを始めた時点でいなかった外国人：市場・CPUの補強・トレードなど）に印（p.bassR）を付ける。
 *   1) 日本への適応：適応力（p.adp）を1にする。外国人市場の「契約後の適応」（P2d の F.ad）も1のまま動かさない。
 *   2) 打者には特殊能力「バースの再来」（赤）を付け、阪神にいるあいだ、実績にかかわらず
 *      打率.280以下・本塁打30本未満に抑える（打席ごとの確率の倍率。阪神の打席の補正 hinpaAdj と同じ所で掛ける）。
 * ・阪神が監督の球団のとき：スカウトの推定（外国人の候補）は、毎回、全項目が真の値より10〜30高い（調査を重ねても縮まない）。
 *   年俸（代理人の希望）と CPU 球団の候補の順位は、サバを読む前の推定で決める（ほかの球団の動きを変えない）。
 * ・納品128：候補の所属リーグの推定成績（過去3年の MLB・AAA などの成績）も、サバを読む前の推定で作る（能力の推定だけがサバを読んだ値）。
 * ・乱数を引かない（揺れは選手と項目のハッシュ）。前からある関数は外から包むだけ。対象の年でなければ何もしない。
 */
{
  const BASS_Y = [1987, 1995, 2000];
  const BASS_TR = 'o5_bassR';
  const BASS_G = { avgGuard: 0.272, hrGuard: 27, hrStop: 29 }; // 打率：安打が出ると .272 をこえるなら安打を抑える／本塁打：27本から抑え、29本で止める
  const BASS_M = { base: { k: 1.25, bb: 0.9, hr: 0.55, h: 0.85 }, avg: { k: 3.0, bb: 1, hr: 0.0005, h: 0.02 }, hr27: { hr: 0.2 }, hr29: { hr: 0.0005 } };
  const BASS_CNT = { pa: 0, avgG: 0, hrG: 0, mark: 0, scout: 0, miss: 0 };
  let BASS_CUR = null;
  const yr = () => (typeof hinpaYear === 'function' ? hinpaYear() : 0);
  const bassEligible = () => BASS_Y.includes(yr());
  const bassCfg = N => { const c = npbCfg(N); c.bass = (c.bass && typeof c.bass === 'object') ? c.bass : {}; return c.bass; };
  const bassOn = N => !!N && bassEligible() && bassCfg(N).on !== 'off';
  const bassLabel = N => !bassEligible() ? `対象外（阪神${yr() || ''}年）` : bassOn(N) ? 'あり' : 'なし';
  const hh = s => hashStr(s) >>> 0;
  const bassD = (id, k) => 10 + hh(`bass|${id}|${k}`) % 21; // 10〜30
  // 特殊能力の表に足す（表示用。効果は下の打席の倍率）
  try { if (typeof TRAITS === 'object' && !TRAITS[BASS_TR]) TRAITS[BASS_TR] = { n: 'バースの再来', d: '「バースの再来」と期待されて入団した助っ人。日本の野球に適応できず（適応力1）、阪神では実績にかかわらず打率.280以下・30本塁打未満に終わる', g: 'B', c: TR_BAD_C, bad: 1, how: '1987・1995・2000年の阪神が獲得した外国人の打者' }; } catch (e) { }
  // ---- 印を付ける ----
  function bassApply(N, p, on) {
    if (!p.bassR) return;
    if (on) { if (p.bassR.adp0 == null) p.bassR.adp0 = num(p.adp, 50); p.adp = 1; p.tr = Array.isArray(p.tr) ? p.tr : []; if (p.pos !== 'P' && !p.tr.includes(BASS_TR)) p.tr.push(BASS_TR);
      try { const a = offFm(N).ad[p.id]; if (a) { a.v = 1; a.v0 = 1; } } catch (e) { } }
    else { if (p.bassR.adp0 != null) { p.adp = p.bassR.adp0; delete p.bassR.adp0; } if (Array.isArray(p.tr)) p.tr = p.tr.filter(k => k !== BASS_TR); }
  }
  function bassMark(N, p, how) {
    if (!p || p.bassR || !p.fr || p.team !== 'T' || p.id === 'ME') return false;
    p.bassR = { y: num(N.S && N.S.y), d: typeof tmNowDay === 'function' ? tmNowDay(N) : 0, how };
    BASS_CNT.mark++;
    if (bassOn(N)) { bassApply(N, p, true); try { if (p.pos !== 'P') newsPush(N.S, `【阪神】新外国人${shortName(p)}に「バースの再来」の声。ファンの期待がふくらむ`, 0); } catch (e) { } }
    return true;
  }
  function bassSweep(N) {
    if (!N || !N.S || !N.L || !N.L.teams || !N.L.teams.T || !bassEligible()) return 0;
    const C = bassCfg(N), T = N.L.teams.T, all = [...T.bat, ...T.pit, ...(T.fb || []), ...(T.fp || [])];
    if (!Array.isArray(C.base)) { C.base = all.filter(id => N.L.players[id] && N.L.players[id].fr); C.baseY = num(N.S.y); return 0; } // 始めた時点の外国人（獲得した選手ではない）
    let n = 0; for (const id of all) { const p = N.L.players[id]; if (p && p.fr && !p.bassR && !C.base.includes(id)) { if (bassMark(N, p, '獲得')) n++; } }
    if (bassOn(N)) { for (const id of all) { const p = N.L.players[id]; if (p && p.bassR && p.adp !== 1) bassApply(N, p, true); } }
    return n;
  }
  if (typeof kmDaily === 'function') { const _kd = kmDaily; kmDaily = function (g) { const r = _kd.apply(this, arguments); try { const N = (g && g.state && g.state.npb) || CUR_N; bassSweep(N); } catch (e) { console.error('[bass] sweep', e); } return r; }; }
  if (typeof kmFrSign === 'function') { const _fs = kmFrSign; kmFrSign = function (N, k) { const c = (N && N.mgr && N.mgr.frc || [])[k], id = c && c.id; const r = _fs.apply(this, arguments); try { if (!r && id && bassEligible()) { bassSweep(N); const p = N.L.players[id]; if (p) bassMark(N, p, '監督の補強'); } } catch (e) { console.error('[bass] sign', e); } return r; }; }
  // 契約後の適応（P2d）：印の付いた選手は1のまま
  if (typeof offFmAdaptDaily === 'function') { const _ad = offFmAdaptDaily; offFmAdaptDaily = function (N) { const r = _ad.apply(this, arguments); try { if (bassOn(N)) { const F = offFm(N); for (const [id, a] of Object.entries(F.ad)) { const p = N.L.players[id]; if (p && p.bassR && p.team === 'T') a.v = 1; } } } catch (e) { } return r; }; }
  // ---- 打席：打者をつかむ（buildMatchup が打者の弾道の型を最初に計算する）→ 阪神の打席の補正に重ねる ----
  if (typeof trtCalc === 'function') { const _tc = trtCalc; trtCalc = function (p) { BASS_CUR = p; return _tc.apply(this, arguments); }; }
  const mul = (A, M) => ({ k: num(A.k, 1) * num(M.k, 1), bb: num(A.bb, 1) * num(M.bb, 1), hr: num(A.hr, 1) * num(M.hr, 1), h: num(A.h, 1) * num(M.h, 1) });
  function bassAdj(ctx) {
    const p = BASS_CUR, N = ctx && ctx.N, S = ctx && ctx.S; if (!p || !p.bassR || p.team !== 'T' || !N || !S || !bassOn(N)) return null;
    BASS_CNT.pa++; let M = BASS_M.base;
    const cur = typeof TM_CUR !== 'undefined' ? TM_CUR : null, off = !(cur && cur.kind && cur.kind !== 'R'); // 公式戦の成績（打率・本塁打）で抑える
    if (off) { const a = S.bs && S.bs[p.id], ab = num(a && a[B.AB]), h = num(a && a[B.H]), hr = num(a && a[B.HR]);
      if ((h + 1) / (ab + 1) > BASS_G.avgGuard) { M = mul(M, BASS_M.avg); BASS_CNT.avgG++; }
      if (hr >= BASS_G.hrStop) { M = mul(M, BASS_M.hr29); BASS_CNT.hrG++; } else if (hr >= BASS_G.hrGuard) M = mul(M, BASS_M.hr27); }
    return M;
  }
  if (typeof hinpaAdj === 'function') { const _ha = hinpaAdj; hinpaAdj = function (ctx, bases) { const A = _ha.apply(this, arguments); let M = null; try { M = bassAdj(ctx); } catch (e) { } return M ? (A ? mul(A, M) : M) : A; }; }
  // ---- スカウトの推定：阪神が監督の球団なら、全項目＋10〜30（毎回） ----
  const bassScoutOn = () => { try { const N = CUR_N; return bassOn(N) && tmMyTeam(N) === 'T'; } catch (e) { return false; } };
  function bassInflate(c, s, tr) {
    for (const k of Object.keys(s.est)) { const t = tr[k]; if (t == null) continue; const d = bassD(c.id, k); s.est[k] = k === 'vel' ? Math.min(175, Math.round(num(t) + d)) : clamp(Math.round(num(t) + d), 15, 99); }
    s.adapt = clamp(Math.round(num(tr.adp, 50) + bassD(c.id, 'adp')), 5, 99); s.bass = 1;
  }
  function bassFix(c, y) { // 表示の幅（lo〜hi）はサバを読んだ値、年俸と CPU の順位はサバを読む前の推定
    const s = c.tmScout; if (!s || !s.bass || !s.raw) return;
    const S0 = {}; for (const k in s.raw.est) { S0[k] = c[k]; c[k] = s.raw.est[k]; } let rawO; try { rawO = ovrOf(c); } finally { for (const k in S0) c[k] = S0[k]; }
    const infO = tmWithEst(c, q => ovrOf(q)), sd = num(s.sd, 6) * (c.fm && OFF_FM && OFF_FM.stage[c.fm.stage] ? OFF_FM.stage[c.fm.stage][1] : 1);
    s.lo = Math.round(infO - Math.max(1, sd * 0.8)); s.hi = Math.round(infO + Math.max(1, sd * 0.8)); s.ovr = Math.round(rawO);
    if (!s.costFix) { s.costFix = 1; const dem = 0.9 + tmRng(`dem|${c.id}|${y}`)() * 0.3, cost = Math.round((3000 + Math.pow(Math.max(0, rawO - 50), 1.6) * 250) * dem / 500) * 500 * MAN; if (c.cost != null) c.cost = cost; if (c.fm) c.fm.ask = cost; }
    for (const k in s.est) c[k] = s.est[k];
  }
  if (typeof tmScout === 'function') { const _sc = tmScout; tmScout = function (p, y) { const r = _sc.apply(this, arguments); try { if (r && bassScoutOn()) { const tr = {}; for (const k of Object.keys(r.est)) tr[k] = p[k]; tr.adp = p.adp; r.raw = { est: { ...r.est }, adapt: r.adapt }; bassInflate(p, r, tr); BASS_CNT.scout++; } } catch (e) { console.error('[bass] scout', e); } return r; }; }
  // ---- 納品128：候補の「所属リーグの推定成績」（ovsCandHist：過去3年の MLB・AAA などの成績）は、サバを読む前の推定で作る ----
  //  元の処理は、画面に出す推定の能力（サバを読んだ値）から成績を作っていた。サバを読む前の推定（s.raw.est）をいっときだけ能力に入れて作り、もとに戻す。
  //  前の版で作った成績（サバを読んだ値から作った行）が候補に残っていれば、候補のうちに一度だけ作り直す（入団した選手の行は変えない）。
  const BASS_OVS_SRC = '入団前（推定）';
  function bassRawDo(c, fn) {
    const s = c && c.tmScout; if (!s || !s.bass || !s.raw || !s.raw.est) return fn();
    const S0 = {}; for (const k in s.raw.est) { S0[k] = c[k]; c[k] = s.raw.est[k]; }
    try { return fn(); } finally { for (const k in S0) c[k] = S0[k]; }
  }
  if (typeof ovsCandHist === 'function') { const _oh = ovsCandHist; ovsCandHist = function (N, c) {
    const s = c && c.tmScout, bass = !!(s && s.bass && s.raw && s.raw.est);
    if (!bass) return _oh.apply(this, arguments);
    try { if (c.ovsDone && !c.bassOvs && Array.isArray(c.ovs)) { c.ovs = c.ovs.filter(r => !(r && r.est && r.src === BASS_OVS_SRC)); delete c.ovsDone; BASS_CNT.ovsRe = num(BASS_CNT.ovsRe) + 1; } } catch (e) { console.error('[bass] ovs re', e); }
    const was = !!c.ovsDone, r = bassRawDo(c, () => _oh.apply(this, arguments));
    if (!was && c.ovsDone) { c.bassOvs = 1; BASS_CNT.ovs = num(BASS_CNT.ovs) + 1; }
    return r;
  }; }
  if (typeof kmFrCands === 'function') { const _fc = kmFrCands; kmFrCands = function (N) { const C = _fc.apply(this, arguments); try { if (Array.isArray(C)) { const y = num(N && N.S && N.S.y); for (const c of C) if (c && c.tmScout && c.tmScout.bass && !c.tmScout.costFix) bassFix(c, y); } } catch (e) { console.error('[bass] cands', e); } return C; }; }
  if (typeof offFmApplyScout === 'function') { const _as = offFmApplyScout; offFmApplyScout = function (N, c, stage) {
    const s = c && c.tmScout, raw = s && s.bass && s.raw ? s.raw : null, f0 = raw && c.fm && OFF_FM.stage[c.fm.stage] ? OFF_FM.stage[c.fm.stage][1] : 1;
    const r = _as.apply(this, arguments);
    try { if (raw && c.tmTrue) { const tr = c.tmTrue, f1 = OFF_FM.stage[stage] ? OFF_FM.stage[stage][1] : f0; // 調査を重ねると「サバを読む前の推定」は元の関数と同じ式で真の値に近づく。表示はいつも真の値＋10〜30
      for (const k of Object.keys(raw.est)) if (tr[k] != null) { const e = tr[k] + (raw.est[k] - tr[k]) * (f1 / f0); raw.est[k] = k === 'vel' ? Math.round(e) : clamp(Math.round(e), 15, 99); }
      bassInflate(c, s, tr); s.costFix = 1; bassFix(c, num(N.S.y)); } } catch (e) { console.error('[bass] applyScout', e); }
    return r; }; }
  // ---- 設定：球場・リーグ設定に1行 ----
  async function bassMenu(sc, N) {
    for (;;) {
      const on = bassOn(N);
      const j = await sc.pick('チーム特性：阪神のバースの再来', [{ label: 'あり（初期設定）', right: on ? '設定中' : '' }, { label: 'なし（ほかの球団と同じ）', right: !on && bassEligible() ? '設定中' : '' }],
        { note: `1987年・1995年・2000年の阪神だけに働く（いまの阪神は${yr()}年${bassEligible() ? '' : '・対象外'}）。\n・阪神が獲得した外国人は、日本への適応（適応力）が1になる。\n・獲得した外国人の打者は、実績にかかわらず打率.280以下・本塁打30本未満に終わる（特殊能力「バースの再来」）。\n・阪神が監督の球団のとき、外国人の候補のスカウトの推定は、毎回、全項目が10〜30高い（サバを読む）。\n・シーズンを始めた時点でいた外国人は対象外。` });
      if (j == null || j < 0) return;
      const was = on; bassCfg(N).on = j === 0 ? 'on' : 'off';
      if (bassOn(N) !== was) { try { for (const p of Object.values(N.L.players)) if (p && p.bassR && p.team === 'T') bassApply(N, p, bassOn(N)); } catch (e) { } }
      sc.say(`バースの再来：${j === 0 ? 'あり' : 'なし'}`); return;
    }
  }
  if (typeof npbStadiumMenu === 'function') { const _sm = npbStadiumMenu; npbStadiumMenu = async function (sc, g, N) {
    if (!sc || typeof sc.pick !== 'function') return _sm.apply(this, arguments);
    const own = Object.prototype.hasOwnProperty.call(sc, 'pick'), op = sc.pick;
    sc.pick = async function (title, items, o) {
      if (title === '球場・リーグ設定' && Array.isArray(items)) {
        const L = 'チーム特性：阪神のバースの再来', it = items.concat([{ label: L, right: bassLabel(N) }]), i0 = it.length - 1, k = await op.call(this, title, it, o);
        if (k === i0) { try { await bassMenu(sc, N); } catch (e) { console.error('[bass] menu', e); } }
        return k;
      }
      return op.apply(this, arguments);
    };
    try { return await _sm.apply(this, arguments); } finally { if (own) sc.pick = op; else delete sc.pick; }
  }; }
  const API = { years: BASS_Y, cnt: BASS_CNT, on: N => bassOn(N), eligible: bassEligible, sweep: bassSweep, mark: bassMark, set: (N, v) => { bassCfg(N).on = v ? 'on' : 'off'; }, d: bassD };
  if (typeof window !== 'undefined') window.__bass = API; else if (typeof globalThis !== 'undefined') globalThis.__bass = API;
}
