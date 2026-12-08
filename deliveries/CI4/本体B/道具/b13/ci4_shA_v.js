// CI4 本体B-1-3 の D5（計画 deliveries/CI4/本体B/CI4_BODY_B13_PLAN.md §3 の D5）：本体A/道具/ci4_shA.js の写し。ちがいは A-T8d の「版が ci4s-v0」を
// 「版が CI4SH_API.VER.model（その組み立ての型の名前）」と比べる形にしたことだけ（本体B-1 の審査の指摘8）。B13-T6 の参考の行だけに使う（判定は元の ci4_shA.js の A-T7）。
// 書いた時刻はファイルの保存の時刻を見ること。以下は元の説明のまま。
// CI4 本体 第A段の試験（ヘッドレス）：A-T5（モードの保存と止まり方）・A-T6（作った場面の評価）・A-T7（情報の境界）・A-T8（shadow の記録と命令）。
// 計画：work/ci4h/CI4_BODY_A_PLAN.md §3・§6.7・§6.8（基準は試験の前に決めた）。書いた時刻はファイルの保存の時刻を見ること。
// node ci4_shA.js <headlessDir> <out.json> [--seed 31] [--games 2] [--tmp <dir>]
//   ・どの実行も newSeason（2004 巨人）から。作ったセーブは --tmp に書く（試験の入力のセーブは使わない・書かない）。
//   ・A-T7 の包み（真値を変えて計算しなおす）は試験だけの実行に入れる。見たあとは欄をもとの物にもどしてから元の関数を呼ぶ。
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const a = process.argv.slice(2), hd = a[0], outF = a[1], opt = k => { const i = a.indexOf('--' + k); return i > 0 ? a[i + 1] : null; };
const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
const hh = o => crypto.createHash('sha256').update(typeof o === 'string' ? o : JSON.stringify(o === undefined ? null : o)).digest('hex').slice(0, 16);
const shaF = f => { try { return crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex'); } catch (e) { return null; } };
const R = { hd: path.basename(path.resolve(hd)), checks: [], data: {} }, put = () => fs.writeFileSync(outF, JSON.stringify(R, null, 1));
const C = (id, d, ok, v) => { const st = ok === null ? 'INFO' : ok === 'UNV' ? 'UNVERIFIED' : ok ? 'PASS' : 'FAIL'; R.checks.push({ id, d, st, v }); console.log(st, id, JSON.stringify(v).slice(0, 600)); put(); };
const seed = +(opt('seed') || 31), games = +(opt('games') || 2), TMP = path.resolve(opt('tmp') || path.join(path.dirname(path.resolve(outF)), 'tmpA'));
fs.mkdirSync(TMP, { recursive: true });
const run = (H, command, args) => H.run({ command, args: args || {} });
const stH = H => { const N = H._N(), S = N.S || {}; return hh([S.st, S.bs, S.ps, S.done, Object.values(N.L.players).map(p => [p.n, p.con, p.pow, p.ctl, p.team, p.inj, p.tr]), H._rngState()]); };
const saveH = (H, keepMode) => { const st = H.G.state, N = st.npb; return hh(JSON.stringify(st, function (k, v) { return !keepMode && this === N && k === 'ci4Mode' ? undefined : v; })); };
const clk = H => H.w.__detGet ? H.w.__detGet() : null;
const fresh = async () => { const H = new DotHeadless({ seed, quiet: true }); const r = await run(H, 'newSeason', { team: 'G' }); if (r.ok === false) throw new Error('newSeason ' + JSON.stringify(r.error)); return H; };
const load = async f => { const H = new DotHeadless({ seed, quiet: true }); const r = await run(H, 'loadSave', { path: f }); return { H, r }; };
const writeMode = (src, dst, val, del) => { const j = JSON.parse(fs.readFileSync(src, 'utf8')); if (del) delete j.state.npb.ci4Mode; else j.state.npb.ci4Mode = val; fs.writeFileSync(dst, JSON.stringify(j)); };
const ecode = r => r && r.ok === false && r.error ? r.error.code : null, emsg = r => r && r.ok === false && r.error ? String(r.error.message) : '';
(async () => {
  R.data.cond = { seed, games, hd: R.hd, engineSha256: shaF(path.join(hd, 'engine.js')), apiSha256: shaF(path.join(hd, 'headless-api.js')), readmeSha256: shaF(path.join(hd, 'README.md')), node: process.version };
  C('A-COND', '試験の条件（種・エンジン・headless-api.js・README の sha256）', !!(R.data.cond.engineSha256 && R.data.cond.apiSha256), R.data.cond);
  // ================= A-T5 =================
  const H0 = await fresh();
  { const m = await run(H0, 'getCi4Mode'); C('A-T5a', 'newSeason のあと：キーが無く legacy（inSave false・modeOk true）', m.ok && m.mode === 'legacy' && m.inSave === false && m.modeOk === true && !('ci4Mode' in H0._N()), { mode: m.mode, inSave: m.inSave, modeOk: m.modeOk, modes: m.modes, later: m.later, model: m.model }); }
  const BASE = path.join(TMP, 'base.json'); { const r = await run(H0, 'exportSave', { path: BASE }); if (r.ok === false) throw new Error('exportSave ' + JSON.stringify(r.error)); }
  const H1 = (await load(BASE)).H;
  { const m = await run(H1, 'getCi4Mode'), raw = JSON.parse(fs.readFileSync(BASE, 'utf8')); C('A-T5b', 'キーの無いセーブを読む → legacy', m.ok && m.mode === 'legacy' && !('ci4Mode' in raw.state.npb), { mode: m.mode, keyInFile: 'ci4Mode' in raw.state.npb }); }
  { const bad = ['ci4-x', 'ci4-strategy', 'ci4-battery', 'ci4-physics', 'Shadow', '', 3, null, true, ['shadow'], { m: 'shadow' }], out = [];
    const s0 = saveH(H1, true), r0 = H1._rngState();
    for (const x of bad) { const r = await run(H1, 'setCi4Mode', { mode: x }); out.push({ x: x === undefined ? 'undefined' : x, ok: r.ok, code: ecode(r) }); }
    { const r = await run(H1, 'setCi4Mode', {}); out.push({ x: '(無し)', ok: r.ok, code: ecode(r) }); }
    C('A-T5c', 'setCi4Mode に legacy・shadow 以外（のちの段の名前・大文字・空・数・null・真偽・配列・物・無し）→ BAD_ARGS で、セーブも乱数も変わらない', out.every(o => o.ok === false && o.code === 'BAD_ARGS') && saveH(H1, true) === s0 && H1._rngState() === r0, { out, saveSame: saveH(H1, true) === s0 }); }
  const SH = path.join(TMP, 'shadow.json');
  { const s = await run(H1, 'setCi4Mode', { mode: 'shadow' }); await run(H1, 'exportSave', { path: SH }); const raw = JSON.parse(fs.readFileSync(SH, 'utf8'));
    const { H: H2, r: lr } = await load(SH); const m = await run(H2, 'getCi4Mode');
    const reps = []; for (let i = 0; i < 5; i++) { const r = await run(H2, 'loadSave', { path: SH }); const mm = await run(H2, 'getCi4Mode'); const N = H2._N(); reps.push({ ok: r.ok, mode: mm.mode, inSave: mm.inSave, val: N.ci4Mode, keys: Object.keys(N).filter(k => /ci4/i.test(k)), warn: (r.warnings || []).filter(w => /CI4/.test(w)).length }); }
    C('A-T5d', 'shadow を選んで保存 → 読みこむと shadow（セーブのキーは ci4Mode＝"shadow" の1つ）。5回読みこんでも同じで、キーが増えない・警告が無い', s.ok && s.before === 'legacy' && s.mode === 'shadow' && raw.state.npb.ci4Mode === 'shadow' && lr.ok && m.mode === 'shadow' && m.inSave === true
      && reps.every(x => x.ok && x.mode === 'shadow' && x.inSave === true && x.val === 'shadow' && JSON.stringify(x.keys) === '["ci4Mode"]' && x.warn === 0), { set: { before: s.before, mode: s.mode, model: s.model }, file: raw.state.npb.ci4Mode, load: { ok: lr.ok, warnings: lr.warnings }, mode: m.mode, reps });
    const lg = await run(H2, 'setCi4Mode', { mode: 'legacy' }), m2 = await run(H2, 'getCi4Mode');
    C('A-T5e', 'setCi4Mode legacy → キーを消す（inSave false）', lg.ok && lg.before === 'shadow' && m2.mode === 'legacy' && m2.inSave === false && !('ci4Mode' in H2._N()), { before: lg.before, mode: m2.mode, inSave: m2.inSave }); }
  { const f = path.join(TMP, 'null.json'); writeMode(BASE, f, null); const { H, r } = await load(f); const m = await run(H, 'getCi4Mode'); const g = await run(H, 'advanceGames', { n: 1 });
    C('A-T5f', 'ci4Mode が null → legacy（警告なし）で、試合を進められる', r.ok && !(r.warnings || []).some(w => /CI4/.test(w)) && m.mode === 'legacy' && m.modeOk === true && g.ok !== false, { mode: m.mode, warnings: r.warnings, adv: g.ok === false ? g.error : 'ok' }); }
  { const vals = ['ci4-x', 3, { a: 1 }, true, 'ci4-strategy', ['shadow'], 'SHADOW'], out = [];
    for (const val of vals) {
      const f = path.join(TMP, 'unk_' + out.length + '.json'); writeMode(BASE, f, val); const { H, r } = await load(f); const m = await run(H, 'getCi4Mode');
      const N = H._N(), d0 = H.G.state.day, s0 = stH(H), f0 = saveH(H, true), c0 = clk(H);
      const g = await run(H, 'advanceGames', { n: 1 });
      const same = H.G.state.day === d0 && stH(H) === s0 && saveH(H, true) === f0 && clk(H) === c0 && JSON.stringify(H._N().ci4Mode) === JSON.stringify(val);
      const fix = await run(H, 'setCi4Mode', { mode: 'legacy' }), g2 = await run(H, 'advanceGames', { n: 1 });
      out.push({ val, loadOk: r.ok, warn: (r.warnings || []).some(w => /CI4/.test(w)), modeOk: m.modeOk, mode: m.mode, advCode: ecode(g), advMsg: emsg(g).slice(0, 160), stopped: g.ok === false && ecode(g) === 'ENGINE_ERROR' && /始める前の検査で止めた/.test(emsg(g)) && /CI4/.test(emsg(g)), same, resume: fix.ok && g2.ok !== false });
    }
    C('A-T5g', '知らない値（文字・数・物・真偽・のちの段の名前・配列・大文字）→ 読みこみの警告に出て、進める命令は 1 日の前に CI4 の文で止まり（ENGINE_ERROR）、日付・成績・乱数・時計・セーブ（ci4Mode の値も）が変わらない。legacy を選びなおすと進められる',
      out.every(o => o.loadOk && o.warn && o.modeOk === false && o.stopped && o.same && o.resume), { out }); }
  { // 予備の止まり方（試合の最初の球の前）：1日の前の検査を通ったあとで、試合の最初の球のときに知らない値になった場合（試験だけの包みで値を入れる）
    const H = await fresh(); const s0 = stH(H);
    H.ev(`(function(){ const o=leadCommit; let done=false; leadCommit=function(st){ if(!done && st && st.ctx && st.ctx.N){ done=true; st.ctx.N.ci4Mode='ci4-x'; } return o.apply(this,arguments); }; })()`);
    const g = await run(H, 'advanceGames', { n: 1 });
    C('A-T5h', '（記録だけ）予備の止まり方：試合の最初の球のときに知らない値 → 命令が誤りで終わり、状態がもどる（stateUnchanged）', null, { ok: g.ok, code: ecode(g), msg: emsg(g).slice(0, 220), stateUnchanged: g.stateUnchanged, sameHash: stH(H) === s0 }); }
  { const H = await fresh(); await run(H, 'advanceGames', { n: 1 }); let ls = await run(H, 'liveStart', { notify: ['every'] }); for (let i = 0; i < 3 && ls.ok === false; i++) { await run(H, 'advanceGames', { n: 1 }); ls = await run(H, 'liveStart', { notify: ['every'] }); }
    if (ls.ok === false || ls.done) C('A-T5i', '試合采配の途中の setCi4Mode → NOT_NOW（生中継を始められなかった）', 'UNV', { ls: ls.ok === false ? ls.error : 'done' });
    else { const s = await run(H, 'setCi4Mode', { mode: 'shadow' }), m = await run(H, 'getCi4Mode'); const ab = await run(H, 'liveAbort');
      C('A-T5i', '試合采配の途中の setCi4Mode → NOT_NOW で、モードは legacy のまま', s.ok === false && ecode(s) === 'NOT_NOW' && m.mode === 'legacy', { code: ecode(s), msg: emsg(s).slice(0, 120), mode: m.mode, abort: ab.ok }); } }
  // ================= A-T6（作った場面） =================
  const T = H0.ev('CI4SH_API._test'), LT = H0.ev('LEAD_TI'), TYPES = H0.ev('LEAD_TYPES');
  const mkV = o => { const types = o.types || ['st', 'sl', 'fk', 'ch'], nT = types.length, est = new Float64Array(nT * 13 * 2);
    for (const [j, z, x, y] of (o.est || [])) { est[(j * 13 + z) * 2] = x; est[(j * 13 + z) * 2 + 1] = y; }
    return { b: o.b || 0, s: o.s || 0, outs: o.outs || 0, bit: o.bit || 0, types, th: o.th || 'R', ctl: o.ctl ?? 50, sta: o.sta ?? 50, pc: o.pc ?? 30,
      sensed: o.sensed || types.map(() => 0), samples: o.samples || types.map(() => 0), est, bat: o.bat || null, pit: o.pit || null, frame: o.frame ?? 50, blk: o.blk ?? 50, rcv: o.rcv ?? 50,
      abs: !!o.abs, carry: o.carry || 0, missOn: o.missOn ?? true, roleMiss: o.roleMiss || 0, cons: false }; };
  const SC = [
    { k: 'F01 0-0 走者なし 0アウト 4球種', b: 0, s: 0 },
    { k: 'F02 3-2 満塁 2アウト', b: 3, s: 2, bit: 7, outs: 2 },
    { k: 'F03 0-2 一塁 1アウト', b: 0, s: 2, bit: 1, outs: 1 },
    { k: 'F04 3-0 二三塁 0アウト', b: 3, s: 0, bit: 6 },
    { k: 'F05 2-2 ABS 左投手 飛びやすい', b: 2, s: 2, abs: true, th: 'L', carry: 0.5, bit: 2, outs: 1 },
    { k: 'F06 1-1 捕り損ねなし 2球種', b: 1, s: 1, types: ['st', 'cv'], missOn: false },
    { k: 'F07 0-1 疲れ 成績あり', b: 0, s: 1, pc: 120, sta: 30, bat: { pa: 400, ab: 350, h: 110, hr: 25, bb: 40, k: 70, hbp: 5, sf: 4 }, pit: { bf: 600, h: 140, hr: 15, bb: 50, k: 120, hbp: 6 } },
    { k: 'F08 2-1 観測が多い 感じた制球がばらばら', b: 2, s: 1, sensed: [0.4, -0.3, 0.1, -0.5], est: [[0, 4, 0.5, 0.4], [1, 9, 0.1, 0.8], [2, 7, 0.6, 0.3], [3, 0, 0.2, 0.9]] },
    { k: 'F09 3-1 一三塁 1球種', b: 3, s: 1, bit: 5, types: ['st'] },
    { k: 'F10 1-2 8球種 役の空振り', b: 1, s: 2, types: TYPES.slice(), roleMiss: 0.056, bit: 3 },
    { k: 'F11 0-0 登録に無い名前の球種を1つ', b: 0, s: 0, types: ['st', 'sl', 'xx'] },
    { k: 'F12 3-2 2球種 制球 90', b: 3, s: 2, types: ['st', 'fk'], ctl: 90 },
    { k: 'F13 2-0 ストライクの取り方が上手い捕手', b: 2, s: 0, frame: 80, blk: 80, rcv: 20, bit: 1 },
    { k: 'F14 0-2 2アウト 走者なし 制球 20', b: 0, s: 2, outs: 2, ctl: 20, types: ['st', 'sl', 'cv', 'sk', 'sh'] }
  ];
  const ref = v => { // 試験の道具の中に書いた深さ2の再帰（モジュールと別に書いた。行と葉はモジュールの物を使う）
    const M = T.model(v), TT = T.term(v, M), leaf = T.leafOf(M, TT), nT = v.types.length, N = nT * 13, E = v.types.map((_, j) => T.execOf(v, M, j)), AM = {}, VM = {};
    const A = (b, s) => AM[b * 3 + s] || (AM[b * 3 + s] = T.aggOf(v, T.rowsAt(v, M, TT, b, s), E)); let nodes = 0;
    const gk = id => { const t = LT[v.types[(id / 13) | 0]]; return (t == null ? 99 : t) * 13 + (id % 13); };
    const amin = q => { let bi = -1; for (let id = 0; id < N; id++) if (bi < 0 || q[id] < q[bi] || (q[id] === q[bi] && gk(id) < gk(bi))) bi = id; return bi; };
    const Vf = (b, s, d) => { if (d <= 0) return leaf(b * 3 + s); const key = b + ',' + s + ',' + d; if (key in VM) return VM[key]; const q = Qf(b, s, d); return VM[key] = q[amin(q)]; };
    const Qf = (b, s, d) => { const Ab = A(b, s), vb = b === 3 ? TT.walk : Vf(b + 1, s, d - 1), vs = s === 2 ? TT.afterOut : Vf(b, s + 1, d - 1), vf = s === 2 ? Vf(b, s, d - 1) : vs; nodes += N;
      const q = new Array(N); for (let id = 0; id < N; id++) { const k = id * 10; q[id] = Ab[k] * vb + (Ab[k + 1] + Ab[k + 2]) * vs + Ab[k + 3] * vf + Ab[k + 9]; } return q; };
    const q2 = Qf(v.b, v.s, 2), q1 = Qf(v.b, v.s, 1); return { q2, q1, best: amin(q2), best1: amin(q1), nodes, N, E, M, TT };
  };
  const maxAbs = (x, y) => { let m = 0; for (let i = 0; i < x.length; i++) m = Math.max(m, Math.abs(x[i] - y[i])); return m; };
  const perm = (v, P) => { const nT = v.types.length, est = new Float64Array(nT * 26); P.forEach((src, dst) => { for (let z = 0; z < 13; z++) { est[(dst * 13 + z) * 2] = v.est[(src * 13 + z) * 2]; est[(dst * 13 + z) * 2 + 1] = v.est[(src * 13 + z) * 2 + 1]; } });
    return { ...v, types: P.map(i => v.types[i]), sensed: P.map(i => v.sensed[i]), samples: P.map(i => v.samples[i]), est }; };
  const byName = (v, q) => { const o = {}; for (let id = 0; id < q.length; id++) o[v.types[(id / 13) | 0] + '/' + (id % 13)] = q[id]; return o; };
  const nm = (v, id) => v.types[(id / 13) | 0] + '/' + (id % 13);
  const F = [];
  for (const sc of SC) {
    const v = mkV(sc), nT = v.types.length, N = nT * 13, o = { k: sc.k, nT, N, bad: [] }, bad = x => { if (o.bad.length < 8) o.bad.push(x); };
    const Rm = T.evaluate(v), Rr = ref(v);
    // 実行の分布：和が1・0〜1
    let eMax = 0; for (let j = 0; j < nT; j++) for (let z = 0; z < 13; z++) { const D = T.distOf(Rm.E[j], z); let s = 0; for (const x of D) { s += x; if (!(x >= 0 && x <= 1)) bad('D範囲 ' + j + '/' + z); } eMax = Math.max(eMax, Math.abs(s - 1)); }
    o.execSumErr = eMax; if (eMax > 1e-9) bad('実行の分布の和 ' + eMax);
    // 打者の反応：どのカウントでも、各（球種・区画）の行の8つ（ボール〜アウト）の和が1、混ぜたあとの6区分の和が1、確率が 0〜1
    let rMax = 0, aMax = 0;
    for (let b = 0; b < 4; b++) for (let s = 0; s < 3; s++) { const Rw = T.rowsAt(v, Rm.M, Rm.T, b, s), A = T.aggOf(v, Rw, Rm.E);
      for (let id = 0; id < N; id++) { let s8 = 0; for (let t = 0; t < 8; t++) { const x = Rw[id * 10 + t]; s8 += x; if (!(x >= 0 && x <= 1)) bad(`R範囲 ${b}-${s} ${id} ${t}`); } if (!(Rw[id * 10 + 8] >= 0 && Rw[id * 10 + 8] <= 1)) bad('逸球の範囲'); rMax = Math.max(rMax, Math.abs(s8 - 1));
        const r6 = T.reactOf(A, id); let s6 = 0; for (const x of r6) { s6 += x; if (!(x >= 0 && x <= 1)) bad(`反応の範囲 ${b}-${s} ${id}`); } aMax = Math.max(aMax, Math.abs(s6 - 1)); } }
    o.rowSumErr = rMax; o.reactSumErr = aMax; if (rMax > 1e-9) bad('行の和 ' + rMax); if (aMax > 1e-9) bad('反応の6区分の和 ' + aMax);
    for (let j = 0; j < nT; j++) { const E = Rm.E[j]; if (!(E.miss >= 0 && E.miss <= 1 && E.sd > 0 && Number.isFinite(E.x) && Number.isFinite(E.y))) bad('実行の値 ' + j); }
    // 深さの決まり：道具の再帰と同じ・節の数
    o.q2Err = maxAbs(Rm.q2, Rr.q2); o.q1Err = maxAbs(Rm.q1, Rr.q1); o.nodes = Rm.nodes; o.nodesRef = Rr.nodes;
    if (!(o.q2Err <= 1e-12 && o.q1Err <= 1e-12)) bad('再帰の値がちがう ' + o.q2Err + ' ' + o.q1Err);
    if (Rm.best !== Rr.best || Rm.best1 !== Rr.best1) bad('最良がちがう');
    if (Rm.nodes !== Rr.nodes) bad('節の数がちがう');
    const want = { '3,2': 3 * N, '0,2': 4 * N, '0,0': 4 * N }[v.b + ',' + v.s]; if (want != null && Rm.nodes !== want) bad(`節の数 ${Rm.nodes}（決めた数 ${want}）`); o.nodesWant = want ?? null;
    // 候補：登録の球種だけ・数が合う・値が有限
    if (Rm.N !== N || Rm.q2.length !== N || !v.types.includes(v.types[(Rm.best / 13) | 0]) || ![...Rm.q2].every(Number.isFinite) || ![...Rm.q1].every(Number.isFinite)) bad('候補の数・値');
    // 同じ入力で 100 回同じ
    const h0 = hh([Array.from(Rm.q2), Array.from(Rm.q1), Rm.best, Rm.best1, Rm.nodes]); let rep = 0;
    for (let i = 0; i < 100; i++) { const Ri = T.evaluate(mkV(sc)); if (hh([Array.from(Ri.q2), Array.from(Ri.q1), Ri.best, Ri.best1, Ri.nodes]) === h0) rep++; }
    o.rep100 = rep; if (rep !== 100) bad('100回のうち同じ ' + rep);
    // 並べかえ（j≥1）：3通り
    o.perm = [];
    if (nT >= 3) { const rest = [...Array(nT).keys()].slice(1), Ps = [[0, ...rest.slice().reverse()], [0, ...rest.slice(1), rest[0]], [0, rest[rest.length - 1], ...rest.slice(1, -1), rest[0]]];
      const base2 = byName(v, Rm.q2), base1 = byName(v, Rm.q1);
      for (const P of Ps) { const vp = perm(v, P), Rp = T.evaluate(vp), p2 = byName(vp, Rp.q2), p1 = byName(vp, Rp.q1); let m = 0; for (const k in base2) m = Math.max(m, Math.abs(base2[k] - p2[k]), Math.abs(base1[k] - p1[k]));
        const ok = m <= 1e-12 && nm(vp, Rp.best) === nm(v, Rm.best) && nm(vp, Rp.best1) === nm(v, Rm.best1); o.perm.push({ P, maxDiff: m, best: nm(vp, Rp.best), ok }); if (!ok) bad('並べかえで変わった ' + P.join('')); } }
    else if (nT === 2) o.perm.push({ note: '2球種：j≥1 が1つなので入れかえは無い' }); else o.perm.push({ note: '1球種' });
    // 主の球種の入れかえ（記録だけ）
    if (nT >= 2) { const P = [1, 0, ...[...Array(nT).keys()].slice(2)], vp = perm(v, P), Rp = T.evaluate(vp), p2 = byName(vp, Rp.q2), b2 = byName(v, Rm.q2); let m = 0; for (const k in b2) m = Math.max(m, Math.abs(b2[k] - p2[k])); o.primarySwap = { maxDiff: m, best: nm(vp, Rp.best), base: nm(v, Rm.best) }; }
    o.best = nm(v, Rm.best); o.best1 = nm(v, Rm.best1); o.cBest = Rm.q2[Rm.best] - Rm.re0; o.ok = o.bad.length === 0; F.push(o);
  }
  R.data.fixtures = F;
  C('A-T6', `作った場面 ${F.length} 個：実行の分布の和が1・反応の6区分の和が1（どのカウントでも）・確率が0〜1・深さの決まり（道具の再帰と 1e-12 以内で同じ・節の数 3-2＝3N・0-2＝4N・0-0＝4N）・100回同じ・j≥1 の並べかえで同じ・候補は登録の球種だけ`,
    F.length >= 10 && F.every(o => o.ok), F.map(o => ({ k: o.k, ok: o.ok, bad: o.bad, exec: o.execSumErr, react: o.reactSumErr, q2: o.q2Err, nodes: o.nodes, want: o.nodesWant, rep: o.rep100, perm: o.perm.map(p => p.ok ?? p.note), best: o.best })));
  C('A-T6i', '（記録だけ）主の球種（j=0）を入れかえたときの値の変わり方', null, F.filter(o => o.primarySwap).map(o => ({ k: o.k, ...o.primarySwap })));
  // ================= A-T7（情報の境界）・A-T8（記録の数） =================
  const HOOK = `(function(){
    const T=CI4SH_API._test, orig=leadCommit, W={calls:0,shadowCalls:0,done:0,checked:0,mut:0,mutSame:0,trap:0,trapSame:0,reads:{},sets:{},skip:{},rng:0,clk:0,mr:0,ident:0,identN:0,typesOk:0,typesBad:[],fails:[],err:null,errN:0,games:0};
    window.__CI4AT7=W; const per=new WeakMap(), LIM=300, IDLIM=20;
    const TRUE=[['model'],['heat'],['pitcher','form'],['pitcher','stuff'],['pitcher','drift'],['pitcher','mind'],['pitcher','signature'],['pitcher','duel'],['duel','token'],['duel','plan'],['duel','seen'],['duel','reaction'],['duel','batter'],['g','rules'],['g','ai'],['g','pitch'],['g','bat'],['g','seed'],['ctx','pitchSeed']];
    const sig=(v,R)=>JSON.stringify([v.b,v.s,v.outs,v.bit,v.types,v.th,v.ctl,v.sta,v.pc,v.sensed,v.samples,Array.from(v.est),v.bat,v.pit,v.frame,v.blk,v.rcv,v.abs,v.carry,v.missOn,v.roleMiss,v.cons,Array.from(R.q2),Array.from(R.q1),R.best,R.best1,R.nodes]);
    const holder=(st,p)=>{ let o=st; for(let i=0;i<p.length-1;i++) o=o&&o[p[i]]; return o&&typeof o==='object'?o:null; };
    const mutVal=(x,d)=> typeof x==='number'? x*1.37+0.11 : typeof x==='function'? function(){ return 0.123456; } : typeof x==='string'? x+'_m' : typeof x==='boolean'? !x : x==null? {m:1}
      : d>=3? x : Array.isArray(x)? x.map(y=>mutVal(y,d+1)) : ArrayBuffer.isView(x)? Array.from(x,y=>y*1.37+0.11) : Object.fromEntries(Object.keys(x).map(k=>[k,mutVal(x[k],d+1)]));
    const restore=L=>{ for(let i=L.length-1;i>=0;i--){ const [h,k,desc]=L[i]; if(desc) Object.defineProperty(h,k,desc); else delete h[k]; } };
    const firstDiff=(a,b)=>{ let i=0; while(i<a.length&&a[i]===b[i]) i++; return {at:i, a:a.slice(Math.max(0,i-40),i+40), b:b.slice(Math.max(0,i-40),i+40)}; };
    const walk=(o,dep,set,lim)=>{ if(!o||typeof o!=='object'||set.has(o)||dep>3||set.size>lim) return; set.add(o); let ks; try{ ks=Object.keys(o); }catch(e){ return; } if(ArrayBuffer.isView(o)) return; for(const k of ks){ let x; try{ x=o[k]; }catch(e){ continue; } if(x&&typeof x==='object') walk(x,dep+1,set,lim); } };
    const check=(st,d,policy,c)=>{
      const v0=T.view(st,d,policy), R0=T.evaluate(v0), s0=sig(v0,R0); W.checked++;
      const reg=Array.from(st.pitcher.types,String); if(JSON.stringify(v0.types)===JSON.stringify(reg) && R0.N===reg.length*13 && reg.includes(v0.types[(R0.best/13)|0])) W.typesOk++; else if(W.typesBad.length<5) W.typesBad.push({reg,types:v0.types});
      // (1) 真値を別の値・別の関数に置きかえる
      const S1=[]; for(const p of TRUE){ const h=holder(st,p); if(!h) continue; const k=p[p.length-1], desc=Object.getOwnPropertyDescriptor(h,k); if(desc&&!desc.configurable){ W.skip[p.join('.')]=(W.skip[p.join('.')]||0)+1; continue; } S1.push([h,k,desc]); Object.defineProperty(h,k,{value:mutVal(h[k],0),writable:true,configurable:true,enumerable:desc?desc.enumerable:true}); }
      let s1; try{ const v1=T.view(st,d,policy), R1=T.evaluate(v1); s1=sig(v1,R1); } finally { restore(S1); }
      W.mut++; if(s1===s0) W.mutSame++; else if(W.fails.length<6) W.fails.push({kind:'mut',diff:firstDiff(s0,s1)});
      // (2) 読まれたら数える・(3) 乱数・時計・Math.random が進まない
      const S2=[], cnt={}, sets={}; for(const p of TRUE){ const h=holder(st,p); if(!h) continue; const k=p[p.length-1], key=p.join('.'), desc=Object.getOwnPropertyDescriptor(h,k); if(desc&&!desc.configurable) continue; const val=h[k]; S2.push([h,k,desc]);
        Object.defineProperty(h,k,{get(){ cnt[key]=(cnt[key]||0)+1; return val; }, set(x){ sets[key]=(sets[key]||0)+1; }, configurable:true, enumerable:desc?desc.enumerable:true}); }
      const rg0=window.__rng&&window.__rng.getState?window.__rng.getState():null, ck0=window.__detGet?window.__detGet():null, mr=Math.random; let mrc=0; Math.random=function(){ mrc++; return mr.apply(this,arguments); };
      let s2; try{ const v2=T.view(st,d,policy), R2=T.evaluate(v2); s2=sig(v2,R2); } finally { Math.random=mr; restore(S2); }
      const rg1=window.__rng&&window.__rng.getState?window.__rng.getState():null, ck1=window.__detGet?window.__detGet():null;
      W.trap++; if(s2===s0) W.trapSame++; for(const k in cnt) W.reads[k]=(W.reads[k]||0)+cnt[k]; for(const k in sets) W.sets[k]=(W.sets[k]||0)+sets[k];
      if(rg0!==rg1) W.rng++; if(ck0!==ck1) W.clk++; W.mr+=mrc;
      // 見え方の中の物が、st の物と同じでない（各試合の最初の ${'$'}{IDLIM} 球）
      if(c<IDLIM){ const sv=new Set(), ss=new Set(); walk(v0,0,sv,5000); walk(st,0,ss,300000); sv.delete(v0); let hit=0; for(const o of sv) if(ss.has(o)) hit++; W.identN++; if(hit) { W.ident++; if(W.fails.length<6) W.fails.push({kind:'ident',hit}); } }
    };
    leadCommit=function(st,q,d,ret,policy){
      W.calls++; let sh=false; try{ sh=CI4SH_API.modeOf(st&&st.ctx&&st.ctx.N).mode==='shadow'; }catch(e){}
      if(sh){ W.shadowCalls++; const g=st&&st.g; let c=g?(per.get(g)||0):LIM; if(g&&!per.has(g)) W.games++; if(c<LIM){ if(g) per.set(g,c+1); try{ check(st,d,policy,c); }catch(e){ W.errN++; if(!W.err) W.err=String(e&&e.stack||e).slice(0,600); } } }
      const out=orig.apply(this,arguments); if(sh) W.done++; return out;
    };
  })()`;
  const H7 = await fresh(); { const s = await run(H7, 'setCi4Mode', { mode: 'shadow' }); if (!s.ok) throw new Error('setCi4Mode ' + JSON.stringify(s.error)); }
  H7.ev(HOOK); const t0 = Date.now(); const g7 = await run(H7, 'advanceGames', { n: games }); const W = JSON.parse(H7.ev('JSON.stringify(window.__CI4AT7)'));
  R.data.at7 = { adv: g7.ok === false ? g7.error : 'ok', ms: Date.now() - t0, W };
  const readsN = Object.values(W.reads).reduce((x, y) => x + y, 0);
  C('A-T7', `ゲームの中（shadow・自分の球団の ${games} 試合の日まで、各試合の最初の 300 球）：真値の欄を置きかえても見え方と評価が同じ・真値の欄が読まれた回数 0・ゲームの乱数と時計と Math.random が進まない・見え方の中の物が st の物と同じでない・候補は投手の登録の球種だけ`,
    g7.ok !== false && W.checked > 0 && W.errN === 0 && W.mutSame === W.mut && W.trapSame === W.trap && readsN === 0 && Object.keys(W.sets).length === 0 && W.rng === 0 && W.clk === 0 && W.mr === 0 && W.ident === 0 && W.identN > 0 && W.typesOk === W.checked,
    { checked: W.checked, games: W.games, mut: [W.mutSame, W.mut], trap: [W.trapSame, W.trap], reads: W.reads, sets: W.sets, skip: W.skip, rng: W.rng, clk: W.clk, mathRandom: W.mr, ident: [W.ident, W.identN], types: [W.typesOk, W.checked], typesBad: W.typesBad, fails: W.fails, err: W.err, errN: W.errN });
  // ---- A-T8 ----
  { const r0 = H7._rngState(), c0 = clk(H7), f0 = saveH(H7, true), s0 = stH(H7);
    const all = await run(H7, 'getCi4Shadow', { limit: 500, offset: 0 }), sm = all.summary || {}, tot = all.total;
    const tail = await run(H7, 'getCi4Shadow', { limit: 5 }), tailRef = await run(H7, 'getCi4Shadow', { limit: 5, offset: Math.max(0, (tot || 0) - 5) }), page = await run(H7, 'getCi4Shadow', { limit: 10, offset: 0 }), far = await run(H7, 'getCi4Shadow', { limit: 10, offset: (tot || 0) + 5 }), dflt = await run(H7, 'getCi4Shadow', {});
    const mode = await run(H7, 'getCi4Mode');
    const bads = []; for (const A of [{ limit: 0 }, { limit: 501 }, { limit: 1.5 }, { limit: 'x' }, { limit: -1 }, { offset: -1 }, { offset: 1.5 }, { offset: 'a' }]) { const r = await run(H7, 'getCi4Shadow', A); bads.push({ A, code: ecode(r) }); }
    const same = H7._rngState() === r0 && clk(H7) === c0 && saveH(H7, true) === f0 && stH(H7) === s0;
    C('A-T8a', 'getCi4Shadow・getCi4Mode（ページ・誤りの引数をふくむ 14 回）のあとで、乱数・時計・セーブ・状態の hash が前と同じ', same, { rng: H7._rngState() === r0, clk: clk(H7) === c0, save: saveH(H7, true) === f0, state: stH(H7) === s0 });
    C('A-T8b', '記録の数＝shadow で元の関数が戻った回数（summary.n）・見た回数（summary.seen）＝shadow の呼び出しの数・誤り 0・件数（total）＝min(n, 上限)', all.ok && sm.n === W.done && sm.seen === W.shadowCalls && sm.err === 0 && tot === Math.min(sm.n, sm.cap) && sm.n > 0,
      { n: sm.n, done: W.done, seen: sm.seen, shadowCalls: W.shadowCalls, calls: W.calls, err: sm.err, lastErr: sm.lastErr, total: tot, cap: sm.cap, dropped: sm.dropped, games: sm.games, recentGames: (all.recentGames || []).length });
    const recs = all.records || [], A0 = (page.records || []), Tl = tail.records || [];
    const pageOk = page.ok && A0.length === Math.min(10, tot) && JSON.stringify(A0) === JSON.stringify(recs.slice(0, 10)) && tail.ok && Tl.length === Math.min(5, tot) && tailRef.ok && JSON.stringify(Tl) === JSON.stringify(tailRef.records) && tailRef.offset === Math.max(0, tot - 5) && far.ok && far.records.length === 0 && dflt.ok && dflt.limit === 50 && dflt.records.length === Math.min(50, tot) && bads.every(x => x.code === 'BAD_ARGS');
    C('A-T8c', 'ページ：offset 0 の 10 件＝全体の最初の 10 件・offset 無しの 5 件＝最後の 5 件（offset＝件数−5 で読んだ 5 件と同じ）・範囲の外は 0 件・既定は 50 件・誤りの limit・offset は BAD_ARGS', pageOk, { tot, page: A0.length, tail: Tl.length, far: far.records && far.records.length, dflt: dflt.limit, bads });
    const VERM = (() => { try { return H7.ev('CI4SH_API').VER.model; } catch (e) { return null; } })();
    const fld = ['y', 'gid', 'inn', 'pa', 'n', 'b', 's', 'outs', 'bit', 'best', 'best1', 'req', 'ini', 'agr', 'act', 'res', 'react', 'exec', 'model', 'nodes', 'us', 'ver'];
    let miss = 0, reactBad = 0, dqNeg = 0, man = 0, reqNull = 0, verBad = 0, bestBad = 0;
    for (const r of recs) { if (!fld.every(k => k in r)) miss++; const s6 = (r.react && r.react.best || []).reduce((x, y) => x + y, 0); if (Math.abs(s6 - 1) > 1e-4) reactBad++; if (r.dq != null && r.dq < 0) dqNeg++; if (r.exc === 'MANUAL') man++; if (!r.req) reqNull++; if (r.ver !== VERM) verBad++; if (!r.best || typeof r.best.t !== 'string' || !(r.best.z >= 0 && r.best.z < 13)) bestBad++; }
    C('A-T8d', '1球の記録の欄がそろう・反応の6区分の和が1（丸めの誤差 1e-4）・dq が 0 以上・版が CI4SH_API.VER.model（' + VERM + '）・最良が球種と区画', recs.length > 0 && miss === 0 && reactBad === 0 && dqNeg === 0 && verBad === 0 && bestBad === 0, { recs: recs.length, verWant: VERM, miss, reactBad, dqNeg, verBad, bestBad, manual: man, reqNull, mode: mode.mode, records: mode.records, sample: recs[recs.length - 1] });
    R.data.summary = sm; }
  { // 読む・読まないで結果が同じ（同じ種の2つの実行）
    const HA = await fresh(), HB = await fresh(); await run(HA, 'setCi4Mode', { mode: 'shadow' }); await run(HB, 'setCi4Mode', { mode: 'shadow' }); const rd = [];
    for (let i = 0; i < games; i++) { await run(HA, 'advanceGames', { n: 1 }); const r = await run(HA, 'getCi4Shadow', { limit: 500 }); rd.push(r.total); await run(HA, 'getCi4Mode'); }
    for (let i = 0; i < games; i++) await run(HB, 'advanceGames', { n: 1 });
    const a1 = stH(HA), b1 = stH(HB), sa = saveH(HA, true), sb = saveH(HB, true), na = HA.ev('CI4SH_API.read({limit:1}).summary.n'), nb = HB.ev('CI4SH_API.read({limit:1}).summary.n');
    C('A-T8e', `同じ種の shadow の2つの実行（1試合ごとに getCi4Shadow を読む・読まない、${games} 回）で、状態の hash・セーブ（ci4Mode もふくむ）・shadow の記録の数が同じ`, a1 === b1 && sa === sb && na === nb && na > 0, { a: a1, b: b1, saveSame: sa === sb, nA: na, nB: nb, reads: rd }); }
  const cnt = {}; for (const c of R.checks) cnt[c.st] = (cnt[c.st] || 0) + 1; R.summary = cnt; put();
  console.log('SUMMARY ' + JSON.stringify(cnt)); process.exit(0);
})().catch(e => { console.error('ERR', e && e.stack || e); C('A-ERR', '道具の誤り', false, String(e && e.stack || e).slice(0, 800)); process.exit(1); });
