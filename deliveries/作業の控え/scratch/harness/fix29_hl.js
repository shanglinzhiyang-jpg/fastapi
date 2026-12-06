// 修正29：故障のバリエーション・疲労の蓄積（ヘッドレス。新しいエンジンと、修正29の前のエンジンをくらべる）
// node fix29_hl.js <newHeadlessDir> <prevHeadlessDir> <oldSave.json> <out.json>
const fs = require('fs'), path = require('path');
const [hdN, hdO, oldSave, outF] = process.argv.slice(2);
const { DotHeadless: DN } = require(path.resolve(hdN) + '/headless-api.js');
const { DotHeadless: DO } = require(path.resolve(hdO) + '/headless-api.js');
const R = []; const T = (id, name, ok, detail) => { R.push({ id, name, ok: !!ok, detail }); fs.writeSync(1, (ok ? 'PASS ' : 'FAIL ') + id + ' ' + name + ' ' + JSON.stringify(detail).slice(0, 1200) + '\n'); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
const run = async (H, command, args) => { const r = await H.run({ command, args: args || {} }); if (r.ok === false) throw new Error(command + ' ' + JSON.stringify(r.error)); return r; };
const q = (a, x) => { a = a.slice().sort((m, n) => m - n); return a.length ? a[Math.floor(x * (a.length - 1))] : null; };
// シーズンを進めながら、疲労（チームの台帳）と体調（体の記録）を測る
async function season(H, games) {
  const st = H.ev('tmFatState'), nd = H.ev('tmNowDay'), BV = H.ev('bdView'), BI = H.ev('bdIdx'), BS = H.ev('bdScore'), BPA = H.ev('B').PA;
  const A = { C: [], R: [], jC: [], jR: [], bC: [], bR: [] }, prev = {};
  for (let k = 0; k < 200; k++) {
    await run(H, 'advanceGames', { n: 2 }); const N = H._N(), S = N.S; if (S.done >= games) break; if (S.done < 10) continue; const day = nd(N), B = N.bd;
    for (const t of Object.values(N.L.teams)) for (const id of t.bat) {
      const p = N.L.players[id]; if (!p || p.inj > 0) continue; const b = S.bs[id]; if (!b || (b[BPA] || 0) < S.done * 2.8) continue; const s = st(S, p, day), c = p.pos === 'C';
      (c ? A.C : A.R).push(s.f); if (prev[id] != null) (c ? A.jC : A.jR).push(Math.abs(s.f - prev[id])); prev[id] = s.f;
      if (B && B.P && B.P[id]) (c ? A.bC : A.bR).push(BS(BI(BV(B.P[id], p, day)), false));
    }
  }
  const sm = a => ({ n: a.length, p10: q(a, .1), p50: q(a, .5), p90: q(a, .9), at100: +(a.filter(v => v >= 100).length / Math.max(1, a.length)).toFixed(3) });
  const cl = a => { const o = { 万全: 0, 良好: 0, 疲れ気味: 0, 要休養: 0 }; for (const v of a) o[v >= 85 ? '万全' : v >= 70 ? '良好' : v >= 50 ? '疲れ気味' : '要休養']++; for (const k in o) o[k] = +(o[k] / Math.max(1, a.length)).toFixed(2); return o; };
  return { fatC: sm(A.C), fatR: sm(A.R), jumpC: { p50: q(A.jC, .5), p90: q(A.jC, .9) }, jumpR: { p50: q(A.jR, .5), p90: q(A.jR, .9) }, bodyC: cl(A.bC), bodyR: cl(A.bR) };
}
const injStats = (H) => { const N = H._N(), S = N.S, L = (S.pn && S.pn.inj) || [], ys = L.filter(e => e.y === S.y); const byP = { P: [], F: [] }; for (const e of ys) { const p = N.L.players[e.id]; (p && p.pos === 'P' ? byP.P : byP.F).push(e); }
  const names = new Set(ys.map(e => e.what)); const arm = byP.P.filter(e => /肩|ひじ|前腕|指|広背筋/.test(e.what)).length;
  return { n: ys.length, distinct: names.size, meanD: +(ys.reduce((s, e) => s + e.d, 0) / Math.max(1, ys.length)).toFixed(1), pit: byP.P.length, pitArmShare: +(arm / Math.max(1, byP.P.length)).toFixed(2), sample: [...names].slice(0, 15) }; };
(async () => {
  const HN = new DN({ seed: 11, quiet: true }), HO = new DO({ seed: 11, quiet: true });
  await run(HN, 'newSeason', { team: 'T' }); await run(HO, 'newSeason', { team: 'T' });
  // ---- 故障の一覧 ----
  { const C = HN.ev('injVarCount')(), pof = HN.ev('bdPartOf'), all = [];
    for (const L of ['INJ_PN_F', 'INJ_PN_P', 'INJ_SEV_F', 'INJ_SEV_P']) for (const k of HN.ev(L)) for (const s of ['右', '左']) all.push(String(k[0]).replace(/\{[TS]\}/, s));
    for (const t of HN.ev('CR_INJ')) all.push(...t); const noPart = [...new Set(all)].filter(n => !pof(n));
    const PO = HO.ev('PN_INJ').length;
    T('IV-01', '故障の名前：シーズン中の故障は元の10種類から大幅に増え（左右をふくめて150種類以上）、試合中のアクシデントの記事の名前も増える。すべての名前が体の記録の部位に分かれる', C.seasonNames >= 150 && C.allNames > C.seasonNames && !noPart.length && PO === 10, { ...C, before: PO, noPart: noPart.slice(0, 10) }); }
  // ---- 乱数：ふつうの故障の選び方は元と同じ1回 ----
  { const p = Object.values(HN._N().L.players).find(x => x.pos === 'P'), S = HN._N().S; const r0n = JSON.stringify(HN._rngState()), r0o = JSON.stringify(HO._rngState());
    const a = [], b = []; for (let i = 0; i < 100; i++) a.push(HN.ev('injPickPN')(p, i % 10 === 0, S)[0]); const PN = HO.ev('PN_INJ'), pk = HO.ev('pick'); for (let i = 0; i < 100; i++) b.push(i % 10 === 0 ? PN[7][0] : pk(PN.slice(0, 7).concat(PN.slice(8)))[0]);
    const same = r0n === r0o && JSON.stringify(HN._rngState()) === JSON.stringify(HO._rngState());
    T('IV-02', '故障の種類を選ぶときの乱数の使い方は元と同じ（ふつうの故障は1回・重い故障は乱数なし。100回選んだあとの乱数の状態が元とまったく同じ）', same, { same, sampleNew: a.slice(0, 8), sampleOld: b.slice(0, 8) }); }
  // ---- 離脱の長さの平均（一覧の平均）は元と同じ ----
  { const m = L => L.reduce((s, k) => s + (k[1] + k[2]) / 2, 0) / L.length, K = HN.ev('INJ_K'), F = HN.ev('INJ_PN_F'), P = HN.ev('INJ_PN_P'), SF = HN.ev('INJ_SEV_F'), SP = HN.ev('INJ_SEV_P');
    const eff = L => +(m(L) * K.get(L)).toFixed(2), PN = HO.ev('PN_INJ'), old = +m(PN.slice(0, 7).concat(PN.slice(8))).toFixed(2), oldBig = (PN[7][1] + PN[7][2]) / 2;
    T('IV-03', '離脱の長さ：一覧の平均が元と同じ（ふつうの故障 17.44・重い故障 77.5。名前ごとの長さは名前に合わせた）', Math.abs(eff(F) - old) < 0.05 && Math.abs(eff(P) - old) < 0.05 && Math.abs(eff(SF) - oldBig) < 0.05 && Math.abs(eff(SP) - oldBig) < 0.05, { fielder: eff(F), pitcher: eff(P), sevF: eff(SF), sevP: eff(SP), before: old, beforeBig: oldBig }); }
  // ---- 1シーズン（100試合）：疲労・体調・故障 ----
  const sN = await season(HN, 100), sO = await season(HO, 100), iN = injStats(HN), iO = injStats(HO);
  T('IV-04', 'シーズン中の故障（100試合）：いろいろな名前の故障が起き（元のエンジンは10種類まで）、投手の故障は腕（肩・ひじ・前腕・指など）が多い。故障の数・離脱の平均の長さは元と同じくらい（1つの種なので、ばらつきを見て幅を広くとる。4つの種でくらべた結果は inj_cnt.js）', iN.distinct > 10 && iN.distinct > iO.distinct && iN.pitArmShare >= 0.4 && iN.n >= iO.n * 0.6 && iN.n <= iO.n * 1.5 && iN.meanD >= iO.meanD * 0.7 && iN.meanD <= iO.meanD * 1.3, { now: iN, before: iO });
  { const N = HN._N(), B = N.bd, ev = (B && B.ev || []).filter(e => e.k === 'inj' && e.src === 'pn'), noPart = ev.filter(e => !e.part);
    T('IV-05', '体の記録：シーズン中の故障はすべて部位が分かる（新しい名前も）', ev.length > 0 && !noPart.length, { recorded: ev.length, noPart: noPart.slice(0, 5).map(e => e.what), parts: [...new Set(ev.map(e => e.part))] }); }
  T('FT-01', '疲労（チームの台帳）がゆるやかにたまる：前の読み出し（2試合ごと）からの変化が小さい（規定打席の野手 90%が12以下・捕手 16以下。元は 26・36）。毎日出る捕手でも100にはりつかない（元は26%）', sN.jumpR.p90 <= 12 && sN.jumpC.p90 <= 16 && sN.fatC.at100 <= 0.05 && sN.jumpR.p90 < sO.jumpR.p90 && sN.jumpC.p90 < sO.jumpC.p90, { now: { fatC: sN.fatC, fatR: sN.fatR, jumpC: sN.jumpC, jumpR: sN.jumpR }, before: { fatC: sO.fatC, fatR: sO.fatR, jumpC: sO.jumpC, jumpR: sO.jumpR } });
  T('FT-02', '疲労の高さ：毎日出る野手は50前後（中央値35〜55）、毎日出る捕手は目安（72）の前後（中央値60〜78）で、捕手の疲労がいちばん大きい', sN.fatR.p50 >= 35 && sN.fatR.p50 <= 55 && sN.fatC.p50 >= 60 && sN.fatC.p50 <= 78 && sN.fatC.p50 > sN.fatR.p50, { fatC: sN.fatC, fatR: sN.fatR });
  T('FT-03', '体の記録の体調：規定打席の野手はほとんど「万全・良好」（元は「疲れ気味」21%）、毎日出る捕手も「良好」が多くなる（元は「疲れ気味」72%）', sN.bodyR.万全 + sN.bodyR.良好 >= 0.85 && sN.bodyC.良好 + sN.bodyC.万全 >= 0.4 && sN.bodyC.疲れ気味 < sO.bodyC.疲れ気味, { now: { C: sN.bodyC, R: sN.bodyR }, before: { C: sO.bodyC, R: sO.bodyR } });
  // ---- 自動休養（設定 auto）は新しい疲労でも働く（実際の起用が休みになる） ----
  { const H = new DN({ seed: 7, quiet: true }); await run(H, 'newSeason', { team: 'T' }); const N = H._N(); H.ev('tmCfg')(N).rest = 'auto';
    await run(H, 'advanceGames', { n: 90 }); const S = H._N().S, T0 = H._N().L.teams.T, ld = S.tm.load; const cs = T0.bat.map(id => H._N().L.players[id]).filter(p => p && p.pos === 'C').map(p => ({ n: p.n, st: num(ld[p.id] && ld[p.id].st) })).sort((a, b) => b.st - a.st);
    function num(v) { return Number.isFinite(+v) ? +v : 0; }
    T('FT-04', '自動休養（設定 auto）：新しい疲労でも、正捕手は疲れたときに休む（90試合で先発が全試合より少なく、控えの捕手が先発する）', cs.length >= 2 && cs[0].st < S.done && cs[1].st > 0, { games: S.done, catchers: cs.slice(0, 3) }); }
  // ---- 前の版のセーブ ----
  { const H = new DN({ seed: 11, quiet: true }); H.loadSave(oldSave); await run(H, 'advanceGames', { n: 6 }); const N = H._N(), S = N.S, st = H.ev('tmFatState'), day = H.ev('tmNowDay')(N); const f = Object.values(N.L.teams).flatMap(t => t.bat).map(id => N.L.players[id]).filter(Boolean).map(p => st(S, p, day).f);
    T('FT-05', '前の版のセーブを読みこんで進められる（疲労の値は0〜100）', f.length > 0 && f.every(v => v >= 0 && v <= 100) && !(H.errors || []).length, { players: f.length, max: Math.max(...f), p50: q(f, .5), errors: (H.errors || []).slice(0, 3) }); }
  // ---- 選手モード（自分の選手）の故障：乱数の回数は元と同じ1回・離脱の長さの平均は元と同じくらい ----
  { const HN = new DN({ seed: 13, quiet: true }), HO = new DO({ seed: 13, quiet: true }); await run(HN, 'newSeason', { team: 'T' }); await run(HO, 'newSeason', { team: 'T' }); /* 新しいエンジンどうしでくらべる（前の試験でシーズンを進めたので） */ const PM = HN.ev('injPickMe'); const mkP = pos => ({ id: 'ME', pos, th: 'R' }); const r0n = JSON.stringify(HN._rngState()), r0o = JSON.stringify(HO._rngState());
    const a = []; for (let i = 0; i < 200; i++) a.push(PM(mkP(i % 2 ? 'P' : 'SS'), 100 + i)); const pko = HO.ev('pick'), kP = [['右肩の違和感', 8, 20], ['ひじの炎症', 12, 35], ['腰痛', 5, 14], ['太ももの肉離れ', 8, 18]], kF = [['太ももの肉離れ', 8, 20], ['手首の骨折', 25, 50], ['腰痛', 5, 14], ['足首のねんざ', 4, 12], ['死球による打撲', 3, 8]];
    for (let i = 0; i < 200; i++) pko(i % 2 ? kP : kF); const same = r0n === r0o && JSON.stringify(HN._rngState()) === JSON.stringify(HO._rngState());
    const m = L => L.reduce((s, k) => s + (k[1] + k[2]) / 2, 0) / L.length, newMean = +(m(a)).toFixed(1), oldMean = +((m(kP) + m(kF)) / 2).toFixed(1), names = new Set(a.map(x => x[0]));
    T('IV-06', '選手モード（自分の選手）の故障：乱数の回数は元と同じ1回（200回選んだあとの乱数の状態が同じ）・名前が多く（元は投手4・野手5種類）・離脱の長さの平均は元と同じくらい', same && names.size >= 60 && Math.abs(newMean - oldMean) <= 2, { same, distinct: names.size, newMean, oldMean, sample: a.slice(0, 6) }); }
  // ---- 自動休養の回数（元のエンジンとくらべる。参考） ----
  { const one = async (D) => { const H = new D({ seed: 7, quiet: true }); await run(H, 'newSeason', { team: 'T' }); H.ev('tmCfg')(H._N()).rest = 'auto'; await run(H, 'advanceGames', { n: 90 }); const N = H._N(), ld = N.S.tm.load; return N.L.teams.T.bat.map(id => N.L.players[id]).filter(p => p && p.pos === 'C').map(p => ({ n: p.n, st: ld[p.id] ? ld[p.id].st : 0 })).sort((x, y) => y.st - x.st).slice(0, 3); };
    const cn = await one(DN), co = await one(DO); T('FT-06', '参考：自動休養（設定 auto）で、90試合の正捕手の先発の数（新しい疲労と元の疲労）', true, { now: cn, before: co }); }
  T('IV-ERR', 'エンジンのエラーがない', !(HN.errors || []).length, (HN.errors || []).slice(0, 5));
  console.log(`${R.filter(x => x.ok).length}/${R.length} PASS`); process.exit(0);
})().catch(e => { console.error(e); T('IV-CRASH', '試験が最後まで動く', false, String(e && e.stack || e).slice(0, 800)); process.exit(1); });
