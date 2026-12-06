// 修正21：成績の良い選手は年齢だけでは引退しない（ヘッドレス＋本物のシーズンの終わり・オフ・年越し）
// node off_retperf.js <headlessDir（新）> <headlessDir（前：くらべる元）> <save.json（シーズン中）> <workDir> <out.json>
const fs = require('fs'), path = require('path'), cp = require('child_process');
const [hd, hdOld, save, wdir, outF] = process.argv.slice(2); fs.mkdirSync(wdir, { recursive: true });
const R = {}, rec = (id, ok, ev) => { R[id] = { status: ok ? 'PASS' : 'FAIL', evidence: ev }; fs.writeSync(1, `${id} ${R[id].status} ${JSON.stringify(ev).slice(0, 2500)}\n`); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
const mk = d => { const { DotHeadless } = require(path.resolve(d) + '/headless-api.js'); return new DotHeadless({ seed: 7, quiet: true }); };
const cli = (d, f, ...a) => { const r = cp.spawnSync(process.execPath, ['--max-old-space-size=7000', path.join(path.resolve(d), 'ai-manager.mjs'), ...a, '--save', f], { encoding: 'utf8', maxBuffer: 1 << 28 }); try { return JSON.parse(r.stdout); } catch (e) { return { ok: false, err: String(r.stderr).slice(-600) }; } };
const toOpening = (d, f) => { let ph = null; for (let i = 0; i < 25; i++) { const r = cli(d, f, 'offseason', 'advance', '--until', 'opening'); ph = r.phase || (r.status && r.status.phase) || ph; if (ph === 'regularSeason' || ph === 'preseason' || r.ok === false) return { ph, r: r.ok === false ? r : null }; } return { ph }; };
const fresh = d => { const H = mk(d); H.loadSave(save); return H; };
// 合成の成績：打者（打席・安打・本塁打・四球）／投手（アウト・自責点・勝・セーブ・登板）
const synB = (H, pa, h, hr, bb) => { const B = H.ev('B'), a = H.ev('newB')(); a[B.G] = 140; a[B.PA] = pa; a[B.AB] = pa - bb; a[B.H] = h; a[B.HR] = hr; a[B.BB] = bb; a[B.R] = Math.round(pa * 0.12); a[B.RBI] = hr * 3; return a; };
const synP = (H, out, er, w, sv, g) => { const P = H.ev('Pp'), a = H.ev('newP')(); a[P.G] = g; a[P.OUT] = out; a[P.ER] = er; a[P.R] = er; a[P.W] = w; a[P.SV] = sv; a[P.H] = Math.round(out * 0.3); a[P.BB] = Math.round(out * 0.1); a[P.K] = Math.round(out * 0.25); a[P.BF] = out + a[P.H] + a[P.BB]; a[P.HR] = Math.round(out * 0.03); return a; };
(async () => {
  // ---- 1. 判定の単体：特に好成績／好成績／ふつう以下の成績と年齢ごとの結果（50人ずつ） ----
  { const H = fresh(hd), N = H._N(), S = N.S, rd = H.ev('retireDecide'), lv = H.ev('rpPerf');
    const fakeS = { y: S.y, done: S.N, N: S.N, bs: {}, ps: {}, post: 0 };
    const base = Object.values(N.L.players).find(p => p && p.team && p.pos !== 'P' && H.ev('gtOf')(p) !== '晩年型');
    const kinds = { elite: synB(H, 560, 160, 32, 70), good: synB(H, 420, 112, 13, 44), poor: synB(H, 380, 82, 4, 20) };
    const res = {};
    for (const [k, a] of Object.entries(kinds)) for (const age of [38, 41, 42, 45, 48]) {
      let n = 0, ret = 0, lvs = new Set();
      for (let i = 0; i < 50; i++) { const p = { ...base, id: `RPX${k}${age}_${i}`, cy: [] }; fakeS.bs = { [p.id]: a }; lvs.add(lv(fakeS, p)); n++; if (rd(p, age, 50, fakeS)) ret++; }
      res[`${k}@${age}`] = { lv: [...lvs].join(','), retire: `${ret}/${n}` };
    }
    // 投手
    const pb = Object.values(N.L.players).find(p => p && p.team && p.pos === 'P' && H.ev('gtOf')(p) !== '晩年型');
    const pk = { eliteSP: synP(H, 520, 40, 14, 0, 26), goodRP: synP(H, 180, 14, 3, 25, 55), poorP: synP(H, 300, 60, 5, 0, 30) };
    for (const [k, a] of Object.entries(pk)) { let ret = 0, lvs = new Set(); for (let i = 0; i < 50; i++) { const p = { ...pb, id: `RPP${k}_${i}`, cy: [] }; fakeS.ps = { [p.id]: a }; lvs.add(lv(fakeS, p)); if (rd(p, 42, 50, fakeS)) ret++; } res[`${k}@42`] = { lv: [...lvs].join(','), retire: `${ret}/50` }; }
    const r = k => +res[k].retire.split('/')[0];
    const ok = res['elite@38'].lv === '2' && res['good@38'].lv === '1' && res['poor@38'].lv === '0'
      && r('elite@42') === 0 && r('elite@48') === 50 && r('elite@45') > 0 && r('elite@45') < 25
      && r('good@38') === 0 && r('good@41') <= 12 && r('good@42') > 10 && r('good@42') < 40
      && r('poor@42') === 50 && r('poor@48') === 50
      && res['eliteSP@42'].lv === '2' && r('eliteSP@42') === 0 && res['goodRP@42'].lv !== '0' && res['poorP@42'].lv === '0' && r('poorP@42') === 50;
    rec('RP-UNIT', ok, { note: '合成の成績で判定（能力値50・晩年型でない・元の判定では41歳以上は必ず引退）。特に好成績は44歳まで引退しない、好成績は41歳まで1割、ふつう以下はこれまでどおり', res });
  }
  // ---- 2〜4. 本物のシーズン：好成績の打者・投手と、成績のよくない選手の年齢を40歳にして、シーズンの終わり→オフ→年越し ----
  const pickF = path.join(wdir, 'pick.json');
  // 選ぶのは新しいエンジンで（今季ここまでの成績で、好成績の上位と、出場が多いのに成績のよくない選手）
  let G = [], P = [];
  { const H = fresh(hd), N = H._N(), S = N.S, lv = H.ev('rpPerf'), ovr = H.ev('ovrOf'), gt = H.ev('gtOf');
    const xs = Object.values(N.L.players).filter(p => p && p.team && !p.fr && p.id !== 'ME' && gt(p) !== '晩年型' && ovr(p) < 66 && (N.L.teams[p.team].bat.includes(p.id) || N.L.teams[p.team].pit.includes(p.id)));
    const war = p => { const a = p.pos === 'P' ? S.ps[p.id] : S.bs[p.id]; return a ? H.ev('warOf')(a, p.pos === 'P', p.pos, H.ev('lgOf')(S)) : -9; };
    G = xs.filter(p => lv(S, p) === 2).sort((a, b) => war(b) - war(a)).slice(0, 12).map(p => p.id);
    P = xs.filter(p => lv(S, p) === 0 && (p.pos === 'P' ? (S.ps[p.id] || [])[H.ev('Pp').OUT] >= 60 : (S.bs[p.id] || [])[H.ev('B').PA] >= 80)).sort((a, b) => war(a) - war(b)).slice(0, 10).map(p => p.id);
    fs.writeFileSync(pickF, JSON.stringify({ G, P }));
  }
  const run = async (d, tag) => {
    const f = path.join(wdir, `${tag}.json`);
    const H = fresh(d), N = H._N();
    const NEWS = []; H.ev('(a) => { const o = newsPush; newsPush = function (S, t, me) { if (/【現役続行】|【引退表明】/.test(String(t))) a.push(String(t)); return o.apply(this, arguments); }; }')(NEWS); // ニュースは60件で古いものから消えるので、出たときに記録する
    for (const id of G.concat(P)) N.L.players[id].age = 40; // 来季41歳：元の判定では（能力値66未満・晩年型でなければ）必ず引退
    const r = await H.run({ command: 'finishSeason' });
    const S = N.S; let lv = null; try { lv = H.ev('rpPerf'); } catch (e) { } // 修正前のエンジンには rpPerf がない
    const sep = G.concat(P).map(id => { const p = N.L.players[id]; return { id, n: p && p.n, pos: p && p.pos, ovr: p && H.ev('ovrOf')(p), lv: p ? (typeof lv === 'function' ? lv(S, p) : null) : null, retAnn: p && p.retAnn, retStay: p && p.retStay }; });
    const news = NEWS.slice();
    H.exportSave(f); fs.rmSync(f + '.manifest.json', { force: true });
    const op = toOpening(d, f);
    const H2 = mk(d); H2.loadSave(f); const N2 = H2._N();
    const after = id => { const p = N2.L.players[id]; return p ? { stay: 1, team: p.team, age: p.age, hx: (p.hx || []).map(h => (Array.isArray(h) ? h.join(' ') : JSON.stringify(h))).filter(h => /現役を続ける/.test(h)) } : { stay: 0 }; };
    const out = { y: N2.S && N2.S.y, phase: op.ph, err: op.r, finish: r.ok !== false, sep, G: G.map(id => ({ id, ...after(id) })), P: P.map(id => ({ id, ...after(id) })), news };
    fs.writeFileSync(path.join(wdir, `${tag}.res.json`), JSON.stringify(out, null, 1));
    return out;
  };
  const A = await run(hd, 'new'), Bo = await run(hdOld, 'old');
  const gStayA = A.G.filter(x => x.stay).length, pStayA = A.P.filter(x => x.stay).length, gStayB = Bo.G.filter(x => x.stay).length, pStayB = Bo.P.filter(x => x.stay).length;
  const gSep = A.sep.filter(x => G.includes(x.id)), lvEnd = gSep.filter(x => x.lv >= 1).length;
  const lvOf = id => (A.sep.find(x => x.id === id) || {}).lv, hasHx = x => x.hx && x.hx.some(h => /現役を続ける/.test(h));
  const all = A.G.concat(A.P), goodGone = all.filter(x => lvOf(x.id) >= 1 && !x.stay), badStay = all.filter(x => x.stay && !hasHx(x));
  rec('RP-SEASON', A.finish && A.y === 2005 && gStayA >= Math.ceil(G.length / 2) && goodGone.length <= 1 && badStay.length === 0, { note: `今季ここまで特に好成績の ${G.length}人と、成績のよくない ${P.length}人を40歳に（来季41歳＝元の判定では必ず引退）。新：好成績の組 ${gStayA}/${G.length} 人が現役続行、成績のよくない組 ${pStayA}/${P.length} 人が続行（シーズンの終わりに好成績へ上がった人だけ）。シーズンの終わりに好成績なのに引退した人 ${goodGone.length}（41歳は1割で引退する決まり）・好成績の理由なしに残った人 ${badStay.length}`, year: A.y, phase: A.phase, G: A.G.map(x => `${x.id}:${x.stay ? '続行' : '引退'}(lv${lvOf(x.id)})`).join(' '), P: A.P.map(x => `${x.id}:${x.stay ? '続行' : '引退'}(lv${lvOf(x.id)})`).join(' '), sep: A.sep.map(x => `${x.n}(lv${x.lv},ovr${x.ovr},stay${x.retStay},ann${x.retAnn})`).join(' ') });
  rec('RP-OLD', Bo.finish && gStayB <= 1 && pStayB === 0, { note: `同じセーブ・同じ操作で修正前（${path.basename(hdOld)}）：好成績の選手も ${G.length - gStayB}/${G.length} 人が年齢だけで引退していた（不具合の再現）`, G: Bo.G.map(x => `${x.id}:${x.stay ? '続行' : '引退'}`).join(' ') });
  const nk = A.news.filter(t => /【現役続行】/.test(t)), hx = A.G.filter(x => x.stay && x.hx.some(h => /現役を続ける/.test(h))).length;
  rec('RP-NEWS', nk.length >= 1 && hx >= 1, { note: '好成績で現役続行を決めた選手は、ニュース【現役続行】と選手の経歴に残る', news: nk.slice(0, 6), withHist: hx });
  // ---- 5. 二軍の選手（38歳になる）：一軍で好成績なら残る・そうでなければこれまでどおり引退 ----
  { const H = fresh(hd), N = H._N(); await H.run({ command: 'finishSeason' }); const S = N.S, my = N.mgr.team, T = N.L.teams[my];
    const fb = T.fb.slice(0, 2).map(id => N.L.players[id]); fb.forEach(p => { p.age = 37; p.conStay = null; p.retAnn = null; p.conLeave = null; });
    S.bs[fb[0].id] = synB(H, 520, 150, 26, 60); delete S.bs[fb[1].id];
    const out = { notes: [], toasts: [], games: [], farm: [] }; H.ev('kmAfterRoll')(H.G, N, out, S.y + 1);
    const a = !!N.L.players[fb[0].id] && T.fb.includes(fb[0].id), b = !!N.L.players[fb[1].id];
    rec('RP-FARM', a && !b, { note: '二軍の名簿の選手を37歳→38歳に。一軍で好成績（打率.288・26本）の選手は残り、一軍の成績がない選手はこれまでどおり引退', keep: a, poorGone: !b });
  }
  // ---- 6. 戦力外通告のときの本人の意向：好成績なら「現役続行」 ----
  { const H = fresh(hd), N = H._N(); await H.run({ command: 'finishSeason' }); const S = N.S, t = N.L.teams[N.mgr.team], ids = t.bat.slice(0, 2), ps = ids.map(id => N.L.players[id]);
    ps.forEach(p => { p.age = 38; }); S.bs[ids[0]] = synB(H, 520, 150, 26, 60); S.bs[ids[1]] = synB(H, 300, 60, 2, 15); S.curMd = 1;
    const notify = H.ev('offRelNotify'), a = notify(N, N.mgr.team, ids[0], ['試験'], '監督'), b = notify(N, N.mgr.team, ids[1], ['試験'], '監督');
    rec('RP-REL', a.ok && b.ok && a.intent === '現役続行' && b.intent === '引退', { note: '38歳の選手に戦力外通告。好成績の選手は本人の意向が「現役続行」、成績のよくない選手はこれまでどおり「引退」', good: a, poor: b });
  }
  process.exit(0);
})().catch(e => { fs.writeSync(1, 'ERROR ' + (e && e.stack || e) + '\n'); process.exit(1); });
