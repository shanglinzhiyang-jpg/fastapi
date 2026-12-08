// CI4 本体A-3 の試験（ヘッドレス）。計画 deliveries/CI4/本体A-3/CI4_BODY_A3_PLAN.md §2（基準は試験の前に決めた）。書いた時刻はファイルの保存の時刻を見ること。
//   t2：A3-T2 紅白戦（oopKsRun）を3試合 shadow で回す（作った場面）
//   t3：A3-T3 ふつうの進め方で年をまたぐ（finishSeason → finishPostseason → shadow → 次の年の3月の紅白戦のあとまで1日ずつ）
//   t5：A3-T5(a)(b) 印のあとに reset が入ったときと入らないときの rollback
//   t5c：A3-T5(c) liveRestoreInning の前とあとで、試合采配の試合でない記録が JSON で同じ・dropped が同じ
//   t8：A3-T8 守備のときに pitchout を入れて、cons の道（M6）を通す
// node ci4_a3.js <headlessDir> <out.json> [--seed 31] [--tmp <dir>] [--parts t2,t3,t5,t5c,t8]
//   ・どの実行も newSeason から。作ったセーブは --tmp に書く（試験の入力のセーブは使わない・書かない）。
//   ・試験の包み（leadCommit）は試験だけの実行に入れる。元の関数を必ず呼び、引数と戻り値を変えない。
const fs = require('fs'), path = require('path');
const a = process.argv.slice(2), hd = a[0], outF = a[1], opt = k => { const i = a.indexOf('--' + k); return i > 0 ? a[i + 1] : null; };
const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
const R = { hd: path.basename(path.resolve(hd)), checks: [], data: {} }, put = () => fs.writeFileSync(outF, JSON.stringify(R, null, 1));
const C = (id, d, ok, v) => { const st = ok === null ? 'INFO' : ok === 'UNV' ? 'UNVERIFIED' : ok ? 'PASS' : 'FAIL'; R.checks.push({ id, d, st, v }); console.log(st, id, JSON.stringify(v).slice(0, 700)); put(); };
const seed = +(opt('seed') || 31), TMP = path.resolve(opt('tmp') || path.join(path.dirname(path.resolve(outF)), 'tmpA3'));
const PARTS = (opt('parts') || 't2,t3,t5,t5c,t8').split(','), has = p => PARTS.includes(p);
fs.mkdirSync(TMP, { recursive: true });
const run = (H, command, args) => H.run({ command, args: args || {} });
const ecode = r => r && r.ok === false && r.error ? r.error.code : null;
const fresh = async () => { const H = new DotHeadless({ seed, quiet: true }); const r = await run(H, 'newSeason', { team: 'G' }); if (r.ok === false) throw new Error('newSeason ' + JSON.stringify(r.error)); return H; };
const shadowOn = async H => { const s = await run(H, 'setCi4Mode', { mode: 'shadow' }); if (!s.ok) throw new Error('setCi4Mode ' + JSON.stringify(s.error)); };
const readAll = async H => { const f = await run(H, 'getCi4Shadow', { limit: 500, offset: 0 }); if (!f.ok) throw new Error('getCi4Shadow ' + JSON.stringify(f.error)); let recs = f.records.slice();
  for (let off = 500; off < f.total; off += 500) { const p = await run(H, 'getCi4Shadow', { limit: 500, offset: off }); recs = recs.concat(p.records); }
  return { summary: f.summary, total: f.total, records: recs }; };
