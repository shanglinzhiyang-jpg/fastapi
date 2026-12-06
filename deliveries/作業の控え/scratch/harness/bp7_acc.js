// BASEBALL PHYSICS 1.0 — P6（校正）の受入試験（69章 BP-129〜144 のうち、ここで確かめられるもの）と、P5 の版との互換
// node bp7_acc.js <headless(P6)> <headless(P5：納品89の版)> <ballset.json> <outDir>
// A：互換（legacy・shadow が P5 と同じ・P5 の physics-v1 のセーブ・障害・解除）。B：能力の向き（決まった打球の組）。C：打者の型ごとの打球（生成）。D：記録の切りかえ（BP-138）
// 決まった打球の組は physics-v1 の試合の打球を書き出したもの（bp7_fixed.js make）。能力の値はこの試験のために決めた値（実在の選手の記録ではない）。
const path = require('path'), fs = require('fs'), crypto = require('crypto');
const [hNew, hOld, setF, outDir] = process.argv.slice(2);
const { DotHeadless: DN } = require(path.resolve(hNew) + '/headless-api.js');
const { DotHeadless: DO } = require(path.resolve(hOld) + '/headless-api.js');
fs.mkdirSync(outDir, { recursive: true });
const R = []; const T = (id, d, ok, v) => { const s = ok === true ? 'PASS' : ok === false ? 'FAIL' : ok; R.push({ id, d, st: s, v }); console.log(`${s} ${id} ${d} ${JSON.stringify(v === undefined ? null : v).slice(0, 1800)}`); };
const hash = s => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16);
const full = H => hash(JSON.stringify(H.G.state));
const mk = async (C, seed, team, extra) => { const H = new C({ seed, quiet: true }); const r = await H.run({ command: 'newSeason', args: Object.assign({ team }, extra || {}) }); if (!r.ok) throw new Error('newSeason ' + JSON.stringify(r)); return H; };
const adv = async (H, n) => { let f = 0; for (let i = 0; i < n; i++) { const r = await H.run({ command: 'advanceGames', args: { n: 1 } }); if (!r.ok) f++; } return f; };
const mode = async (H, m) => { const r = await H.run({ command: 'setPhysicsMode', args: { mode: m } }); if (!r.ok) throw new Error('setPhysicsMode ' + JSON.stringify(r)); return r; };
const stripMs = x => { const y = JSON.parse(JSON.stringify(x || {})); const rm = o => { if (!o || typeof o !== 'object') return; for (const k of Object.keys(o)) { if (/^ms/.test(k)) delete o[k]; else rm(o[k]); } }; rm(y); delete y.ok; return y; };
(async () => {
  const st0 = await (async () => { const H = new DN({ seed: 1, quiet: true }); await H.run({ command: 'newSeason', args: { team: 'G' } }); return H.run({ command: 'getPhysicsStatus' }); })();
  console.log('models', JSON.stringify({ commit: st0.commitModel, play: st0.play, physics: st0.physics, shadow: st0.model, map: st0.mapModel, extras: st0.extrasModel, cfg: st0.cfgHash }));
  // ================= A：互換 =================
  // BP7-01：legacy・shadow は P5 の版と、ゲームの状態全体・乱数が同じ（試合の結果を変えない）。shadow の診断（物理の集計）は係数が変わったので変わる
  for (const [m, seed, team, days] of [['legacy', 31, 'G', 15], ['shadow', 32, 'T', 15]]) {
    try {
      const a = await mk(DN, seed, team), b = await mk(DO, seed, team);
      if (m !== 'legacy') { await mode(a, m); await mode(b, m); }
      const fa = await adv(a, days), fb = await adv(b, days);
      const sa = m !== 'legacy' ? await a.run({ command: 'getPhysicsSummary' }) : null, sb = m !== 'legacy' ? await b.run({ command: 'getPhysicsSummary' }) : null;
      const same = full(a) === full(b) && JSON.stringify(a._rngState()) === JSON.stringify(b._rngState()) && fa === 0 && fb === 0;
      T('BP7-01', `${m}（${team}・種${seed}・${days}日）：P6 の版と P5 の版（納品89）で、ゲームの状態全体・乱数が同じ（P6 は physics-v1 の係数だけを変えた）`, same,
        { state: [full(a), full(b)], rng: JSON.stringify(a._rngState()) === JSON.stringify(b._rngState()), fails: [fa, fb], diag: sa ? { n: [sa.n, sb.n], playModel: [sa.play && sa.play.model, sb.play && sb.play.model], diagSame: hash(JSON.stringify(stripMs(sa))) === hash(JSON.stringify(stripMs(sb))), playCodesP6: sa.play && sa.play.codes, playCodesP5: sb.play && sb.play.codes } : null });
    } catch (e) { T('BP7-01', `${m} 例外`, false, String(e && e.stack || e)); }
  }
  // BP7-02：P5 の版の physics-v1 のセーブ（版 bp-1.0-p4）：P6 の版では黙って進めない（状態は「おかしい」・進めるとエラーで止まり状態は命令の前のまま）。選びなおすと今の版で進む
  try {
    const O = await mk(DO, 41, 'D'); await mode(O, 'physics-v1'); await adv(O, 1); const f = path.join(outDir, 'p5_phys.save.json'); await O.run({ command: 'exportSave', args: { path: f } });
    const H = new DN({ seed: 41, quiet: true }); const l = await H.run({ command: 'loadSave', args: { path: f } }); const s1 = await H.run({ command: 'getPhysicsStatus' }); const h0 = full(H), r0 = JSON.stringify(H._rngState());
    const a1 = await H.run({ command: 'advanceGames', args: { n: 1 } }); const h1 = full(H), r1 = JSON.stringify(H._rngState());
    const re = await H.run({ command: 'setPhysicsMode', args: { mode: 'physics-v1' } }); const s2 = await H.run({ command: 'getPhysicsStatus' }); const a2 = await H.run({ command: 'advanceGames', args: { n: 1 } });
    T('BP7-02', 'P5 の版（納品89）の physics-v1 のセーブ（版 bp-1.0-p4）：P6 の版で読める・状態は「版がちがう」（modeOk:false・理由つき）・進めるとエラーで止まり状態と乱数は命令の前と同じ（黙って今の版や旧判定で進めない）・physics-v1 を選びなおすと今の版で進む',
      l.ok && s1.modeOk === false && /版/.test(String(s1.modeError)) && !a1.ok && h0 === h1 && r0 === r1 && re.ok && s2.modeOk && s2.saveVer === st0.commitModel && a2.ok,
      { load: l.ok, status: { ok: s1.modeOk, ver: s1.saveVer, err: String(s1.modeError).slice(0, 160) }, adv: a1.ok ? 'ok' : JSON.stringify(a1.error).slice(0, 220), unchanged: h0 === h1 && r0 === r1, reselect: re.ok, after: { ok: s2.modeOk, ver: s2.saveVer }, adv2: a2.ok });
  } catch (e) { T('BP7-02', '例外', false, String(e && e.stack || e)); }
  // BP7-03（BP-140）：障害の注入（打球の記録の前・解決のあと・反映の途中）。エラーで止まり、旧判定に置きかえない。状態は命令の前と同じ
  try {
    const rows = {};
    for (const pt of ['contact', 'resolve', 'commit']) {
      const H = await mk(DN, 43, 'G'); await mode(H, 'physics-v1'); await adv(H, 2);
      const f0 = full(H), r0 = JSON.stringify(H._rngState()); H.ev('BP4').inject(pt); const r = await H.run({ command: 'advanceGames', args: { n: 1 } });
      const msg = JSON.stringify(r.error || {}); rows[pt] = { failed: r.ok === false, bp3: /BP3_COMMIT/.test(msg), back: full(H) === f0 && JSON.stringify(H._rngState()) === r0, rerun: (await H.run({ command: 'advanceGames', args: { n: 1 } })).ok };
    }
    T('BP7-03', 'BP-140：physics-v1 の途中の障害（3か所）で、命令はエラー（BP3_COMMIT）で止まり、黙って旧確率へ置きかえない。状態と乱数は命令の前にもどり、もう一度進められる', Object.values(rows).every(x => x.failed && x.bp3 && x.back && x.rerun), rows);
  } catch (e) { T('BP7-03', '例外', false, String(e && e.stack || e)); }
  // BP7-04（BP-143）：physics-v1 を解除（legacy にもどす）と、旧経路で正常に進む。解除したあとの結果は、同じ状態から legacy で進めたものと同じ。物理の記録は増えない
  try {
    const H = await mk(DN, 44, 'C'); await mode(H, 'physics-v1'); await adv(H, 3); await mode(H, 'legacy');
    const f = path.join(outDir, 'p6_off.save.json'); await H.run({ command: 'exportSave', args: { path: f } });
    const sumN0 = (await H.run({ command: 'getPhysicsStatus' })); const fa = await adv(H, 3); const st = await H.run({ command: 'getPhysicsStatus' });
    const H2 = new DN({ seed: 44, quiet: true }); await H2.run({ command: 'loadSave', args: { path: f } }); const fb = await adv(H2, 3);
    const tm = await H.run({ command: 'getTeamStats' });
    T('BP7-04', 'BP-143：physics-v1 を legacy にもどしたあと、旧経路で3日進む（失敗 0）。セーブに物理のモードが残らない。同じセーブを読みこんで legacy で進めたものと状態が同じ。もどしたあとは物理は結果を決めない（decides:false）',
      fa === 0 && fb === 0 && st.mode === 'legacy' && st.inSave === false && st.decides === false && full(H) === full(H2), { fails: [fa, fb], status: { mode: st.mode, inSave: st.inSave, decides: st.decides, recording: st.recording }, same: full(H) === full(H2), team: tm.ok });
  } catch (e) { T('BP7-04', '例外', false, String(e && e.stack || e)); }
  // ================= D：打球ごとの記録の切りかえ（BP-138） =================
  try {
    const run = async on => { const H = await mk(DN, 45, 'G'); await mode(H, 'physics-v1'); if (!on) { const r = await H.run({ command: 'setPhysicsTrace', args: { on: false } }); if (!r.ok) throw new Error(JSON.stringify(r)); }
      if (global.gc) global.gc(); const m0 = process.memoryUsage().heapUsed; const t0 = process.hrtime.bigint(); const f = await adv(H, 12); const sec = Number(process.hrtime.bigint() - t0) / 1e9;
      const s = await H.run({ command: 'getPhysicsSummary' }); const logBytes = JSON.stringify(H.ev('BP2_S.log')).length; if (global.gc) global.gc(); const m1 = process.memoryUsage().heapUsed;
      const sv = path.join(outDir, `trace_${on}.save.json`); await H.run({ command: 'exportSave', args: { path: sv } });
      return { f, sec: +sec.toFixed(1), state: full(H), rng: JSON.stringify(H._rngState()), sum: hash(JSON.stringify(Object.assign(stripMs(s), { logKept: 0, trace: 0 }))), logKept: s.logKept, trace: s.trace, logBytes, heapMB: +((m1 - m0) / 1048576).toFixed(1), saveBytes: fs.statSync(sv).size }; };
    const on = await run(true), off = await run(false);
    const bad = await (async () => { const H = await mk(DN, 45, 'G'); return H.run({ command: 'setPhysicsTrace', args: { on: 'no' } }); })();
    T('BP7-05', 'BP-138：打球ごとの記録を切る（setPhysicsTrace on:false）と、記録の容量が 0 になる。試合の状態・乱数・集計（記録の件数の欄を除く）・セーブの大きさは同じ。速さと記録の容量を比べる。on が true/false でなければ断る',
      on.f === 0 && off.f === 0 && on.state === off.state && on.rng === off.rng && on.sum === off.sum && on.saveBytes === off.saveBytes && off.logKept === 0 && off.trace === false && on.logKept > 0 && !bad.ok && bad.error.code === 'BAD_ARGS',
      { on: { sec: on.sec, logKept: on.logKept, logMB: +(on.logBytes / 1048576).toFixed(2), heapMB: on.heapMB, save: on.saveBytes }, off: { sec: off.sec, logKept: off.logKept, logMB: +(off.logBytes / 1048576).toFixed(2), heapMB: off.heapMB, save: off.saveBytes }, sameState: on.state === off.state, sameSum: on.sum === off.sum, bad: bad.ok ? 'ok' : bad.error.code });
  } catch (e) { T('BP7-05', '例外', false, String(e && e.stack || e)); }
  // ================= B：能力の向き（決まった打球の組・同じ打球） =================
  const set = JSON.parse(fs.readFileSync(setF, 'utf8'));
  const H = await mk(DN, 1, 'G'); H._act(); const BP3 = H.ev('BP3'), BP = H.ev('BP'), POS = H.ev('BP3_POS'), ABK = H.ev('BP3_ABK');
  const ab = x => { const o = {}; for (const k of ABK) o[k] = 50; return Object.assign(o, x || {}); };
  const OF = { LF: 1, CF: 1, RF: 1 };
  const play = (C) => {
    const out = { n: 0, H: 0, IFH: 0, XBH: 0, E: 0, ROE: 0, bip: 0, runs: 0, r1to3: 0, r1n: 0, r2home: 0, r2n: 0, outsBases: 0, err: 0 };
    for (let i = 0; i < set.balls.length; i++) {
      const b = set.balls[i]; const fielders = {};
      for (const p of POS) fielders[p] = { id: 'F' + p, ab: ab(Object.assign({}, C.fld || {}, OF[p] ? C.of || {} : C.inf || {}, (C.pos || {})[p] || {})), apt: 1 };
      const rs = (C.runners || [0, 0, 0]).map((x, k) => x ? { id: 'R' + (k + 1), ab: ab(C.run) } : null);
      let res; try { res = BP3.resolve({ key: ['acc', String(i)], launch: { v: b.v, th: b.th, ph: b.ph, back: b.back, side: b.side }, geo: BP.PARK_STD, fielders, batter: { id: 'B', ab: ab(C.bat) }, side: b.bs || 'R', runners: rs, outs: C.outs || 0, shift: '', hitRun: false, pull: 50 }); } catch (e) { out.err++; continue; }
      if (!res.ok) { out.err++; continue; }
      const pc = BP3.physCode(res); out.n++; if (pc === 'HR' || pc === 'FOUL') continue; out.bip++;
      if (/^(1B|2B|3B)/.test(pc)) out.H++; if (pc === '1B内') out.IFH++; if (/^(2B|3B)/.test(pc)) out.XBH++; out.E += res.credits.E.length; if (pc === 'ROE') out.ROE++; out.runs += res.runs.length;
      if (/^1B/.test(pc) && rs[0]) { out.r1n++; if (res.basesWho[2] === 'R1' || res.runs.some(x => (x.id || x.who) === 'R1')) out.r1to3++; }
      if (/^1B/.test(pc) && rs[1]) { out.r2n++; if (res.runs.some(x => (x.id || x.who) === 'R2')) out.r2home++; }
      out.outsBases += res.outs.filter(o => o && o.who && o.who !== 'B').length;
    }
    const r = (a, b) => +(a / Math.max(1, b)).toFixed(4);
    return { n: out.n, err: out.err, BABIP: r(out.H, out.bip), IFH: r(out.IFH, out.bip), XBH: r(out.XBH, out.bip), E: r(out.E, out.bip), runs: r(out.runs, out.bip), r1to3: r(out.r1to3, out.r1n), r1n: out.r1n, r2home: r(out.r2home, out.r2n), r2n: out.r2n, outsBases: r(out.outsBases, out.bip) };
  };
  try {
    const lo = play({ fld: { rng: 30 } }), hi = play({ fld: { rng: 70 } });
    T('BP7-10', 'BP-133（能力の向き）：守る9人の守備範囲（rng）30→70 で、同じ打球の BABIP が下がる', hi.BABIP < lo.BABIP && lo.err === 0 && hi.err === 0, { rng30: lo, rng70: hi });
    const s1 = play({ fld: { spd: 30 } }), s2 = play({ fld: { spd: 70 } });
    T('BP7-11', '守る9人の走力（spd）30→70 で BABIP が下がる', s2.BABIP < s1.BABIP, { spd30: s1.BABIP, spd70: s2.BABIP });
    const e1 = play({ fld: { fld: 30, hnd: 30, thr: 30 } }), e2 = play({ fld: { fld: 70, hnd: 70, thr: 70 } });
    T('BP7-12', '守る9人の捕球・ハンドリング・送球（fld・hnd・thr）30→70 で、同じ打球の失策が減る', e2.E < e1.E, { low: { E: e1.E, ROE: e1, }, high: { E: e2.E } });
    const a1 = play({ of: { arm: 30 }, runners: [0, 1, 0] }), a2 = play({ of: { arm: 70 }, runners: [0, 1, 0] });
    T('BP7-13', '外野手の肩（arm）30→70 で、二塁走者が単打で生還する割合が下がり、打者の長打（二塁打・三塁打）も減る（走者・打者が肩を見て判断する）', a2.r2home < a1.r2home && a2.XBH <= a1.XBH, { arm30: { r2home: a1.r2home, n: a1.r2n, XBH: a1.XBH, runs: a1.runs }, arm70: { r2home: a2.r2home, n: a2.r2n, XBH: a2.XBH, runs: a2.runs } });
    const b1 = play({ bat: { spd: 30, run: 30 } }), b2 = play({ bat: { spd: 70, run: 70 } });
    T('BP7-14', 'BP-134：打者の走力（spd・run）30→70 で、内野安打と長打（二塁打・三塁打）が増える', b2.IFH > b1.IFH && b2.XBH > b1.XBH, { spd30: { IFH: b1.IFH, XBH: b1.XBH, BABIP: b1.BABIP }, spd70: { IFH: b2.IFH, XBH: b2.XBH, BABIP: b2.BABIP } });
    const c1 = play({ run: { spd: 30, run: 30 }, runners: [1, 0, 0] }), c2 = play({ run: { spd: 70, run: 70 }, runners: [1, 0, 0] });
    const d1 = play({ run: { spd: 30, run: 30 }, runners: [0, 1, 0] }), d2 = play({ run: { spd: 70, run: 70 }, runners: [0, 1, 0] });
    T('BP7-15', 'BP-134：走者の走力 30→70 で、単打での一塁→三塁と二塁→本塁の割合が上がる。走塁死（打者以外のアウト）の割合も比べる', c2.r1to3 > c1.r1to3 && d2.r2home > d1.r2home,
      { r1: { spd30: { to3: c1.r1to3, n: c1.r1n, outs: c1.outsBases }, spd70: { to3: c2.r1to3, n: c2.r1n, outs: c2.outsBases } }, r2: { spd30: { home: d1.r2home, n: d1.r2n, outs: d1.outsBases }, spd70: { home: d2.r2home, n: d2.r2n, outs: d2.outsBases } } });
    // BP7-16：捕球の技術（hnd）が高い内野手ほど、併殺（一塁走者・無死のゴロ）が増える（P6 で持ちかえの下限 trLo・pivotLo を下げて、技術の差が消えないようにした）
    const dpr = C => { let n = 0, dp = 0; for (let i = 0; i < set.balls.length; i++) { const b = set.balls[i]; if (b.th >= 10) continue; const fielders = {}; for (const p of POS) fielders[p] = { id: 'F' + p, ab: ab(OF[p] ? {} : C), apt: 1 };
      let res; try { res = BP3.resolve({ key: ['dp', String(i)], launch: { v: b.v, th: b.th, ph: b.ph, back: b.back, side: b.side }, geo: BP.PARK_STD, fielders, batter: { id: 'B', ab: ab() }, side: b.bs || 'R', runners: [{ id: 'R1', ab: ab() }, null, null], outs: 0, shift: '', hitRun: false, pull: 50 }); } catch (e) { continue; } if (!res.ok) continue; const pc = BP3.physCode(res); if (pc === 'HR' || pc === 'FOUL') continue; n++; if (res.flags.dp) dp++; } return { n, dp: +(dp / Math.max(1, n)).toFixed(4) }; };
    const h50 = dpr({ hnd: 50 }), h70 = dpr({ hnd: 70 }), h90 = dpr({ hnd: 90 });
    T('BP7-16', 'P6（持ちかえの下限）：内野手の捕球の技術（hnd）50→70→90 で、同じゴロ（一塁走者・無死）の併殺の割合が上がる（P5 の下限のままだと 70 と 90 で差がなくなる）', h50.dp < h70.dp && h70.dp < h90.dp, { hnd50: h50, hnd70: h70, hnd90: h90 });
    // BP7-17（参考）：内野手の反応は 09章の下限（0.15 秒）で止まる。開幕時の全球団の内野手のうち、下限で止まる人の割合
    const Hk = await mk(DN, 2, 'G'); Hk._act(); const Nk = Hk._N(), Kk = Hk.ev('BP3_K'); let nIF = 0, nClamp = 0;
    for (const p of Object.values(Nk.L.players || {})) { if (!/^(1B|2B|3B|SS)$/.test(String(p.pos || ''))) continue; nIF++; const g = k => Number.isFinite(+p[k]) ? +p[k] : 50; const r = Kk.reactIF - Kk.kReactJmp * (g('jmp') - 50) - Kk.kReactJud * (g('jud') - 50); if (r <= Kk.reactLo) nClamp++; }
    T('BP7-17', '（参考）内野手の反応の下限（09章の 0.15 秒）：開幕時の全選手のうち内野が本職の選手で、跳躍・判断から計算した反応が下限で止まる人の割合（止まる人どうしは反応の差がない。走る速さ・加速の差は残る）', 'INFO', { infielders: nIF, clamped: nClamp, share: +(nClamp / Math.max(1, nIF)).toFixed(3), reactIF: Kk.reactIF, reactLo: Kk.reactLo });
  } catch (e) { T('BP7-1x', '例外', false, String(e && e.stack || e)); }
  // ================= C：打者の型ごとの打球（BP-132）：同じ乱数の並びで、打者の能力だけを変える =================
  try {
    const BP2 = H.ev('BP2');
    const mul = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const gen = (b, side) => { const rnd = mul(12345), A = { n: 0, v: 0, th: 0, gb: 0, fb: 0, pull: 0, hard: 0 }; for (let i = 0; i < 4000; i++) { const g = BP2.generate({ b: Object.assign({ con: 50, pow: 50, trajX: 50, bct: 50, pull: 50 }, b), p: { gb: 50 }, q: { u: 0.5, v: 0.5 }, swing: '', side: side || 'R', stuff: 0 }, rnd); A.n++; A.v += g.vKmh; A.th += g.th; if (g.th < 10) A.gb++; if (g.th >= 25 && g.th < 50) A.fb++; if ((side === 'L' ? g.ph : -g.ph) > 15) A.pull++; if (g.vKmh >= 153) A.hard++; } const r = x => +(x / A.n).toFixed(3); return { v: +(A.v / A.n).toFixed(1), th: +(A.th / A.n).toFixed(1), gb: r(A.gb), fb: r(A.fb), pull: r(A.pull), hard: r(A.hard) }; };
    const P = { p30: gen({ pow: 30 }), p50: gen({ pow: 50 }), p80: gen({ pow: 80 }) };
    const Tj = { t30: gen({ trajX: 30 }), t70: gen({ trajX: 70 }) };
    const Pl = { pull30: gen({ pull: 30 }), pull70: gen({ pull: 70 }), pull70L: gen({ pull: 70 }, 'L') };
    const Cn = { con30: gen({ con: 30 }), con70: gen({ con: 70 }) };
    T('BP7-20', 'BP-132：打者の型ごとの打球（同じ乱数の並び4000球）：パワー 30→50→80 で平均の初速と強い打球（153km/h 以上）の割合が上がる。弾道 30→70 で平均の角度が上がりゴロが減る。引っぱり 30→70 で引っぱり方向（15度より外）が増える（左打者も同じ向き）。ミート 30→70 で平均の初速が上がる（芯に近い）',
      P.p30.v < P.p50.v && P.p50.v < P.p80.v && P.p30.hard < P.p80.hard && Tj.t30.th < Tj.t70.th && Tj.t30.gb > Tj.t70.gb && Pl.pull30.pull < Pl.pull70.pull && Pl.pull70L.pull > Pl.pull30.pull && Cn.con30.v < Cn.con70.v, { pow: P, traj: Tj, pull: Pl, con: Cn });
  } catch (e) { T('BP7-20', '例外', false, String(e && e.stack || e)); }
  // ================= coverage（BP-144 の材料）：未対応・一部・簡略の一覧を出す =================
  try {
    const cv = await H.run({ command: 'getPhysicsCoverage' }); const L = []; for (const [g, v] of Object.entries(cv)) { const arr = Array.isArray(v) ? v : v && Array.isArray(v.items) ? v.items : []; for (const x of arr) if (x && x.st && !/^(対応|仕様|写像)/.test(x.st)) L.push({ g, k: x.k, st: x.st, t: String(x.t || '').slice(0, 90) }); }
    fs.writeFileSync(path.join(outDir, 'coverage_open.json'), JSON.stringify(L, null, 1));
    T('BP7-30', 'BP-144 の材料：getPhysicsCoverage の「未対応・一部・簡略・仮」の項目を一覧にする（報告のリリース判定に全部を書く。照合は bp7_rel.js）', L.length > 0 ? true : false, { n: L.length, groups: [...new Set(L.map(x => x.g))], move: L.filter(x => /move|wall/.test(x.k)) });
  } catch (e) { T('BP7-30', '例外', false, String(e && e.stack || e)); }
  const pass = R.filter(r => r.st === 'PASS').length, fail = R.filter(r => r.st === 'FAIL').length;
  fs.writeFileSync(path.join(outDir, 'bp7_acc.json'), JSON.stringify({ R, pass, fail }, null, 1)); console.log(`${pass}/${pass + fail} PASS`); process.exit(0);
})().catch(e => { console.log('ERR', e.stack); process.exit(1); });
