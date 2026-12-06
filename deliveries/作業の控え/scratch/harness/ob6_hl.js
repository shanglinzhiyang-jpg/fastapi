// O56a：レジェンドOBに6人6シーズンを追加（ヘッドレス。新しいエンジンと、追加前のエンジンをくらべる）
// node ob6_hl.js <newHeadlessDir> <prevHeadlessDir> <out.json>
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const [hdN, hdO, outF] = process.argv.slice(2);
const { DotHeadless: DN } = require(path.resolve(hdN) + '/headless-api.js');
const { DotHeadless: DO } = require(path.resolve(hdO) + '/headless-api.js');
const R = []; const T = (id, name, ok, detail) => { R.push({ id, name, ok: !!ok, detail }); fs.writeSync(1, (ok ? 'PASS ' : 'FAIL ') + id + ' ' + name + ' ' + JSON.stringify(detail).slice(0, 1200) + '\n'); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
const sha = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 16), num = v => Number.isFinite(+v) ? +v : 0;
const AB = ['con', 'pow', 'eye', 'spd', 'fld', 'arm', 'vel', 'ctl', 'sta', 'brk'];
function gameHash(H) { const N = H._N(), S = N.S, pl = {}; for (const [id, p] of Object.entries(N.L.players)) pl[id] = [p.team, num(p.inj), p.n, ...AB.map(k => p[k])]; return sha(JSON.stringify({ st: S.st, bs: S.bs, ps: S.ps, done: S.done, pl, rng: H._rngState(), day: H.G.state.day })); }
const run = async (H, command, args) => { const r = await H.run({ command, args: args || {} }); if (r.ok === false) throw new Error(command + ' ' + JSON.stringify(r.error)); return r; };
const IDS = ['marrero2017', 'stavinoha2012', 'yamakawa2017', 'amador2017', 'garrett2016', 'whitesell2013'];
const WANT = { marrero2017: ['マレーロ', 2017, 'BW', 82, 20], stavinoha2012: ['ニック', 2012, 'C', 52, 9], yamakawa2017: ['山川 穂高', 2017, 'L', 78, 23], amador2017: ['アマダー', 2017, 'Bu', 121, 23], garrett2016: ['ギャレット', 2016, 'G', 123, 24], whitesell2013: ['ホワイトセル', 2013, 'M', 24, 4] };
(async () => {
  const HN = new DN({ seed: 11, quiet: true }), HO = new DO({ seed: 11, quiet: true });
  await run(HN, 'newSeason', { team: 'BW' }); await run(HO, 'newSeason', { team: 'BW' });
  const OD = HN.ev('OB_DATA'), OB = HN.ev('OB_BIO'), ODo = HO.ev('OB_DATA'), OBo = HO.ev('OB_BIO');
  // ---- 01：6シーズンが入る・人ごとの経歴がある・前からあるホワイトセルの経歴は変えていない ----
  { const vs = IDS.map(id => OD.find(v => v.id === id)), miss = IDS.filter((id, i) => !vs[i]), dupId = OD.length - new Set(OD.map(v => v.id)).size;
    const want = vs.filter(Boolean).map(v => { const w = WANT[v.id]; const a = String(v.s).split('.').map(Number); return [v.id, v.n === w[0] && v.y === w[1] && v.tid === w[2] && a[0] === w[3] && a[4] === w[4]]; });
    const bioOk = vs.filter(Boolean).every(v => OB[v.k] && OB[v.k].kana && OB[v.k].career && Array.isArray(OB[v.k].b));
    const wsSame = JSON.stringify(OB['ホワイトセル']) === JSON.stringify(OBo['ホワイトセル']);
    const oldSame = ODo.every(o => JSON.stringify(OD.find(v => v.id === o.id) || null) === JSON.stringify(o));
    T('OB6-01', 'レジェンドOBに6人6シーズン（マレーロ2017・ニック2012・山川穂高2017・アマダー2017・ギャレット2016・ホワイトセル2013）が入る。名前・年・球団・試合数・本塁打が実際の記録どおり。人ごとの経歴がある。前からあるOB（ホワイトセル2010の経歴もふくむ）は1つも変えていない',
      !miss.length && OD.length === ODo.length + 6 && !dupId && want.every(x => x[1]) && bioOk && wsSame && oldSame,
      { before: ODo.length, after: OD.length, miss, dupId, want, bioOk, whitesellBioUnchanged: wsSame, oldEntriesUnchanged: oldSame, persons: HN.ev('obPersons')().L.length - HO.ev('obPersons')().L.length }); }
  // ---- 02：数字の中身がそろっている（率は成績から計算したものと同じ・経歴の年度別の行がそのシーズンの成績と同じ） ----
  { const bad = [];
    for (const id of IDS) { const v = OD.find(x => x.id === id); if (!v) continue; const a = String(v.s).split('.').map(Number); const [G, PA, ABt, H, HR, RBI, SB, BB, K, D2, D3, CS, SH, SF, HBP, DP, Rn] = a;
      const avg = H / ABt, obp = (H + BB + HBP) / (ABt + BB + HBP + SF), slg = (H + D2 + 2 * D3 + 3 * HR) / ABt, r3 = x => Math.round(x * 1000) / 1000;
      if (r3(avg) !== v.r.avg || r3(obp) !== v.r.obp || r3(slg) !== v.r.slg || v.r.hr !== HR || v.r.h !== H) bad.push([id, 'rate', v.r, r3(avg), r3(obp), r3(slg)]);
      if (v.qual !== (PA >= v.Q)) bad.push([id, 'qual']);
      if (Math.round(100 * (obp / v.lg.obp + slg / v.lg.slg - 1)) !== v.opsp) bad.push([id, 'opsp', v.opsp]);
      if (!(v.v.length === 6 && v.v.every(x => x >= 5 && x <= 99))) bad.push([id, 'v', v.v]);
      const row = (OB[v.k].b || []).find(r => r[0] === v.y && r[1] === v.tid);
      if (id !== 'whitesell2013') { if (!row) bad.push([id, 'no bio row']); else if (row[2] !== G || row[3] !== PA || row[4] !== ABt || row[5] !== H || row[6] !== D2 || row[7] !== D3 || row[8] !== HR || row[9] !== RBI || row[10] !== Rn || row[11] !== BB || row[12] !== K) bad.push([id, 'bio row', row, a]); } }
    T('OB6-02', '数字の中身：打率・出塁率・長打率・OPS+が成績から計算した値と同じ。規定打席の判定が正しい。能力は6つとも5〜99。経歴の年度別のそのシーズンの行が成績と同じ（ホワイトセルは前からある経歴を使う）', !bad.length, { bad, sample: IDS.map(id => { const v = OD.find(x => x.id === id); return v && [id, v.v, v.r.ops, v.opsp, v.qual]; }) }); }
  // ---- 03：見本の選手（カード）を作れる・能力が査定のとおり・コストとランクがつく ----
  { const N = HN._N(), out = [], bad = [];
    for (const id of IDS) { const v = OD.find(x => x.id === id); try { const p = HN.ev('obPrev')(N, v), ck = HN.ev('obCheck')(N, v), pf = HN.ev('obPerf')(v);
        const ab = ['con', 'pow', 'eye', 'spd', 'fld', 'arm'].map(k => p[k]); out.push([id, p.n, p.pos, ab, ck.cost && ck.cost.c, pf && (pf.rank || pf.r || pf.t), (p.tr || []).join('/')]);
        if (JSON.stringify(ab) !== JSON.stringify(v.v) || !(ck.cost && ck.cost.c > 0) || JSON.stringify(p.tr) !== JSON.stringify(v.tr) || !v.trMap || JSON.stringify(HN.ev('OB_TRMAP')[id]) !== JSON.stringify(v.tr)) bad.push(id);
      } catch (e) { bad.push([id, String(e).slice(0, 200)]); } }
    T('OB6-03', '6人とも見本の選手を作れる（能力が査定の値のまま）。特殊能力は割り当ての表（OB_TRMAP）のとおりで、成績から足されない（これまでのユーザー指定のOBと同じ）。コストが付く', !bad.length, { bad, out }); }
  // ---- 04：一覧と検索に出る ----
  { const N = HN._N(), G = HN.ev('obGroups')(N, {}).L, ks = ['マレーロ', 'ニック', '山川穂高', 'アマダー', 'ギャレット', 'ホワイトセル'];
    const inList = ks.map(k => [k, G.some(o => o.k === k)]), ws = G.find(o => o.k === 'ホワイトセル');
    const hits = ['マレーロ', '山川', 'アマダー', 'ギャレット', 'ニック'].map(q => [q, OD.filter(v => HN.ev('cbNk')(v.n).includes(q)).map(v => v.id)]);
    T('OB6-04', 'OBの一覧（人ごと）に6人が出る。ホワイトセルは1人で2010年と2013年の2シーズンを選べる。名前で探せる', inList.every(x => x[1]) && ws && ws.all.map(v => v.y).sort().join() === '2010,2013' && hits.every(h => h[1].length),
      { inList, whitesellSeasons: ws && ws.all.map(v => v.y), hits }); }
  // ---- 05：入団させてシーズンを進めると、試合に出て記録がつく ----
  { const N = HN._N(); N.mgr.money = 5e10; const got = [];
    for (const id of ['yamakawa2017', 'marrero2017']) { const why = HN.ev('obSign')(N, OD.find(v => v.id === id)); got.push([id, why || 'OK']); }
    const pids = HN.ev('obSt')(N).got.map(g => g.pid), K = N.mgr, sw = [];
    // 入団したOBは二軍に入る（ゲームのもともとの決まり）。一軍の打順の選手と入れかえる（ゲームの「一軍と二軍の入れかえ」と同じ関数 kmSwap）
    for (const pid of pids) { const TB = HN.ev('kmT')(N).bat, ps = id => num(((N.S && N.S.bs) ? N.S.bs[id] || [] : [])[1]); const cand = [...TB].sort((a, b) => ps(a) - ps(b)).filter(id => N.L.players[id] && N.L.players[id].pos !== 'C' && !pids.includes(id)); cand.sort((a, b) => (N.L.players[b].fr ? 1 : 0) - (N.L.players[a].fr ? 1 : 0)); let m = 'no cand';
      for (const out of N.L.players[pid].fr ? cand : cand.filter(id => !N.L.players[id].fr)) { m = HN.ev('kmSwap')(N, out, pid); if (!m) { sw.push([N.L.players[out].n, N.L.players[pid].n]); break; } } if (m) sw.push([pid, m]); }
    await run(HN, 'advanceGames', { n: 30 });
    const st = pids.map(pid => { const p = N.L.players[pid], b = N.S.bs[pid]; return [p && p.n, p && p.team, b ? b[1] : 0, b ? b[3] : 0, b ? b[4] : 0]; });
    T('OB6-05', '山川穂高2017・マレーロ2017を入団させ（二軍に入る）、一軍と入れかえて30試合進める：自分の球団の選手として打席に立ち、記録がつく（エラーなし）', got.every(g => g[1] === 'OK') && st.every(s => s[1] === 'BW' && s[2] > 0) && !(HN.errors || []).length,
      { got, swaps: sw, statsPA_H_HR: st, games: N.S.done, errors: (HN.errors || []).slice(0, 3) }); }
  // ---- 06：OBを入団させないときは、試合の結果が追加前のエンジンとまったく同じ ----
  { const A = new DN({ seed: 23, quiet: true }), B = new DO({ seed: 23, quiet: true });
    await run(A, 'newSeason', { team: 'L' }); await run(B, 'newSeason', { team: 'L' }); await run(A, 'finishSeason'); await run(B, 'finishSeason');
    const ha = gameHash(A), hb = gameHash(B);
    T('OB6-06', 'OBを入団させないペナント（西武・1シーズン）：試合の結果・選手・乱数が追加前のエンジン（headless85）とまったく同じ', ha === hb, { new: ha, old: hb, games: A._N().S.done }); }
  T('OB6-ERR', 'エンジンのエラーがない', !(HN.errors || []).length, (HN.errors || []).slice(0, 5));
  console.log(`${R.filter(x => x.ok).length}/${R.length} PASS`); process.exit(0);
})().catch(e => { console.error(e); T('OB6-CRASH', '試験が最後まで動く', false, String(e && e.stack || e).slice(0, 800)); process.exit(1); });
