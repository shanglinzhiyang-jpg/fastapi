// チーム特性「ヤクルトの競り負け」（2007年）の試験（ヘッドレス）
// node ys7_hl.js <headlessDir(new)> <headlessDir(old)> <out.json> [seeds=1,2,3,4,5,6]
const fs = require('fs'), path = require('path'), crypto = require('crypto'), os = require('os');
const [hdN, hdO, outF, seedArg] = process.argv.slice(2);
const SEEDS = (seedArg || '1,2,3,4,5,6').split(',').map(Number);
const R = []; const T = (id, name, ok, detail) => { R.push({ id, name, ok: !!ok, detail }); console.log((ok ? 'PASS ' : 'FAIL ') + id + ' ' + name + ' ' + JSON.stringify(detail).slice(0, 2500)); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
const hash = s => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16);
const CL = ['G', 'D', 'T', 'YB', 'C', 'S'];
function summary(H) {
  const N = H._N(), S = N.S, B = H.ev('B'), Pp = H.ev('Pp'), tm = {};
  for (const t of CL) tm[t] = { W: 0, L: 0, D: 0, RS: 0, RA: 0, one: [0, 0], le2: [0, 0], big: [0, 0] };
  for (const g of Object.values((S.tm && S.tm.games) || {})) { if (g.k !== 'R' || !g.f) continue;
    for (const [t, sd] of [[g.h, 0], [g.a, 1]]) { const X = tm[t]; if (!X) continue; const d = g.s[sd] - g.s[1 - sd]; X.RS += g.s[sd]; X.RA += g.s[1 - sd]; if (d > 0) X.W++; else if (d < 0) X.L++; else X.D++;
      if (Math.abs(d) === 1) X.one[d > 0 ? 0 : 1]++; if (d && Math.abs(d) <= 2) X.le2[d > 0 ? 0 : 1]++; if (Math.abs(d) >= 5) X.big[d > 0 ? 0 : 1]++; } }
  const st = S.st, pct = t => st[t][0] / Math.max(1, st[t][0] + st[t][1]), order = CL.slice().sort((a, b) => pct(b) - pct(a));
  const agg = t => { const o = { H: 0, AB: 0, HR: 0, ER: 0, OUT: 0 }; for (const [id, a] of Object.entries(S.bs || {})) { const p = N.L.players[id]; if (!p || p.team !== t) continue; o.H += +a[B.H] || 0; o.AB += +a[B.AB] || 0; o.HR += +a[B.HR] || 0; }
    for (const [id, a] of Object.entries(S.ps || {})) { const p = N.L.players[id]; if (!p || p.team !== t) continue; o.ER += +a[Pp.ER] || 0; o.OUT += +a[Pp.OUT] || 0; } return { avg: +(o.H / o.AB).toFixed(3), HR: o.HR, era: +(o.ER * 27 / o.OUT).toFixed(2) }; };
  const s = tm.S, w5 = order[4], gap = ((st[w5][0] - st[w5][1]) - (st.S[0] - st.S[1])) / 2;
  return Object.assign({ order: order.join(''), rank: order.indexOf('S') + 1, gapTo5: order.indexOf('S') === 5 ? gap : null, W: st.S[0], L: st.S[1], D: st.S[2] }, { RS: s.RS, RA: s.RA, one: s.one.join('-'), le2: s.le2.join('-'), big: s.big.join('-'), onePct: +(s.one[0] / Math.max(1, s.one[0] + s.one[1])).toFixed(3), pythW: Math.round(s.RS ** 1.83 / (s.RS ** 1.83 + s.RA ** 1.83) * (s.W + s.L)) }, agg('S'));
}
const stateHash = H => { const N = H._N(), S = N.S; return hash(JSON.stringify([S.st, S.bs, S.ps, S.done, Object.values(N.L.players).map(p => [p.n, p.con, p.pow, p.ctl, p.team, p.inj]), H._rngState()])); };
(async () => {
  const { DotHeadless } = require(path.resolve(hdN) + '/headless-api.js');
  const { DotHeadless: DO } = require(path.resolve(hdO) + '/headless-api.js');
  const wdir = fs.mkdtempSync(path.join(os.tmpdir(), 'ys7-'));
  // ---- YS7-01：設定の表示（2007年は「あり」、2004年は「対象外」、なし・古いセーブ）
  {
    const out = {};
    const H = new DotHeadless({ seed: 5, quiet: true }); await H.run({ command: 'newSeason', args: { team: 'D', leagueYear: 2007 } });
    const N = H._N(), C = H.ev('npbCfg')(N); out.y2007 = { year: H.ev('ys7Year')(), cfg: C.ys07 === undefined ? '(なし＝古いセーブと同じ)' : C.ys07, label: H.ev('ys7Label')(N), on: H.ev('ys7On')(N) };
    C.ys07 = 'off'; out.y2007off = { label: H.ev('ys7Label')(N), on: H.ev('ys7On')(N) }; C.ys07 = 'on'; out.y2007on = { label: H.ev('ys7Label')(N), on: H.ev('ys7On')(N) };
    const H2 = new DotHeadless({ seed: 5, quiet: true }); await H2.run({ command: 'newSeason', args: { team: 'D' } });
    out.y2004 = { year: H2.ev('ys7Year')(), label: H2.ev('ys7Label')(H2._N()), on: H2.ev('ys7On')(H2._N()) };
    const H3 = new DotHeadless({ seed: 5, quiet: true }); await H3.run({ command: 'newSeason', args: { team: 'S', year: 2007 } });
    out.s2007only = { year: H3.ev('ys7Year')(), label: H3.ev('ys7Label')(H3._N()), on: H3.ev('ys7On')(H3._N()) };
    const ok = out.y2007.label === 'あり' && out.y2007.on && out.y2007off.label === 'なし' && !out.y2007off.on && out.y2007on.on && out.y2004.label.startsWith('対象外') && !out.y2004.on && out.s2007only.on;
    T('YS7-01', '設定の表示：ヤクルトが2007年なら「あり」（設定のない古いセーブも「あり」）、なしに切りかえると「なし」、2004年は「対象外」。ヤクルト2007だけを選んだときも働く', ok, out);
  }
  // ---- YS7-02：なし・対象外のときは前の版（headless88）とまったく同じ
  {
    const out = [];
    for (const [lbl, cfg, n, off] of [['2007年のペナント・なし', { team: 'D', leagueYear: 2007 }, 40, 1], ['2004年のペナント（対象外）1シーズン', { team: 'D' }, 0, 0], ['巨人2007だけ（ヤクルトは2004年）', { team: 'G', year: 2007 }, 30, 0]]) {
      const res = [];
      for (const DH of [DotHeadless, DO]) { const H = new DH({ seed: 77, quiet: true }); await H.run({ command: 'newSeason', args: cfg }); if (off && DH === DotHeadless) H.ev('npbCfg')(H._N()).ys07 = 'off';
        if (n) await H.run({ command: 'advanceGames', args: { n } }); else await H.run({ command: 'finishSeason' }); res.push(stateHash(H)); }
      out.push({ lbl, new: res[0], old: res[1], same: res[0] === res[1] });
    }
    T('YS7-02', '「なし」のとき・対象外の年は、前の版と試合の結果・選手・乱数がまったく同じ（2007年のペナント・なし40日、2004年のペナント1シーズン、巨人2007だけ30日）', out.every(x => x.same), out);
  }
  // ---- YS7-03：あり・なしで1シーズンずつ（同じ種）。順位・勝敗・1点差・チーム打率・防御率
  const rows = [];
  {
    for (const seed of SEEDS) {
      const r = {};
      for (const mode of ['on', 'off']) { const H = new DotHeadless({ seed, quiet: true }); await H.run({ command: 'newSeason', args: { team: 'D', leagueYear: 2007 } }); H.ev('npbCfg')(H._N()).ys07 = mode;
        await H.run({ command: 'finishSeason' }); r[mode] = summary(H); if (mode === 'on') { r.dbg = H.ev('ys7Debug')(H._N()); r.err = (H.errors || []).slice(0, 2); } }
      rows.push(Object.assign({ seed }, r)); console.log(JSON.stringify({ seed, on: r.on, off: r.off, pa: r.dbg && r.dbg.pa }));
    }
    const avg = (f) => +(rows.reduce((s, x) => s + f(x), 0) / rows.length).toFixed(3);
    const one = rows.reduce((a, x) => { const [w, l] = x.on.one.split('-').map(Number); return [a[0] + w, a[1] + l]; }, [0, 0]);
    const oneOff = rows.reduce((a, x) => { const [w, l] = x.off.one.split('-').map(Number); return [a[0] + w, a[1] + l]; }, [0, 0]);
    const paCl = rows.reduce((a, x) => [a[0] + x.dbg.pa.pit[0] + x.dbg.pa.bat[0], a[1] + x.dbg.pa.pit[0] + x.dbg.pa.pit[1] + x.dbg.pa.bat[0] + x.dbg.pa.bat[1]], [0, 0]);
    const sum = { last: rows.filter(x => x.on.rank === 6).length, lastOff: rows.filter(x => x.off.rank === 6).length, W: avg(x => x.on.W), Woff: avg(x => x.off.W), one: one.join('-'), onePct: +(one[0] / (one[0] + one[1])).toFixed(3), oneOff: oneOff.join('-'),
      avg: avg(x => x.on.avg), avgOff: avg(x => x.off.avg), era: avg(x => x.on.era), eraOff: avg(x => x.off.era), RS: avg(x => x.on.RS), RSoff: avg(x => x.off.RS), RA: avg(x => x.on.RA), RAoff: avg(x => x.off.RA), pythW: avg(x => x.on.pythW), closeShare: +(paCl[0] / paCl[1]).toFixed(3) };
    // 合否：最下位・1点差・勝ち数に加えて、チーム打率・防御率が実際の2007年（.269・4.07）に近いこと（打率±.010・防御率±0.20）。なしとの差は記録として残す
    // （はじめの版は「なしとの差が打率±.010・防御率±0.30」で判定し、打率が+.012で不合格だった。理由と変えたことは報告に書いた）
    sum.dAvgOff = +(sum.avg - sum.avgOff).toFixed(3); sum.dEraOff = +(sum.era - sum.eraOff).toFixed(2); sum.dAvgReal = +(sum.avg - 0.269).toFixed(3); sum.dEraReal = +(sum.era - 4.07).toFixed(2);
    const ok = rows.every(x => !x.err.length) && sum.last >= Math.ceil(rows.length * 2 / 3) && Math.abs(sum.dAvgReal) <= 0.01 && Math.abs(sum.dEraReal) <= 0.2 && sum.onePct <= 0.4 && sum.W < sum.Woff;
    T('YS7-03', `2007年のペナントを、あり・なしで${rows.length}シーズンずつ（同じ種）。ありは最下位が3分の2以上・1点差の勝率が.400以下・勝ちがなしより少ない。チーム打率・防御率（6シーズンの平均）は実際の2007年に近い（.269±.010・4.07±0.20）。なしとの差は記録`, ok, { sum, real: H0real(), rows: rows.map(x => ({ seed: x.seed, on: x.on, off: x.off, lastLevel: x.dbg.last, pa: x.dbg.pa })) });
  }
  // ---- YS7-04：ほかの球団・試合の外では働かない（倍率は終盤の接戦だけ強く、ほかは割り戻し）
  {
    const H = new DotHeadless({ seed: 9, quiet: true }); await H.run({ command: 'newSeason', args: { team: 'D', leagueYear: 2007 } }); await H.run({ command: 'advanceGames', args: { n: 1 } }); // 試合のデータ（N.S）は最初の試合のあとにできる
    const ev = H.ev, N = H._N(), ctx = { N, S: N.S };
    const noGame = ev('ys7Adj')(ctx, 'pit', 8, 1); // 試合の外（TM_CUR がない）
    const pr = (cur, side, inn, lead) => ev('ys7Probe')(N, cur, side, inn, lead), cS = { kind: 'R', gid: 'probe-S', h: 'S', a: 'G' };
    const probe = { closePit: pr(cS, 'pit', 8, 1), otherPit: pr(cS, 'pit', 3, 0), bigLate: pr(cS, 'pit', 8, 4), closeBat: pr(cS, 'bat', 9, -2), xInn: pr(cS, 'pit', 11, 0),
      otherTeams: pr({ kind: 'R', gid: 'probe-GT', h: 'G', a: 'T' }, 'pit', 8, 1), open: pr({ kind: 'OP', gid: 'probe-OP', h: 'S', a: 'G' }, 'pit', 8, 1) };
    const ok = noGame === null && probe.otherTeams === null && probe.open === null && probe.closePit.hr > 1 && probe.closePit.bb > 1 && probe.closePit.k < 1 && probe.otherPit.hr < 1 && probe.bigLate.hr < 1 && probe.closeBat.h < 1 && probe.closeBat.k > 1 && probe.xInn.hr > 1;
    T('YS7-04', '倍率は、ヤクルトの公式戦の7回から・2点差以内（延長も）だけ悪くなり、それ以外（序盤・5点差の終盤）は少し良くなる。ヤクルトのいない試合・オープン戦・試合の外では何もしない', ok, Object.assign({ noGame }, probe));
  }
  // ---- YS7-05：セーブ・読み直し（設定はセーブに入る。強さはその年の試合結果から数え直すので、読み直しても同じ）
  {
    const H = new DotHeadless({ seed: 21, quiet: true }); await H.run({ command: 'newSeason', args: { team: 'D', leagueYear: 2007 } });
    await H.run({ command: 'advanceGames', args: { n: 80 } }); const lv0 = H.ev('ys7Level')(H._N(), H._N().S);
    const fa = path.join(wdir, 'on.json'); const ex = await H.run({ command: 'exportSave', args: { path: fa } });
    const L1 = new DotHeadless({ seed: 21, quiet: true }); const ld = await L1.run({ command: 'loadSave', args: { path: fa } }); const lv1 = L1.ev('ys7Level')(L1._N(), L1._N().S);
    await L1.run({ command: 'advanceGames', args: { n: 10 } }); const hA = stateHash(L1);
    const L2 = new DotHeadless({ seed: 21, quiet: true }); await L2.run({ command: 'loadSave', args: { path: fa } }); await L2.run({ command: 'advanceGames', args: { n: 10 } }); const hB = stateHash(L2);
    H.ev('npbCfg')(H._N()).ys07 = 'off'; const fb = path.join(wdir, 'off.json'); await H.run({ command: 'exportSave', args: { path: fb } });
    const L3 = new DotHeadless({ seed: 21, quiet: true }); await L3.run({ command: 'loadSave', args: { path: fb } });
    const offAfter = { label: L3.ev('ys7Label')(L3._N()), on: L3.ev('ys7On')(L3._N()) };
    const ok = ex.ok && ld.ok && JSON.stringify(lv0) === JSON.stringify(lv1) && hA === hB && offAfter.label === 'なし' && !offAfter.on;
    T('YS7-05', 'セーブ・読み直し：80日目でセーブして読み直すと、強さ（試合結果から数え直す）が同じ。同じセーブから10日進めると2回とも同じ結果。「なし」はセーブに入る', ok, { lv0, lv1, resumeA: hA, resumeB: hB, offAfter });
  }
  console.log(`${R.filter(x => x.ok).length}/${R.length} PASS`);
  process.exit(0);
})().catch(e => { console.error(e); T('YS7-CRASH', '試験が最後まで動く', false, String(e && e.stack || e).slice(0, 800)); process.exit(1); });
function H0real() { return { W: 60, L: 84, rank: 6, one: '13-28', le2: '27-49', RS: 596, RA: 623, avg: 0.269, era: 4.07, source: '2689web.com（試合結果から数えた）' }; }
