// CI4 本体A-4 の試験の道具（ヘッドレス）。計画：deliveries/CI4/本体A-4/CI4_BODY_A4_PLAN.md §2・§5（基準は試験の前に決めた）。書いた時刻はファイルの保存の時刻を見ること。
// node [--expose-gc] ci4_a4.js <headlessDir> <out.json> [--seed 31] [--parts export,t3,t5,t6b,t4,t9b] [--exp <書き出しの JSON>]（t4 は --expose-gc が要る）
//   export：A4-T2 の片方。legacy のペナント（2004 巨人）で1試合進め、試合采配を始めて 30 回の指示 → liveExport を --exp に書く（別のプロセスで2回回し、外で比べる）。
//   t3    ：A4-T3(a)(b)。shadow で試合采配の途中に liveExport → (a) 新しいエンジンで liveResume、(b) 同じエンジンで liveResume。
//           どちらも、再開した直後の記録に、試合采配の前の試合の記録が無いか（記録は空から。この試合の作りなおした球だけ）。試合の終わりの状態の hash（前の版と外で比べる）。
//   t5    ：A4-T5。2004 巨人の1シーズン（shadow）。試験の包みで、国際大会（intlEvent・olyEvent・p12Event）と交流試合（exMatch）の間に、
//           ctx に N の無い試合で leadCommit が呼ばれた回数を数える（球団の id は見ない。モジュールと別の道）。noNKind と比べる。
//   t6b   ：A4-T6b。試合采配の守備で、ウエスト（pitchout）・配球サイン（区画 0 と 5。ヘッドレスに命令が無いので、ブラウザの画面と同じく V.cmd.sign に入れ、指示のあとで消す）・申告敬遠（ibb）。
//           cons・manual・manualOther の数と、サインの指示の間にできた記録が全部 cons か。manual＋cons の和は前の版と外で比べる。
//   t4    ：A4-T4(a)（計画 §5 の訂正のあと）。試験の包みが leadCommit の最後の試合の入れ物（st.g）・ctx・N を、エンジンの中の WeakRef にだけ取る（強く持たない）。
//           legacy の1日のあと、shadow の1日（t4a は同じセーブ、t4b は newSeason のあと）を進めて gc()。前の legacy の試合の入れ物（t4b は前のセーブの N も）が放されるか。
//   t9b   ：A4-T9b（計画 §5、審査 A3-T12 の L4）。(a) shadow で1試合 → _snapAll → 1試合 → _restoreAll（書く命令の失敗のもどしと同じ道）→ 1試合：
//           もどした記録が写しの時と同じ、そのあとの1試合で記録が消えず、写しの時の記録＋その試合の球（写しのあとに進めた1試合の記録と同じ鍵）。
//           (b) shadow で1試合 → 書き出し → _snapAll → loadSave（記録が消える）→ _restoreAll：記録・要約が 0、そのあとの1試合で記録がその試合の球だけ（(a) の2試合目と同じ鍵）。
//   ・どの実行も newSeason から。試験の包みは元の関数を必ず呼び、引数と戻り値を変えない。
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const a = process.argv.slice(2), hd = a[0], outF = a[1], opt = k => { const i = a.indexOf('--' + k); return i > 0 ? a[i + 1] : null; };
const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
const R = { hd: path.basename(path.resolve(hd)), checks: [], data: {} }, put = () => fs.writeFileSync(outF, JSON.stringify(R, null, 1));
const C = (id, d, ok, v) => { const st = ok === null ? 'INFO' : ok === 'UNV' ? 'UNVERIFIED' : ok ? 'PASS' : 'FAIL'; R.checks.push({ id, d, st, v }); console.log(st, id, JSON.stringify(v).slice(0, 700)); put(); };
const seed = +(opt('seed') || 31), PARTS = (opt('parts') || 'export,t3,t5,t6b,t4,t9b').split(','), has = p => PARTS.includes(p);
const run = (H, command, args) => H.run({ command, args: args || {} });
const ecode = r => r && r.ok === false && r.error ? r.error.code : null;
const hh = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 16);
const fresh = async (team, ly) => { const H = new DotHeadless({ seed, quiet: true }); const r = await run(H, 'newSeason', ly ? { team, leagueYear: ly } : { team: team || 'G' }); if (r.ok === false) throw new Error('newSeason ' + JSON.stringify(r.error)); return H; };
const shadowOn = async H => { const s = await run(H, 'setCi4Mode', { mode: 'shadow' }); if (!s.ok) throw new Error('setCi4Mode ' + JSON.stringify(s.error)); };
const readAll = async H => { const f = await run(H, 'getCi4Shadow', { limit: 500, offset: 0 }); if (!f.ok) throw new Error('getCi4Shadow ' + JSON.stringify(f.error)); let recs = f.records.slice();
  for (let off = 500; off < f.total; off += 500) { const p = await run(H, 'getCi4Shadow', { limit: 500, offset: off }); recs = recs.concat(p.records); }
  return { summary: f.summary, total: f.total, records: recs }; };
