// 修正22：投手のくわしい成績（被打率など）の記録の試験
// node off_pstat.js <headlessDir（新）> <headlessDir（前：くらべる元）> <save.json（シーズン中）> <save2.json（開幕の前）> <workDir> <out.json>
const fs = require('fs'), path = require('path'), cp = require('child_process');
const [hd, hdOld, save, save2, wdir, outF] = process.argv.slice(2); fs.mkdirSync(wdir, { recursive: true });
const R = {}, rec = (id, ok, ev) => { R[id] = { status: ok ? 'PASS' : 'FAIL', evidence: ev }; fs.writeSync(1, `${id} ${R[id].status} ${JSON.stringify(ev).slice(0, 2500)}\n`); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
const mk = (d, seed = 7) => { const { DotHeadless } = require(path.resolve(d) + '/headless-api.js'); return new DotHeadless({ seed, quiet: true }); };
const cli = (d, f, ...a) => { const r = cp.spawnSync(process.execPath, ['--max-old-space-size=7000', path.join(path.resolve(d), 'ai-manager.mjs'), ...a, '--save', f], { encoding: 'utf8', maxBuffer: 1 << 28 }); try { return JSON.parse(r.stdout); } catch (e) { return { ok: false, err: String(r.stderr).slice(-600) }; } };
const clone = o => JSON.parse(JSON.stringify(o));
// 成績の差（打者・投手）から、記録の数の一致を調べる
function check(H, ps0, ps1, bs0, bs1) {
  const Pp = H.ev('Pp'), B = H.ev('B'), v = (a, k) => +((a || [])[Pp[k]] || 0), w = (a, k) => +((a || [])[B[k]] || 0);
  const tot = {}, bad = [];
  const T = (k, x) => { tot[k] = (tot[k] || 0) + x; };
  for (const id of Object.keys(ps1)) {
    const a = ps1[id], b = ps0[id] || [], d = k => v(a, k) - v(b, k); if (!d('BF')) continue;
    const e = { BF: d('BF'), PA: d('LPA') + d('RPA'), H: d('H'), Hn: d('LH') + d('RH2'), HR: d('HR'), HRn: d('LHR') + d('RHR'), K: d('K'), Kn: d('LK') + d('RK'), BBH: d('BB') + d('HBP'), BBHn: d('LBB') + d('RBB'),
      AB: d('XAB'), ABc: d('BF') - d('BB') - d('HBP') - d('XSF') - d('XSH'), TB: d('LTB') + d('RTB'), TBc: d('H') + d('X2B') + 2 * d('X3B') + 3 * d('HR'), OAB: d('OAB'), RAB: d('RAB'), LAB: d('LAB') + d('RAB2') };
    if (e.BF !== e.PA || e.H !== e.Hn || e.HR !== e.HRn || e.K !== e.Kn || e.BBH !== e.BBHn || e.AB !== e.ABc || e.TB !== e.TBc || e.OAB < e.RAB || e.LAB !== e.AB) bad.push({ id, ...e });
    for (const k of ['BF', 'H', 'HR', 'K']) T(k, e[k]); for (const k of ['XAB', 'X2B', 'X3B', 'XSF', 'XSH', 'GDP', 'IBB', 'LOPA', 'LOOB', 'LPA', 'RPA', 'OAB', 'RAB']) T(k, d(k));
  }
  const bt = k => { let t = 0; for (const id of Object.keys(bs1)) t += w(bs1[id], k) - w(bs0[id], k); return t; };
  const lg = { batPA: bt('PA'), batAB: bt('AB'), batD: bt('D'), batT: bt('T'), batSF: bt('SF'), batSH: bt('SH'), batDP: bt('DP') };
  const ok = !bad.length && tot.BF === lg.batPA && tot.XAB === lg.batAB && tot.X2B === lg.batD && tot.X3B === lg.batT && tot.XSF === lg.batSF && tot.XSH === lg.batSH && tot.GDP === lg.batDP;
  return { ok, bad: bad.slice(0, 5), nBad: bad.length, tot, lg };
}
(async () => {
  // ---- 1. シーズンの途中のセーブから15日：投手ごと・リーグ全体の数が、打者側の記録と一致する ----
  let A1 = null;
  { const H = mk(hd); H.loadSave(save); const N = H._N(), s0 = { p: clone(N.S.ps), b: clone(N.S.bs) }, d0 = N.S.done; const r = await H.run({ command: 'advanceGames', args: { n: 15 } });
    const c = check(H, s0.p, N.S.ps, s0.b, N.S.bs), games = (N.S.done - d0) * 6, lo = c.tot.LOPA / Math.max(1, games);
    A1 = { st: clone(N.S.st), tot: c.tot };
    rec('PX-COUNT', r.ok !== false && c.ok && lo >= 16.5 && lo <= 18.5 && c.tot.IBB >= 0, { note: '2004年の途中のセーブから15日（約90試合）。投手ごとに：記録した打席＝対戦打者・安打・本塁打・三振・四死球（左右の合計）が元の成績と同じ、被打数＝対戦打者−四球−死球−犠飛−犠打、被塁打＝安打＋二塁打＋2×三塁打＋3×本塁打、走者ありの打数≧得点圏の打数。リーグ全体：投手の被打数・被二塁打・被三塁打・犠飛・犠打・併殺打が、打者側の打数・二塁打・三塁打・犠飛・犠打・併殺打と同じ。先頭打者の打席は1試合あたり約17〜18（イニングの数）', games, leadoffPerGame: +lo.toFixed(2), ...c });
  }
  // ---- 2. 記録しても試合の結果は変わらない（修正前のエンジンと、同じセーブ・同じ種で同じ） ----
  { const H = mk(hdOld); H.loadSave(save); const N = H._N(), Pp = H.ev('Pp'), s0 = clone(N.S.ps); await H.run({ command: 'advanceGames', args: { n: 15 } });
    let bf = 0, h = 0, hr = 0, k = 0; for (const id of Object.keys(N.S.ps)) { const a = N.S.ps[id], b = s0[id] || []; bf += (a[Pp.BF] || 0) - (b[Pp.BF] || 0); h += (a[Pp.H] || 0) - (b[Pp.H] || 0); hr += (a[Pp.HR] || 0) - (b[Pp.HR] || 0); k += (a[Pp.K] || 0) - (b[Pp.K] || 0); }
    const same = JSON.stringify(N.S.st) === JSON.stringify(A1.st) && bf === A1.tot.BF && h === A1.tot.H && hr === A1.tot.HR && k === A1.tot.K;
    rec('PX-SAME', same, { note: `同じセーブ・同じ種で15日を修正前（${path.basename(hdOld)}）と修正後で進める → 順位表（勝敗）と、リーグ全体の対戦打者・被安打・被本塁打・奪三振がまったく同じ（記録は乱数を使わず、試合の進み方を変えない）`, old: { bf, h, hr, k }, new: { bf: A1.tot.BF, h: A1.tot.H, hr: A1.tot.HR, k: A1.tot.K } });
  }
  // ---- 3. 1シーズン通して（2005年・開幕から）：全員が全部の打席を記録・表示とランキング・セーブして読みこみ直し ----
  const f2 = path.join(wdir, 'season.json');
  { const H = mk(hd); H.loadSave(save2); const N = H._N(), y = N.S ? N.S.y : null; const r = await H.run({ command: 'finishSeason' }); const S = N.S, Pp = H.ev('Pp');
    const ps = Object.entries(S.ps).filter(([, a]) => a && a[Pp.BF] > 0), full = ps.filter(([, a]) => H.ev('pxFull')(a)).length;
    const c = check(H, {}, S.ps, {}, S.bs);
    const oa = H.ev('oppAvgOf'), pa = H.ev('pxAvg'), exact = ps.every(([, a]) => Math.abs(oa(a) - pa(a)) < 1e-12);
    const ld = {}; for (const k of ['oavg', 'oobp', 'oslg', 'oops', 'hr9', 'ovl', 'ovr', 'orisp', 'olo']) { const L = H.ev('leaders')(N, S, 'C', k, 5); ld[k] = L.map(x => x.s); }
    const ldOk = Object.values(ld).every(L => L.length === 5) && Object.entries(ld).every(([k, L]) => L.every((s, i) => i === 0 || parseFloat(L[i - 1].replace(/^\./, '0.')) <= parseFloat(s.replace(/^\./, '0.')) + 1e-9));
    // スマホ版の「指標 → 投手 → 被打」：11項目それぞれ、規定到達者を良い順（同じ式で計算）。選手の指標ページにも「被打・左右」
    const MP = H.ev('MT_P').filter(d => d[2] === '被打・左右'), Lm = H.ev('mtLg')(N, S), MM = H.ev('MT_MIN'), mt = {};
    for (const d of MP) { const rows = H.ev('mtRows')(N, S, true, { lg: 'C' }).filter(r => !MM[d[0]] || MM[d[0]](r.a)).map(r => d[3](r.a, Lm)).filter(v => isFinite(v)); const s = rows.slice().sort((x, y) => (y - x) * (d[6] || 1)); mt[d[0]] = { n: rows.length, best: s.length ? d[4](s[0]) : null }; }
    const mtOk = MP.length === 11 && Object.values(mt).every(x => x.n >= 5) && H.ev('MT_CATS').some(c => c[2] === '被打・左右') && H.ev('MT_PG').includes('被打・左右');
    // 年度別の表（選手カード）の3つの見方：今季の行は数字、くわしい記録のない前の年は「－」
    const V = H.ev('PT_YRV_P').filter(v => v.px), top = ps.sort((a, b) => b[1][Pp.OUT] - a[1][Pp.OUT])[0], p = N.L.players[top[0]], rows = H.ev('yearRows')(N, p);
    const cells = rows.map(rw => ({ y: rw.y, now: !!rw.now, v: V.map(v => v.c.map(q => q[1](rw.a, rw)).join(' ')) }));
    const nowRow = cells.find(x => x.now), oldRow = cells.find(x => !x.now);
    // 前の年：得点圏だけは修正前から数えている（Pp.RAB・Pp.RH）ので数字が出る（RH÷RAB と同じ）。ほかは「－」
    const oldRw = rows.find(x => !x.now), rispOld = oldRw && oldRw.a && oldRw.a[Pp.RAB] > 0 ? H.ev('pxF')(oldRw.a[Pp.RH] / oldRw.a[Pp.RAB]) : '－';
    const oldOk = !oldRow || V.every((v, vi) => v.c.every((q, qi) => { const s = oldRow.v[vi].split(' ')[qi]; return q[0] === '得点圏' ? s === rispOld : s === '－'; }));
    const cardOk = V.length === 3 && nowRow && nowRow.v.every(s => !/－/.test(s)) && oldOk;
    H.exportSave(f2); fs.rmSync(f2 + '.manifest.json', { force: true });
    const H2 = mk(hd); H2.loadSave(f2); const S2 = H2._N().S, same = JSON.stringify(S2.ps[top[0]]) === JSON.stringify(S.ps[top[0]]) && S2.ps[top[0]].length === 63;
    rec('PX-SEASON', r.ok !== false && y === 2005 && full === ps.length && c.ok && exact && ldOk && mtOk && cardOk && same, { note: '2005年の開幕の前のセーブから1シーズン（修正後のエンジン）。投げた投手全員が、全部の打席をくわしく記録（記録した打席＝対戦打者）。数の一致（1と同じ）。被打率（これまでの表示・ランキングの「被打率」）が正確な被打数で割った数と同じ。今季ランキングの新しい8項目（被出塁率・被長打率・被OPS・被本塁打率・対左・対右・得点圏・先頭打者出塁率）が規定投球回以上の5人を低い順に。スマホ版の記録の「指標 → 投手 → 被打」の11項目が、規定投球回以上の投手で計算できる（セ・リーグ）。選手カードの年度別の新しい3つの見方：今季は数字、前の年は「－」（得点圏だけは修正前から数えているので前の年も数字＝得点圏の安打÷打数）。セーブして読みこみ直しても成績の配列（63個）がそのまま', year: y, pitchers: ps.length, full, nBad: c.nBad, tot: c.tot, leaders: ld, mt, card: { name: p.n, rows: cells.slice(-3) }, saveRoundTrip: same });
  }
  // ---- 4. AI用コマンド：投手の成績に opp（くわしい成績） ----
  { const H = mk(hd); H.loadSave(f2); const N = H._N(), Pp = H.ev('Pp'); const id = Object.entries(N.S.ps).filter(([, a]) => a[Pp.OUT] > 300).map(([id]) => id)[0];
    const r = cli(hd, f2, 'report', '--type', 'player', '--player', id), s = r && (r.report ? r.report.season : r.season) || (r.data && r.data.report && r.data.report.season), o = s && s.opp, a = N.S.ps[id];
    const ok = r.ok !== false && o && o.recordedPA === a[Pp.BF] && o.ab === a[Pp.XAB] && o.vsL.pa + o.vsR.pa === o.recordedPA && o.h === a[Pp.H] && Math.abs(o.avg - Math.round(a[Pp.H] / a[Pp.XAB] * 1000) / 1000) < 0.0011 && o.leadoff.pa > 0;
    rec('PX-ADC', ok, { note: 'AI用コマンド report --type player の投手の season.opp：記録した打席＝対戦打者、被打数・安打・被打率がゲームの成績と同じ、左右の打席の合計＝記録した打席', player: N.L.players[id].n, opp: o, keys: r && Object.keys(r).slice(0, 8) });
  }
  // ---- 5. 前のセーブ（成績の配列が38個）をそのまま読める：記録は読みこんだあとの打席から ----
  { const H = mk(hd); H.loadSave(save); const N = H._N(), Pp = H.ev('Pp'), lens = new Set(Object.values(N.S.ps).map(a => a.length)), id = Object.entries(N.S.ps).filter(([, a]) => a[Pp.BF] > 50)[0][0], a0 = clone(N.S.ps[id]);
    await H.run({ command: 'advanceGames', args: { n: 6 } }); const a1 = N.S.ps[id], pa = H.ev('pxPA')(a1), dBF = a1[Pp.BF] - a0[Pp.BF];
    const card = H.ev('PT_YRV_P').filter(v => v.px)[0].c.map(q => q[1](a1, {})).join(' ');
    rec('PX-OLDSAVE', [...lens].every(n => n <= 38) && pa === dBF && !H.ev('pxFull')(a1) && !/NaN|undefined/.test(card), { note: '修正前のセーブ（成績の配列は38個）を読みこんで6日進める：エラーなし。くわしい記録は読みこんだあとの打席だけ（記録した打席＝その後の対戦打者）。シーズンの途中から数えたので「全部の打席」ではない → これまでの被打率（おおよその計算）はそのまま、くわしい率は数えた打席で計算', arrayLengthsBefore: [...lens], player: N.L.players[id].n, recordedPA: pa, bfAfterLoad: dBF, card });
  }
  // ---- 6. 試合采配（打席ごとに止める・継投・途中で書き出して別のエンジンで再開）でも同じように記録 ----
  { const policy = (d, st) => { if (d.mustChoosePitcher) { const r = d.bullpen.find(p => !p.used && !p.current); if (r) return { pit: r.id }; } if (d.side === 'fielding' && d.pitcher.pitches >= 60 && !st.pit) { const r = d.bullpen.find(p => !p.used && !p.current); if (r) { st.pit = r.id; return { pit: r.id }; } } return {}; };
    const C = mk(hd, 11); await C.run({ command: 'loadSave', args: { path: save } }); const N0 = C._N(), s0 = { p: clone(N0.S.ps), b: clone(N0.S.bs) };
    const st = {}; let r = await C.run({ command: 'liveStart', args: { notify: ['every'], plan: { lim: 100 } } }); let n = 0; while (r.ok && !r.done && n < 30) { r = await C.run({ command: 'liveCommand', args: { command: policy(r.decision, st) } }); n++; }
    const X = (await C.run({ command: 'liveExport' })).live; const D = mk(hd, 11); let q = await D.run({ command: 'liveResume', args: { live: X, rng: 'same' } }); while (q.ok && !q.done) q = await D.run({ command: 'liveCommand', args: { command: policy(q.decision, st) } });
    const N1 = D._N(); const c = check(D, s0.p, N1.S.ps, s0.b, N1.S.bs);
    rec('PX-LIVE', q.ok && q.done && c.ok && !!st.pit, { note: '試合采配：打席ごとに止めて、60球で継投。30打席で書き出して、別のエンジンで再開して最後まで（その日のほかの試合もふくむ）。投手ごと・全体の数の一致（1と同じ）', changedTo: st.pit, nBad: c.nBad, bad: c.bad, tot: c.tot, lg: c.lg });
  }
  process.exit(0);
})().catch(e => { fs.writeSync(1, 'ERROR ' + (e && e.stack || e) + '\n'); process.exit(1); });
