// CI4 本体A-2 の試験（ヘッドレス）。計画 deliveries/CI4/本体A-2/CI4_BODY_A2_PLAN.md §2・§5（基準は試験の前に決めた）。書いた時刻はファイルの保存の時刻を見ること。
//   A2-T6x：作った場面の各候補の値が 152u と 1e-12 以内で同じ（--ref に 152u）
//   A2-T7(b)：作った場面の自分の選手の球（st.p は調子と隠れた補正を足した写し・ctx.P('ME') が素の選手）
//   A2-T7(c)：ゲームの中の自分の選手の投手（試験だけの実行：initMe・joinTeam で CPU の球団に入れ、先発の役にする。役を決めなおす updateRole は試験の実行の中だけ止める）
//   A2-T8(a)〜(e)(h)：記録の消える・もどる時（loadSave・newSeason・命令の途中の失敗・liveAbort・liveRestoreInning・ゲームの側の ilsRestore）
//   A2-T9(c)(d)：記録から数えなおした割合・configHash
//   --season：A2-T9(a)(b)（2004 巨人 種 21 の shadow の1シーズン。元の leadCommit が戻った回数を試験の包みで数える）
// node ci4_shA2.js <headlessDir> <out.json> [--ref <headless152u>] [--seed 31] [--tmp <dir>] [--parts t6x,t7b,t7c,t8ab,t8c,t8d,t8e,t8h,t9c,t9d] [--t9games 10] [--season]
//   ・A2-T9(c) の試合の数 --t9games（既定 10。10 試合では記録が上限 2 万球をこえて捨てられた〔q2.json〕ので、捨てない 5 試合でも回す：計画 §6）
//   ・どの実行も newSeason から。作ったセーブは --tmp に書く（試験の入力のセーブは使わない・書かない）。
//   ・試験の包み（leadCommit・farmDay・updateRole）は試験だけの実行に入れる。包みは元の関数を必ず呼び、引数と戻り値を変えない（farmDay の失敗の注入だけは決めた回で投げる）。
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const a = process.argv.slice(2), hd = a[0], outF = a[1], opt = k => { const i = a.indexOf('--' + k); return i > 0 ? a[i + 1] : null; }, flag = k => a.includes('--' + k);
const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
const hh = o => crypto.createHash('sha256').update(typeof o === 'string' ? o : JSON.stringify(o === undefined ? null : o)).digest('hex').slice(0, 16);
const shaF = f => { try { return crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex'); } catch (e) { return null; } };
const R = { hd: path.basename(path.resolve(hd)), checks: [], data: {} }, put = () => fs.writeFileSync(outF, JSON.stringify(R, null, 1));
const C = (id, d, ok, v) => { const st = ok === null ? 'INFO' : ok === 'UNV' ? 'UNVERIFIED' : ok ? 'PASS' : 'FAIL'; R.checks.push({ id, d, st, v }); console.log(st, id, JSON.stringify(v).slice(0, 700)); put(); };
const seed = +(opt('seed') || 31), TMP = path.resolve(opt('tmp') || path.join(path.dirname(path.resolve(outF)), 'tmpA2'));
const PARTS = (opt('parts') || 't6x,t7b,t7c,t8ab,t8c,t8d,t8e,t8h,t9c,t9d').split(','), has = p => !flag('season') && PARTS.includes(p);
fs.mkdirSync(TMP, { recursive: true });
const run = (H, command, args) => H.run({ command, args: args || {} });
const ecode = r => r && r.ok === false && r.error ? r.error.code : null, emsg = r => r && r.ok === false && r.error ? String(r.error.message) : '';
const stH = H => { const N = H._N(), S = N.S || {}; return hh([S.st, S.bs, S.ps, S.done, Object.values(N.L.players).map(p => [p.n, p.con, p.pow, p.ctl, p.team, p.inj, p.tr]), H._rngState()]); };
const fresh = async (sd, cfg) => { const H = new DotHeadless({ seed: sd == null ? seed : sd, quiet: true }); const r = await run(H, 'newSeason', cfg || { team: 'G' }); if (r.ok === false) throw new Error('newSeason ' + JSON.stringify(r.error)); return H; };
const shadowOn = async H => { const s = await run(H, 'setCi4Mode', { mode: 'shadow' }); if (!s.ok) throw new Error('setCi4Mode ' + JSON.stringify(s.error)); };
// 全部の記録（limit 500 のページを全部）と要約
const readAll = async H => { const f = await run(H, 'getCi4Shadow', { limit: 500, offset: 0 }); if (!f.ok) throw new Error('getCi4Shadow ' + JSON.stringify(f.error)); let recs = f.records.slice();
  for (let off = 500; off < f.total; off += 500) { const p = await run(H, 'getCi4Shadow', { limit: 500, offset: off }); recs = recs.concat(p.records); }
  return { summary: f.summary, total: f.total, records: recs, recentGames: f.recentGames }; };
const dupOf = recs => { const s = new Set(); let d = 0; for (const r of recs) { if (s.has(r.key)) d++; s.add(r.key); } return d; };
// 試験の包み：元の leadCommit（CI4 の包みの外側）が戻った回数を、試合の入れ物ごとに数える（試合の鍵はモジュールと同じ作り方）
const HOOK_CNT = `(function(){ if (window.__A2W) return; const o = leadCommit; const W = window.__A2W = { per: new Map(), order: [], ret: 0, retShadow: 0 };
  const gidOf = st => { const g = st && st.g, fin = g && g.final, cur = typeof TM_CUR !== 'undefined' ? TM_CUR : null; return cur && cur.gid ? String(cur.gid) : fin && fin.key != null && fin.key !== '' ? 'k:' + String(fin.key) : null; };
  leadCommit = function (st) { const out = o.apply(this, arguments); try { W.ret++; const g = st && st.g; if (g && typeof g === 'object') { let e = W.per.get(g); if (!e) { let sh = false; try { sh = CI4SH_API.modeOf(st.ctx && st.ctx.N).mode === 'shadow'; } catch (x) { } e = { gid: gidOf(st), n: 0, shadow: sh, noN: !(st.ctx && st.ctx.N) }; W.per.set(g, e); W.order.push(e); } e.n++; W.last = e.gid; if (e.shadow) W.retShadow++; } } catch (x) { } return out; };
})()`;
const cntOf = H => JSON.parse(H.ev('JSON.stringify({ret: window.__A2W.ret, retShadow: window.__A2W.retShadow, order: window.__A2W.order, last: window.__A2W.last || null})'));
const liveTo = async (H, pred, max) => { let r = null; for (let i = 0; i < (max || 400); i++) { if (pred && pred()) return { r, i, stop: true }; r = await run(H, 'liveCommand', { command: {} }); if (r.ok === false || r.done) return { r, i, stop: false }; } return { r, i: max, stop: false }; };
const startLive = async H => { let ls = await run(H, 'liveStart', { notify: ['every'] }); for (let i = 0; i < 3 && (ls.ok === false || ls.done); i++) { if (ls.ok === false && ecode(ls) !== 'NO_GAME') break; await run(H, 'advanceGames', { n: 1 }); ls = await run(H, 'liveStart', { notify: ['every'] }); } return ls; };
// 作った場面（本体A の ci4_shA.js の mkV と同じ）
const mkV = (o, TYPES) => { const types = o.types || ['st', 'sl', 'fk', 'ch'], nT = types.length, est = new Float64Array(nT * 13 * 2);
  for (const [j, z, x, y] of (o.est || [])) { est[(j * 13 + z) * 2] = x; est[(j * 13 + z) * 2 + 1] = y; }
  return { b: o.b || 0, s: o.s || 0, outs: o.outs || 0, bit: o.bit || 0, types, th: o.th || 'R', ctl: o.ctl ?? 50, sta: o.sta ?? 50, pc: o.pc ?? 30,
    sensed: o.sensed || types.map(() => 0), samples: o.samples || types.map(() => 0), est, bat: o.bat || null, pit: o.pit || null, frame: o.frame ?? 50, blk: o.blk ?? 50, rcv: o.rcv ?? 50,
    abs: !!o.abs, carry: o.carry || 0, missOn: o.missOn ?? true, roleMiss: o.roleMiss || 0, cons: false }; };
const SCF = TYPES => [
  { k: 'F01 0-0 走者なし 0アウト 4球種', b: 0, s: 0 }, { k: 'F02 3-2 満塁 2アウト', b: 3, s: 2, bit: 7, outs: 2 }, { k: 'F03 0-2 一塁 1アウト', b: 0, s: 2, bit: 1, outs: 1 },
  { k: 'F04 3-0 二三塁 0アウト', b: 3, s: 0, bit: 6 }, { k: 'F05 2-2 ABS 左投手 飛びやすい', b: 2, s: 2, abs: true, th: 'L', carry: 0.5, bit: 2, outs: 1 },
  { k: 'F06 1-1 捕り損ねなし 2球種', b: 1, s: 1, types: ['st', 'cv'], missOn: false },
  { k: 'F07 0-1 疲れ 成績あり', b: 0, s: 1, pc: 120, sta: 30, bat: { pa: 400, ab: 350, h: 110, hr: 25, bb: 40, k: 70, hbp: 5, sf: 4 }, pit: { bf: 600, h: 140, hr: 15, bb: 50, k: 120, hbp: 6 } },
  { k: 'F08 2-1 観測が多い 感じた制球がばらばら', b: 2, s: 1, sensed: [0.4, -0.3, 0.1, -0.5], est: [[0, 4, 0.5, 0.4], [1, 9, 0.1, 0.8], [2, 7, 0.6, 0.3], [3, 0, 0.2, 0.9]] },
  { k: 'F09 3-1 一三塁 1球種', b: 3, s: 1, bit: 5, types: ['st'] }, { k: 'F10 1-2 8球種 役の空振り', b: 1, s: 2, types: TYPES.slice(), roleMiss: 0.056, bit: 3 },
  { k: 'F11 0-0 登録に無い名前の球種を1つ', b: 0, s: 0, types: ['st', 'sl', 'xx'] }, { k: 'F12 3-2 2球種 制球 90', b: 3, s: 2, types: ['st', 'fk'], ctl: 90 },
  { k: 'F13 2-0 ストライクの取り方が上手い捕手', b: 2, s: 0, frame: 80, blk: 80, rcv: 20, bit: 1 }, { k: 'F14 0-2 2アウト 走者なし 制球 20', b: 0, s: 2, outs: 2, ctl: 20, types: ['st', 'sl', 'cv', 'sk', 'sh'] }];
const maxAbs = (x, y) => { if (x.length !== y.length) return Infinity; let m = 0; for (let i = 0; i < x.length; i++) m = Math.max(m, Math.abs(x[i] - y[i])); return m; };
(async () => {
  R.data.cond = { seed, hd: R.hd, ref: opt('ref') ? path.basename(path.resolve(opt('ref'))) : null, parts: flag('season') ? ['season'] : PARTS, engineSha256: shaF(path.join(hd, 'engine.js')), apiSha256: shaF(path.join(hd, 'headless-api.js')), node: process.version };
  C('A2-COND', '試験の条件（種・エンジン・headless-api.js の sha256）', !!R.data.cond.engineSha256, R.data.cond);
  if (flag('season')) {
    // ================= A2-T9(a)(b)：1シーズン =================
    const H = await fresh(21, { team: 'G' }); await shadowOn(H); H.ev(HOOK_CNT);
    const t0 = Date.now(), fin = await run(H, 'finishSeason'), ms = Date.now() - t0, W = cntOf(H), sh = await run(H, 'getCi4Shadow', { limit: 1 }), sm = sh.summary || {}, cv = sm.coverage || {};
    const sumK = o => Object.values(o || {}).reduce((x, y) => x + (typeof y === 'number' ? y : (y && y.n) || 0), 0);
    const noNGames = W.order.filter(e => e.noN), shGames = W.order.filter(e => e.shadow);
    R.data.season = { ms, ret: W.ret, retShadow: W.retShadow, games: W.order.length, noNGames: noNGames.length, noNRet: noNGames.reduce((x, e) => x + e.n, 0), shadowGames: shGames.length, summary: sm };
    C('A2-T9a', '1シーズン（2004 巨人 種 21、shadow）：summary.n ＋ coverage.noN ＝ 元の leadCommit が戻った回数（試験の包みで数えた）。err 0',
      fin.ok !== false && sm.err === 0 && sm.n + cv.noN === W.ret, { finish: fin.ok === false ? fin.error : 'ok', n: sm.n, noN: cv.noN, sum: sm.n + cv.noN, ret: W.ret, retShadow: W.retShadow, noNRetByHook: R.data.season.noNRet, err: sm.err, lastErr: sm.lastErr, ms });
    C('A2-T9b', 'coverage.noNKind の和 ＝ coverage.noN、coverage.byKind の n の和 ＝ summary.n', sumK(cv.noNKind) === cv.noN && sumK(cv.byKind) === sm.n,
      { noNKind: cv.noNKind, noN: cv.noN, byKind: cv.byKind, n: sm.n, evaluated: cv.evaluated, manual: cv.manual, cons: cv.cons, rebuilt: cv.rebuilt, dupKey: cv.dupKey, dropped: sm.dropped, records: sm.records });
  }
  // ================= A2-T6x：版をまたいで同じ値 =================
  if (has('t6x')) {
    if (!opt('ref')) C('A2-T6x', '作った場面の各候補の値が 152u と同じ', 'UNV', { why: '--ref が無い' });
    else {
      const { DotHeadless: DU } = require(path.resolve(opt('ref')) + '/headless-api.js');
      const HV = await fresh(), HU = new DU({ seed, quiet: true }); { const r = await run(HU, 'newSeason', { team: 'G' }); if (r.ok === false) throw new Error('ref newSeason'); }
      const TV = HV.ev('CI4SH_API._test'), TU = HU.ev('CI4SH_API._test'), TYV = HV.ev('LEAD_TYPES'), TYU = HU.ev('LEAD_TYPES'), out = [];
      for (const sc of SCF(TYV)) { const v1 = mkV(sc, TYV), v2 = mkV(sc, TYU), A = TV.evaluate(v1), B = TU.evaluate(v2);
        out.push({ k: sc.k, N: A.N, q2: maxAbs(Array.from(A.q2), Array.from(B.q2)), q1: maxAbs(Array.from(A.q1), Array.from(B.q1)), re0: Math.abs(A.re0 - B.re0), best: A.best === B.best && A.best1 === B.best1, nodes: A.nodes === B.nodes }); }
      C('A2-T6x', `作った場面 ${out.length} 個の各候補の値（深さ2・深さ1・いまの期待値）が 152u と 1e-12 以内で同じ・最良と節の数も同じ（式は変えていない）`,
        JSON.stringify(TYV) === JSON.stringify(TYU) && out.length >= 10 && out.every(o => o.q2 <= 1e-12 && o.q1 <= 1e-12 && o.re0 <= 1e-12 && o.best && o.nodes), { types: JSON.stringify(TYV) === JSON.stringify(TYU), out });
    }
  }
  // ================= A2-T7(b)：作った場面の自分の選手の球 =================
  if (has('t7b')) {
    const H = await fresh(), T = H.ev('CI4SH_API._test');
    const RAW = { id: 'ME', n: '自分', ctl: 50, sta: 48, th: 'R' }, est = []; for (let id = 0; id < 52; id++) est.push([0, ((id * 7) % 13) / 13, ((id * 5) % 13) / 13]);
    const mkSt = (p, P, me) => ({ p, b: { id: 'B1' }, pitcher: { types: ['st', 'sl', 'fk', 'ch'] }, ctx: { P, me, S: { bs: {}, ps: {} } }, cnt: { b: 1, s: 1, n: 3 }, outs: 1, bit: 1, F: { pc: 40 },
      pair: { sensed: [0.1, -0.2, 0, 0.3], samples: [3, 2, 1, 0] }, prof: { frame: 55, field: { blk: 50, rcv: 52 } }, est, g: { final: { flags: {}, environment: { flyCarry: 0.1 } } }, duel: { g: { flags: { c: 1, b: 0 } } } });
    const ev = st => { const v = T.view(st, null, null), Rr = T.evaluate(v); return { v, R: Rr, sig: JSON.stringify([v.ctl, v.sta, v.th, Array.from(Rr.q2), Array.from(Rr.q1), Rr.best, Rr.best1]) }; };
    const Pf = id => id === 'ME' ? RAW : null;
    const A = ev(mkSt({ ...RAW, ctl: 61, sta: 53 }, Pf, { p: RAW, cond: 6, adj: { ctl: 5, sta: 5 } }));
    const B = ev(mkSt(RAW, Pf, { p: RAW, cond: 0, adj: null }));
    const Cc = ev(mkSt({ ...RAW, ctl: 90, sta: 10, th: 'L' }, Pf, { p: RAW, cond: -7, adj: { ctl: -30, sta: 20 } }));
    const D = ev(mkSt({ ...RAW, ctl: 61, sta: 53 }, undefined, { p: RAW, cond: 6, adj: { ctl: 5, sta: 5 } })); // ctx.P が無いときは ctx.me.p
    const p1 = { id: 'p1', n: '相手', ctl: 70, sta: 60, th: 'L' }, E = ev(mkSt({ ...p1 }, id => id === 'p1' ? p1 : null, { p: RAW, cond: 6, adj: { ctl: 5, sta: 5 } })); // 自分でない投手
    const okA = A.v.ctl === RAW.ctl && A.v.sta === RAW.sta && maxAbs(Array.from(A.R.q2), Array.from(B.R.q2)) <= 1e-12 && A.R.best === B.R.best && A.sig === B.sig, okC = Cc.sig === A.sig;
    C('A2-T7b', '作った場面：自分の選手の球（st.p は ctl+11・sta+5 の写し、ctx.P("ME") が素の選手、ctx.me.cond=6・adj={ctl:5,sta:5}）で、見え方の ctl・sta が素の値、候補の値が素の選手を st.p にしたときと 1e-12 以内で同じ。cond・adj・写しの値（ctl・sta・利き腕）を変えても同じ',
      okA && okC, { view: { ctl: A.v.ctl, sta: A.v.sta, th: A.v.th }, raw: { ctl: RAW.ctl, sta: RAW.sta }, q2diff: maxAbs(Array.from(A.R.q2), Array.from(B.R.q2)), sameAsRaw: A.sig === B.sig, sameWhenChanged: okC,
        noP_usesMe: { ctl: D.v.ctl, sta: D.v.sta, same: D.sig === A.sig }, otherPitcher: { ctl: E.v.ctl, sta: E.v.sta, th: E.v.th } });
  }
  // ================= A2-T7(c)：ゲームの中の自分の選手の投手 =================
  if (has('t7c')) {
    const H = await fresh(); await shadowOn(H); await run(H, 'advanceGames', { n: 1 }); /* newSeason の直後は N.S が無い（q3.json）ので、1試合進めてから入れる */
    const setup = H.ev(`(function(){ try { const g = window.__game, N = g.state.npb, S = N.S; const before = (typeof RND === 'function'); initMe(g, N); const me = N.me, p = me.p;
      p.pos = 'P'; p.ctl = 62; p.sta = 72; p.vel = 148; p.brk = 60; p.th = p.th === 'L' ? 'L' : 'R'; p.n = p.n || '自分'; if (typeof ensureAb === 'function') ensureAb(p);
      const team = 'T'; joinTeam(g, N, team, { y: S.y, sal: 1.5e7, round: 1, firstJoin: true });
      me.lv = 1; me.role = 'SP'; p.role = 'SP'; me.rotSlot = 0; me.cond = 6; me.adj = { ctl: 5, sta: 5 }; me.inj = 0; me.susp = 0;
      updateRole = function () { }; /* 試験の実行の中だけ：役を決めなおさない */
      return { ok: true, team, st: me.st, lv: me.lv, role: me.role, pos: p.pos, ctl: p.ctl, sta: p.sta, types: p.types || p.pt || null, inPit: N.L.teams[team].pit.includes('ME') }; } catch (e) { return { ok: false, err: String(e && e.stack || e).slice(0, 500) }; } })()`);
    if (!setup || !setup.ok) C('A2-T7c', 'ゲームの中の自分の選手の投手', 'UNV', { why: 'この作り方で自分の選手を入れられなかった', setup });
    else {
      H.ev(`(function(){ const T = CI4SH_API._test, orig = leadCommit, W = window.__A2ME = { calls: 0, me: 0, checked: 0, viewRaw: 0, same: 0, fails: [], err: null, errN: 0, cond: [], days: 0 }, LIM = 300;
        const sig = (v, R) => JSON.stringify([v.ctl, v.sta, v.th, Array.from(R.q2), Array.from(R.q1), R.best, R.best1]);
        leadCommit = function (st, q, d, ret, policy) { W.calls++;
          try { const cx = st && st.ctx, me = cx && cx.me, sp = st && st.p; let sh = false; try { sh = CI4SH_API.modeOf(cx && cx.N).mode === 'shadow'; } catch (e) { }
            if (sh && me && me.p && sp && sp.id === me.p.id) { W.me++;
              if (W.checked < LIM) { W.checked++; const raw = cx.P(sp.id); if (W.cond.length < 3) W.cond.push({ cond: me.cond, adj: me.adj, stp: { ctl: sp.ctl, sta: sp.sta }, raw: { ctl: raw.ctl, sta: raw.sta } });
                const v0 = T.view(st, d, policy), R0 = T.evaluate(v0), s0 = sig(v0, R0); if (v0.ctl === raw.ctl && v0.sta === raw.sta) W.viewRaw++;
                const keep = { cond: me.cond, adj: me.adj, ctl: sp.ctl, sta: sp.sta, th: sp.th };
                try { me.cond = -9; me.adj = { ctl: -25, sta: 30 }; sp.ctl = (sp.ctl || 0) + 33; sp.sta = (sp.sta || 0) - 21; sp.th = sp.th === 'L' ? 'R' : 'L'; const v1 = T.view(st, d, policy), R1 = T.evaluate(v1); if (sig(v1, R1) === s0) W.same++; else if (W.fails.length < 4) W.fails.push({ s0: s0.slice(0, 120), s1: sig(v1, R1).slice(0, 120) }); }
                finally { me.cond = keep.cond; me.adj = keep.adj; sp.ctl = keep.ctl; sp.sta = keep.sta; sp.th = keep.th; } } } } catch (e) { W.errN++; if (!W.err) W.err = String(e && e.stack || e).slice(0, 500); }
          return orig.apply(this, arguments); };
      })()`);
      let days = 0, adv = null; for (; days < 30; days++) { adv = await run(H, 'advanceGames', { n: 1 }); if (adv.ok === false) break; const w = JSON.parse(H.ev('JSON.stringify(window.__A2ME)')); if (w.checked >= 300) { days++; break; } }
      const W = JSON.parse(H.ev('JSON.stringify(window.__A2ME)')), sm = (await run(H, 'getCi4Shadow', { limit: 1 })).summary || {};
      R.data.t7c = { setup, days, adv: adv && adv.ok === false ? adv.error : 'ok', W, n: sm.n, err: sm.err };
      if (W.checked === 0) C('A2-T7c', 'ゲームの中の自分の選手の投手', 'UNV', { why: adv && adv.ok === false ? 'この作り方で試合が進まなかった' : `${days} 日で自分の選手が1球も投げなかった`, setup, days, adv: R.data.t7c.adv, calls: W.calls, errN: W.errN, err: W.err });
      else C('A2-T7c', `ゲームの中（試験だけの実行：マネージャーのセーブ〔巨人〕で、自分の選手〔投手〕を阪神の先発に入れる。shadow）：自分の選手が投げた球（最大 300 球・30日まで）で、見え方の ctl・sta が素の選手の値、ctx.me.cond・ctx.me.adj・st.p の ctl・sta・利き腕を変えても候補の値と最良が同じ`,
        W.errN === 0 && W.viewRaw === W.checked && W.same === W.checked && sm.err === 0, { days, checked: W.checked, mePitches: W.me, viewRaw: W.viewRaw, same: W.same, cond: W.cond, fails: W.fails, errN: W.errN, err: W.err, smErr: sm.err, setup });
    }
  }
  // ================= A2-T8(a)(b)：別のセーブを開いたとき・newSeason =================
  if (has('t8ab')) {
    const HB = await fresh(); await run(HB, 'advanceGames', { n: 5 }); await shadowOn(HB); const FB = path.join(TMP, 'saveB.json'); { const r = await run(HB, 'exportSave', { path: FB }); if (r.ok === false) throw new Error('exportSave B'); }
    const H = await fresh(); await shadowOn(H); await run(H, 'advanceGames', { n: 2 }); const A0 = await readAll(H), gidA = new Set(A0.records.map(r => r.gid));
    const lb = await run(H, 'loadSave', { path: FB }), A1 = await readAll(H); await run(H, 'advanceGames', { n: 1 }); const A2 = await readAll(H);
    const H2 = new DotHeadless({ seed, quiet: true }); await run(H2, 'loadSave', { path: FB }); await run(H2, 'advanceGames', { n: 1 }); const B2 = await readAll(H2);
    const gH = [...new Set(A2.records.map(r => r.gid))].sort(), gR = [...new Set(B2.records.map(r => r.gid))].sort();
    C('A2-T8a', 'shadow のセーブ A で2日進めて記録があるあと、shadow のセーブ B（別の日）を loadSave → すぐ summary.n 0・records 0・since null。B で1日進めた記録の試合は、新しいエンジンで B を開いて1日進めた記録の試合と同じで、A の試合をふくまない',
      A0.total > 0 && lb.ok !== false && A1.summary.n === 0 && A1.total === 0 && A1.summary.since == null && A2.total > 0 && JSON.stringify(gH) === JSON.stringify(gR) && gH.every(g => !gidA.has(g)) && A2.summary.n === B2.summary.n,
      { aTotal: A0.total, afterLoad: { n: A1.summary.n, total: A1.total, since: A1.summary.since, seen: A1.summary.seen }, afterDay: { total: A2.total, n: A2.summary.n, games: gH }, ref: { n: B2.summary.n, games: gR }, overlapA: gH.filter(g => gidA.has(g)) });
    const ns = await run(H, 'newSeason', { team: 'G' }), A3 = await readAll(H);
    C('A2-T8b', 'newSeason のあとも summary.n 0・records 0', ns.ok !== false && A3.summary.n === 0 && A3.total === 0 && A3.summary.seen === 0, { n: A3.summary.n, total: A3.total, seen: A3.summary.seen, games: A3.summary.games });
  }
  // ================= A2-T8(c)：命令の途中の失敗 =================
  if (has('t8c')) {
    const H = await fresh(); await shadowOn(H); await run(H, 'advanceGames', { n: 2 });
    const P0 = await readAll(H), s0 = stH(H), d0 = H.G.state.day;
    H.ev(`(function(){ const o = farmDay; let c = 0; window.__A2F = { calls: 0, threw: 0 }; farmDay = function () { c++; window.__A2F.calls = c; if (c === 2) { window.__A2F.threw++; throw new Error('A2-T8c 試験の注入（2日目の二軍の処理）'); } return o.apply(this, arguments); }; })()`);
    const g = await run(H, 'advanceGames', { n: 3 }), F = JSON.parse(H.ev('JSON.stringify(window.__A2F)')), P1 = await readAll(H);
    C('A2-T8c', '命令の途中の失敗：毎日の処理の1つ（二軍の処理 farmDay）を2日目に投げるように包み、advanceGames（3試合）が失敗して状態がもどったあと、getCi4Shadow（limit 500 の全部のページ）と要約が命令の前と同じ（JSON が同じ）',
      g.ok === false && F.threw === 1 && stH(H) === s0 && H.G.state.day === d0 && JSON.stringify(P0) === JSON.stringify(P1) && P0.total > 0,
      { adv: { ok: g.ok, code: ecode(g), msg: emsg(g).slice(0, 200), stateUnchanged: g.stateUnchanged }, inject: F, sameState: stH(H) === s0, day: [d0, H.G.state.day], total: [P0.total, P1.total], n: [P0.summary.n, P1.summary.n], same: JSON.stringify(P0) === JSON.stringify(P1) });
  }
  // ================= A2-T8(d)：liveStart → liveAbort =================
  if (has('t8d')) {
    const H = await fresh(); await shadowOn(H); await run(H, 'advanceGames', { n: 2 }); const P0 = await readAll(H);
    const ls = await startLive(H);
    if (ls.ok === false || ls.done) C('A2-T8d', 'liveStart → liveAbort で記録がもどる', 'UNV', { why: '試合采配を始められなかった', ls: ls.ok === false ? ls.error : 'done' });
    else {
      await liveTo(H, null, 15); const M = await readAll(H), markLen = JSON.stringify(H.ev('CI4SH_API.mark()')).length; let exLen = null, exHas = null;
      try { const x = await run(H, 'liveExport'); const j = JSON.stringify(x); exLen = j.length; exHas = j.includes('"ci4m"'); } catch (e) { }
      const ab = await run(H, 'liveAbort'), P1 = await readAll(H);
      C('A2-T8d', 'liveStart → 打席を進める → liveAbort のあと、記録と要約（全部のページ）が liveStart の前と同じ。（数を出すだけ）CI4 の印の大きさ', ab.ok && JSON.stringify(P0) === JSON.stringify(P1) && P0.total > 0,
        { pre: P0.total, mid: M.total, midN: M.summary.n, post: P1.total, same: JSON.stringify(P0) === JSON.stringify(P1), markBytes: markLen, liveExportBytes: exLen, liveExportHasCi4m: exHas, abort: ab.ok });
    }
  }
  // ================= A2-T8(e)：liveRestoreInning =================
  if (has('t8e')) {
    const H = await fresh(); await shadowOn(H); await run(H, 'advanceGames', { n: 1 }); H.ev(HOOK_CNT);
    const ls = await startLive(H);
    if (ls.ok === false || ls.done) C('A2-T8e', 'liveRestoreInning のあとの記録', 'UNV', { why: '試合采配を始められなかった', ls: ls.ok === false ? ls.error : 'done' });
    else {
      const inn = () => { try { return (H._live && H._live.innings || []).length; } catch (e) { return 0; } };
      const t1 = await liveTo(H, () => inn() >= 5, 300); const liveGid = cntOf(H).last; const ri = await run(H, 'liveRestoreInning', { inning: 2, half: 'top', rng: 'same' });
      const hookAlive = H.ev('!!window.__A2W'); const t2 = ri.ok === false ? null : await liveTo(H, null, 600);
      const end = t2 && t2.r; const all = await readAll(H), W = hookAlive ? cntOf(H) : null;
      if (ri.ok === false || !end || !end.done) C('A2-T8e', 'liveRestoreInning のあとの記録', 'UNV', { why: ri.ok === false ? 'liveRestoreInning が失敗した' : '試合が終わらなかった', ri: ri.ok === false ? ri.error : 'ok', end: end && end.ok === false ? end.error : null, innings: inn() });
      else { const gid = liveGid, last = W ? W.order.filter(e => e.shadow && e.gid === gid).slice(-1)[0] : null, mine = all.records.filter(r => r.gid === gid), cv = all.summary.coverage || {};
        const objs = W ? W.order.filter(e => e.gid === gid).map(e => e.n) : null;
        C('A2-T8e', 'liveRestoreInning（2回表の頭から、rng same）を使って試合を終えたあと：その試合の鍵の記録の数＝最後の試合の入れ物で元の leadCommit が戻った回数、同じ1球の鍵の記録 0（rebuilt は書くだけ）',
          hookAlive && !!gid && !!last && mine.length === last.n && dupOf(all.records) === 0 && all.summary.err === 0, { gid, records: mine.length, lastObjReturns: last && last.n, objsForGid: objs, dup: dupOf(all.records), rebuilt: cv.rebuilt, rebuiltDrop: cv.rebuiltDrop, dupKey: cv.dupKey, err: all.summary.err, hookAlive, restored: ri.restoredInning, steps: [t1.i, t2.i] });
      }
    }
  }
  // ================= A2-T8(h)：ゲームの側の ilsRestore（同じセーブの中で試合を作りなおす） =================
  if (has('t8h')) {
    const H = await fresh(); await shadowOn(H); await run(H, 'advanceGames', { n: 1 }); H.ev(HOOK_CNT);
    const ls = await startLive(H);
    if (ls.ok === false || ls.done) C('A2-T8h', 'ゲームの側の ilsRestore のあとの記録', 'UNV', { why: '試合采配を始められなかった', ls: ls.ok === false ? ls.error : 'done' });
    else {
      const V = () => H._live && H._live.V, cks = () => { try { return V().ilJ.cks.length; } catch (e) { return 0; } };
      if (!V() || !V().ilJ) C('A2-T8h', 'ゲームの側の ilsRestore のあとの記録', 'UNV', { why: '試合の V にイニングの記録（V.ilJ）が無い', ilOff: V() ? V().ilOff || null : null });
      else {
        const t1 = await liveTo(H, () => cks() >= 5, 300), liveGid = cntOf(H).last, before = await readAll(H), nBefore = before.records.filter(r => r.gid === liveGid).length; let rs = null, rsErr = null;
        try { rs = H.ev('ilsRestore')(V(), 2, { rng: 'same' }); } catch (e) { rsErr = String(e && e.message || e).slice(0, 300); }
        const mid = await readAll(H); const t2 = rsErr ? null : await liveTo(H, null, 600), end = t2 && t2.r;
        if (rsErr || !end || !end.done) C('A2-T8h', 'ゲームの側の ilsRestore のあとの記録', 'UNV', { why: rsErr ? 'ilsRestore が失敗した' : '試合が終わらなかった', rsErr, end: end && end.ok === false ? end.error : null, cks: cks() });
        else { const all = await readAll(H), W = cntOf(H), gid = liveGid, last = W.order.filter(e => e.shadow && e.gid === gid).slice(-1)[0], mine = all.records.filter(r => r.gid === gid), cv = all.summary.coverage || {}, cv0 = before.summary.coverage || {}, cvm = mid.summary.coverage || {};
          C('A2-T8h', 'ゲームの側の ilsRestore(V, 2)（試合采配の途中で、3つ目のイニングの頭から作りなおす。rng same）を使って試合を終えたあと：その試合の鍵の記録の数＝最後の試合の入れ物で元の leadCommit が戻った回数・同じ1球の鍵の記録 0・rebuilt ≥ 1・rebuiltDrop ≥ 1',
            !!gid && !!last && mine.length === last.n && dupOf(all.records) === 0 && cv.rebuilt >= 1 && cv.rebuiltDrop >= 1 && all.summary.err === 0,
            { gid, records: mine.length, lastObjReturns: last && last.n, objsForGid: W.order.filter(e => e.gid === gid).map(e => e.n), liveRecsBeforeRestore: nBefore, liveRecsAfterRestore: mid.records.filter(r => r.gid === gid).length, dup: dupOf(all.records), rebuilt: [cv0.rebuilt, cvm.rebuilt, cv.rebuilt], rebuiltDrop: cv.rebuiltDrop, dupKey: cv.dupKey, err: all.summary.err, restored: rs, totalBefore: before.total, totalMid: mid.total, steps: [t1.i, t2.i] }); }
      }
    }
  }
  // ================= A2-T9(c)：記録から数えなおした割合 =================
  if (has('t9c')) {
    const t9g = +(opt('t9games') || 10), H = await fresh(); await shadowOn(H); await run(H, 'advanceGames', { n: t9g }); const A = await readAll(H), sm = A.summary, r5 = x => Math.round(x * 1e5) / 1e5;
    let reqN = 0, same = 0, sT = 0, sZ = 0, man = 0, cons = 0, cReq = 0, cSame = 0;
    for (const r of A.records) { if (r.exc === 'MANUAL') { man++; continue; } if (r.cons === 1) { cons++; if (r.req) { cReq++; if (r.req.t === r.best.t && r.req.z === r.best.z) cSame++; } continue; }
      if (r.req) { reqN++; if (r.req.t === r.best.t && r.req.z === r.best.z) same++; if (r.req.t === r.best.t) sT++; if (r.req.z === r.best.z) sZ++; } }
    const re = { reqN, sameReqRate: reqN ? r5(same / reqN) : null, sameTypeRate: reqN ? r5(sT / reqN) : null, sameZoneRate: reqN ? r5(sZ / reqN) : null, manual: man, cons, consReqN: cReq, consSameReq: cSame };
    const got = { reqN: sm.reqN, sameReqRate: sm.sameReqRate, sameTypeRate: sm.sameTypeRate, sameZoneRate: sm.sameZoneRate, manual: sm.manual, cons: sm.cons, consReqN: sm.consReqN, consSameReq: sm.consSameReq };
    C('A2-T9c', `${t9g}試合（shadow、上限で捨てていない）：記録から数えなおした「手動でも指示でもない球」の件数と、要求が最良・球種・区画と同じ割合、手動・指示の球の数が、要約と同じ`, sm.dropped === 0 && A.total === sm.n && JSON.stringify(re) === JSON.stringify(got) && reqN > 0,
      { recount: re, summary: got, dropped: sm.dropped, total: A.total, n: sm.n });
  }
  // ================= A2-T9(d)：configHash =================
  if (has('t9d')) {
    const H1 = await fresh(), H2 = await fresh(), m1 = await run(H1, 'getCi4Mode'), m2 = await run(H2, 'getCi4Mode');
    const same = H1.ev('CI4SH_API._test.hashOf(CI4SH_LG, CI4SH_VER)'), alt = H1.ev('CI4SH_API._test.hashOf(Object.assign({}, CI4SH_LG, { bb: CI4SH_LG.bb + 0.001 }), CI4SH_VER)'), alt2 = H1.ev('CI4SH_API._test.hashOf(Object.assign({}, CI4SH_LG, { wb: CI4SH_LG.wb + 1 }), CI4SH_VER)');
    const s1 = await run(H1, 'getCi4Shadow', { limit: 1 });
    C('A2-T9d', 'configHash が同じ版の2つの実行で同じ・型の設定の hash と同じ、CI4SH_LG を変えて計算した hash とはちがう（getCi4Mode と getCi4Shadow の要約の両方）',
      !!m1.configHash && m1.configHash === m2.configHash && m1.configHash === same && alt !== same && alt2 !== same && s1.summary.configHash === m1.configHash, { a: m1.configHash, b: m2.configHash, calc: same, altBb: alt, altWb: alt2, summary: s1.summary.configHash });
  }
  const cnt = {}; for (const c of R.checks) cnt[c.st] = (cnt[c.st] || 0) + 1; R.summary = cnt; put();
  console.log('SUMMARY ' + JSON.stringify(cnt)); process.exit(0);
})().catch(e => { console.error('ERR', e && e.stack || e); C('A2-ERR', '道具の誤り', false, String(e && e.stack || e).slice(0, 800)); process.exit(1); });