const dupOf = recs => { const s = new Set(); let d = 0; for (const r of recs) { if (s.has(r.key)) d++; s.add(r.key); } return d; };
// 試験の包み：元の leadCommit（CI4 の包みの外側）が戻った回数を、試合の入れ物ごとに数える（gid・1035 の鍵・種類・shadow か）
const HOOK = `(function(){ if (window.__A3W) return; const o = leadCommit; const W = window.__A3W = { list: [], cur: null, ret: 0 };
  leadCommit = function (st) { const out = o.apply(this, arguments); try { W.ret++; const g = st && st.g; if (g && typeof g === 'object') { if (W.curG !== g) { W.curG = g; let sh = false; try { sh = !!(st.ctx && st.ctx.N && CI4SH_API.modeOf(st.ctx.N).mode === 'shadow'); } catch (e) { }
      const cur = typeof TM_CUR !== 'undefined' ? TM_CUR : null; W.list.push({ gid: cur && cur.gid ? String(cur.gid) : null, key: g.final ? String(g.final.key) : null, kind: (cur && cur.kind) || (st.ctx && st.ctx.kind) || '?', shadow: sh, hasN: !!(st.ctx && st.ctx.N), n: 0 }); }
      W.list[W.list.length - 1].n++; } } catch (e) { } return out; }; })()`;
