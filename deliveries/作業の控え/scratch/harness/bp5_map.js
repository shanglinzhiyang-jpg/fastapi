// BASEBALL PHYSICS 1.0 — P4 の試験：写像（tm_O53_99_zzzgmap.js の BPM）・本塁打の記録（tm_O53_99_zzzephys.js の bp4HrD）
// node bp5_map.js <headless> <outDir> [games]
// 仕様書 BP-113（写像の向き）・BP-114（極端な値）・BP-115（二重計上の禁止）・61章 P4。
// やり方：実際の試合の打球（shadow と physics-v1）の、ゲームの状態 st をそのまま使う（作りものの状態ではない）。
//   bp2Record を包んで、写像の関数に「入力を1つだけ変えた st の写し」を渡し、出力の差が旧方式の式どおりかを見る（写像は読むだけの関数）。
//   試験のための呼び出しで写像の集計（BPM_S）が変わらないように、呼ぶ前の集計を写して、あとで戻す。
// ・判定：PASS／FAIL／INFO（数を見るだけ）／N/A（その場面が試合で起きなかった。理由を書く）。
const path = require('path'), fs = require('fs');
const [hdir, outDir, ngArg] = process.argv.slice(2);
const NG = +(ngArg || 4);
const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js');
const R = [];
function T(id, ok, msg, info) { const v = ok === true ? 'PASS' : ok === false ? 'FAIL' : ok; R.push({ id, v, msg, info: info === undefined ? null : info }); console.log(v + ' ' + id + ' ' + msg + (info !== undefined ? ' ' + JSON.stringify(info).slice(0, 600) : '')); }
const hr = () => { const t = process.hrtime(); return t[0] * 1e3 + t[1] / 1e6; };
// ---- 試合の中の検査（エンジンの中で動かす。結果は __M に入れる） ----
const PROBE = String.raw`(()=>{
const M = globalThis.__M = { n: 0, qa: [], ch: { hr: [], bab: [], pow: [], powCarry: [], go: [], react: [], dbl: [], env: [], envDome: [], cat: [], fld: [], glove: [], inv: [], invOfa: [] }, ex: { n: 0, bad: [] }, posture: [], brain: [], ac: [], em: { n: 0, E: [0, 0, 0], errs: 0 }, lz: [], hrd: [], skip: 0, errs: [] };
const LIM = BPM.K.lim, LN = x => Math.log(x) * BPM.K.carryPerLn, V5 = BPM.VER.map >= 5, LNP = x => Math.log(x) * (BPM.K.powPerLn || 0); // P6.1（map 5）：本塁打の倍率・構えはパワー（dPow）へ。V5 のときはパワーの換算 powPerLn で確かめる。P6：換算の値はエンジンの BPM_K.carryPerLn（P4・P5 は 1/0.035。P6 で物理の反応から校正）
const snap = () => JSON.stringify(BPM_S), restore = s => { const o = JSON.parse(s); for (const k of Object.keys(BPM_S)) delete BPM_S[k]; Object.assign(BPM_S, o); };
let lastArg = null;
const lr0 = leadResponse;
leadResponse = function (st, d, q, rates, policy) {
  lastArg = null; const m = st && st.model, mc = m && m.contact;
  if (mc) m.contact = function (a) { lastArg = a; return mc.apply(this, arguments); };
  try { return lr0.apply(this, arguments); } finally { if (mc) m.contact = mc; }
};
const rec0 = bp2Record;
bp2Record = function (st, d, q, policy, out) {
  const Rr = rec0.apply(this, arguments);
  try { probe(st, d, q, policy, out, Rr); } catch (e) { if (M.errs.length < 20) M.errs.push(String(e && e.stack || e).slice(0, 300)); }
  return Rr;
};
function mk(st, over) { return Object.assign({}, st, over); }
function probe(st, d, q, policy, out, Rr) {
  if (!Rr || !Rr.map || !Rr.map.ok || !Rr.park) return;
  M.n++;
  const s0 = snap(), geo0 = Rr.park.geo;
  try {
    // MAP-01：1035 の接触の質の読みなおしが、旧方式の m.contact の第1引数と一致するか（本塁打・ソロ専などで m.contact を呼ばない打球は除く）
    if (lastArg != null && Rr.map.qArg != null) M.qa.push(Math.abs(Rr.map.qArg - lastArg));
    // MAP-01b：1035 の打者の頭脳（ゲームの設定 batterBrain＝2・初期設定でオン）のときの接触の質の底上げ（m.contact の第1引数の +0.002）→ ミート換算 +2。オフなら 0。dCon（頭打ちの外）は各項の和（各項は記録のため小数4けたに丸めるので、ずれは 3e-4 まで）
    //   （写像の版 1（O57l）にはこの項がない → 期待値 null として記録し、集計で「この版にない」と出す）
    { const Qb = BPM.quality(st, q, policy), mb = BPM.map(st, q, policy, geo0), ex = BPM.K.qBrain != null ? BPM.K.conPerBab * BPM.K.qBrain : null;
      if (mb.ok) { const P = mb.parts, sum = P.conSit + P.conBab + P.conQ + (ex == null ? 0 : P.conBrain);
        // 打者の頭脳がオフの試合の写し（試合の旗 b だけ false にする）→ 底上げは 0
        let off = null; const x = st.duel; if (ex != null && x && x.g && x.g.flags) { const d2 = Object.assign({}, x, { g: Object.assign({}, x.g, { flags: Object.assign({}, x.g.flags, { b: false }) }) }); const m2 = BPM.map(mk(st, { duel: d2 }), q, policy, geo0); off = m2.ok ? m2.parts.conBrain : null; }
        M.brain.push([Qb.brain ? 1 : 0, ex == null ? null : P.conBrain, (mb.clip && mb.clip.con != null) ? null : mb.dCon - sum, ex, mb.v, off]); } }
    if (M.n > 400) return; // 写像の向きの検査は最初の 400 打球まで（時間のため。数は記録に残す）
    const base = BPM.map(st, q, policy, geo0); if (!base.ok) return;
    const m = st.model, X = m.bpx;
    const cl = (o, k) => o.clip && Object.keys(o.clip).some(c => c === k);
    // BP-113：本塁打の倍率 ×1.5 → 飛び +ln(1.5)×carryPerLn m
    { const o = BPM.map(mk(st, { model: Object.assign({}, m, { hr: m.hr * 1.5 }) }), q, policy, geo0);
      if (V5) { if (!cl(o, 'pow') && !cl(base, 'pow')) M.ch.hr.push(o.dPow - base.dPow - LNP(1.5)); M.ch.hrCarry = (M.ch.hrCarry || []).concat([o.carry - base.carry]); }
      else if (!cl(o, 'carry') && !cl(base, 'carry')) M.ch.hr.push(o.carry - base.carry - LN(1.5)); }
    // BABIP +0.01 → ミート換算 +10
    { const o = BPM.map(mk(st, { model: Object.assign({}, m, { babip: m.babip + 0.01 }) }), q, policy, geo0); if (!cl(o, 'con') && !cl(base, 'con')) M.ch.bab.push(o.dCon - base.dCon - 10); }
    // パワー（場面などで足した分）+5 → 打球の速さ +5。本塁打の倍率は同じなので、物理の分が増えたぶん飛びの写像は減る（増えない）
    { const m5 = Object.assign({}, m, { bpx: Object.assign({}, X, { bpow: X.bpow + 5 }) }), o = BPM.map(mk(st, { model: m5 }), q, policy, geo0);
      // V5：本塁打の倍率が同じ（m.hr はそのまま）なら、物理のパワーの分（旧方式の式 bpmHrNative の増えた分）だけ本塁打の経路が減る → 期待値 5 − powPerLn×ln(物理の分の比)
      const exp5 = V5 ? 5 - BPM.K.powPerLn * Math.log(BPM.hrNative(m5, st.b, st.p, st.ctx, !!st.bottom).v / BPM.hrNative(m, st.b, st.p, st.ctx, !!st.bottom).v) : 5;
      if (!cl(o, 'pow') && !cl(base, 'pow')) M.ch.pow.push(o.dPow - base.dPow - exp5); M.ch.powCarry.push(o.carry - base.carry); }
    // ゴロの割合 +0.05 → 打ち出しの角度 −3 度
    { const o = BPM.map(mk(st, { model: Object.assign({}, m, { bpx: Object.assign({}, X, { goA: X.goA + 0.05 }) }) }), q, policy, geo0); if (!cl(o, 'th') && !cl(base, 'th')) M.ch.go.push(o.dTh - base.dTh + 3); }
    // 特殊能力「内野安打（contact）」をつける → 一塁への出だし −0.06 秒
    if (!hasT(st.b, 'contact')) { const b2 = Object.assign({}, st.b, { tr: (st.b.tr || []).concat(['contact']) }); const o = BPM.map(mk(st, { b: b2 }), q, policy, geo0); if (!cl(o, 'react') && !cl(base, 'react')) M.ch.react.push(o.dReactB - base.dReactB + 0.06); }
    // BP-115：球場の本塁打の補正 ×2 と、本塁打の倍率 ×2 を同時に → 飛びの写像は変わらない（頭打ちの外の打球だけ）
    { const pf = st.ctx.pfHR || { h: 1, a: 1 }, ctx2 = Object.assign({}, st.ctx, { pfHR: { h: pf.h * 2, a: pf.a * 2 } }), nat = BPM.hrNative(m, st.b, st.p, st.ctx, !!st.bottom);
      if (nat.v * 2 < BPM.K.hrCap0 && m.hr * 2 < BPM.K.hrCap0 && nat.v > BPM.K.hrLo && st.ctx.pfHR) { const o = BPM.map(mk(st, { ctx: ctx2, model: Object.assign({}, m, { hr: m.hr * 2 }) }), q, policy, geo0); if (V5) { if (!cl(o, 'pow') && !cl(base, 'pow')) M.ch.dbl.push(o.dPow - base.dPow); } else if (!cl(o, 'carry') && !cl(base, 'carry')) M.ch.dbl.push(o.carry - base.carry); } }
    // 試合の風の設定（flyCarry +0.10）：屋外は ln(1+0.10×k)×carryPerLn（高めの球 k=1・ほか 0.55）、ドームは 0
    { const g2 = Object.assign({}, st.g || {}, { final: { environment: { flyCarry: 0.1 } } }), k = finalHigh(q.z) ? 1 : 0.55;
      const oOut = BPM.map(mk(st, { g: g2 }), q, policy, Object.assign({}, geo0, { indoor: false })), oIn = BPM.map(mk(st, { g: g2 }), q, policy, Object.assign({}, geo0, { indoor: true }));
      M.ch.env.push(oOut.parts.carryEnv - LN(1 + 0.1 * k)); M.ch.envDome.push([oIn.parts.carryEnv, oIn.why.some(w => /ドーム/.test(w)) ? 1 : 0]); }
    // 打者の構え（1035 の頭脳の試合だけ）・ドームの空調
    if (V5 ? base.parts.lnPosture : base.parts.carryPosture) { const Q = BPM.quality(st, q, policy); M.posture.push([Q.posture, V5 ? base.parts.lnPosture - Math.log(Q.posture === 'power' ? 1.18 : 0.8) : base.parts.carryPosture - LN(Q.posture === 'power' ? 1.18 : 0.8)]); }
    if (base.parts.ac && base.parts.ac.m !== 1) M.ac.push([base.parts.ac.k, base.parts.carryAc - LN(base.parts.ac.m)]);
    // 失策：チームの捕球 cat +10 → 失策の倍率 ×exp(−0.6×10/50)（お笑い球団の場面と、倍率が上限・0 の打球は除く）
    const I = BP3.inputFromState(st, Rr.gen, policy, Rr.geo);
    { const oA = { parts: {}, why: [] }, oB = { parts: {}, why: [] }; BPM.errInto(st, { fielders: I.fielders }, oA);
      const F2 = Object.assign({}, st.F, { T: Object.assign({}, st.F.T, { cat: (Number(st.F.T.cat) || 50) + 10 }) }); BPM.errInto(mk(st, { F: F2 }), { fielders: I.fielders }, oB);
      if (oA.parts.err && oA.parts.err.owa == null && oA.errMul > 0 && oA.errMul < LIM.err && oB.errMul < LIM.err) M.ch.cat.push(oB.errMul / oA.errMul - Math.exp(-0.6 * 10 / 50)); }
    // 守備の写像（チームの値の差 → 野手の能力）
    { const Iraw = BP3.inputFromState(st, Rr.gen, policy, Rr.geo), oR = { parts: {}, why: [], clip: {} }; BPM.fldInto(st, Iraw, oR);
      const T0 = st.F.T, sl = (T0.lineup || []).filter(id => T0.pos[id]).map(id => st.ctx.P(id)).filter(Boolean), fpos = {}; for (const ps of Object.keys(Iraw.fielders)) if (Iraw.fielders[ps].id) fpos[String(Iraw.fielders[ps].id)] = ps;
      // 足したあとの野手の能力から abTeam の数の式で作りなおすと、チームの値（thr は送球×の分を除く）になる
      M.ch.subN = (M.ch.subN || 0) + (oR.parts.fld.sub.length ? 1 : 0); M.ch.allN = (M.ch.allN || 0) + 1;
      if (!Object.keys(oR.clip).length && !oR.parts.fld.sub.length) { const adj = sl.map(p => { const ps = fpos[String(p.id)]; if (!ps) return p; const ab = Iraw.fielders[ps].ab; return Object.assign({}, p, { rng: ab.rng, thr: ab.thr, hnd: ab.hnd }); });
        const B2 = BPM.teamBase(adj, T0.pos), B0 = BPM.teamBase(sl, T0.pos);
        M.ch.inv.push([B2.rng - Number(T0.rng), B2.thr - (Number(T0.thr) + BPM.K.xArm * B0.nXarm), B2.hnd - Number(T0.hnd), sl.length, Object.keys(fpos).length]);
        const of = Object.keys(Iraw.fielders).filter(ps => /^(LF|CF|RF)$/.test(ps) && fpos[String(Iraw.fielders[ps].id)]); const add = oR.parts.fld.add, gl = oR.parts.fld.glove;
        if (of.length) { const mArm = of.reduce((s, ps) => s + ((add[ps] && add[ps].arm) || 0) - (gl.includes(ps) ? 7 : 0), 0) / of.length; M.ch.invOfa.push(B0.ofa + mArm - Number(T0.ofa)); } }
      // 合成：チームの値を rng+8・thr+4・hnd+5・ofa+12 にする → 先発の野手は rng+10、内野は thr+4・hnd+5、外野は arm+12
      const F3 = Object.assign({}, st.F, { T: Object.assign({}, T0, { rng: Number(T0.rng) + 8, thr: Number(T0.thr) + 4, hnd: Number(T0.hnd) + 5, ofa: Number(T0.ofa) + 12 }) });
      const I3 = BP3.inputFromState(st, Rr.gen, policy, Rr.geo), o3 = { parts: {}, why: [], clip: {} }; BPM.fldInto(mk(st, { F: F3 }), I3, o3);
      const pIn = sl.some(p => T0.pos[p.id] === 'P');
      if (!Object.keys(oR.clip).length && !Object.keys(o3.clip).length) { let bad = 0, nf = 0; for (const ps of Object.keys(I3.fielders)) { const id = String(I3.fielders[ps].id || ''); if (!id) continue; nf++;
          const a = I3.fielders[ps].ab, b = Iraw.fielders[ps].ab, IF = { C: 1, '1B': 1, '2B': 1, '3B': 1, SS: 1 }[ps], OF = /^(LF|CF|RF)$/.test(ps), wR = ps !== 'P' || pIn;
          if (Math.abs((a.rng - b.rng) - (wR ? 10 : 0)) > 1e-6) bad++; if (IF && Math.abs((a.thr - b.thr) - 4) > 1e-6) bad++; if (IF && Math.abs((a.hnd - b.hnd) - 5) > 1e-6) bad++; if (OF && Math.abs((a.arm - b.arm) - 12) > 1e-6) bad++; if (!IF && Math.abs(a.thr - b.thr) > 1e-6) bad++; }
        M.ch.fld.push([bad, nf]); }
      // グラブ：遊撃手にグラブをつける → その野手の fld・arm が +7（ほかの野手は変わらない）
      const ss = Iraw.fielders.SS && Iraw.fielders.SS.id; if (ss) { const P0 = st.ctx.P, pss = P0(ss); if (pss && !hasT(pss, 'glove')) { const ctx4 = Object.assign({}, st.ctx, { P: id => String(id) === String(ss) ? Object.assign({}, P0(id), { tr: (P0(id).tr || []).concat(['glove']) }) : P0(id) });
        const I4 = BP3.inputFromState(st, Rr.gen, policy, Rr.geo), o4 = { parts: {}, why: [], clip: {} }; BPM.fldInto(mk(st, { ctx: ctx4 }), I4, o4); const I5 = BP3.inputFromState(st, Rr.gen, policy, Rr.geo), o5 = { parts: {}, why: [], clip: {} }; BPM.fldInto(st, I5, o5);
        let other = 0; for (const ps of Object.keys(I4.fielders)) if (ps !== 'SS') for (const k of ['fld', 'arm', 'rng']) if (Math.abs(I4.fielders[ps].ab[k] - I5.fielders[ps].ab[k]) > 1e-9) other++;
        M.ch.glove.push([I4.fielders.SS.ab.fld - I5.fielders.SS.ab.fld, I4.fielders.SS.ab.arm - I5.fielders.SS.ab.arm, other]); } } }
    // BP-114：極端な値（最初の 40 打球）→ すべて有限・上限の中・切ったことが記録に残る
    if (M.ex.n < 40) { M.ex.n++;
      const V = [{ hr: 1e-12 }, { hr: 50 }, { babip: -5 }, { babip: 5 }, { bpow: 500 }, { bpow: -500 }, { goA: 3 }, { goA: -3 }, { hr: 50, babip: 5, bpow: 500, goA: 3 }, { hr: NaN, babip: NaN }];
      for (const v of V) { const m2 = Object.assign({}, m, v.hr !== undefined ? { hr: v.hr } : {}, v.babip !== undefined ? { babip: v.babip } : {}, { bpx: Object.assign({}, X, v.bpow !== undefined ? { bpow: v.bpow } : {}, v.goA !== undefined ? { goA: v.goA } : {}) });
        const o = BPM.map(mk(st, { model: m2 }), q, policy, geo0), g = BPM.geo(geo0, o, Rr.gen.ph);
        const fin = ['dCon', 'dPow', 'dTh', 'carry', 'dReactB', 'wind'].every(k => Number.isFinite(o[k])) && g.wind.every(Number.isFinite);
        const inLim = Math.abs(o.dCon) <= LIM.con + 1e-9 && Math.abs(o.dPow) <= LIM.pow + 1e-9 && Math.abs(o.dTh) <= LIM.th + 1e-9 && Math.abs(o.carry) <= LIM.carry + 1e-9 && Math.abs(o.wind) <= LIM.wind + 1e-9;
        const needClip = (v.hr === 50 || v.hr === 1e-12) ? 'carry' : (v.babip === 5 || v.babip === -5) ? 'con' : (v.bpow === 500 || v.bpow === -500) ? 'pow' : (v.goA === 3 || v.goA === -3) ? 'th' : null;
        const clipOk = !needClip || Object.keys(o.clip).includes(needClip);
        if (!(fin && inLim && clipOk)) M.ex.bad.push({ v: JSON.stringify(v), fin, inLim, clipOk, o: { dCon: o.dCon, dPow: o.dPow, dTh: o.dTh, carry: o.carry, wind: o.wind, clip: o.clip } }); } }
    // 失策の倍率の効きめ：同じ打球を、倍率 0・1・30 で解きなおす（物理の乱数は同じ鍵）。失策の数は 0 ≤ 1 ≤ 30
    if (M.em.n < 400 && Rr.res && Rr.res.ok) { M.em.n++; const J = BP3.inputFromState(st, Rr.gen, policy, Rr.geo); BPM.errInto(st, J, { parts: {}, why: [] }); BPM.fldInto(st, J, { parts: {}, why: [], clip: {} }); J.dReactB = base.dReactB; J.key = ['bp5map', M.em.n];
      [0, 1, 30].forEach((em, i) => { const r = BP3.resolve(Object.assign({}, J, { errMul: em })); if (r.ok) M.em.E[i] += r.credits.E.length; else M.em.errs++; }); }
    // ラッキーゾーンの本塁打の記録：ラッキーゾーンのない形でも越えるか（V.in）と、形の上でラッキーゾーンが内側にあるか
    if (Rr.park.lz && Rr.phys && Rr.phys.over) { const v = bp4HrD(st, Rr).v; const gN = Rr.park.geoNoLz, gL = Rr.park.geo; M.lz.push({ in: v.in, lz: v.lz, wallIn: JSON.stringify(gL.wall).length > 0 && gN ? 1 : 0, src: gL.src }); }
    if (Rr.phys && Rr.phys.over) { const h = bp4HrD(st, Rr); M.hrd.push({ d: h.d, fin: [h.d, h.ev, h.ang, h.raw].every(Number.isFinite), fence: h.fence, ac: h.v.ac ? { m: h.v.ac.m, help: h.v.ac.help } : null, carryAc: Rr.map.parts.carryAc || 0 }); }
  } finally { restore(s0); }
}
return 'ok';
})()`;
const stats = a => { a = a.filter(Number.isFinite); if (!a.length) return { n: 0 }; const mx = Math.max(...a.map(Math.abs)); return { n: a.length, maxAbs: +mx.toExponential(3) }; };
(async () => {
  const t0 = hr();
  fs.mkdirSync(outDir, { recursive: true });
  // ======== A. shadow（旧方式の結果のまま、物理の記録だけ）========
  const H = new DotHeadless({ seed: 11, quiet: true });
  let r = await H.run({ command: 'newSeason', args: { team: 'T' } });
  r = await H.run({ command: 'setPhysicsMode', args: { mode: 'shadow' } });
  H._act(); H.ev(PROBE);
  // 版の印（P4）
  const st0 = await H.run({ command: 'getPhysicsStatus' });
  T('MAP-00', st0.mapModel === (process.env.BP_MAP_MODEL || 'bp-1.0-p4') && st0.commitModel === (process.env.BP_MODEL || 'bp-1.0-p4'), `写像と反映の版（mapModel=${st0.mapModel}・commitModel=${st0.commitModel}。P6 から、反映の版は BP_MODEL、写像の版は BP_MAP_MODEL で渡す：P6 で写像の飛びの換算〈carryPerLn〉を校正したので写像の版も上げた）`);
  const ta = hr(); r = await H.run({ command: 'advanceExactGames', args: { n: NG } });
  T('MAP-A0', r.ok === true, `shadow で ${NG} 試合（${((hr() - ta) / 1000).toFixed(0)} 秒）`);
  H._act(); let M = H.ev('JSON.parse(JSON.stringify(__M))');
  T('MAP-A1', M.errs.length === 0, `検査の中のエラー ${M.errs.length}`, M.errs.slice(0, 3));
  const qa = stats(M.qa);
  T('MAP-01', qa.n >= 100 && qa.maxAbs < 1e-12, `1035 の接触の質の読みなおし＝旧方式の m.contact の第1引数（${qa.n} 打球・差の最大 ${qa.maxAbs}）`);
  const c = M.ch, chk = (id, a, tol, msg) => { const s = stats(a); T(id, s.n >= 20 && s.maxAbs <= tol, `${msg}（${s.n} 打球・ずれの最大 ${s.maxAbs}）`); };
  const MV = H.ev('BPM.VER.map'), PPL = H.ev('BPM.K.powPerLn');
  if (MV >= 5) { chk('MAP-02', c.hr, 2e-3, `写像の版 ${MV}：本塁打の倍率 ×1.5 → パワー +ln(1.5)×powPerLn（${PPL}）。map 4 までは飛び +ln(1.5)×carryPerLn`);
    const a = (c.hrCarry || []).filter(Number.isFinite); T('MAP-02b', a.length >= 20 && a.every(x => Math.abs(x) < 1e-9), `写像の版 ${MV}：本塁打の倍率 ×1.5 → 飛び（風）は変わらない（${a.length} 打球）`); }
  else chk('MAP-02', c.hr, 2e-3, '本塁打の倍率 ×1.5 → 飛び +ln(1.5)×carryPerLn（P4・P5 は 1/0.035 で +11.58 m。P6 から校正の値）');
  chk('MAP-03', c.bab, 2e-3, 'BABIP +0.01 → ミート換算 +10');
  chk('MAP-04', c.pow, 2e-3, MV >= 5 ? `写像の版 ${MV}：パワー +5（本塁打の倍率は同じ）→ パワーの写像 +5−powPerLn×ln(物理の本塁打の分の比)（物理の分が増えたぶん本塁打の経路が減る）` : 'パワー +5 → 打球の速さ +5');
  { const a = c.powCarry.filter(Number.isFinite); T('MAP-04b', a.length >= 20 && a.every(x => x <= 1e-9), `パワー +5（本塁打の倍率は同じ）→ 飛びの写像は増えない（物理の分が増えるので減る。${a.length} 打球・最大 ${a.length ? Math.max(...a).toFixed(3) : '-'} m）`); }
  chk('MAP-05', c.go, 2e-3, 'ゴロの割合 +0.05 → 打ち出しの角度 −3 度');
  chk('MAP-06', c.react, 2e-3, '内野安打の特殊能力 → 一塁への出だし −0.06 秒');
  chk('MAP-07', c.dbl, 2e-3, `BP-115：球場の本塁打の補正 ×2 と本塁打の倍率 ×2 → ${MV >= 5 ? 'パワー' : '飛び'}の写像は同じ（二重に入れない）`);
  chk('MAP-08', c.env, 2e-3, '試合の風の設定 +0.10（屋外）→ ln(1+0.10×k)×carryPerLn（高めの球 k=1・ほか 0.55）');
  { const a = c.envDome; T('MAP-08b', a.length >= 20 && a.every(x => x[0] === 0 && x[1] === 1), `試合の風の設定はドームでは入れない・理由を記録に書く（${a.length} 打球）`); }
  chk('MAP-09', c.cat, 1e-3, 'チームの捕球 cat +10 → 失策の倍率 ×exp(−0.6×10/50)＝×0.887');
  { const a = c.inv; const bad = a.filter(x => Math.abs(x[0]) > 1e-6 || Math.abs(x[1]) > 1e-6 || Math.abs(x[2]) > 1e-6); T('MAP-10', a.length >= 20 && bad.length === 0, `守備の写像（交代のない打球）：足したあとの野手の能力から abTeam の式で作りなおすと、チームの値（rng・thr（送球×を除く）・hnd）と同じ（${a.length} 打球・ちがう ${bad.length}）`, bad.slice(0, 3)); }
  chk('MAP-10b', c.invOfa, 1e-6, '守備の写像（交代のない打球）：外野手の肩に足した分（グラブの分を除く）の平均＋個人の ofa の平均＝チームの ofa');
  T('MAP-I0', 'INFO', `いま守っている野手が、旧方式のチームの値を作った先発とちがう位置がある打球：${c.subN}/${c.allN}（交代・捕手の入れかえ。チームの値の差は守備位置ごとに入れる）`);
  { const a = c.fld; const bad = a.filter(x => x[0] > 0); T('MAP-11', a.length >= 20 && bad.length === 0 && a.every(x => x[1] >= 9), `守備の写像（合成）：チームの rng+8・thr+4・hnd+5・ofa+12 → 守っている野手は rng+10（投手は指名打者なしのときだけ）、内野は thr+4・hnd+5、外野は肩+12、外野の thr は変わらない（${a.length} 打球・ちがう ${bad.length}）`, bad.slice(0, 3)); }
  { const a = c.glove; const bad = a.filter(x => Math.abs(x[0] - 7) > 1e-9 || Math.abs(x[1] - 7) > 1e-9 || x[2] !== 0); T('MAP-12', a.length >= 20 && bad.length === 0, `グラブ（旧方式：その野手の守備力 defOf＋7）→ その野手の fld と arm が +7、ほかの野手は同じ（${a.length} 打球・ちがう ${bad.length}）`, bad.slice(0, 3)); }
  T('MAP-13', M.ex.n >= 20 && M.ex.bad.length === 0, `BP-114：極端な値（本塁打の倍率 1e-12・50、BABIP ±5、パワー ±500、ゴロ ±3、NaN）→ すべて有限・上限の中・切ったことを記録（${M.ex.n} 打球×10 とおり・だめ ${M.ex.bad.length}）`, M.ex.bad.slice(0, 2));
  { const E = M.em.E; T('MAP-14', M.em.n >= 100 && M.em.errs === 0 && E[0] <= E[1] && E[1] < E[2], `失策の倍率の効きめ：同じ打球を倍率 0・1・30 で解きなおすと、失策は ${E[0]}・${E[1]}・${E[2]}（${M.em.n} 打球）`); }
  { const b1 = M.brain.filter(x => x[0] === 1), b0 = M.brain.filter(x => x[0] === 0), sumBad = M.brain.filter(x => x[2] != null && Math.abs(x[2]) > 3e-4).length;
    const ex = M.brain.length ? M.brain[0][3] : null, mv = M.brain.length ? M.brain[0][4] : null, offs = M.brain.filter(x => x[5] != null), offBad = offs.filter(x => x[5] !== 0).length;
    if (!M.brain.length) T('MAP-01b', 'N/A', '写像した打球がなかった');
    else if (ex == null) T('MAP-01b', 'N/A', `この版（写像の版 ${mv}）には打者の頭脳の接触の質の底上げ（+0.002）の写像がない（写像の版 2 から）。打者の頭脳オン ${b1.length} 打球・オフ ${b0.length} 打球`);
    else { const bad1 = b1.filter(x => Math.abs(x[1] - ex) >= 1e-9).length, bad0 = b0.filter(x => x[1] !== 0).length;
      T('MAP-01b', bad1 === 0 && bad0 === 0 && offs.length >= 100 && offBad === 0 && sumBad === 0, `1035 の打者の頭脳（ゲームの設定・初期設定でオン）の接触の質の底上げ +0.002 → ミート換算 +${ex}（写像の版 ${mv}）：オンの打球 ${b1.length}（+${ex} でない ${bad1}）・オフの打球 ${b0.length}（0 でない ${bad0}）・同じ打球を打者の頭脳オフにした写し ${offs.length}（0 でない ${offBad}）・頭打ちの外の dCon＝各項の和（丸めの 3e-4 をこえるずれ ${sumBad} 打球）`); } }
  if (M.posture.length) { const bad = M.posture.filter(x => Math.abs(x[1]) > 2e-3); T('MAP-15', bad.length === 0, `打者の構え（強振 ×1.18・当てにいく ×0.8）→ ${MV >= 5 ? '本塁打の経路の ln(倍率)（パワーへ ×powPerLn）' : '飛び ln(倍率)×carryPerLn'}（${M.posture.length} 打球）`); }
  else T('MAP-15', 'N/A', '打者の構えは 1035 の頭脳の試合だけ。この試合では起きなかった（式は MAP-02 と同じ換算）');
  const sumA = await H.run({ command: 'getPhysicsSummary' }), covA = await H.run({ command: 'getPhysicsCoverage' });
  T('MAP-17', !!(sumA.map && sumA.map.model === (process.env.BP_MAP_MODEL || 'bp-1.0-p4') && sumA.map.n > 0), `getPhysicsSummary の map（写像の集計）：n=${sumA.map && sumA.map.n}・切った数 ${JSON.stringify(sumA.map && sumA.map.clipped)}・守備の写像 ${sumA.map && sumA.map.fld}・グラブ ${sumA.map && sumA.map.glove}`);
  T('MAP-18', !!(covA.map && covA.map.items && covA.map.items.some(x => x.k === 'fld') && covA.map.items.some(x => x.k === 'xbh' && /未対応/.test(x.st))), `getPhysicsCoverage の map：${covA.map && covA.map.items.length} 項目（守備・未対応の二塁打三塁打をふくむ）`);
  const Lg = await H.run({ command: 'getContactLog', args: { limit: 2000 } });
  { const it = (Lg.items || []).filter(x => x.map && x.map.ok); const okF = it.filter(x => x.map.parts && x.map.parts.fld && x.map.parts.fld.d); T('MAP-19', it.length > 0 && okF.length === it.length, `getContactLog の map に守備の写像（parts.fld）が入る（${okF.length}/${it.length}）`);
    const clipN = {}; for (const x of it) for (const k of Object.keys(x.map.clip || {})) { const kk = k.startsWith('fld.') ? 'fld' : k; clipN[kk] = (clipN[kk] || 0) + 1; }
    T('MAP-I1', 'INFO', `写像を上限で切った打球の割合（${it.length} 打球）：` + Object.keys(clipN).map(k => `${k} ${(100 * clipN[k] / it.length).toFixed(1)}%`).join('・') + '（係数は仮。P6 で校正）', clipN);
    const dist = k => { const a = it.map(x => x.map[k]).filter(Number.isFinite).sort((p, q) => p - q); return a.length ? { p10: a[Math.floor(a.length * .1)], p50: a[Math.floor(a.length * .5)], p90: a[Math.floor(a.length * .9)] } : null; };
    T('MAP-I2', 'INFO', '写像の大きさの分布', { dCon: dist('dCon'), dPow: dist('dPow'), dTh: dist('dTh'), carry: dist('carry'), errMul: dist('errMul'), dReactB: dist('dReactB') });
    const fd = it.map(x => x.map.parts.fld.d); const nz = k => fd.filter(d => d[k]).length; T('MAP-I3', 'INFO', `守備の写像でチームの値の差が 0 でない打球：rng ${nz('rng')}・thr ${nz('thr')}・ofa ${nz('ofa')}・hnd ${nz('hnd')}（${fd.length} 打球）`); }
  // ======== B. physics-v1（物理が結果を決める）：ラッキーゾーン・空調・番外の本塁打 ========
  const H2 = new DotHeadless({ seed: 23, quiet: true });
  r = await H2.run({ command: 'newSeason', args: { team: 'T' } });
  H2._act();
  // 試験のための設定：ラッキーゾーンを「あり」・ドームの空調を本塁側に強く（どちらもゲームの設定の欄。ゲームの画面で選べる値）
  globalThis.__N = H2._N(); const setOk = H2.ev(`(()=>{ const N = __N; npbCfg(N).lucky = 'on'; for (const t of DOME) npbCfg(N).ac[t] = 'out'; return { lucky: npbCfg(N).lucky, ac: Object.assign({}, npbCfg(N).ac), y: N.S && N.S.y }; })()`);
  r = await H2.run({ command: 'setPhysicsMode', args: { mode: 'physics-v1' } });
  H2._act(); H2.ev(PROBE);
  const tb = hr(); r = await H2.run({ command: 'advanceExactGames', args: { n: NG } });
  T('MAP-B0', r.ok === true, `physics-v1 で ${NG} 試合（ラッキーゾーン ${setOk && setOk.lucky}・ドームの空調 ${JSON.stringify(setOk && setOk.ac)}・${((hr() - tb) / 1000).toFixed(0)} 秒）`);
  H2._act(); const M2 = H2.ev('JSON.parse(JSON.stringify(__M))');
  T('MAP-B1', M2.errs.length === 0, `検査の中のエラー ${M2.errs.length}`, M2.errs.slice(0, 3));
  { const A = M.ac.concat(M2.ac); if (A.length) { const bad = A.filter(x => Math.abs(x[1]) > 2e-3); T('MAP-16', bad.length === 0, `ドームの空調（B は試験でドームの空調を「外野へ送風 ×1.12」にした）→ 飛び ln(倍率)×carryPerLn（${A.length} 打球・ずれの最大 ${Math.max(...A.map(x => Math.abs(x[1]))).toExponential(2)}）`); }
    else T('MAP-16', 'N/A', 'ドームの球場の打球がなかった'); }
  const sumB = await H2.run({ command: 'getPhysicsSummary' });
  T('MAP-B2', sumB.commit && sumB.commit.errors === 0 && sumB.commit.decided > 0, `physics-v1：物理が決めた打球 ${sumB.commit && sumB.commit.decided}・反映の失敗 ${sumB.commit && sumB.commit.errors}`);
  { const a = M2.lz; if (a.length) { const nIn = a.filter(x => x.in === 'lz').length; T('MAP-20', a.every(x => x.lz === 1 && (x.in === 'lz' || x.in === 'st')), `ラッキーゾーンのある球場の本塁打の記録：lz=1・V.in（ラッキーゾーンに入った lz／なくても越えた st）が決まる（${a.length} 本・ラッキーゾーンに入った ${nIn}）`); }
    else T('MAP-20', 'N/A', 'ラッキーゾーンのある球場で物理の本塁打が出なかった'); }
  { const a = M2.hrd.concat(M.hrd); T('MAP-21', a.length > 0 && a.every(x => x.fin), `本塁打の記録の値（飛距離・打球速度・角度）がすべて有限（${a.length} 本）`);
    const acs = a.filter(x => x.ac); const bad = acs.filter(x => x.ac.help === 1 && !(x.carryAc > 0)); T('MAP-22', bad.length === 0 && acs.length > 0, `空調の助け（help=1）は、空調の分の風があるときだけ（ドームの本塁打 ${acs.length} 本の中・help=1 は ${acs.filter(x => x.ac.help === 1).length} 本）`); }
  // 本塁打の記録（ゲームの記録 hrpRecs）に物理の値が入るか
  globalThis.__N = H2._N(); const HRs = H2.ev(`(()=>{ const N = __N, y = N.S ? N.S.y : null; let L = []; try { L = hrpRecs(N, y) || []; } catch (e) { return { err: String(e) }; } return { n: L.length, phys: L.filter(r => r && r[23] && r[23].phys).length, lz: L.filter(r => r && r[23] && r[23].lz).length, in: L.filter(r => r && r[23] && r[23].in === 'lz').length }; })()`);
  T('MAP-23', HRs && !HRs.err && HRs.n > 0 && HRs.phys > 0, `ゲームの本塁打の記録（hrpRecs）：${HRs && HRs.n} 本・物理の値 ${HRs && HRs.phys}・ラッキーゾーンの球場 ${HRs && HRs.lz}・ラッキーゾーンに入った ${HRs && HRs.in}`, HRs);
  // 番外の本塁打の特殊能力（ど真ん中の被弾）：相手の投手全員に o_midhr をつけて、ど真ん中の本塁打が旧経路のまま（物理で決めなおさない）になるか
  const H3 = new DotHeadless({ seed: 31, quiet: true });
  r = await H3.run({ command: 'newSeason', args: { team: 'T' } });
  H3._act(); globalThis.__N = H3._N(); const nMid = H3.ev(`(()=>{ const N = __N, L = N.L; let n = 0; for (const t of Object.keys(L.teams || {})) { if (t === 'T') continue; for (const id of (L.teams[t].pit || [])) { const p = L.players[id]; if (p && !hasT(p, 'o_midhr')) { p.tr = (p.tr || []).concat(['o_midhr']); n++; } } } return n; })()`);
  r = await H3.run({ command: 'setPhysicsMode', args: { mode: 'physics-v1' } });
  r = await H3.run({ command: 'advanceExactGames', args: { n: 2 } });
  const sumC = await H3.run({ command: 'getPhysicsSummary' }), sk = (sumC.commit && sumC.commit.skipWhy) || {};
  const nSk = Object.keys(sk).filter(k => /番外の本塁打/.test(k)).reduce((s, k) => s + sk[k], 0);
  T('MAP-24', typeof nMid === 'number' && nMid > 0 ? (nSk > 0 && sumC.commit.errors === 0) : 'N/A', `番外の本塁打の特殊能力（ど真ん中の被弾。相手の投手 ${nMid} 人に試験でつけた）→ 物理で決めなおさず旧経路のまま：${nSk} 本・理由 ${JSON.stringify(sk)}`);
  // 台帳（能力・特殊能力の経路）
  let L2 = null; try { L2 = JSON.parse(fs.readFileSync(path.join(outDir, '..', 'ledger', 'ledger.json'), 'utf8')); } catch (e) { }
  if (L2) { const nf = L2.rows.filter(x => x.st === '打球の計算で見つからない'); const fxBad = L2.rows.filter(x => x.kind === '特殊能力' && /TR_FX/.test(x.where.join(' ')) && /打球の外|見つからない/.test(x.st));
    T('MAP-25', nf.length === 0 && fxBad.length === 0, `台帳：能力 ${L2.nAb}・特殊能力 ${L2.nTr}。経路が見つからない ${nf.length}・打席の効果（TR_FX）があるのに打球の外 ${fxBad.length}`, Object.assign({ count: L2.count }, fxBad.length ? { fxBad: fxBad.slice(0, 5).map(x => x.k) } : {})); }
  else T('MAP-25', false, '台帳（ledger.json）がない（先に bp5_ledger.js を動かす）');
  const sum = { pass: R.filter(x => x.v === 'PASS').length, fail: R.filter(x => x.v === 'FAIL').length, info: R.filter(x => x.v === 'INFO').length, na: R.filter(x => x.v === 'N/A').length, sec: +((hr() - t0) / 1000).toFixed(0) };
  console.log('SUMMARY ' + JSON.stringify(sum));
  fs.writeFileSync(path.join(outDir, 'bp5_map.json'), JSON.stringify({ sum, results: R }, null, 1));
  fs.writeFileSync(path.join(outDir, 'bp5_map.tsv'), ['id\t判定\t内容'].concat(R.map(x => [x.id, x.v, x.msg.replace(/\t/g, ' ')].join('\t'))).join('\n') + '\n');
  process.exit(sum.fail ? 1 : 0);
})().catch(e => { process.stdout.write('FATAL ' + (e && e.stack || e) + '\n'); process.exit(2); });
