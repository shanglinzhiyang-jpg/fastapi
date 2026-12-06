// O56b：レジェンドOBに22シーズンを追加（ヘッドレス。新しいエンジンと、追加前のエンジンをくらべる）
// node ob7_hl.js <newHeadlessDir> <prevHeadlessDir> <out.json>
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const [hdN, hdO, outF] = process.argv.slice(2);
const { DotHeadless: DN } = require(path.resolve(hdN) + '/headless-api.js');
const { DotHeadless: DO } = require(path.resolve(hdO) + '/headless-api.js');
const R = []; const T = (id, name, ok, detail) => { R.push({ id, name, ok: !!ok, detail }); fs.writeSync(1, (ok ? 'PASS ' : 'FAIL ') + id + ' ' + name + ' ' + JSON.stringify(detail).slice(0, 1200) + '\n'); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
const sha = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 16), num = v => Number.isFinite(+v) ? +v : 0;
const AB = ['con', 'pow', 'eye', 'spd', 'fld', 'arm', 'vel', 'ctl', 'sta', 'brk'];
function gameHash(H) { const N = H._N(), S = N.S, pl = {}; for (const [id, p] of Object.entries(N.L.players)) pl[id] = [p.team, num(p.inj), p.n, ...AB.map(k => p[k])]; return sha(JSON.stringify({ st: S.st, bs: S.bs, ps: S.ps, done: S.done, pl, rng: H._rngState(), day: H.G.state.day })); }
const run = async (H, command, args) => { const r = await H.run({ command, args: args || {} }); if (r.ok === false) throw new Error(command + ' ' + JSON.stringify(r.error)); return r; };
const WANT = { anderson2014: ['アンダーソン', 2014, 'G', 87, 15], ochoa2007: ['アレックス', 2007, 'C', 73, 7], yanoa2002: ['矢野 輝弘', 2002, 'T', 66, 6], yanoa2003: ['矢野 輝弘', 2003, 'T', 126, 14], yanoa2005: ['矢野 輝弘', 2005, 'T', 138, 19],
  jojima2002: ['城島 健司', 2002, 'H', 115, 25], jojima2004: ['城島 健司', 2004, 'H', 116, 36], mlb_jojima2006: ['城島 健司', 2006, 'MLB_13', 144, 18], mlb_jojima2007: ['城島 健司', 2007, 'MLB_13', 135, 14],
  abe2015: ['阿部 慎之助', 2015, 'G', 111, 15], abe2016: ['阿部 慎之助', 2016, 'G', 91, 12], abe2017: ['阿部 慎之助', 2017, 'G', 129, 15], abe2018: ['阿部 慎之助', 2018, 'G', 95, 11], abe2019: ['阿部 慎之助', 2019, 'G', 95, 7],
  tanishige2002: ['谷繁 元信', 2002, 'D', 130, 24], tanishige2004: ['谷繁 元信', 2004, 'D', 121, 18], tanishige2006: ['谷繁 元信', 2006, 'D', 141, 9], tanishige2008: ['谷繁 元信', 2008, 'D', 113, 2], tanishige2010: ['谷繁 元信', 2010, 'D', 110, 7], tanishige2015: ['谷繁 元信', 2015, 'D', 30, 1],
  nishiyama1996: ['西山 秀二', 1996, 'C', 124, 3], nishiyama2000: ['西山 秀二', 2000, 'C', 94, 6] };