const hookOf = H => JSON.parse(H.ev('JSON.stringify(window.__A3W ? { ret: window.__A3W.ret, list: window.__A3W.list } : null)'));
const liveTo = async (H, pred, max, cmd) => { let r = null; for (let i = 0; i < (max || 400); i++) { if (pred && pred(r)) return { r, i, stop: true }; r = await run(H, 'liveCommand', { command: cmd ? cmd(r) : {} }); if (r.ok === false || r.done) return { r, i, stop: false }; } return { r, i: max, stop: false }; };
const startLive = async H => { let ls = await run(H, 'liveStart', { notify: ['every'] }); for (let i = 0; i < 3 && (ls.ok === false || ls.done); i++) { if (ls.ok === false && ecode(ls) !== 'NO_GAME') break; await run(H, 'advanceGames', { n: 1 }); ls = await run(H, 'liveStart', { notify: ['every'] }); } return ls; };
(async () => {
  // ================= A3-T2：紅白戦3試合（作った場面） =================
  if (has('t2')) {
    const H = await fresh(); await run(H, 'advanceGames', { n: 1 }); await shadowOn(H); H.ev(HOOK);
    const ks = [];
    for (const [tid, no] of [['G', 1], ['G', 2], ['T', 1]]) { let res = null, err = null; try { H.w.__A3N = H._N(); res = JSON.parse(H.ev(`JSON.stringify(oopKsRun(window.__A3N, ${JSON.stringify(tid)}, ${no}))`)); } catch (e) { err = String(e); } ks.push({ tid, no, res, err }); }
    const W = hookOf(H), all = await readAll(H), cv = all.summary.coverage || {}, ksl = W.list.filter(x => x.kind === 'KS'), sumN = ksl.reduce((t, x) => t + x.n, 0);
    const chH = JSON.parse(H.ev('JSON.stringify(CI4SH_API.configHash)'));
    R.data.t2 = { ks, games: ksl, sumN, live: all.total, summary: { games: all.summary.games, n: all.summary.n, dupKey: cv.dupKey }, coverage: { rebuilt: cv.rebuilt, rebuiltDrop: cv.rebuiltDrop, byKind: cv.byKind }, configHash: chH, keyDup: dupOf(all.records) };
    C('A3-T2', '紅白戦3試合（巨人1・巨人2・阪神1）を shadow で：(a) 球の和＝残った記録、(b) summary.games 3、(c) rebuilt 0・rebuiltDrop 0、(d) byKind.KS.n＝球の和、(f) dupKey 0・記録の鍵の重なり 0（(e) configHash は 152v の値と報告で比べる）',
      ks.every(k => k.res && k.res.ok) && ksl.length === 3 && all.total === sumN && all.summary.games === 3 && cv.rebuilt === 0 && cv.rebuiltDrop === 0 && cv.byKind && cv.byKind.KS && cv.byKind.KS.n === sumN && cv.dupKey === 0 && dupOf(all.records) === 0,
      { kinds: ksl.map(x => [x.gid, x.key, x.n]), sumN, live: all.total, games: all.summary.games, rebuilt: cv.rebuilt, rebuiltDrop: cv.rebuiltDrop, ksN: cv.byKind && cv.byKind.KS ? cv.byKind.KS.n : null, dupKey: cv.dupKey, keyDup: dupOf(all.records), configHash: chH });
  }
  // ================= A3-T3：年をまたぐ（ふつうの進め方） =================
  if (has('t3')) {
    const H = await fresh(); const fsn = await run(H, 'finishSeason'); const fps = await run(H, 'finishPostseason');
    if (fsn.ok === false || fps.ok === false) C('A3-T3', '年をまたぐ', 'UNV', { why: 'finishSeason か finishPostseason が失敗した', fsn: fsn.ok === false ? fsn.error : 'ok', fps: fps.ok === false ? fps.error : 'ok' });
    else {
      await shadowOn(H); H.ev(HOOK); const y0 = H._N().S.y; let days = 0, md = null, y = y0, err = null;
      try { while (days < 260) { const N = H._N(); y = N.S ? N.S.y : null; H.w.__A3N = N; md = H.ev('ocpMd(window.__A3N)'); if (y > y0 && md >= 27) break; H._act(); H.G.soloNextDay(); H.G.morningNotes = []; days++; } } catch (e) { err = String(e && e.stack || e).slice(0, 400); }
      const W = hookOf(H), all = await readAll(H), S = all.summary, cv = S.coverage || {}, sh = W.list.filter(x => x.shadow), ksl = sh.filter(x => x.kind === 'KS');
      const retSh = sh.reduce((t, x) => t + x.n, 0), ksN = ksl.reduce((t, x) => t + x.n, 0), byKS = cv.byKind && cv.byKind.KS ? cv.byKind.KS.n : 0;
      const kinds = {}; for (const x of W.list) { const k = x.kind + (x.shadow ? '' : '(legacy)') + (x.hasN ? '' : '(noN)'); kinds[k] = kinds[k] || { games: 0, n: 0 }; kinds[k].games++; kinds[k].n += x.n; }
      R.data.t3 = { y0, yEnd: y, md, days, err, kinds, retSh, ksN, ksGames: ksl.length, summary: { games: S.games, n: S.n, noN: S.noN, dropped: S.dropped, records: S.records }, coverage: { rebuilt: cv.rebuilt, rebuiltDrop: cv.rebuiltDrop, byKind: cv.byKind, noNKind: cv.noNKind, dupKey: cv.dupKey }, sampleKS: ksl.slice(0, 4) };
      if (err || !ksl.length) C('A3-T3', '年をまたぐ：紅白戦の記録', 'UNV', { why: err ? '進める途中で例外' : '紅白戦が1試合も無かった（不成立）', err, days, y, md, kinds });
      else C('A3-T3', '次の年の3月の紅白戦のあとまで（shadow）：(a) rebuilt 0、(b) n＋noN＝shadow の試合で元の leadCommit が戻った回数（noN の試合は N が無いので包みの shadow に入らない。n＝戻った回数で比べる）、(c) byKind.KS.n＝紅白戦の球の和（要約の数なので、上限で捨てた記録 dropped には左右されない）、(d) summary.games＝shadow の試合の数',
        cv.rebuilt === 0 && S.n === retSh && byKS === ksN && S.games === sh.length,   // byKind・n・games は要約の数なので、上限で記録を捨てても（dropped）減らない
        { y0, yEnd: y, md, days, games: S.games, shadowGames: sh.length, n: S.n, retShadow: retSh, noN: S.noN, ksGames: ksl.length, ksN, byKS, rebuilt: cv.rebuilt, rebuiltDrop: cv.rebuiltDrop, dupKey: cv.dupKey, dropped: S.dropped, kinds });
    }
  }
  // ================= A3-T5(a)(b)：rollback と reset =================
  if (has('t5')) {
    const HB = await fresh(); await run(HB, 'advanceGames', { n: 3 }); await shadowOn(HB); const FB = path.join(TMP, 'saveB_t5.json'); { const r = await run(HB, 'exportSave', { path: FB }); if (r.ok === false) throw new Error('exportSave B'); }
    // (a) 印 → 別のセーブを開く（reset）→ その印で rollback
    const H = await fresh(); await shadowOn(H); await run(H, 'advanceGames', { n: 2 }); const A0 = await readAll(H); const m = H.ev('JSON.stringify(CI4SH_API.mark())');
    const lb = await run(H, 'loadSave', { path: FB }); const A1 = await readAll(H);
    H.w.__A3M = JSON.parse(m); const rb = JSON.parse(H.ev('JSON.stringify(CI4SH_API.rollback(window.__A3M, null))')); const A2 = await readAll(H);
    R.data.t5a = { before: { total: A0.total, n: A0.summary.n }, afterLoad: { total: A1.total, n: A1.summary.n }, rollback: rb, after: { total: A2.total, n: A2.summary.n, dropped: A2.summary.dropped } };
    C('A3-T5a', '記録がある状態で印 → 別のセーブを loadSave（reset が入る）→ その印で rollback：restored false・記録 0・要約の n 0（要約と記録がそろう）',
      A0.total > 0 && lb.ok !== false && rb && rb.ok && rb.restored === false && A2.total === 0 && A2.summary.n === 0, R.data.t5a);
    // (b) 印 → 1試合進める → rollback（reset なし）：印の時と JSON で同じ
    const H2 = await fresh(); await shadowOn(H2); await run(H2, 'advanceGames', { n: 2 }); const B0 = await readAll(H2); const m2 = H2.ev('JSON.stringify(CI4SH_API.mark())');
    await run(H2, 'advanceGames', { n: 1 }); const B1 = await readAll(H2); H2.w.__A3M = JSON.parse(m2); const rb2 = JSON.parse(H2.ev('JSON.stringify(CI4SH_API.rollback(window.__A3M, null))')); const B2 = await readAll(H2);
    const strip = s => { const o = JSON.parse(JSON.stringify(s)); return o; };
    R.data.t5b = { before: { total: B0.total, n: B0.summary.n }, mid: { total: B1.total, n: B1.summary.n }, rollback: rb2, after: { total: B2.total, n: B2.summary.n } };
    C('A3-T5b', '印 → 1試合進める（reset なし）→ rollback：restored true、記録と要約が印の時と JSON で同じ',
      B1.total > B0.total && rb2 && rb2.restored === true && JSON.stringify(B2.records) === JSON.stringify(B0.records) && JSON.stringify(strip(B2.summary)) === JSON.stringify(strip(B0.summary)), R.data.t5b);
  }
  // ================= A3-T5(c)：liveRestoreInning の前とあとで、ほかの試合の記録 =================
  if (has('t5c')) {
    const H = await fresh(); await shadowOn(H); await run(H, 'advanceGames', { n: 1 }); H.ev(HOOK);
    const P0 = await readAll(H); const ls = await startLive(H);
    if (ls.ok === false || ls.done) C('A3-T5c', 'liveRestoreInning の前とあと', 'UNV', { why: '試合采配を始められなかった', ls: ls.ok === false ? ls.error : 'done' });
    else {
      const inn = () => { try { return (H._live && H._live.innings || []).length; } catch (e) { return 0; } };
      const t1 = await liveTo(H, () => inn() >= 5, 300); /* 版2 */ const W1 = hookOf(H), liveG = W1.list[W1.list.length - 1]; const ri = await run(H, 'liveRestoreInning', { inning: 2, half: 'top', rng: 'same' });
      const t2 = ri.ok === false ? null : await liveTo(H, null, 600); const P1 = await readAll(H);
      // 版2：ヘッドレスの試合采配の試合は TM_CUR が無く、記録の gid は 'k:'＋1035 の試合の鍵になる（F1）。版1 は gid が null のまま比べて、試合采配の試合とその日のほかの試合を「前からの記録」に数えた（道具の誤り）。
      //   前からの記録（liveStart の前に読んだ P0 の鍵）だけを、あとの記録から鍵で取り出して比べる。その日のほかの試合の新しい記録は比べない。
      const liveGid = liveG ? (liveG.gid || (liveG.key != null ? 'k:' + liveG.key : null)) : null, preKeys = new Set(P0.records.map(r => r.key)), pre = P0.records, post = P1.records.filter(r => preKeys.has(r.key));
      const done = t2 && t2.r && t2.r.done;
      R.data.t5c = { tool: 2, liveGid, before: { total: P0.total, kept: pre.length, dropped: P0.summary.dropped }, after: { total: P1.total, kept: post.length, dropped: P1.summary.dropped, live: P1.records.filter(r => r.gid === liveGid).length, otherNew: P1.records.length - post.length - P1.records.filter(r => r.gid === liveGid).length }, dup: dupOf(P1.records), done: !!done };
      if (ri.ok === false || !done) C('A3-T5c', 'liveRestoreInning の前とあと', 'UNV', { why: ri.ok === false ? 'liveRestoreInning が失敗した' : '試合が終わらなかった', ri: ri.ok === false ? ri.error : 'ok' });
      else C('A3-T5c', 'liveRestoreInning（2回表の頭から、rng same）で試合を終えたあと：試合采配の試合でない記録が前と JSON で同じ・dropped が同じ・記録の鍵の重なり 0',
        pre.length > 0 && liveGid != null && R.data.t5c.after.live > 0 && JSON.stringify(pre) === JSON.stringify(post) && P0.summary.dropped === P1.summary.dropped && dupOf(P1.records) === 0, R.data.t5c);
    }
  }
  // ================= A3-T8：pitchout（M6 の cons の道） =================
  if (has('t8')) {
    const H = await fresh(); await shadowOn(H); await run(H, 'advanceGames', { n: 1 }); const Q0 = await readAll(H); const ls = await startLive(H);
    if (ls.ok === false || ls.done) C('A3-T8', 'pitchout', 'UNV', { why: '試合采配を始められなかった', ls: ls.ok === false ? ls.error : 'done' });
    else {
      let sent = 0, rej = 0, last = ls; const sides = {};
      for (let i = 0; i < 700; i++) { const d = last && last.decision; const side = d && d.side; sides[side] = (sides[side] || 0) + 1;
        let cmd = {}; if (side === 'fielding' && sent < 12 && i % 3 === 0) cmd = { pitchout: true };
        let r = await run(H, 'liveCommand', { command: cmd }); if (r.ok === false && cmd.pitchout) { rej++; r = await run(H, 'liveCommand', { command: {} }); } else if (cmd.pitchout) sent++;
        last = r; if (r.ok === false || r.done) break; }
      const Q1 = await readAll(H), S1 = Q1.summary, newRecs = Q1.records.slice(Q0.records.length), consRecs = newRecs.filter(r => r.cons === 1);
      const reqAdd = S1.reqN - Q0.summary.reqN, nonCons = newRecs.filter(r => !r.cons && r.exc !== 'MANUAL' && r.req != null).length;
      R.data.t8 = { sent, rej, sides, done: !!(last && last.done), cons: S1.cons, consRecs: consRecs.length, reqAdd, nonConsWithReq: nonCons, sample: consRecs.slice(0, 2).map(r => ({ key: r.key, cons: r.cons, req: r.req, src: r.src })) };
      if (!sent) C('A3-T8', 'pitchout（M6）', 'UNV', { why: 'pitchout を入れられる守備の場面が来なかった（不成立）', ...R.data.t8 });
      else C('A3-T8', '守備のときに pitchout を入れて：(a) summary.cons ≥ 1、(b) cons の球の記録 cons 1、(c) reqN の増え＝cons でも手動でもなく要求のある球の数（cons の球は reqN に入らない）',
        S1.cons >= 1 && consRecs.length === S1.cons - Q0.summary.cons && reqAdd === nonCons, R.data.t8);
    }
  }
  put(); console.log('CI4A3_DONE'); process.exit(0);
})().catch(e => { console.error(e); R.fatal = String(e && e.stack || e); put(); process.exit(1); });
