// CI4 本体A-5 の試験の道具（ヘッドレス）。計画：deliveries/CI4/本体A-5/CI4_BODY_A5_PLAN.md §2（基準は試験の前に決めた）。書いた時刻はファイルの保存の時刻を見ること。
// node ci4_a5.js <headlessDir> <out.json> [--seed 31] [--parts xi,t3b,t6b,ri]
//   xi ：A5-T3。shadow で試合采配の途中に (1) liveExport、(2) liveExportInning、(3) liveRestoreInning のあとの liveExport・liveExportInning の base に ci4m が無いか。
//         あわせて、いまの試合采配の内側（H._live.base）に印があるか（参考。E1 が渡す物があるか）。
//   t3b：A5-T5（本体A-4 の A4-T3b の測りなおし）。liveExport → liveAbort（本体A-4 の道具はこれが無く LIVE_ACTIVE になった）→ 同じエンジンで liveResume。
//   t6b：A5-T6（本体A-4 の A4-T6b の測りなおし）。指示の送り方は本体A-4 の道具と同じ。サインの指示の間の記録を、試合采配の試合の gid だけで数える
//         （本体A-4 の道具は、指示の間に進んだ同じ日のほかの試合の記録まで数えた）。試合采配の試合の gid は、どの命令の前後の範囲にもっとも多く出る gid。
//   ri ：A5-T8。liveRestoreInning（2回表の頭から、rng same。A3-T5c と同じ）で試合を終えたあとのセーブの hash と記録の数（版どうしの比べは外で）。
//   ・どの実行も newSeason から（本体A-4 の道具と同じ）。ゲームの関数は包まない。
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const a = process.argv.slice(2), hd = a[0], outF = a[1], opt = k => { const i = a.indexOf('--' + k); return i > 0 ? a[i + 1] : null; };
const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
const R = { hd: path.basename(path.resolve(hd)), checks: [], data: {} }, put = () => fs.writeFileSync(outF, JSON.stringify(R, null, 1));
const C = (id, d, ok, v) => { const st = ok === null ? 'INFO' : ok === 'UNV' ? 'UNVERIFIED' : ok ? 'PASS' : 'FAIL'; R.checks.push({ id, d, st, v }); console.log(st, id, JSON.stringify(v).slice(0, 700)); put(); };
const seed = +(opt('seed') || 31), PARTS = (opt('parts') || 'xi,t3b,t6b,ri').split(','), has = p => PARTS.includes(p);
const run = (H, command, args) => H.run({ command, args: args || {} });
const ecode = r => r && r.ok === false && r.error ? r.error.code : null;
const hh = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 16);
const fresh = async () => { const H = new DotHeadless({ seed, quiet: true }); const r = await run(H, 'newSeason', { team: 'G' }); if (r.ok === false) throw new Error('newSeason ' + JSON.stringify(r.error)); return H; };
const shadowOn = async H => { const s = await run(H, 'setCi4Mode', { mode: 'shadow' }); if (!s.ok) throw new Error('setCi4Mode ' + JSON.stringify(s.error)); };
const readAll = async H => { const f = await run(H, 'getCi4Shadow', { limit: 500, offset: 0 }); if (!f.ok) throw new Error('getCi4Shadow ' + JSON.stringify(f.error)); let recs = f.records.slice();
  for (let off = 500; off < f.total; off += 500) { const p = await run(H, 'getCi4Shadow', { limit: 500, offset: off }); recs = recs.concat(p.records); }
  return { summary: f.summary, total: f.total, records: recs }; };