const IDS = Object.keys(WANT);
(async () => {
  const HN = new DN({ seed: 11, quiet: true }), HO = new DO({ seed: 11, quiet: true });
  await run(HN, 'newSeason', { team: 'BW' }); await run(HO, 'newSeason', { team: 'BW' });
  const OD = HN.ev('OB_DATA'), OB = HN.ev('OB_BIO'), ODo = HO.ev('OB_DATA'), OBo = HO.ev('OB_BIO');
  // ---- 01：6シーズンが入る・人ごとの経歴がある・前からあるホワイトセルの経歴は変えていない ----
  { const vs = IDS.map(id => OD.find(v => v.id === id)), miss = IDS.filter((id, i) => !vs[i]), dupId = OD.length - new Set(OD.map(v => v.id)).size;
    const want = vs.filter(Boolean).map(v => { const w = WANT[v.id]; const a = String(v.s).split('.').map(Number); return [v.id, v.n === w[0] && v.y === w[1] && v.tid === w[2] && a[0] === w[3] && a[4] === w[4]]; });
    const bioOk = vs.filter(Boolean).every(v => OB[v.k] && OB[v.k].kana && OB[v.k].career && Array.isArray(OB[v.k].b));
    const exSame = ['矢野燿大', '阿部慎之助', '谷繁元信'].map(k => [k, JSON.stringify(OB[k]) === JSON.stringify(OBo[k])]);
    const jo = Object.assign({}, OB['城島健司']), joMb = jo.mb; delete jo.mb; const joSame = !OBo['城島健司'].mb && JSON.stringify(jo) === JSON.stringify(OBo['城島健司']) && Array.isArray(joMb) && joMb.map(r => r[0]).join() === '2006,2007,2008,2009';
    const wsSame = exSame.every(x => x[1]) && joSame;
    const oldSame = ODo.every(o => JSON.stringify(OD.find(v => v.id === o.id) || null) === JSON.stringify(o));
    T('OB7-01', 'レジェンドOBに22シーズン（アンダーソン2014・アレックス2007・矢野2002/2003/2005・城島2002/2004/メジャー2006/2007・阿部2015〜2019・谷繁2002/2004/2006/2008/2010/2015・西山1996/2000）が入る。名前・年・球団・試合数・本塁打が実際の記録どおり。人ごとの経歴がある。前からあるOBと、矢野・阿部・谷繁の経歴は1つも変えていない。城島の経歴はメジャーの年度別（2006〜2009）が足されただけ',
      !miss.length && OD.length === ODo.length + 22 && !dupId && want.every(x => x[1]) && bioOk && wsSame && oldSame,
      { before: ODo.length, after: OD.length, miss, dupId, want, bioOk, existingBioUnchanged: exSame, jojimaBioOnlyMbAdded: joSame, oldEntriesUnchanged: oldSame, persons: HN.ev('obPersons')().L.length - HO.ev('obPersons')().L.length }); }
  // ---- 02：数字の中身がそろっている（率は成績から計算したものと同じ・経歴の年度別の行がそのシーズンの成績と同じ） ----
  { const bad = [];
    for (const id of IDS) { const v = OD.find(x => x.id === id); if (!v) continue; const a = String(v.s).split('.').map(Number); const [G, PA, ABt, H, HR, RBI, SB, BB, K, D2, D3, CS, SH, SF, HBP, DP, Rn] = a;
      const avg = H / ABt, obp = (H + BB + HBP) / (ABt + BB + HBP + SF), slg = (H + D2 + 2 * D3 + 3 * HR) / ABt, r3 = x => Math.round(x * 1000) / 1000;
      if (r3(avg) !== v.r.avg || r3(obp) !== v.r.obp || r3(slg) !== v.r.slg || v.r.hr !== HR || v.r.h !== H) bad.push([id, 'rate', v.r, r3(avg), r3(obp), r3(slg)]);
      if (v.qual !== (PA >= v.Q)) bad.push([id, 'qual']);
      // OPS+ はリーグの基準を丸める前の値で計算している（これまでのOBと同じ）。保存してある lg は3けたに丸めた値なので、そこから計算しなおすと1ずれることがある
      if (Math.abs(100 * (obp / v.lg.obp + slg / v.lg.slg - 1) - v.opsp) > 1) bad.push([id, 'opsp', v.opsp]);
      if (!(v.v.length === 6 && v.v.every(x => x >= 5 && x <= 99))) bad.push([id, 'v', v.v]);
      const row = (OB[v.k].b || []).find(r => r[0] === v.y && r[1] === v.tid);
      const mrow = v.cat === 'mlb' ? (OB[v.k].mb || []).find(r => r[0] === v.y) : null;
      if (v.cat === 'mlb') { if (!mrow || mrow[2] !== G || mrow[3] !== PA || mrow[5] !== H || mrow[8] !== HR || mrow[9] !== RBI || mrow[16] !== DP || mrow[17] !== HBP) bad.push([id, 'mb row', mrow, a]); }
      else { if (!row) bad.push([id, 'no bio row']); else if (row[2] !== G || row[3] !== PA || row[4] !== ABt || row[5] !== H || row[6] !== D2 || row[7] !== D3 || row[8] !== HR || row[9] !== RBI || row[10] !== Rn || row[11] !== BB || row[12] !== K) bad.push([id, 'bio row', row, a]); } }
    T('OB7-02', '数字の中身：打率・出塁率・長打率が成績から計算した値と同じ。OPS+も同じ（保存してあるリーグの基準は丸めてあるので、1までのずれは許す）。規定打席の判定が正しい。能力は6つとも5〜99。経歴の年度別のそのシーズンの行が成績と同じ（城島のメジャーの2年はメジャーの年度別の行と同じ）', !bad.length, { bad, sample: IDS.map(id => { const v = OD.find(x => x.id === id); return v && [id, v.v, v.r.ops, v.opsp, v.qual]; }) }); }
  // ---- 03：見本の選手（カード）を作れる・能力が査定のとおり・コストとランクがつく ----
  { const N = HN._N(), out = [], bad = [];
    for (const id of IDS) { const v = OD.find(x => x.id === id); try { const p = HN.ev('obPrev')(N, v), ck = HN.ev('obCheck')(N, v), pf = HN.ev('obPerf')(v);
        const ab = ['con', 'pow', 'eye', 'spd', 'fld', 'arm'].map(k => p[k]); out.push([id, p.n, p.pos, ab, ck.cost && ck.cost.c, pf && (pf.rank || pf.r || pf.t), (p.tr || []).join('/')]);
        if (JSON.stringify(ab) !== JSON.stringify(v.v) || !(ck.cost && ck.cost.c > 0) || JSON.stringify(p.tr) !== JSON.stringify(v.tr) || !v.trMap || JSON.stringify(HN.ev('OB_TRMAP')[id]) !== JSON.stringify(v.tr)) bad.push(id);
      } catch (e) { bad.push([id, String(e).slice(0, 200)]); } }
    T('OB7-03', '22シーズンとも見本の選手を作れる（能力が査定の値のまま）。特殊能力は割り当ての表（OB_TRMAP）のとおりで、成績から足されない（これまでのユーザー指定のOBと同じ）。コストが付く', !bad.length, { bad, out }); }
  // ---- 04：一覧と検索に出る（同じ人は1人にまとまり、前からのシーズンと合わせて選べる） ----
  { const N = HN._N(), G = HN.ev('obGroups')(N, {}).L;
    const want = { 'アンダーソン': [2014], 'アレックス': [2007], '西山秀二': [1996, 2000], '矢野燿大': [2002, 2003, 2004, 2005, 2006, 2007], '城島健司': [2002, 2003, 2004, 2006, 2007, 2010, 2011], '阿部慎之助': [2001, 2002, 2003, 2004, 2005, 2006, 2007, 2008, 2009, 2010, 2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019], '谷繁元信': [1996, 2002, 2004, 2006, 2008, 2010, 2015] };
    const got = Object.keys(want).map(k => { const gs = G.filter(o => o.k === k); const ys = gs.flatMap(o => o.all.map(v => v.y)).sort((a, b) => a - b); return [k, gs.length, ys.join()]; });
    const ok = got.every(([k, n, ys]) => n === 1 && ys === want[k].join());
    const hits = ['アンダーソン', 'アレックス', '西山', '城島', '谷繁'].map(q => [q, OD.filter(v => HN.ev('cbNk')(v.n).includes(q)).map(v => v.id).length]);
    T('OB7-04', 'OBの一覧（人ごと）に出る。矢野・城島・阿部・谷繁は前からのシーズンと1人にまとまり、新しい年も選べる（城島はメジャーの2006・2007年も）。名前で探せる', ok && hits.every(h => h[1]), { got, hits }); }
  // ---- 05：入団させてシーズンを進めると、試合に出て記録がつく ----
  { const N = HN._N(); N.mgr.money = 5e10; const got = [];
    for (const id of ['anderson2014', 'abe2016']) { const why = HN.ev('obSign')(N, OD.find(v => v.id === id)); got.push([id, why || 'OK']); }
    const pids = HN.ev('obSt')(N).got.map(g => g.pid), K = N.mgr, sw = [];
    // 入団したOBは二軍に入る（ゲームのもともとの決まり）。一軍の打順の選手と入れかえる（ゲームの「一軍と二軍の入れかえ」と同じ関数 kmSwap）
    for (const pid of pids) { const TB = HN.ev('kmT')(N).bat, ps = id => num(((N.S && N.S.bs) ? N.S.bs[id] || [] : [])[1]); const cand = [...TB].sort((a, b) => ps(a) - ps(b)).filter(id => N.L.players[id] && N.L.players[id].pos !== 'C' && !pids.includes(id)); cand.sort((a, b) => (N.L.players[b].fr ? 1 : 0) - (N.L.players[a].fr ? 1 : 0)); let m = 'no cand';
      for (const out of N.L.players[pid].fr ? cand : cand.filter(id => !N.L.players[id].fr)) { m = HN.ev('kmSwap')(N, out, pid); if (!m) { sw.push([N.L.players[out].n, N.L.players[pid].n]); break; } } if (m) sw.push([pid, m]); }
    await run(HN, 'advanceGames', { n: 30 });
    const st = pids.map(pid => { const p = N.L.players[pid], b = N.S.bs[pid]; return [p && p.n, p && p.team, b ? b[1] : 0, b ? b[3] : 0, b ? b[4] : 0]; });
    const N2s = new DN({ seed: 12, quiet: true }); await run(N2s, 'newSeason', { team: 'BW' }); const N2 = N2s._N(); N2.mgr.money = 5e10;
    const cat = ['mlb_jojima2006', 'tanishige2006'].map(id => [id, N2s.ev('obSign')(N2, OD.find(v => v.id === id)) || 'OK']); const cs = N2s.ev('obSt')(N2).got.map(g => { const p = N2.L.players[g.pid]; return [g.id, p && p.team, p && p.pos, p && p.arm]; });
    got.push(...cat);
    T('OB7-05', 'アンダーソン2014・阿部2016を入団させ（二軍に入る）、一軍と入れかえて30試合進める：自分の球団の選手として打席に立ち、記録がつく。捕手（城島のメジャー2006・谷繁2006）も入団できる（エラーなし）', got.every(g => g[1] === 'OK') && cs.length === 2 && cs.every(c => c[1] === 'BW' && c[2] === 'C') && st.every(s => s[1] === 'BW' && s[2] > 0) && !(HN.errors || []).length,
      { got, catchers: cs, swaps: sw, statsPA_H_HR: st, games: N.S.done, errors: (HN.errors || []).slice(0, 3) }); }
  // ---- 06：OBを入団させないときは、試合の結果が追加前のエンジンとまったく同じ ----
  { const A = new DN({ seed: 23, quiet: true }), B = new DO({ seed: 23, quiet: true });
    await run(A, 'newSeason', { team: 'L' }); await run(B, 'newSeason', { team: 'L' }); await run(A, 'finishSeason'); await run(B, 'finishSeason');
    const ha = gameHash(A), hb = gameHash(B);
    T('OB7-06', 'OBを入団させないペナント（西武・1シーズン）：試合の結果・選手・乱数が追加前のエンジン（headless86）とまったく同じ', ha === hb, { new: ha, old: hb, games: A._N().S.done }); }
  T('OB7-ERR', 'エンジンのエラーがない', !(HN.errors || []).length, (HN.errors || []).slice(0, 5));
  console.log(`${R.filter(x => x.ok).length}/${R.length} PASS`); process.exit(0);
})().catch(e => { console.error(e); T('OB7-CRASH', '試験が最後まで動く', false, String(e && e.stack || e).slice(0, 800)); process.exit(1); });
