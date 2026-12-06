// O56m：レジェンドOBに78シーズンを追加（ヘッドレス。新しいエンジンと、追加前のエンジンをくらべる）
// node ob8_hl.js <newHeadlessDir> <prevHeadlessDir> <ob8.json> <want8.json> <out.json>
//  ob8.json：追加したデータ（作った側）。want8.json：照らし合わせる元の記録（日本＝2689web の選手ごとの年度別のページ、メジャー＝Baseball-Reference の年度別の行）
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const [hdN, hdO, jsF, wantF, outF] = process.argv.slice(2);
const { DotHeadless: DN } = require(path.resolve(hdN) + '/headless-api.js');
const { DotHeadless: DO } = require(path.resolve(hdO) + '/headless-api.js');
const J = JSON.parse(fs.readFileSync(jsF, 'utf8')), W = JSON.parse(fs.readFileSync(wantF, 'utf8'));
const R = []; const T = (id, name, ok, detail) => { R.push({ id, name, ok: !!ok, detail }); fs.writeSync(1, (ok ? 'PASS ' : 'FAIL ') + id + ' ' + name + ' ' + JSON.stringify(detail).slice(0, 1500) + '\n'); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
const sha = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 16), num = v => Number.isFinite(+v) ? +v : 0;
const AB = ['con', 'pow', 'eye', 'spd', 'fld', 'arm', 'vel', 'ctl', 'sta', 'brk'];
function gameHash(H) { const N = H._N(), S = N.S, pl = {}; for (const [id, p] of Object.entries(N.L.players)) pl[id] = [p.team, num(p.inj), p.n, ...AB.map(k => p[k])]; return sha(JSON.stringify({ st: S.st, bs: S.bs, ps: S.ps, done: S.done, pl, rng: H._rngState(), day: H.G.state.day })); }
const run = async (H, command, args) => { const r = await H.run({ command, args: args || {} }); if (r.ok === false) throw new Error(command + ' ' + JSON.stringify(r.error)); return r; };
const IDS = J.data.map(v => v.id), NEWBIO = Object.keys(J.bio);
const EXBIO = ['金本知憲', '松井秀喜', '二岡智宏', '清原和博', '江藤智', '栗原健太', '和田一浩', '福留孝介', '平田良介', 'ブラゼル', 'ブライアント', 'ディアス'];
// その年の球団名（この試験の中で、データとは別に書いた表）
function teamName(tid, y) {
  const t = { G: ['読売ジャイアンツ', '巨人'], T: ['阪神タイガース', '阪神'], D: ['中日ドラゴンズ', '中日'], C: ['広島東洋カープ', '広島'] }[tid]; if (t) return t;
  if (tid === 'S') return [y <= 2005 ? 'ヤクルトスワローズ' : '東京ヤクルトスワローズ', 'ヤクルト'];
  if (tid === 'YB') return y <= 1992 ? ['横浜大洋ホエールズ', '大洋'] : y <= 2011 ? ['横浜ベイスターズ', '横浜'] : ['横浜DeNAベイスターズ', 'DeNA'];
  if (tid === 'H') return y <= 1988 ? ['南海ホークス', '南海'] : y <= 2004 ? ['福岡ダイエーホークス', 'ダイエー'] : ['福岡ソフトバンクホークス', 'ソフトバンク'];
  if (tid === 'F') return [y <= 2003 ? '日本ハムファイターズ' : '北海道日本ハムファイターズ', '日本ハム'];
  if (tid === 'M') return [y <= 1991 ? 'ロッテオリオンズ' : '千葉ロッテマリーンズ', 'ロッテ'];
  if (tid === 'L') return [y <= 2007 ? '西武ライオンズ' : '埼玉西武ライオンズ', '西武'];
  if (tid === 'BW') return [y <= 2004 ? 'オリックス・ブルーウェーブ' : 'オリックス・バファローズ', 'オリックス'];
  if (tid === 'Bu') return y <= 1998 ? ['近鉄バファローズ', '近鉄'] : y <= 2004 ? ['大阪近鉄バファローズ', '近鉄'] : ['東北楽天ゴールデンイーグルス', '楽天'];
  return null;
}
(async () => {
  const HN = new DN({ seed: 11, quiet: true }), HO = new DO({ seed: 11, quiet: true });
  await run(HN, 'newSeason', { team: 'BW' }); await run(HO, 'newSeason', { team: 'BW' });
  const OD = HN.ev('OB_DATA'), OB = HN.ev('OB_BIO'), ODo = HO.ev('OB_DATA'), OBo = HO.ev('OB_BIO');
  const V = id => OD.find(v => v.id === id);
  // ---- 01：78シーズンが入る・元の記録と同じ・前からあるOBと経歴は変えていない ----
  { const miss = IDS.filter(id => !V(id)), dupId = OD.length - new Set(OD.map(v => v.id)).size;
    const want = IDS.filter(V).map(id => { const v = V(id), w = W[id], a = String(v.s).split('.').map(Number);
      const ok = v.k === w.k && v.y === w.y && (v.pos === 'P' ? (a[0] === w.G && a[4] === w.SV && a[7] === w.SO) : (a[0] === w.G && a[4] === w.HR && a[3] === w.H)); return [id, ok, w.team, a[0], v.pos === 'P' ? a[4] : a[4]]; });
    const bioOk = IDS.filter(V).every(id => { const B = OB[V(id).k]; return B && B.career && (Array.isArray(B.b) || Array.isArray(B.mp)); });
    const newBio = NEWBIO.map(k => [k, !OBo[k] && !!OB[k] && JSON.stringify(OB[k]) === JSON.stringify(J.bio[k])]);
    // 前からある経歴は、打ちまちがい2か所（松井1995・ブライアント1993の三振）のほかは1つも変えていない
    const FIX = [['松井秀喜', 1995, 'G', 93], ['ブライアント', 1993, 'Bu', 204]], fixed = FIX.map(([k, y, t, so]) => { const r = (OB[k].b || []).find(x => x[0] === y && x[1] === t), r0 = (OBo[k].b || []).find(x => x[0] === y && x[1] === t); return [k, y, r0 && r0[12], r && r[12], !!r && r[12] === so && r0[12] === 0]; });
    const unfix = k => { const c = JSON.parse(JSON.stringify(OB[k])); for (const [k2, y, t] of FIX) if (k2 === k) { const r = c.b.find(x => x[0] === y && x[1] === t); if (r) r[12] = 0; } return c; };
    const exSame = EXBIO.map(k => [k, !!OBo[k] && JSON.stringify(unfix(k)) === JSON.stringify(OBo[k])]);
    const oldSame = ODo.every(o => JSON.stringify(V(o.id) || null) === JSON.stringify(o));
    T('OB8-01', 'レジェンドOBに78シーズン（日本69・メジャー9）が入る。名前・年・試合数・本塁打・安打（投手は試合・セーブ・奪三振）が元の記録（日本＝2689web の選手ごとの年度別、メジャー＝Baseball-Reference）と同じ。新しい経歴24人分が入る。前からあるOBは1つも変えていない。前から経歴のある12人（金本・松井・二岡・清原・江藤・栗原・和田・福留・平田・ブラゼル・ブライアント・ディアス）の経歴は、打ちまちがい2か所（松井1995年の三振0→93、ブライアント1993年の三振0→204）のほかは変えていない',
      !miss.length && OD.length === ODo.length + 78 && !dupId && want.every(x => x[1]) && bioOk && newBio.every(x => x[1]) && exSame.every(x => x[1]) && fixed.every(x => x[4]) && oldSame,
      { before: ODo.length, after: OD.length, miss, dupId, wrong: want.filter(x => !x[1]), bioOk, newBio: newBio.filter(x => !x[1]), existingBioChanged: exSame.filter(x => !x[1]), fixedTypos: fixed, oldEntriesUnchanged: oldSame, persons: HN.ev('obPersons')().L.length - HO.ev('obPersons')().L.length }); }
  // ---- 02：数字の中身がそろっている ----
  { const bad = [], r3 = x => Math.round(x * 1000) / 1000, r2 = x => Math.round(x * 100) / 100;
    for (const id of IDS) { const v = V(id); if (!v) continue; const a = String(v.s).split('.').map(Number), B = OB[v.k];
      if (v.pos === 'P') { const [G, GS, Wn, L, SV, HD, OUT, SO, BB, ER, H, HR, HBP, BF] = a, ip = OUT / 3;
        if (r2(ER * 27 / OUT) !== v.r.era || r2((H + BB) / ip) !== v.r.whip || r2(SO * 9 / ip) !== v.r.k9 || v.r.sv !== SV || v.r.so !== SO || v.r.g !== G) bad.push([id, 'rate', v.r]);
        if (Math.abs(100 * v.lg.era / (ER * 27 / OUT) - v.erap) > 0.5) bad.push([id, 'erap', v.erap]);
        if (v.qual !== (ip >= v.Q)) bad.push([id, 'qual']);
        if (!(v.v.length === 3 && v.v.every(x => x >= 5 && x <= 99) && v.vel >= 120 && v.vel <= 165)) bad.push([id, 'v', v.v, v.vel]);
        const m = (B.mp || []).find(r => r[0] === v.y); if (!m || m[2] !== G || m[3] !== GS || m[4] !== Wn || m[5] !== L || m[6] !== SV || m[8] !== OUT || m[9] !== H || m[10] !== HR || m[11] !== BB || m[12] !== SO || m[14] !== ER || m[17] !== BF) bad.push([id, 'mp row', m, a]);
        continue; }
      const [G, PA, ABt, H, HR, RBI, SB, BB, K, D2, D3, CS, SH, SF, HBP, DP, Rn] = a;
      const avg = H / ABt, obp = (H + BB + HBP) / (ABt + BB + HBP + SF), slg = (H + D2 + 2 * D3 + 3 * HR) / ABt;
      if (r3(avg) !== v.r.avg || r3(obp) !== v.r.obp || r3(slg) !== v.r.slg || v.r.hr !== HR || v.r.h !== H) bad.push([id, 'rate', v.r, r3(avg), r3(obp), r3(slg)]);
      if (v.qual !== (PA >= v.Q)) bad.push([id, 'qual']);
      // OPS+ はリーグの基準を丸める前の値で計算している（これまでのOBと同じ）。保存してある lg は3けたに丸めた値なので、そこから計算しなおすと1ずれることがある
      if (Math.abs(100 * (obp / v.lg.obp + slg / v.lg.slg - 1) - v.opsp) > 1) bad.push([id, 'opsp', v.opsp]);
      if (!(v.v.length === 6 && v.v.every(x => x >= 5 && x <= 99))) bad.push([id, 'v', v.v]);
      // 経歴の年度別の行：日本は b（球団も同じ）、松井のメジャーは mb、メジャーだけの打者（ウィリンガム）は b（球団は Baseball-Reference の略号）
      const row = v.cat === 'mlb' ? (B.mb || B.b || []).find(r => r[0] === v.y) : (B.b || []).find(r => r[0] === v.y && r[1] === v.tid);
      if (!row || row[2] !== G || row[3] !== PA || row[4] !== ABt || row[5] !== H || row[6] !== D2 || row[7] !== D3 || row[8] !== HR || row[9] !== RBI || row[10] !== Rn || row[11] !== BB || row[12] !== K) bad.push([id, 'bio row', row, a]); }
    T('OB8-02', '数字の中身：打率・出塁率・長打率（投手は防御率・WHIP・奪三振率）が成績から計算した値と同じ。OPS+・防御率+も同じ（保存してあるリーグの基準は丸めてあるので、OPS+は1までのずれを許す）。規定の判定が正しい。能力は5〜99、球速は120〜165。経歴の年度別のそのシーズンの行が成績と同じ', !bad.length,
      { bad, sample: IDS.slice(0, 6).concat(IDS.slice(-9)).map(id => { const v = V(id); return v && [id, v.v, v.pos === 'P' ? v.r.era : v.r.ops, v.pos === 'P' ? v.erap : v.opsp, v.qual]; }) }); }
  // ---- 03：球団名がその年の名前（前からあるOBの同じ球団・同じ年とも同じ） ----
  { const bad = [], seen = [];
    for (const id of IDS) { const v = V(id); if (!v || v.cat === 'mlb') continue; const w = teamName(v.tid, v.y); if (!w || v.tn !== w[0] || v.ts !== w[1]) bad.push([id, v.tn, v.ts, w]);
      const ex = ODo.filter(o => o.tid === v.tid && o.y === v.y && o.cat !== 'mlb'); for (const o of ex) if (o.tn !== v.tn) bad.push([id, 'vs existing', o.id, o.tn, v.tn]); if (ex.length) seen.push([id, ex.length]); }
    const mt = {}; for (const o of ODo) if (String(o.tid).startsWith('MLB')) mt[o.tid] = [o.tn, o.ts];
    const MLBT = HN.ev('MLB_TEAMS'), mbad = IDS.map(V).filter(v => v && v.cat === 'mlb').filter(v => { const i = +String(v.tid).split('_')[1]; return (mt[v.tid] && (mt[v.tid][0] !== v.tn || mt[v.tid][1] !== v.ts)) || MLBT[i] !== v.ts; }).map(v => [v.id, v.tid, v.tn, v.ts]);
    const ex = ['ponce1987', 'clark1998', 'bryant1989', 'diazm1989', 'howell1992', 'wilsonn2000', 'seguignol2004', 'seguignol2002', 'zuleta2005', 'pena2015', 'woods2003', 'larocca2006'].map(id => [id, V(id) && V(id).tn]);
    T('OB8-03', '球団名がその年の名前（1987年の大洋＝横浜大洋ホエールズ、1998年の近鉄＝近鉄バファローズ、1989年のロッテ＝ロッテオリオンズ、2000年の日本ハム＝日本ハムファイターズ、2004年＝北海道日本ハムファイターズ、2005年のホークス＝福岡ソフトバンクホークス、2006年のヤクルト＝東京ヤクルトスワローズ など）。前からあるOBの同じ球団・同じ年の名前とも同じ。メジャーの球団はゲームの球団の表と同じ',
      !bad.length && !mbad.length, { bad, mlbBad: mbad, examples: ex, comparedWithExisting: seen.length }); }
  // ---- 04：見本の選手（カード）を作れる・能力が査定のとおり・コストがつく ----
  { const N = HN._N(), out = [], bad = [];
    for (const id of IDS) { const v = V(id); try { const p = HN.ev('obPrev')(N, v), ck = HN.ev('obCheck')(N, v);
        const ab = v.pos === 'P' ? ['ctl', 'sta', 'brk'].map(k => p[k]) : ['con', 'pow', 'eye', 'spd', 'fld', 'arm'].map(k => p[k]);
        out.push([id, p.n, p.pos, ab, v.pos === 'P' ? p.vel : '', ck.cost && ck.cost.c, (p.tr || []).join('/')]);
        if (JSON.stringify(ab) !== JSON.stringify(v.v) || (v.pos === 'P' && p.vel !== v.vel) || !(ck.cost && ck.cost.c > 0) || JSON.stringify(p.tr) !== JSON.stringify(v.tr) || !v.trMap || JSON.stringify(HN.ev('OB_TRMAP')[id]) !== JSON.stringify(v.tr)) bad.push([id, ab, v.v, p.vel, v.vel, p.tr, v.tr]);
      } catch (e) { bad.push([id, String(e).slice(0, 200)]); } }
    T('OB8-04', '78シーズンとも見本の選手を作れる（能力・球速が査定の値のまま）。特殊能力は割り当ての表（OB_TRMAP）のとおり。コストが付く', !bad.length, { bad, out: out.filter((x, i) => i % 6 === 0 || x[2] === 'P') }); }
  // ---- 05：一覧と検索に出る（同じ人は1人にまとまり、前からのシーズンと合わせて選べる） ----
  { const N = HN._N(), G = HN.ev('obGroups')(N, {}).L, Go = HO.ev('obGroups')(HO._N(), {}).L;
    const ks = [...new Set(J.data.map(v => v.k))];
    const got = ks.map(k => { const gs = G.filter(o => o.k === k), ys = gs.flatMap(o => o.all.map(v => v.id)).sort(), old = Go.filter(o => o.k === k).flatMap(o => o.all.map(v => v.id));
      const wantIds = [...new Set([...old, ...J.data.filter(v => v.k === k).map(v => v.id)])].sort(); return [k, gs.length, ys.join() === wantIds.join(), ys.length, old.length]; });
    const ok = got.every(x => x[1] === 1 && x[2]);
    const hits = ['クロマティ', 'ペタジーニ', 'ラロッカ', 'ワグナー', 'ホフマン', 'キンブレル', 'ウィリンガム', 'レアード', '金本', '松井'].map(q => [q, OD.filter(v => HN.ev('cbNk')(v.n).includes(q) || HN.ev('cbNk')(v.k).includes(q)).length]);
    T('OB8-05', 'OBの一覧（人ごと）に36人が出る。前からシーズンのある人（金本・松井・二岡など）は前からのシーズンと1人にまとまり、新しい年も選べる（松井はメジャーの2005・2006・2008年も）。名前で探せる', ok && got.length === 36 && hits.every(h => h[1]), { persons: got.length, bad: got.filter(x => !(x[1] === 1 && x[2])), sample: got.filter(x => x[4]).slice(0, 14), hits }); }
  // ---- 06：二岡2008の文章に、不倫スキャンダルのことが書いてある（ご依頼） ----
  { const v = V('nioka2008'); const st = String(v && v.story);
    T('OB8-06', '二岡智宏2008年の文章に、不倫スキャンダル（7月・山本モナ・『女性セブン』・復帰の延期・丸刈りの謝罪）のことが書いてある', /不倫/.test(st) && /山本モナ/.test(st) && /女性セブン/.test(st) && /丸刈り/.test(st) && (v.tags || []).some(t => /不倫/.test(t)), { story: st, tags: v && v.tags }); }
  // ---- 07：入団させてシーズンを進めると、試合に出て記録がつく（打者・メジャーの打者・メジャーの抑え投手） ----
  //  OBの入団は1シーズンの人数に上限がある（ゲームの決まり：「今季の入団枠なし」）。打者2人はこのゲーム、キンブレルは別のゲーム（種12）で入団させる
  { const got = [], sw = [], st = [];
    const signPlay = async (H, ids) => { const N = H._N(); N.mgr.money = 5e10; const K = N.mgr;
      for (const id of ids) { const why = H.ev('obSign')(N, H.ev('OB_DATA').find(v => v.id === id)); got.push([id, why || 'OK']); }
      const pids = H.ev('obSt')(N).got.map(g => g.pid);
      // 入団したOBは二軍に入る（ゲームのもともとの決まり）。一軍の選手と入れかえる（ゲームの「一軍と二軍の入れかえ」と同じ関数 kmSwap）。投手は監督の抑えに指名する（K.cl）
      for (const pid of pids) { const p = N.L.players[pid], TT = H.ev('kmT')(N), isP = p.pos === 'P', up = isP ? TT.pit : TT.bat; const ps = id => num(((N.S && N.S.bs) ? N.S.bs[id] || [] : [])[1]);
        let cand = up.filter(id => N.L.players[id] && !pids.includes(id) && (isP ? !(K.rot || []).includes(id) : N.L.players[id].pos !== 'C')); if (!isP) cand.sort((a, b) => ps(a) - ps(b)); cand.sort((a, b) => (N.L.players[b].fr ? 1 : 0) - (N.L.players[a].fr ? 1 : 0)); let m = 'no cand';
        for (const out of p.fr ? cand : cand.filter(id => !N.L.players[id].fr)) { m = H.ev('kmSwap')(N, out, pid); if (!m) { sw.push([N.L.players[out].n, p.n]); break; } } if (m) sw.push([pid, m]);
        if (isP && !m) K.cl = pid; }
      await run(H, 'advanceGames', { n: 30 });
      for (const pid of pids) { const p = N.L.players[pid]; if (p.pos === 'P') { const q = N.S.ps[pid]; st.push([p.n, p.team, 'P', q ? q[0] : 0, q ? q[4] : 0, K.cl === pid]); } else { const b = N.S.bs[pid]; st.push([p.n, p.team, p.pos, b ? b[1] : 0, b ? b[3] : 0, b ? b[4] : 0]); } }
      return N.S.done; };
    const g1 = await signPlay(HN, ['matsuih1997', 'mlb_willingham2012']);
    const H2 = new DN({ seed: 12, quiet: true }); await run(H2, 'newSeason', { team: 'BW' }); const g2 = await signPlay(H2, ['mlb_kimbrel2012']);
    T('OB8-07', '松井秀喜1997・ウィリンガム2012（メジャー）を入団させ、別のゲームでキンブレル2012（メジャーの抑え）を入団させる（OBの入団は1シーズンの人数に上限があるため）。二軍に入るので一軍と入れかえ、キンブレルを抑えにして30試合進める：3人とも自分の球団の選手として試合に出て記録がつく（エラーなし）',
      got.every(g => g[1] === 'OK') && st.length === 3 && st.every(s => s[1] === 'BW' && s[3] > 0) && !(HN.errors || []).length && !(H2.errors || []).length, { got, swaps: sw, stats_PA_H_HR_or_G_SV: st, games: [g1, g2], errors: [...(HN.errors || []), ...(H2.errors || [])].slice(0, 3) }); }
  // ---- 08：OBを入団させないときは、試合の結果が追加前のエンジンとまったく同じ ----
  { const A = new DN({ seed: 23, quiet: true }), B = new DO({ seed: 23, quiet: true });
    await run(A, 'newSeason', { team: 'L' }); await run(B, 'newSeason', { team: 'L' }); await run(A, 'finishSeason'); await run(B, 'finishSeason');
    const ha = gameHash(A), hb = gameHash(B);
    T('OB8-08', 'OBを入団させないペナント（西武・1シーズン）：試合の結果・選手・乱数が追加前のエンジン（headless97）とまったく同じ', ha === hb, { new: ha, old: hb, games: A._N().S.done }); }
  T('OB8-ERR', 'エンジンのエラーがない', !(HN.errors || []).length, (HN.errors || []).slice(0, 5));
  console.log(`${R.filter(x => x.ok).length}/${R.length} PASS`); process.exit(0);
})().catch(e => { console.error(e); T('OB8-CRASH', '試験が最後まで動く', false, String(e && e.stack || e).slice(0, 800)); process.exit(1); });