const totalOf = async H => { const f = await run(H, 'getCi4Shadow', { limit: 1, offset: 0 }); return f.ok ? f.total : -1; };
const liveTo = async (H, pred, max, cmd) => { let r = null; for (let i = 0; i < (max || 400); i++) { if (pred && pred(r, i)) return { r, i, stop: true }; r = await run(H, 'liveCommand', { command: cmd ? cmd(r) : {} }); if (r.ok === false || r.done) return { r, i, stop: false }; } return { r, i: max, stop: false }; };
const startLive = async H => { let ls = await run(H, 'liveStart', { notify: ['every'] }); for (let i = 0; i < 3 && (ls.ok === false || ls.done); i++) { if (ls.ok === false && ecode(ls) !== 'NO_GAME') break; await run(H, 'advanceGames', { n: 1 }); ls = await run(H, 'liveStart', { notify: ['every'] }); } return ls; };
const stateHash = H => hh(H.saveText());
(async () => {
  // ================= A4-T2 の片方：legacy で liveExport =================
  if (has('export')) {
    const H = await fresh(); await run(H, 'advanceGames', { n: 1 }); const ls = await startLive(H);
    if (ls.ok === false || ls.done) C('A4-T2-export', 'liveExport', 'UNV', { why: '試合采配を始められなかった' });
    else { await liveTo(H, (r, i) => i >= 30, 40); const ex = await run(H, 'liveExport', {}); const txt = JSON.stringify(ex.live);
      if (opt('exp')) fs.writeFileSync(opt('exp'), txt);
      R.data.export = { ok: ex.ok !== false, bytes: txt.length, sha: hh(txt), hasCi4m: !!(ex.live && ex.live.base && Object.prototype.hasOwnProperty.call(ex.live.base, 'ci4m')), baseKeys: ex.live && ex.live.base ? Object.keys(ex.live.base).sort() : null };
      C('A4-T2-export', 'legacy で試合采配の途中に liveExport（片方。2回の比べは外で）', null, R.data.export); }
  }
  // ================= A4-T3(a)(b)：書き出しから liveResume =================
  if (has('t3')) {
    for (const mode of ['new', 'same']) {
      const H = await fresh(); await shadowOn(H); await run(H, 'advanceGames', { n: 1 }); const P0 = await readAll(H); const preG = new Set(P0.records.map(r => r.gid));
      const ls = await startLive(H); if (ls.ok === false || ls.done) { C('A4-T3' + (mode === 'new' ? 'a' : 'b'), 'liveResume', 'UNV', { why: '試合采配を始められなかった' }); continue; }
      await liveTo(H, (r, i) => i >= 40, 50); const P1 = await readAll(H), liveGid = P1.records.length ? P1.records[P1.records.length - 1].gid : null;
      const ex = await run(H, 'liveExport', {}); const X = ex.live;
      let E = H; if (mode === 'new') E = new DotHeadless({ seed, quiet: true });
      const rs = await run(E, 'liveResume', { live: X, rng: 'same' }); const Q = rs.ok === false ? null : await readAll(E);
      const pre = Q ? Q.records.filter(r => preG.has(r.gid) && r.gid !== liveGid).length : null, gids = Q ? [...new Set(Q.records.map(r => r.gid))] : null;
      // 試合の終わりまで（E）。同じ試合を書き出さずに続けた値と比べるため、mode new では H も最後まで
      const endE = rs.ok === false ? null : await liveTo(E, null, 900), hE = endE && endE.r && endE.r.done ? stateHash(E) : null;
      let hH = null; if (mode === 'new') { const endH = await liveTo(H, null, 900); hH = endH && endH.r && endH.r.done ? stateHash(H) : null; }
      const v = { resume: rs.ok === false ? rs.error : 'ok', before: { total: P0.total, gids: preG.size }, atExport: { total: P1.total, liveGid }, afterResume: Q ? { total: Q.total, n: Q.summary.n, pre, gids } : null, hasCi4m: !!(X && X.base && Object.prototype.hasOwnProperty.call(X.base, 'ci4m')), endHash: hE, endHashNoExport: hH };
      R.data['t3' + mode] = v;
      if (mode === 'new') C('A4-T3a', 'shadow の試合采配の途中に liveExport → 新しいエンジンで liveResume：再開した直後の記録に、試合采配の前の試合の記録が無い（記録は空から）。試合の終わりの状態は、書き出さずに続けた値と同じ（前の版との比べは外で）',
        rs.ok !== false && Q && pre === 0 && hE != null && hE === hH, v);
      else C('A4-T3b', 'shadow の試合采配の途中に liveExport → 同じエンジンで liveResume：再開した直後の記録に、試合采配の前の試合の記録が無い（README のとおり、記録は空から）',
        rs.ok !== false && Q && pre === 0 && hE != null, v);
    }
  }
  // ================= A4-T5：N の無い試合の種類 =================
  if (has('t5')) {
    const H = await fresh(); await shadowOn(H);
    H.ev(`(function(){ if (window.__A4K) return; const K = window.__A4K = { st: [], n: { INTL: 0, EX: 0, '?': 0 }, calls: 0, games: { INTL: 0, EX: 0, '?': 0 }, lastG: null };
      const mk = (o, cat) => function () { K.st.push(cat); try { return o.apply(this, arguments); } finally { K.st.pop(); } };
      if (typeof intlEvent === 'function') intlEvent = mk(intlEvent, 'INTL'); if (typeof olyEvent === 'function') olyEvent = mk(olyEvent, 'INTL');
      if (typeof p12Event === 'function') p12Event = mk(p12Event, 'INTL'); if (typeof exMatch === 'function') exMatch = mk(exMatch, 'EX');
      const lc = leadCommit; leadCommit = function (st) { try { K.calls++; if (!(st && st.ctx && st.ctx.N)) { const c = K.st.length ? K.st[K.st.length - 1] : '?'; K.n[c]++; const g = st && st.g; if (g && g !== K.lastG) { K.lastG = g; K.games[c]++; } } } catch (e) { } return lc.apply(this, arguments); }; })()`);
    const fin = await run(H, 'finishSeason'); const all = await readAll(H), cv = all.summary.coverage || {}, K = JSON.parse(H.ev('JSON.stringify(window.__A4K)'));
    const nk = cv.noNKind || {}, sumK = Object.values(nk).reduce((t, x) => t + x, 0);
    const v = { finish: fin.ok !== false, noN: cv.noN, noNKind: nk, sumKind: sumK, hook: { n: K.n, games: K.games, calls: K.calls } };
    R.data.t5 = v;
    C('A4-T5', '2004 巨人の1シーズン（shadow）：noNKind の和＝noN。INTL・EX の数が、試験の包みで国際大会・交流試合の間に数えた N の無い球の数と同じ。残りの \'?\' も同じ',
      fin.ok !== false && sumK === cv.noN && (nk.INTL || 0) === K.n.INTL && (nk.EX || 0) === K.n.EX && (nk['?'] || 0) === K.n['?'] && cv.noN === K.n.INTL + K.n.EX + K.n['?'], v);
  }
  // ================= A4-T6b：ウエスト・配球サイン・申告敬遠 =================
  if (has('t6b')) {
    const H = await fresh(); await shadowOn(H); await run(H, 'advanceGames', { n: 1 }); const Q0 = await readAll(H); const ls = await startLive(H);
    if (ls.ok === false || ls.done) C('A4-T6b', 'ウエスト・配球サイン・申告敬遠', 'UNV', { why: '試合采配を始められなかった' });
    else {
      const V = () => H._live && H._live.V; let last = ls; const sent = { pitchout: 0, sign0: 0, sign5: 0, ibb: 0 }, rej = { pitchout: 0, ibb: 0 }, signSpans = [];
      for (let i = 0; i < 900; i++) {
        const d = last && last.decision, side = d && d.side; let cmd = {}, sg = null;
        if (side === 'fielding') { const m = i % 9;
          if (m === 0 && sent.pitchout < 10) cmd = { pitchout: true };
          else if (m === 3 && sent.sign0 + sent.sign5 < 12) sg = (sent.sign0 + sent.sign5) % 2 === 0 ? 0 : 5;
          else if (m === 6 && sent.ibb < 3) cmd = { ibb: true }; }
        let t0 = null; if (sg != null && V() && V().cmd) { t0 = await totalOf(H); V().cmd.sign = sg; }
        let r = await run(H, 'liveCommand', { command: cmd });
        if (sg != null && t0 != null) { if (V() && V().cmd) V().cmd.sign = null; if (r.ok !== false) { signSpans.push([t0, await totalOf(H), sg]); sent[sg === 0 ? 'sign0' : 'sign5']++; } }
        if (r.ok === false && (cmd.pitchout || cmd.ibb)) { rej[cmd.pitchout ? 'pitchout' : 'ibb']++; r = await run(H, 'liveCommand', { command: {} }); } else if (cmd.pitchout) sent.pitchout++; else if (cmd.ibb) sent.ibb++;
        last = r; if (r.ok === false || r.done) break;
      }
      const Q1 = await readAll(H), S1 = Q1.summary, S0 = Q0.summary, base0 = Q0.records.length, newRecs = Q1.records.slice(base0), consRecs = newRecs.filter(r => r.cons === 1);
      const inSign = []; for (const [t0, t1, z] of signSpans) for (let k = t0; k < t1; k++) { const r = Q1.records[k]; if (r) inSign.push({ z, cons: r.cons || 0, exc: r.exc || null, agr: r.agr || null }); }
      const reqAdd = S1.reqN - S0.reqN, nonCons = newRecs.filter(r => !r.cons && r.exc !== 'MANUAL' && r.req != null).length;
      const v = { sent, rej, done: !!(last && last.done), cons: S1.cons - S0.cons, manual: S1.manual - S0.manual, manualOther: S1.manualOther == null ? null : S1.manualOther - (S0.manualOther || 0), consPlusManual: (S1.cons - S0.cons) + (S1.manual - S0.manual),
        consRecs: consRecs.length, consRecsExc: consRecs.filter(r => r.exc).length, reqAdd, nonConsWithReq: nonCons, signRecs: inSign.length, signNonCons: inSign.filter(x => !x.cons).length, signZ0: inSign.filter(x => x.z === 0).length, signSample: inSign.slice(0, 4) };
      R.data.t6b = v;
      if (!sent.pitchout && !(sent.sign0 + sent.sign5)) C('A4-T6b', 'ウエスト・配球サイン', 'UNV', { why: '守備の場面が来なかった（不成立）', ...v });
      else C('A4-T6b', '守備でウエスト・配球サイン（区画 0 と 5）・申告敬遠：cons ≥ 1、cons の球の記録は cons 1 で exc 無し、サインの指示の間にできた記録は全部 cons（区画 0 もふくむ）、reqN の増え＝cons でも manual でもなく要求のある球の数。申告敬遠があれば manual ≥ 1。manual＋cons の和は前の版と外で比べる',
        v.cons >= 1 && v.consRecs === v.cons && v.consRecsExc === 0 && v.signRecs > 0 && v.signNonCons === 0 && v.signZ0 > 0 && reqAdd === nonCons && (!sent.ibb || v.manual >= 1), v);
    }
  }
  // ================= A4-T4(a)：legacy の試合の入れ物を放すか（計画 §5 の訂正のあと） =================
  //   1日の最後の試合の入れ物は、CI4 の外でも次の試合まで持たれる（道具の確かめで分かった）。そこで、legacy の日のあとに legacy でない試合を1日進め、
  //   CI4 の外の持ち手が新しい試合に移ったあとで、前の legacy の試合の入れ物（と、その試合の N）が放されるかを見る。
  //   t4a：同じセーブで shadow にして1日。t4b：同じエンジンで newSeason（別のセーブ）→ shadow にして1日（前のセーブの N も放されるか）。
  if (has('t4')) {
    if (typeof global.gc !== 'function') C('A4-T4a', 'legacy の試合の入れ物を放す', 'UNV', { why: 'node を --expose-gc で回していない' });
    else {
      const tick = () => new Promise(r => setImmediate(r));
      const hook = H => H.ev(`(function(){ if (window.__A4W) return; const W = window.__A4W = { g: null, ctx: null, N: null, n: 0, take: true }; const lc = leadCommit;
        leadCommit = function (st) { try { W.n++; if (W.take && st && st.g && typeof st.g === 'object' && (!W.g || W.g.deref() !== st.g)) { W.g = new WeakRef(st.g); W.ctx = st.ctx ? new WeakRef(st.ctx) : null; W.N = st.ctx && st.ctx.N ? new WeakRef(st.ctx.N) : null; } } catch (e) { } return lc.apply(this, arguments); }; })()`);
      const alive = H => JSON.parse(H.ev(`JSON.stringify({ g: !!(window.__A4W.g && window.__A4W.g.deref()), ctx: !!(window.__A4W.ctx && window.__A4W.ctx.deref()), N: !!(window.__A4W.N && window.__A4W.N.deref()), n: window.__A4W.n })`));
      const gc3 = async () => { for (let i = 0; i < 3; i++) { await tick(); global.gc(); } await tick(); };
      for (const vv of ['t4a', 't4b']) {
        let H = await fresh(); hook(H);
        const r1 = await run(H, 'advanceGames', { n: 1 }); H.ev('window.__A4W.take = false');
        await gc3(); const a0 = alive(H);                       // legacy の日のすぐあと（CI4 の外の持ち手もまだ持つ見こみ）
        if (vv === 't4b') { const ns = await run(H, 'newSeason', { team: 'G' }); if (ns.ok === false) throw new Error('newSeason2'); }
        await shadowOn(H); const r2 = await run(H, 'advanceGames', { n: 1 });
        await gc3(); const a1 = alive(H);
        const v = { adv1: r1.ok !== false, adv2: r2.ok !== false, afterLegacyDay: a0, afterShadowDay: a1 };
        R.data[vv] = v;
        if (vv === 't4a') C('A4-T4a', 'legacy で1日 → 同じセーブで shadow にして1日 → gc()：前の legacy の日の最後の試合の入れ物が放される（この版で合格。前の版は値を並べるだけ）', v.adv1 && v.adv2 && a1.g === false, v);
        else C('A4-T4a2', 'legacy で1日 → 同じエンジンで newSeason（別のセーブ）→ shadow にして1日 → gc()：前のセーブの最後の legacy の試合の入れ物と、その試合の N（前のセーブ）が放される（この版で合格。前の版は値を並べるだけ）', v.adv1 && v.adv2 && a1.g === false && a1.N === false, v);
        H = null; await gc3();
      }
    }
  }
  // ================= A4-T9b：本当の巻きもどしの道（審査 A3-T12 の L4） =================
  if (has('t9b')) {
    const proj = rs => rs.map(r => r.key);
    const tick = () => new Promise(r => setImmediate(r));
    // (a) 記録が消えない巻きもどし
    let H = await fresh(); await shadowOn(H); await run(H, 'advanceGames', { n: 1 });
    const R0 = await readAll(H); const snap = H._snapAll();
    await run(H, 'advanceGames', { n: 1 }); const R1 = await readAll(H);
    H._restoreAll(snap); const R2 = await readAll(H);
    await run(H, 'advanceGames', { n: 1 }); const R3 = await readAll(H);
    const g2 = proj(R1.records).slice(R0.total);
    const va = { r0: R0.total, r1: R1.total, r2: R2.total, r3: R3.total, n0: R0.summary.n, n2: R2.summary.n, n3: R3.summary.n, n1: R1.summary.n,
      restoredSame: JSON.stringify(R2.records) === JSON.stringify(R0.records), prefixKept: JSON.stringify(R3.records.slice(0, R0.total)) === JSON.stringify(R0.records),
      sameKeysAsR1: JSON.stringify(proj(R3.records)) === JSON.stringify(proj(R1.records)), game2: g2.length, dropped: [R0.summary.dropped, R3.summary.dropped] };
    R.data.t9b_a = va;
    C('A4-T9b(a)', 'shadow：1試合 → _snapAll → 1試合 → _restoreAll（書く命令の失敗のもどしの道）→ 1試合。もどした記録が写しの時と同じ、そのあとの1試合で記録が消えず（前の記録がそのまま頭に残る）、鍵の並びが写しのあとに進めた2試合ぶんと同じ、要約の n もそろう',
      R0.total > 0 && g2.length > 0 && va.restoredSame && R2.summary.n === R0.summary.n && va.prefixKept && va.sameKeysAsR1 && R3.total === R1.total && R3.summary.n === R1.summary.n, va);
    H = null;
    // (b) 記録が消える巻きもどし（写しのあとで別のセーブを開いた）
    const fx = outF.replace(/\.json$/, '') + '_t9b_save.json';
    H = await fresh(); await shadowOn(H); await run(H, 'advanceGames', { n: 1 });
    const Q0 = await readAll(H); await run(H, 'exportSave', { path: fx }); const snap2 = H._snapAll();
    const lo = await run(H, 'loadSave', { path: fx }); const Qa = await readAll(H);
    H._restoreAll(snap2); const Q1 = await readAll(H);
    await run(H, 'advanceGames', { n: 1 }); const Q2 = await readAll(H);
    const vb = { load: lo.ok !== false, q0: Q0.total, afterLoad: Qa.total, afterRestore: Q1.total, n1: Q1.summary.n, q2: Q2.total, n2: Q2.summary.n,
      sameKeysAsGame2: JSON.stringify(proj(Q2.records)) === JSON.stringify(g2), sameAsA: Q0.total === R0.total };
    R.data.t9b_b = vb;
    C('A4-T9b(b)', 'shadow：1試合 → 書き出し → _snapAll → loadSave（記録が消える）→ _restoreAll：記録・要約が 0（もどさない）、そのあとの1試合で記録がその試合の球だけ（(a) の2試合目と同じ鍵）・要約の n もその数',
      lo.ok !== false && Q0.total > 0 && Qa.total === 0 && Q1.total === 0 && Q1.summary.n === 0 && vb.sameKeysAsGame2 && Q2.total === g2.length && Q2.summary.n === Q2.total, vb);
    try { fs.unlinkSync(fx); } catch (e) { }
  }
  put(); console.log('CI4A4_DONE'); process.exit(0);
})().catch(e => { console.error('ERR', e && e.stack || e); R.err = String(e && e.stack || e).slice(0, 800); put(); process.exit(1); });
