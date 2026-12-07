// CI4 本体A-4 の試験の道具（ヘッドレス）。計画：deliveries/CI4/本体A-4/CI4_BODY_A4_PLAN.md §2・§5（基準は試験の前に決めた）。書いた時刻はファイルの保存の時刻を見ること。
// node ci4_a4.js <headlessDir> <out.json> [--seed 31] [--parts export,t3,t5,t6b] [--exp <書き出しの JSON>]
//   export：A4-T2 の片方。legacy のペナント（2004 巨人）で1試合進め、試合采配を始めて 30 回の指示 → liveExport を --exp に書く（別のプロセスで2回回し、外で比べる）。
//   t3    ：A4-T3(a)(b)。shadow で試合采配の途中に liveExport → (a) 新しいエンジンで liveResume、(b) 同じエンジンで liveResume。
//           どちらも、再開した直後の記録に、試合采配の前の試合の記録が無いか（記録は空から。この試合の作りなおした球だけ）。試合の終わりの状態の hash（前の版と外で比べる）。
//   t5    ：A4-T5。2004 巨人の1シーズン（shadow）。試験の包みで、国際大会（intlEvent・olyEvent・p12Event）と交流試合（exMatch）の間に、
//           ctx に N の無い試合で leadCommit が呼ばれた回数を数える（球団の id は見ない。モジュールと別の道）。noNKind と比べる。
//   t6b   ：A4-T6b。試合采配の守備で、ウエスト（pitchout）・配球サイン（区画 0 と 5。ヘッドレスに命令が無いので、ブラウザの画面と同じく V.cmd.sign に入れ、指示のあとで消す）・申告敬遠（ibb）。
//           cons・manual・manualOther の数と、サインの指示の間にできた記録が全部 cons か。manual＋cons の和は前の版と外で比べる。
//   ・どの実行も newSeason から。試験の包みは元の関数を必ず呼び、引数と戻り値を変えない。
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const a = process.argv.slice(2), hd = a[0], outF = a[1], opt = k => { const i = a.indexOf('--' + k); return i > 0 ? a[i + 1] : null; };
const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
const R = { hd: path.basename(path.resolve(hd)), checks: [], data: {} }, put = () => fs.writeFileSync(outF, JSON.stringify(R, null, 1));
const C = (id, d, ok, v) => { const st = ok === null ? 'INFO' : ok === 'UNV' ? 'UNVERIFIED' : ok ? 'PASS' : 'FAIL'; R.checks.push({ id, d, st, v }); console.log(st, id, JSON.stringify(v).slice(0, 700)); put(); };
const seed = +(opt('seed') || 31), PARTS = (opt('parts') || 'export,t3,t5,t6b').split(','), has = p => PARTS.includes(p);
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
  put(); console.log('CI4A4_DONE'); process.exit(0);
})().catch(e => { console.error('ERR', e && e.stack || e); R.err = String(e && e.stack || e).slice(0, 800); put(); process.exit(1); });
