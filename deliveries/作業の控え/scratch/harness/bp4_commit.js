// BASEBALL PHYSICS 1.0 — P3-2（physics-v1：物理の結果を打席の終わりに一度だけ反映する）の試験
// node bp4_commit.js <headless(new: O57g)> <headless(O57f)> <headless(O57e)> <headless(O57d)> <out.json>
const path = require('path'), fs = require('fs'), crypto = require('crypto');
const [hdir, d123, d122, d121, outF] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js');
const { DotHeadless: D123 } = require(path.resolve(d123) + '/headless-api.js');
const { DotHeadless: D122 } = require(path.resolve(d122) + '/headless-api.js');
const { DotHeadless: D121 } = require(path.resolve(d121) + '/headless-api.js');
const hash = s => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16);
const st = H => { const N = H._N(), S = N.S; return hash(JSON.stringify([S.st, S.bs, S.ps, S.fs, S.done, Object.values(N.L.players).map(p => [p.n, p.con, p.pow, p.ctl, p.team, p.inj, p.tr]), H._rngState()])); };
const full = H => hash(JSON.stringify(H.G.state)) + ':' + H._rngState() + ':' + (H.w.__detGet ? H.w.__detGet() : '');
const R = []; const T = (id, d, ok, v) => { const s = ok === true ? 'PASS' : ok === false ? 'FAIL' : ok; R.push({ id, d, st: s, v }); process.stdout.write(`${s} ${id} ${d} ${JSON.stringify(v === undefined ? null : v).slice(0, 1200)}\n`); };
const tmp = path.resolve(path.dirname(outF), 'bp4_tmp'); fs.mkdirSync(tmp, { recursive: true });
const SEED = 41, CFG = { team: 'T' }, MODEL = process.env.BP_MODEL || 'bp-1.0-p3-2'; // P4 からは BP_MODEL=bp-1.0-p4 で走らせる
const mk = async (C = DotHeadless, seed = SEED) => { const H = new C({ seed, quiet: true }); const r = await H.run({ command: 'newSeason', args: CFG }); if (!r.ok) throw new Error('newSeason'); return H; };
const adv = async (H, n) => { const r = await H.run({ command: 'advanceGames', args: { n } }); if (!r.ok) throw new Error('advance ' + JSON.stringify(r.error)); return r; };
const phys = async H => { const r = await H.run({ command: 'setPhysicsMode', args: { mode: 'physics-v1' } }); if (!r.ok) throw new Error('setPhysicsMode ' + JSON.stringify(r.error)); return r; };
const save = async (H, name) => { const f = path.join(tmp, name); const r = await H.run({ command: 'exportSave', args: { path: f } }); if (!r.ok) throw new Error('exportSave'); return f; };
const load = async (C, f) => { const H = new C({ seed: SEED, quiet: true }); const r = await H.run({ command: 'loadSave', args: { path: f } }); return { H, r }; };
const sum4 = H => H.ev('BP4').summary();
const num = x => Number(x) || 0;
// 旧判定の switch（インプレーの打球の判定）の行の範囲（エンジンのソースから読む）
const ENG = fs.readFileSync(path.resolve(hdir) + '/engine.js', 'utf8').split('\n');
const L_SW = ENG.findIndex(s => s.includes('if (bp3z) code = bp3z.code; else switch (r.c) {')) + 1;
const L_END = ENG.findIndex((s, i) => i > L_SW && s.includes("fdE(ctx, F, 'END'")) + 1;
const L_FDE = ENG.findIndex(s => s.startsWith('const fdE = (...a) =>')) + 1;
// 数える仕組み（エンジンの関数を包む。試合の結果・乱数には触れない）
const INSTR = `(function(){
  const C = globalThis.__bp4i = { swN: 0, swNoN: 0, swK: {}, killSwN: 0, killNoN: 0, brlBp3: 0, bbtBp3: 0, apply: 0, applyThrow: 0, codes: {}, lrInplayNoN: 0, lrInplayN: 0 };
  const caller = () => { const s = (new Error()).stack.split('\\n'); for (let i = 3; i < s.length; i++) { const m = s[i].match(/:(\\d+):\\d+\\)?$/); if (!m) continue; const n = +m[1]; if (n === ${L_FDE}) continue; return n; } return 0; };
  const inSw = n => n >= ${L_SW} && n < ${L_END};
  const INP = { GO: 1, FO: 1, LO: 1, '1B': 1, INF: 1, XBH: 1, E: 1 };
  const oE = fdEv; fdEv = function (ctx, F, k) { if (INP[k]) { const n = caller(); if (inSw(n)) { if (ctx && ctx.N) { C.swN++; C.swK[k] = (C.swK[k] || 0) + 1; } else C.swNoN++; } } return oE.apply(this, arguments); };
  const oK = fdKill; fdKill = function (ctx) { const n = caller(); if (inSw(n)) { if (ctx && ctx.N) C.killSwN++; else C.killNoN++; } return oK.apply(this, arguments); };
  const oB = brlP; brlP = function (r) { if (r && r.bp3) C.brlBp3++; return oB.apply(this, arguments); };
  const oT = bbTypeOf; bbTypeOf = function (r) { if (r && r.bp3) C.bbtBp3++; return oT.apply(this, arguments); };
  const oA = bp3Apply; bp3Apply = function () { C.apply++; try { const z = oA.apply(this, arguments); C.codes[z && z.code || '(なし)'] = (C.codes[z && z.code || '(なし)'] || 0) + 1; return z; } catch (e) { C.applyThrow++; throw e; } };
  const oR = leadResponse; leadResponse = function (st) { const o = oR.apply(this, arguments); if (o && o.k === 'inplay') { if (st && st.ctx && st.ctx.N) C.lrInplayN++; else C.lrInplayNoN++; } return o; };
  return [${L_SW}, ${L_END}, ${L_FDE}];
})()`;
const instr = H => H.ev(INSTR);
const C = H => H.ev('globalThis.__bp4i');
const statsChk = H => {
  const N = H._N(), S = N.S, B = H.ev('B'), Pp = H.ev('Pp'), FDI = H.ev('FDI');
  const t = { PA: 0, AB: 0, BB: 0, HBP: 0, SF: 0, SH: 0, H: 0, HR: 0, R: 0, RBI: 0, K: 0 }, p = { H: 0, HR: 0, BB: 0, HBP: 0, R: 0, K: 0, OUT: 0, BF: 0 };
  for (const a of Object.values(S.bs || {})) for (const k in t) t[k] += num(a[B[k]]);
  for (const a of Object.values(S.ps || {})) for (const k in p) p[k] += num(a[Pp[k]]);
  let rs = 0, ra = 0; for (const v of Object.values(S.st || {})) { rs += num(v[3]); ra += num(v[4]); }
  let po = 0, as = 0, e = 0; for (const a of Object.values(S.fs || {})) { po += num(a[FDI.PO]); as += num(a[FDI.A]); e += num(a[FDI.E]); }
  return { t, p, rs, ra, paChk: t.PA - (t.AB + t.BB + t.HBP + t.SF + t.SH), bfChk: p.BF - t.PA, po, as, e, poOut: +(po / Math.max(1, p.OUT)).toFixed(4) };
};
(async () => {
  const t0 = process.hrtime.bigint(); const secs = () => Number((process.hrtime.bigint() - t0) / 1000000000n);
  // ---- BP4-01 既定は legacy・古いセーブ ----
  try {
    const H = await mk(); const s = await H.run({ command: 'getPhysicsStatus' }); const B = H.ev('BP2');
    const a = s.ok && s.mode === 'legacy' && s.inSave === false && s.recording === false && s.decides === false && !B.installed() && !('bpMode' in H._N());
    // O57d（物理の項目がない版）のセーブ
    const O = await mk(D121); await adv(O, 3); const fO = await save(O, 'old_O57d.json');
    const n1 = await load(DotHeadless, fO), o1 = await load(D123, fO); const sN = await n1.H.run({ command: 'getPhysicsStatus' });
    await adv(O, 3); await adv(n1.H, 3); await adv(o1.H, 3);
    const b = n1.r.ok && sN.mode === 'legacy' && sN.decides === false && !n1.r.warnings.some(w => /物理|physics/.test(w)) && st(n1.H) === st(o1.H) && st(n1.H) === st(O);
    // P2（O57e）・P3-1（O57f）の shadow のセーブ
    const res = {};
    for (const [nm, Cls] of [['O57e', D122], ['O57f', D123]]) {
      const X = await mk(Cls); await X.run({ command: 'setPhysicsMode', args: { mode: 'shadow' } }); await adv(X, 2); const f = await save(X, 'shadow_' + nm + '.json');
      const ver = (JSON.parse(fs.readFileSync(f, 'utf8')).state || {}).npb.bpModeVer;
      const y = await load(DotHeadless, f); const sy = await y.H.run({ command: 'getPhysicsStatus' });
      await adv(X, 3); await adv(y.H, 3); const sm = sum4(y.H);
      res[nm] = { ver, load: y.r.ok, mode: sy.mode, modeOk: sy.modeOk, rec: sy.recording, decides: sy.decides, same: st(X) === st(y.H), decided: sm.decided, warn: y.r.warnings.filter(w => /physics/.test(w)) };
    }
    const c = Object.values(res).every(x => x.load && x.mode === 'shadow' && x.modeOk && x.rec && x.decides === false && x.same && x.decided === 0 && !x.warn.length);
    T('BP4-01', '既定は legacy（新しいペナント：セーブに物理の項目がない・包まない・物理で決めない）。O57d（物理なし）のセーブは legacy で読めて、続けて3日進めると O57d・O57f と同じ結果。P2（O57e）・P3-1（O57f）の shadow のセーブは shadow のまま読めて、物理で決めず、続けて3日進めると元の版と同じ結果',
      a && b && c, { newSeason: { mode: s.mode, inSave: s.inSave, decides: s.decides, installed: B.installed() }, O57d: { load: n1.r.ok, mode: sN.mode, warnings: n1.r.warnings, sameAs123: st(n1.H) === st(o1.H), sameAsO57d: st(n1.H) === st(O) }, shadow: res });
  } catch (e) { T('BP4-01', '例外', false, String(e && e.stack || e)); }
  // ---- BP4-02 physics-v1 を選ぶ・セーブの項目・読むだけの命令 ----
  let fPhys = null;
  try {
    const H = await mk(); const r = await phys(H); const s = await H.run({ command: 'getPhysicsStatus' });
    await adv(H, 2); fPhys = await save(H, 'phys.json'); const raw = fs.readFileSync(fPhys, 'utf8'), npb = (JSON.parse(raw).state || {}).npb;
    // P4 から：ゲームの本塁打の記録（hrp の rec[23]：球場・空調・ラッキーゾーン）に、値の出どころの印 phys:1 が入る（飛距離などが物理の打球の値。
    // 旧方式の抽選の値と同じ名前で混ぜないための印）。これは成績の記録で、物理の解決の中身ではない。その印だけを数えて外し（ほかの欄が決まった欄だけか確かめる）、
    // 残りに物理の中身がないかを調べる
    const hrPhys = { n: 0, badKeys: [] }, walkHr = o => { if (!o || typeof o !== 'object') return; if (o.hrp && o.hrp.y) for (const y of Object.values(o.hrp.y)) for (const rec of (y && y.r) || []) { const v = rec && rec[23]; if (v && typeof v === 'object' && 'phys' in v) { hrPhys.n++; if (v.phys !== 1) hrPhys.badKeys.push('phys=' + v.phys); for (const k of Object.keys(v)) if (!['phys', 'pk', 'ac', 'lz', 'in'].includes(k) && hrPhys.badKeys.length < 10) hrPhys.badKeys.push(k); delete v.phys; } } for (const k of Object.keys(o)) if (k !== 'hrp' && o[k] && typeof o[k] === 'object') walkHr(o[k]); };
    const parsed = JSON.parse(raw); walkHr(parsed); const raw2 = JSON.stringify(parsed);
    const leak = ['"bp3', 'legacyC', 'duelDirection', '"phys":', 'inRunners', 'basesWho'].filter(k => raw2.includes(k)).concat(hrPhys.badKeys.length ? ['本塁打の記録の印に決まっていない欄：' + hrPhys.badKeys.join(',')] : []);
    const f0 = full(H), s0 = JSON.stringify(sum4(H)), l0 = hash(JSON.stringify(H.ev('BP2').log({ limit: 1000 }))); const oks = [];
    for (let i = 0; i < 3; i++) for (const c of [['getPhysicsStatus'], ['getPhysicsSummary'], ['getContactLog', { limit: 5 }], ['getPhysicsCoverage'], ['getState']]) { const x = await H.run({ command: c[0], args: c[1] || {} }); oks.push(x.ok); }
    const ro = oks.every(Boolean) && full(H) === f0 && JSON.stringify(sum4(H)) === s0 && hash(JSON.stringify(H.ev('BP2').log({ limit: 1000 }))) === l0;
    const y = await load(DotHeadless, fPhys); const sy = await y.H.run({ command: 'getPhysicsStatus' });
    T('BP4-02', 'physics-v1 は選んだときだけ（setPhysicsMode）。選ぶと物理で決める（decides）。セーブに入るのはモード（bpMode）と版（bpModeVer）の2項目だけで、物理の解決の中身は入らない（P4 から：本塁打の記録の値の出どころの印 phys:1 は成績の記録として入る。その数を書く）。読むだけの命令を3回ずつ読んでも状態・乱数・時計・物理の数が変わらない。セーブを読みこむと physics-v1 にもどる',
      r.ok && r.before === 'legacy' && r.model === MODEL && s.decides === true && s.recording === true && s.saveVer === MODEL && s.commitModel === MODEL && npb.bpMode === 'physics-v1' && npb.bpModeVer === MODEL && !leak.length && ro && y.r.ok && sy.mode === 'physics-v1' && sy.modeOk && sy.decides,
      { set: { ok: r.ok, before: r.before, model: r.model }, status: { decides: s.decides, saveVer: s.saveVer, commitModel: s.commitModel }, save: { bpMode: npb.bpMode, bpModeVer: npb.bpModeVer, leak, bytes: raw.length, hrRecPhysFlag: hrPhys.n }, readOnlySame: ro, reload: { mode: sy.mode, decides: sy.decides } });
  } catch (e) { T('BP4-02', '例外', false, String(e && e.stack || e)); }
  // ---- 主な実行：physics-v1 で6日（BP4-03〜06・12 で使う）と legacy で6日（対照） ----
  let X = null, CX = null, LG = null, CL = null;
  try {
    X = await mk(); await phys(X); instr(X); await adv(X, 6); CX = C(X);
    LG = await mk(); instr(LG); await adv(LG, 6); CL = C(LG);
  } catch (e) { T('BP4-03', '主な実行の例外', false, String(e && e.stack || e)); }
  // ---- BP4-03 決まった結果（同じ種で同じ結果・セーブして読みこんでも同じ） ----
  try {
    const Y = await mk(); await phys(Y); await adv(Y, 6);
    const W = await mk(); await phys(W); await adv(W, 3); await adv(W, 3);
    const Z = await mk(); await phys(Z); await adv(Z, 3); const fz = await save(Z, 'phys_d3.json'); const z2 = await load(DotHeadless, fz); await adv(z2.H, 3);
    const sx = sum4(X), sy = sum4(Y);
    T('BP4-03', '同じ種・同じ操作なら、physics-v1 の結果（成績・順位・乱数・時計・物理で決めた打球の数と内訳）が同じ。3日でセーブして読みこみ、続けて3日進めても、セーブしないで3日＋3日進めたときと同じ結果（advanceGames は1日単位で進むので、6日を1回の命令と3日＋3日は止まる場所がちがうことがある。それは比べない）',
      st(X) === st(Y) && X.w.__detGet() === Y.w.__detGet() && JSON.stringify([sx.decided, sx.applied, sx.codes]) === JSON.stringify([sy.decided, sy.applied, sy.codes]) && st(z2.H) === st(W),
      { x: st(X), y: st(Y), clk: [X.w.__detGet(), Y.w.__detGet()], decided: [sx.decided, sy.decided], noSave3plus3: st(W), reload3plus3: st(z2.H) });
  } catch (e) { T('BP4-03', '例外', false, String(e && e.stack || e)); }
  // ---- BP4-04 反映の数（決めた＝ファウル＋反映、反映の関数の呼び出し＝反映、記録の内訳＝反映の内訳） ----
  try {
    const s = sum4(X), P = X.ev('BP2').summary().play || {};
    const codesB = P.codes || {}; const same = JSON.stringify(Object.keys(s.codes).sort().map(k => [k, s.codes[k]])) === JSON.stringify(Object.keys(codesB).sort().map(k => [k, codesB[k]]));
    const txt = Object.keys(CX.codes); const badTxt = txt.filter(t => !t || t === '(なし)' || /undefined|null|NaN/.test(t));
    T('BP4-04', '物理で決めた打球の数＝ファウルにした数＋打席の終わりに反映した数。反映の関数（bp3Apply）の呼び出しの数＝反映した数で、失敗は0。物理の記録（getPhysicsSummary の play）の内訳と反映の内訳が同じ。結果の文字に空・undefined がない',
      s.decided > 0 && s.decided === s.foul + s.applied && s.errors === 0 && CX.apply === s.applied && CX.applyThrow === 0 && same && !badTxt.length,
      { decided: s.decided, foul: s.foul, applied: s.applied, skipped: s.skipped, errors: s.errors, applyCalls: CX.apply, applyThrow: CX.applyThrow, codes: s.codes, playCodes: codesB, texts: txt.length, badTxt, sampleTxt: txt.slice(0, 30) });
  } catch (e) { T('BP4-04', '例外', false, String(e && e.stack || e)); }
  // ---- BP4-05 二重の判定がない ----
  try {
    const s = sum4(X);
    const ok = (s.skipped === 0 ? CX.swN === 0 : true) && CX.killSwN === 0 && CX.brlBp3 === 0 && CX.bbtBp3 === 0 && CL.swN > 0 && CL.brlBp3 === 0;
    T('BP4-05', '二重の判定がない：physics-v1 の試合（ゲームのデータ N がある試合）で、旧判定のインプレーの打球の処理（守備の担当の抽選・走者の進塁・併殺・失策の抽選の switch の、インプレーの打球の分かれ：ゴロ・フライ・ライナー・安打・内野安打・長打・失策）を1回も通らない（三振は switch の中だが、インプレーではないので数えない）。走者のアウトの記録（fdKill）も旧判定の場所から呼ばれない。打球の種類（bbTypeOf）・バレル（brlP）の抽選を物理の打球でしない。対照の legacy では switch を通る（数える仕組みが動いている）',
      ok, { switchInPhysGames: CX.swN, switchKinds: CX.swK, killInSwitch: CX.killSwN, bbTypeOfOnPhys: CX.bbtBp3, brlPOnPhys: CX.brlBp3, skipped: s.skipped, legacyControlSwitch: CL.swN, legacyKinds: CL.swK, lines: [L_SW, L_END] });
  } catch (e) { T('BP4-05', '例外', false, String(e && e.stack || e)); }
  // ---- BP4-06 成績の整合 ----
  try {
    const a = statsChk(X), b = statsChk(LG);
    const ok = a.paChk === 0 && a.bfChk === 0 && a.t.H === a.p.H && a.t.HR === a.p.HR && a.t.BB === a.p.BB && a.t.HBP === a.p.HBP && a.t.K === a.p.K && a.t.R === a.p.R && a.t.R === a.rs && a.rs === a.ra && a.t.RBI <= a.t.R && a.poOut >= 0.995 && a.poOut <= 1.0005;
    T('BP4-06', 'physics-v1 で6日のあとの成績の整合：打席＝打数＋四球＋死球＋犠飛＋犠打、打者の打席＝投手の対戦打者、打者と投手の安打・本塁打・四球・死球・三振・得点が同じ、打者の得点の合計＝チームの得点＝チームの失点、打点≦得点、刺殺÷アウト＝0.995〜1.0005（対照の legacy の値も記録）',
      ok, { phys: a, legacy: { paChk: b.paChk, bfChk: b.bfChk, poOut: b.poOut, H: b.t.H, HR: b.t.HR, R: b.t.R, E: b.e, PA: b.t.PA } });
  } catch (e) { T('BP4-06', '例外', false, String(e && e.stack || e)); }
  // ---- BP4-07 障害の注入（contact・resolve・commit） ----
  try {
    const Ct = await mk(); await phys(Ct); await adv(Ct, 2); await adv(Ct, 1); const want = st(Ct), wantS = sum4(Ct);
    const rows = {};
    for (const pt of ['contact', 'resolve', 'commit']) {
      const H = await mk(); await phys(H); await adv(H, 2);
      const f0 = full(H), s0 = JSON.stringify(sum4(H)), b0 = H.ev('BP2').summary().n, lg0 = H.ev('BP2').log({ limit: 1 }).total;
      H.ev('BP4').inject(pt); const r = await H.run({ command: 'advanceGames', args: { n: 1 } });
      const msg = JSON.stringify(r.error || {});
      const back = full(H) === f0 && JSON.stringify(sum4(H)) === s0 && H.ev('BP2').summary().n === b0 && H.ev('BP2').log({ limit: 1 }).total === lg0;
      const injLeft = H.ev('BP4_S.inject');
      const r2 = await H.run({ command: 'advanceGames', args: { n: 1 } }); const s2 = sum4(H);
      rows[pt] = { failed: r.ok === false, code: r.error && r.error.code, hasBP3: /BP3_COMMIT/.test(msg), point: msg.includes(pt), stateUnchanged: r.stateUnchanged, back, injLeft, rerunOk: r2.ok, sameAsControl: st(H) === want, decided: [s2.decided, wantS.decided], msg: msg.slice(0, 200) };
    }
    T('BP4-07', '障害の注入（打球の記録の前・解決のあと・反映の途中）：命令はエラー（BP3_COMMIT）で止まり、旧判定に置きかえない。セーブの状態・乱数・時計・物理の数・記録が命令の前と同じにもどる。もう一度同じ命令を実行すると、障害のない対照と同じ結果になる',
      Object.values(rows).every(x => x.failed && x.hasBP3 && x.point && x.stateUnchanged === true && x.back && x.injLeft === null && x.rerunOk && x.sameAsControl && x.decided[0] === x.decided[1]), rows);
  } catch (e) { T('BP4-07', '例外', false, String(e && e.stack || e)); }
  // ---- BP4-08 版のちがう physics-v1 のセーブ ----
  try {
    const raw = JSON.parse(fs.readFileSync(fPhys, 'utf8')); (raw.state || raw).npb.bpModeVer = 'bp-1.0-p3-1x'; const fv = path.join(tmp, 'phys_oldver.json'); fs.writeFileSync(fv, JSON.stringify(raw));
    const v = await load(DotHeadless, fv); const sv = await v.H.run({ command: 'getPhysicsStatus' }); const f0 = full(v.H);
    const r = await v.H.run({ command: 'advanceGames', args: { n: 1 } }); const back = full(v.H) === f0 && v.H._N().bpModeVer === 'bp-1.0-p3-1x';
    const re = await v.H.run({ command: 'setPhysicsMode', args: { mode: 'physics-v1' } }); const s2 = await v.H.run({ command: 'getPhysicsStatus' }); const r2 = await v.H.run({ command: 'advanceGames', args: { n: 1 } });
    T('BP4-08', '版のちがう physics-v1 のセーブ：読みこむときに警告を出し、状態は「版がちがう」（物理で決めない）。進めるとエラー（BP3_COMMIT）で止まり、状態は命令の前のまま（セーブの版も黙って書きかえない）。physics-v1 を選びなおすと今の版になり、進められる',
      v.r.ok && v.r.warnings.some(w => /physics-v1 のモデルの版/.test(w)) && sv.mode === 'physics-v1' && sv.modeOk === false && sv.decides === false && r.ok === false && /BP3_COMMIT/.test(JSON.stringify(r.error)) && r.stateUnchanged === true && back && re.ok && s2.modeOk && s2.saveVer === MODEL && r2.ok,
      { warnings: v.r.warnings, status: { mode: sv.mode, modeOk: sv.modeOk, decides: sv.decides }, adv: { ok: r.ok, err: JSON.stringify(r.error).slice(0, 220), stateUnchanged: r.stateUnchanged, back }, reselect: { ok: re.ok, saveVer: s2.saveVer, advOk: r2.ok } });
  } catch (e) { T('BP4-08', '例外', false, String(e && e.stack || e)); }
  // ---- BP4-09 legacy にもどす ----
  try {
    const H = await mk(); await phys(H); await adv(H, 3);
    const r = await H.run({ command: 'setPhysicsMode', args: { mode: 'legacy' } }); const B = H.ev('BP2'); const inst = B.installed(); const N = H._N();
    instr(H); const pa0 = statsChk(H).t.PA;
    await adv(H, 3); const c = C(H), s = sum4(H), pa1 = statsChk(H).t.PA;
    const f = await save(H, 'back_legacy.json'); const raw = JSON.parse(fs.readFileSync(f, 'utf8')); const npb = (raw.state || raw).npb;
    const y = await load(DotHeadless, f); await adv(H, 2); await adv(y.H, 2);
    T('BP4-09', 'physics-v1 から legacy にもどす：包みを外し、セーブから物理の項目が消える。それより後の試合は旧判定（switch を通る・物理で決めない）。それまでの成績はそのまま残り、増えていく。もどしたあとのセーブを読みこんで進めても、続けたときと同じ結果',
      r.ok && r.before === 'physics-v1' && !inst && !('bpMode' in N) && !('bpMode' in npb) && !('bpModeVer' in npb) && c.swN > 0 && s.decided === 0 && pa1 > pa0 && pa0 > 0 && st(H) === st(y.H),
      { set: { ok: r.ok, before: r.before }, installed: inst, inSave: 'bpMode' in npb, switchAfter: c.swN, decidedAfter: s.decided, PA: [pa0, pa1], reloadSame: st(H) === st(y.H) });
  } catch (e) { T('BP4-09', '例外', false, String(e && e.stack || e)); }
  // ---- BP4-10 shadow は legacy と同じ結果（この版でも） ----
  try {
    const A = await mk(); await adv(A, 4); const Bh = await mk(); await Bh.run({ command: 'setPhysicsMode', args: { mode: 'shadow' } }); await adv(Bh, 4); const sm = Bh.ev('BP2').summary(), s4 = sum4(Bh);
    T('BP4-10', 'この版（O57g）でも shadow は legacy と同じ結果（成績・順位・乱数・時計）。shadow は記録する（記録の数・解決の数がある）が、物理で決めない（decided＝0）',
      st(A) === st(Bh) && A.w.__detGet() === Bh.w.__detGet() && sm.n > 0 && sm.play && sm.play.n > 0 && s4.decided === 0 && s4.applied === 0,
      { legacy: st(A), shadow: st(Bh), clk: [A.w.__detGet(), Bh.w.__detGet()], n: sm.n, playN: sm.play && sm.play.n, decided: s4.decided });
  } catch (e) { T('BP4-10', '例外', false, String(e && e.stack || e)); }
  // ---- BP4-11 カバレッジ ----
  try {
    const H = await mk(); const f0 = full(H); const cv = await H.run({ command: 'getPhysicsCoverage' });
    const items = cv.commit && cv.commit.items || [], keys = ['optin', 'path', 'stats', 'fielding', 'abilities', 'foul', 'text', 'error', 'save', 'calib'];
    const path_ = (items.find(x => x.k === 'path') || {}).t || '';
    T('BP4-11', 'getPhysicsCoverage の commit：モデルの版と、選び方・対象の経路・成績・守備・特殊能力・ファウル・文字・エラー・セーブ・係数の10項目を、状態（仕様・一部・未対応・仮）つきで返す。対象の経路には「N を持たない試合は旧経路」と書く。読んでも状態・乱数・時計が変わらない',
      cv.ok && cv.commit && cv.commit.model === MODEL && keys.every(k => items.some(x => x.k === k && x.t && x.st)) && /旧経路/.test(path_) && /N/.test(path_) && full(H) === f0,
      { model: cv.commit && cv.commit.model, items: items.map(x => x.k + '：' + x.st) });
  } catch (e) { T('BP4-11', '例外', false, String(e && e.stack || e)); }
  // ---- BP4-12 N を持たない試合（P3-2 の対象外）を隠さない ----
  try {
    const s = sum4(X), lr = s.legacyRoute || {};
    T('BP4-12', 'physics-v1 のセーブでも、ゲームのデータ（N）を持たない試合（交流試合など）は旧経路で決める（P3-2 の対象外）。その数を状態（commit.legacyRoute）に出し、実際の数（その試合のインプレーの打球の数）と同じ。公式戦など N のある試合のインプレーの打球は、すべて物理で決める（N のある試合でインプレーになった打球の数＝反映した数＋対象外の数。物理のファウルはインプレーにならない）',
      lr.n === CX.lrInplayNoN && lr.n > 0 && s.applied + s.skipped === CX.lrInplayN,
      { legacyRoute: lr.n, byKind: lr.byKind, counted: CX.lrInplayNoN, switchInNoN: CX.swNoN, decided: s.decided, applied: s.applied, inplayN: CX.lrInplayN, skipped: s.skipped });
  } catch (e) { T('BP4-12', '例外', false, String(e && e.stack || e)); }
  const pass = R.filter(r => r.st === 'PASS').length, fail = R.filter(r => r.st === 'FAIL').length;
  fs.writeFileSync(outF, JSON.stringify({ R, pass, fail, sec: secs() }, null, 1)); process.stdout.write(`${pass}/${pass + fail} PASS（${secs()} 秒）\n`); process.exit(0);
})().catch(e => { process.stdout.write('ERR ' + e.stack + '\n'); process.exit(1); });