const totalOf = async H => { const f = await run(H, 'getCi4Shadow', { limit: 1, offset: 0 }); return f.ok ? f.total : -1; };
const liveTo = async (H, pred, max, cmd) => { let r = null; for (let i = 0; i < (max || 400); i++) { if (pred && pred(r, i)) return { r, i, stop: true }; r = await run(H, 'liveCommand', { command: cmd ? cmd(r) : {} }); if (r.ok === false || r.done) return { r, i, stop: false }; } return { r, i: max, stop: false }; };
const startLive = async H => { let ls = await run(H, 'liveStart', { notify: ['every'] }); for (let i = 0; i < 3 && (ls.ok === false || ls.done); i++) { if (ls.ok === false && ecode(ls) !== 'NO_GAME') break; await run(H, 'advanceGames', { n: 1 }); ls = await run(H, 'liveStart', { notify: ['every'] }); } return ls; };
const hasCi4m = x => !!(x && x.base && Object.prototype.hasOwnProperty.call(x.base, 'ci4m'));
const innN = H => { try { return (H._live && H._live.innings || []).length; } catch (e) { return 0; } };
const innerMark = H => { try { return !!(H._live && H._live.base && H._live.base.ci4m); } catch (e) { return null; } };
(async () => {
  // ================= A5-T3：書き出しに印が入らない =================
  if (has('xi')) {
    const H = await fresh(); await shadowOn(H); await run(H, 'advanceGames', { n: 1 }); const ls = await startLive(H);
    if (ls.ok === false || ls.done) C('A5-T3', '書き出しに ci4m が無い', 'UNV', { why: '試合采配を始められなかった' });
    else {
      await liveTo(H, () => innN(H) >= 5, 300);
      const v = { innings: innN(H), innerMarkBefore: innerMark(H) };
      const e1 = await run(H, 'liveExport', {}); v.export = { ok: e1.ok !== false, ci4m: hasCi4m(e1.live) };
      const e2 = await run(H, 'liveExportInning', { inning: 2, half: 'top' }); v.exportInning = { ok: e2.ok !== false, ci4m: hasCi4m(e2.live), err: e2.ok === false ? e2.error : null };
      const ri = await run(H, 'liveRestoreInning', { inning: 2, half: 'top', rng: 'same' }); v.restore = { ok: ri.ok !== false, err: ri.ok === false ? ri.error : null }; v.innerMarkAfter = innerMark(H);
      await liveTo(H, () => innN(H) >= 3, 200);
      const e3 = await run(H, 'liveExport', {}); v.exportAfter = { ok: e3.ok !== false, ci4m: hasCi4m(e3.live) };
      const e4 = await run(H, 'liveExportInning', { inning: 2, half: 'top' }); v.exportInningAfter = { ok: e4.ok !== false, ci4m: hasCi4m(e4.live), err: e4.ok === false ? e4.error : null };
      R.data.xi = v;
      C('A5-T3', 'shadow の試合采配の途中に (1) liveExport・(2) liveExportInning・(3) liveRestoreInning のあとの liveExport・liveExportInning：どの base にも ci4m の欄が無い（いまの試合采配の内側の印の有無は参考）',
        v.export.ok && v.exportInning.ok && v.restore.ok && v.exportAfter.ok && v.exportInningAfter.ok && !v.export.ci4m && !v.exportInning.ci4m && !v.exportAfter.ci4m && !v.exportInningAfter.ci4m, v);
    }
  }
  // ================= A5-T5：同じエンジンで書き出しから liveResume（A4-T3b の測りなおし） =================
  if (has('t3b')) {
    const H = await fresh(); await shadowOn(H); await run(H, 'advanceGames', { n: 1 }); const P0 = await readAll(H); const preG = new Set(P0.records.map(r => r.gid));
    const ls = await startLive(H);
    if (ls.ok === false || ls.done) C('A5-T5', '同じエンジンで liveResume', 'UNV', { why: '試合采配を始められなかった' });
    else {
      await liveTo(H, (r, i) => i >= 40, 50); const P1 = await readAll(H);
      const ex = await run(H, 'liveExport', {}); const X = ex.live;
      const ab = await run(H, 'liveAbort', {}); const PA = await readAll(H);
      const rs = await run(H, 'liveResume', { live: X, rng: 'same' }); const Q = rs.ok === false ? null : await readAll(H);
      const liveGids = Q ? [...new Set(Q.records.map(r => r.gid))] : null, pre = Q ? Q.records.filter(r => preG.has(r.gid)).length : null;
      const end = rs.ok === false ? null : await liveTo(H, null, 900), done = !!(end && end.r && end.r.done), hE = done ? hh(H.saveText()) : null; const QE = done ? await readAll(H) : null;
      const v = { abort: ab.ok !== false ? 'ok' : ab.error, resume: rs.ok === false ? rs.error : 'ok', before: { total: P0.total, gids: preG.size }, atExport: { total: P1.total }, afterAbort: { total: PA.total },
        afterResume: Q ? { total: Q.total, n: Q.summary.n, pre, gids: liveGids } : null, hasCi4m: hasCi4m(X), done, endHash: hE, endTotal: QE ? QE.total : null };
      R.data.t3b = v;
      C('A5-T5', 'shadow の試合采配の途中に liveExport → liveAbort → 同じエンジンで liveResume：再開した直後の記録に、試合采配の前の試合の記録が無い（README のとおり記録は空から）・試合の終わりまで進められる（版どうしの比べは外で）',
        ab.ok !== false && rs.ok !== false && !!Q && pre === 0 && done && hE != null, v);
    }
  }
  // ================= A5-T6：ウエスト・配球サイン・申告敬遠（A4-T6b の測りなおし） =================
  if (has('t6b')) {
    const H = await fresh(); await shadowOn(H); await run(H, 'advanceGames', { n: 1 }); const Q0 = await readAll(H); const ls = await startLive(H);
    if (ls.ok === false || ls.done) C('A5-T6', 'ウエスト・配球サイン・申告敬遠', 'UNV', { why: '試合采配を始められなかった' });
    else {
      const V = () => H._live && H._live.V; let last = ls; const sent = { pitchout: 0, sign0: 0, sign5: 0, ibb: 0 }, rej = { pitchout: 0, ibb: 0 }, signSpans = [], allSpans = [];
      for (let i = 0; i < 900; i++) {
        const d = last && last.decision, side = d && d.side; let cmd = {}, sg = null;
        if (side === 'fielding') { const m = i % 9;
          if (m === 0 && sent.pitchout < 10) cmd = { pitchout: true };
          else if (m === 3 && sent.sign0 + sent.sign5 < 12) sg = (sent.sign0 + sent.sign5) % 2 === 0 ? 0 : 5;
          else if (m === 6 && sent.ibb < 3) cmd = { ibb: true }; }
        const t0 = await totalOf(H); if (sg != null && V() && V().cmd) V().cmd.sign = sg;
        let r = await run(H, 'liveCommand', { command: cmd });
        if (sg != null) { if (V() && V().cmd) V().cmd.sign = null; }
        const t1 = await totalOf(H); allSpans.push([t0, t1]);
        if (sg != null && r.ok !== false) { signSpans.push([t0, t1, sg]); sent[sg === 0 ? 'sign0' : 'sign5']++; }
        if (r.ok === false && (cmd.pitchout || cmd.ibb)) { rej[cmd.pitchout ? 'pitchout' : 'ibb']++; const t2 = await totalOf(H); r = await run(H, 'liveCommand', { command: {} }); allSpans.push([t2, await totalOf(H)]); } else if (cmd.pitchout) sent.pitchout++; else if (cmd.ibb) sent.ibb++;
        last = r; if (r.ok === false || r.done) break;
      }
      const Q1 = await readAll(H), S1 = Q1.summary, S0 = Q0.summary, base0 = Q0.records.length, newRecs = Q1.records.slice(base0), consRecs = newRecs.filter(r => r.cons === 1);
      // 試合采配の試合の gid：どの命令の前後の範囲にもっとも多く出る gid
      const spanCnt = new Map(); for (const [t0, t1] of allSpans) { const g = new Set(); for (let k = t0; k < t1; k++) { const r = Q1.records[k]; if (r) g.add(r.gid); } for (const x of g) spanCnt.set(x, (spanCnt.get(x) || 0) + 1); }
      const ranked = [...spanCnt.entries()].sort((x, y) => y[1] - x[1]), liveGid = ranked.length ? ranked[0][0] : null;
      const inSignAll = [], inSign = []; for (const [t0, t1, z] of signSpans) for (let k = t0; k < t1; k++) { const r = Q1.records[k]; if (!r) continue; const o = { z, gid: r.gid, cons: r.cons || 0, exc: r.exc || null, agr: r.agr || null }; inSignAll.push(o); if (r.gid === liveGid) inSign.push(o); }
      const reqAdd = S1.reqN - S0.reqN, nonCons = newRecs.filter(r => !r.cons && r.exc !== 'MANUAL' && r.req != null).length;
      const v = { sent, rej, done: !!(last && last.done), cons: S1.cons - S0.cons, manual: S1.manual - S0.manual, manualOther: S1.manualOther == null ? null : S1.manualOther - (S0.manualOther || 0), consPlusManual: (S1.cons - S0.cons) + (S1.manual - S0.manual),
        consRecs: consRecs.length, consRecsExc: consRecs.filter(r => r.exc).length, reqAdd, nonConsWithReq: nonCons, liveGid, liveGidK: !!(liveGid && String(liveGid).startsWith('k:')), spanTop: ranked.slice(0, 4), spans: allSpans.length,
        signRecsAll: inSignAll.length, signRecs: inSign.length, signNonCons: inSign.filter(x => !x.cons).length, signZ0: inSign.filter(x => x.z === 0).length, signSample: inSign.slice(0, 6) };
      R.data.t6b = v;
      if (!sent.pitchout && !(sent.sign0 + sent.sign5)) C('A5-T6', 'ウエスト・配球サイン', 'UNV', { why: '守備の場面が来なかった（不成立）', ...v });
      else C('A5-T6', '守備でウエスト・配球サイン（区画 0 と 5）・申告敬遠：cons ≥ 1、cons の球の記録は cons 1 で exc 無し、サインの指示の間にできた試合采配の試合の記録は全部 cons（区画 0 もふくむ）、reqN の増え＝cons でも manual でもなく要求のある球の数。申告敬遠があれば manual ≥ 1。manual＋cons の和は前の版と外で比べる',
        v.cons >= 1 && v.consRecs === v.cons && v.consRecsExc === 0 && v.signRecs > 0 && v.signNonCons === 0 && v.signZ0 > 0 && reqAdd === nonCons && (!sent.ibb || v.manual >= 1), v);
    }
  }
  // ================= A5-T8：liveRestoreInning のあとのセーブ =================
  if (has('ri')) {
    const H = await fresh(); await shadowOn(H); await run(H, 'advanceGames', { n: 1 }); const P0 = await readAll(H); const ls = await startLive(H);
    if (ls.ok === false || ls.done) C('A5-T8', 'liveRestoreInning のあとのセーブ', 'UNV', { why: '試合采配を始められなかった' });
    else {
      await liveTo(H, () => innN(H) >= 5, 300); const ri = await run(H, 'liveRestoreInning', { inning: 2, half: 'top', rng: 'same' });
      const end = ri.ok === false ? null : await liveTo(H, null, 600), done = !!(end && end.r && end.r.done); const P1 = await readAll(H);
      const preKeys = new Set(P0.records.map(r => r.key));
      const v = { restore: ri.ok !== false ? 'ok' : ri.error, done, saveHash: done ? hh(H.saveText()) : null, rng: done ? String(H._rngState()) : null, before: P0.total, after: P1.total, kept: P1.records.filter(r => preKeys.has(r.key)).length };
      R.data.ri = v;
      C('A5-T8', 'liveRestoreInning（2回表の頭から、rng same）で試合を終えたあとのセーブの hash（版どうしの比べは外で）', ri.ok !== false && done ? null : 'UNV', v);
    }
  }
  put(); console.log('CI4A5_DONE'); process.exit(0);
})().catch(e => { console.error('ERR', e && e.stack || e); R.err = String(e && e.stack || e).slice(0, 800); put(); process.exit(1); });
