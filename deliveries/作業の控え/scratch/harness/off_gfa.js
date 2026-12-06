// 修正23：巨人からFAで他球団へ移籍するのを禁止・CPUの巨人の補強資金（ヘッドレス＝ゲームと同じエンジン）
// node off_gfa.js <headlessDir（新）> <headlessDir（前）> <save.json（2004年のシーズン中・監督は巨人以外）> <workDir> <out.json>
const fs = require('fs'), path = require('path'), cp = require('child_process');
const [hd, hdOld, save, wdir, outF] = process.argv.slice(2); const ONLY = process.env.ONLY || ''; fs.mkdirSync(wdir, { recursive: true });
const R = {}, rec = (id, ok, ev) => { R[id] = { status: ok === null ? 'INFO' : ok ? 'PASS' : 'FAIL', evidence: ev }; fs.writeSync(1, `${id} ${R[id].status} ${JSON.stringify(ev).slice(0, 2500)}\n`); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
const mk = d => { const { DotHeadless } = require(path.resolve(d) + '/headless-api.js'); return new DotHeadless({ seed: 7, quiet: true }); };
const fresh = d => { const H = mk(d); H.loadSave(save); return H; };
const cli = (d, f, ...a) => { const r = cp.spawnSync(process.execPath, ['--max-old-space-size=7000', path.join(path.resolve(d), 'ai-manager.mjs'), ...a, '--save', f], { encoding: 'utf8', maxBuffer: 1 << 28 }); try { return JSON.parse(r.stdout); } catch (e) { return { ok: false, err: String(r.stderr).slice(-600) }; } };
const toOpening = (d, f) => { let ph = null; for (let i = 0; i < 25; i++) { const r = cli(d, f, 'offseason', 'advance', '--until', 'opening'); ph = r.phase || (r.status && r.status.phase) || ph; if (ph === 'regularSeason' || ph === 'preseason' || r.ok === false) return { ph, r: r.ok === false ? r : null }; } return { ph }; };
const G = 'G';
// オフを1日ずつ：FAの状態が want になるまで
const dayUntil = (H, cond, max = 400) => { let n = 0; while (n < max && !cond()) { H._day(); n++; } return n; };
const faY = H => { const N = H._N(); return H.ev('offFaY')(N, N.S.y); };
const fmtM = v => v == null ? null : Math.round(v / 1e6) / 100 + '億';

(async () => {
  // ---- 1. 新しいFA：巨人の資格者の残留条件を1万円にする（出ていきたくなる）→ 修正前は宣言・移籍、修正後は宣言しない ----
  const faRun = async (d, low) => {
    const H = fresh(d), N = H._N(); await H.run({ command: 'finishSeason' });
    dayUntil(H, () => faY(H).st === '資格確定'); const F = faY(H), y = N.S.y;
    const gElig = Object.entries(F.elig).filter(([, e]) => e.team === G).map(([id]) => id);
    if (low) for (const id of gElig) F.stay[id] = { sal: 1e4, yrs: 1, d: H.ev('tmNowDay')(N), by: 'CPU（試験：1万円）' };
    const g0 = Object.fromEntries(gElig.map(id => [id, N.L.players[id].team]));
    dayUntil(H, () => faY(H).st === '決着' || num(N.S.curMd) >= 119, 400);
    const F2 = faY(H), decl = gElig.filter(id => F2.decl[id]), left = gElig.filter(id => N.L.players[id] && N.L.players[id].team !== G);
    const res = Object.fromEntries(gElig.map(id => [N.L.players[id].n, (F2.res[id] || {}).how || null]));
    // 他球団からの提示（巨人の選手へ）・FAの記録で巨人から他球団
    const offersToG = gElig.filter(id => Object.keys(F2.offers[id] || {}).some(t => t !== G)).length, histOut = gElig.filter(id => ((H.ev('offFaStore')(N).faHist || {})[id] || []).some(h => h.k === '行使' && h.from === G && h.to !== G)).length;
    // 巨人がFAで取った他球団の選手
    const inG = Object.entries(F2.res).filter(([id, r]) => r.how === '移籍' && r.to === G).map(([id]) => N.L.players[id] ? N.L.players[id].n : id);
    return { H, N, y, st: F2.st, gElig: gElig.map(id => N.L.players[id].n), decl: decl.map(id => N.L.players[id].n), left: left.map(id => `${N.L.players[id].n}→${N.L.players[id].team}`), res, offersToG, histOut, inG, nDecl: Object.keys(F2.decl).length };
  };
  const num = v => Number(v) || 0;
  if (!ONLY || ONLY.includes('1')) { const A = await faRun(hd, true), B = await faRun(hdOld, true);
    const okA = A.gElig.length > 0 && A.decl.length === 0 && A.left.length === 0 && A.offersToG === 0 && A.histOut === 0 && Object.values(A.res).every(h => h === '残留（巨人はFA移籍なし）');
    rec('GFA-NEW', okA && B.decl.length > 0, { note: '2004年のシーズンの終わり→オフのFA（新しい仕組み）。巨人のFA資格者全員の残留条件を1万円にした（出ていきたくなる条件）。修正後：巨人の資格者は誰も宣言せず、全員が「残留（巨人はFA移籍なし）」、他球団の提示なし、他球団へ移籍なし。修正前（くらべる元）：同じ操作で巨人の選手がFA宣言して他球団へ移籍する（不具合ではなく、これまでの動き）', new: { st: A.st, gElig: A.gElig, decl: A.decl, left: A.left, res: A.res, offersToG: A.offersToG, histOut: A.histOut, allDecl: A.nDecl }, old: { st: B.st, gElig: B.gElig, decl: B.decl, left: B.left, allDecl: B.nDecl } });
    // 他球団の選手は、これまでどおり宣言・移籍する（巨人以外は変えない）
    rec('GFA-OTHERS', A.nDecl > 0 && A.st === '決着', { note: '巨人以外の球団の選手は、これまでどおりFA宣言・交渉・決着する（宣言した人数）', allDeclNew: A.nDecl, allDeclOld: B.nDecl });
    // 前の版のセーブで宣言済みの巨人の選手：提示・契約を断り、巨人と契約（自由契約にしない）
    { const H = fresh(hd), N = H._N(); await H.run({ command: 'finishSeason' }); dayUntil(H, () => faY(H).st === '資格確定'); const F = faY(H);
      const id = Object.entries(F.elig).find(([, e]) => e.team === G)[0], p = N.L.players[id], d0 = H.ev('tmNowDay')(N);
      // 修正前の版で宣言した形を作る（宣言の判断は修正後のエンジンでは起きないので、記録を直接置く）
      dayUntil(H, () => faY(H).st !== '資格確定'); const F2 = faY(H);
      F2.decl[id] = { d: d0, kind: '国内FA', team: G, mkt: 3e8, stay: 1e8, dem: 3 }; delete F2.res[id]; const other = Object.keys(H.ev('TEAM')).find(t => t !== G && t !== N.mgr.team);
      const off = H.ev('offFaOffer')(N, other, id, 5e8, 3), sign = H.ev('offFaSign')(N, id, other, { sal: 5e8, yrs: 3 }, H.ev('offFaAsk')(N, id));
      dayUntil(H, () => faY(H).st === '決着' || num(N.S.curMd) >= 119); const r = faY(H).res[id] || {};
      rec('GFA-LEGACY', !off.ok && !sign.ok && r.to === G && p.team === G && r.how === '宣言残留', { note: '前の版のセーブで、すでにFA宣言している巨人の選手：他球団の提示も契約も断る。決着で巨人と契約（残留条件、なければ査定案）し、自由契約にはしない', player: p.n, offer: off, sign, result: r, team: p.team });
    }
    fs.writeFileSync(path.join(wdir, 'fa.json'), JSON.stringify({ A: { ...A, H: undefined, N: undefined }, B: { ...B, H: undefined, N: undefined } }, null, 1));
  }

  // ---- 2. 補強資金：CPUの巨人だけ。現金は基準額の3倍、FAの年俸予算は+20億。監督が巨人なら変えない ----
  if (!ONLY || ONLY.includes('2')) { const H = fresh(hd), N = H._N(), Ho = fresh(hdOld), No = Ho._N();
    const m = H.ev('tmCpuMoney'), mo = Ho.ev('tmCpuMoney'); const Z = H.ev('tmLeague')(N), Zo = Ho.ev('tmLeague')(No);
    for (const z of [Z, Zo]) { z.cpuMoneyY = {}; z.cpuMoney = {}; } // 今年の補充を同じ条件で
    const cash = { G: m(N, G)[G], D: m(N, 'D')[G === 'D' ? 'D' : 'D'] }, cashO = { G: mo(No, G)[G], D: mo(No, 'D')['D'] };
    const y = N.S.y, b = H.ev('offFaBudget')(N, y, G), bo = Ho.ev('offFaBudget')(No, y, G), bD = H.ev('offFaBudget')(N, y, 'D'), bDo = Ho.ev('offFaBudget')(No, y, 'D');
    const mg0 = N.mgr.team; N.mgr.team = G; const richMgr = H.ev('gfaRich')(N, G), bMg = H.ev('offFaBudget')(N, y, G); N.mgr.team = mg0;
    const ok = cash.G === cashO.G + 30e8 && cash.D === cashO.D && b.amt === bo.amt + 20e8 && bD.amt === bDo.amt && richMgr === false && !bMg.gfa && /修正23/.test(b.src);
    rec('GFA-MONEY', ok, { note: '補強資金（現金）：CPUの巨人は毎年の補充が基準額15億の3倍（0.3×前年の残り＋45億）、中日などは変わらない。FAの年俸予算：CPUの巨人は+20億（理由の表示つき）。監督が巨人を使っているときは増やさない', cashNew: { G: fmtM(cash.G), D: fmtM(cash.D) }, cashOld: { G: fmtM(cashO.G), D: fmtM(cashO.D) }, faBudgetNew: { G: fmtM(b.amt), D: fmtM(bD.amt), src: b.src }, faBudgetOld: { G: fmtM(bo.amt), D: fmtM(bDo.amt) }, whenMgrIsG: { rich: richMgr, budget: fmtM(bMg.amt) } });
    // 元のゲームの部分：FAの移籍先の重み・新外国人の能力
    const fb = H.ev('foBudgetM'), fbo = Ho.ev('foBudgetM');
    rec('GFA-ORIG-MONEY', fb(N, G) === fbo(No, G) + 4 && fb(N, 'D') === fbo(No, 'D'), { note: '新外国人の能力（資金力のぶん）：CPUの巨人は+4（オーナーの資金力の2段ぶん）。ほかの球団は同じ', new: { G: fb(N, G), D: fb(N, 'D') }, old: { G: fbo(No, G), D: fbo(No, 'D') } });
  }

  // ---- 3. 元のゲームのFA（規則が使えない年の処理）：巨人の選手は宣言の候補に入らない ----
  if (!ONLY || ONLY.includes('3')) { const run = d => { const H = fresh(d), N = H._N(), S = N.S; H.ev('(() => { offFaActive = () => false; })')(); const pn = H.ev('pnFA'); /* 規則が使えない年と同じ（元のゲームのFAを使う） */ const gIds = [...N.L.teams[G].bat, ...N.L.teams[G].pit].filter(id => id !== 'ME'); let gOut = 0, allOut = 0, gToG = 0; const mv0 = H.ev('pnSt')(S).mv.length; const T0 = Object.fromEntries(Object.values(N.L.players).filter(p => p && p.team).map(p => [p.id, p.team]));
      for (let i = 0; i < 30; i++) { for (const p of Object.values(N.L.players)) if (p && p.faY) p.faY = 0; pn(H.G, N, S, { notes: [] }); }
      for (const [id, t] of Object.entries(T0)) { const p = N.L.players[id]; if (p && p.team && p.team !== t) { allOut++; if (t === G) gOut++; if (p.team === G) gToG++; } }
      const gs = H.ev('TEAM')[G].short, mv = H.ev('pnSt')(S).mv.slice(mv0).filter(m => m && m.kind === 'FA' && /がFAで/.test(m.txt)); // FA移籍の記録（人的補償は、獲得した球団から出ていく選手）
      const gFA = mv.filter(m => m.txt.startsWith(`${gs}の`)).length, gComp = mv.filter(m => m.txt.includes(`がFAで${gs}へ移籍（人的補償で`)).length;
      return { gOut, allOut, gToG, faMoves: mv.length, gFA, gComp, gFAtxt: mv.filter(m => m.txt.startsWith(`${gs}の`)).slice(0, 3).map(m => m.txt), compTxt: mv.filter(m => m.txt.includes('人的補償')).slice(0, 3).map(m => m.txt) }; };
    const A = run(hd), B = run(hdOld);
    rec('GFA-ORIGFA', A.gFA === 0 && A.faMoves > 0 && B.gFA > 0 && A.gOut <= A.gComp, { note: '元のゲームのFA（pnFA：規則が使えない年に使う）を30回くり返す（毎回、宣言の4年制限を外す）。修正後：巨人からFAで出た選手は0人（ほかの球団の選手はFAで動く）。修正前は巨人の選手もFAで出ていく。巨人から出た選手（gOut）は、巨人がAランクのFA選手を取ったときの人的補償（gComp）だけ（FA移籍ではない）。巨人に入った選手の数（移籍先の重み3倍）も記録', new: A, old: B });
  }
  // ---- 4. 元のゲームのメジャー移籍：巨人の選手は海外FA（9年以上）では行かない。ポスティングはこれまでどおり ----
  if (!ONLY || ONLY.includes('4')) { const run = d => { const H = fresh(d), N = H._N(), S = N.S; H.ev('(() => { offPostActive = () => false; offPostNone = () => false; })')(); const f = H.ev('p2MLB'), ovr = H.ev('ovrOf'); /* 元のゲームのメジャー移籍を使う年と同じ */ const xs = [...N.L.teams[G].bat, ...N.L.teams[G].pit].filter(id => id !== 'ME').map(id => N.L.players[id]).filter(p => p && !p.fr).sort((a, b) => ovr(b) - ovr(a)).slice(0, 6);
      xs.forEach((p, i) => { p.age = 29; p.yrs = i < 3 ? 10 : 6; delete p.retAnn; p.inj = 0; }); const boost = xs.map(p => p.id);
      // 能力の条件（総合68以上）を満たすように、候補を一時的に強くする（同じことを新旧で）
      for (const p of xs) { if (p.pos === 'P') { for (const k of ['ctl', 'sta', 'brk']) p[k] = Math.max(num(p[k]), 85); p.vel = Math.max(num(p.vel), 152); } else for (const k of ['con', 'pow', 'eye', 'spd', 'fld', 'arm']) p[k] = Math.max(num(p[k]), 85); }
      const out = { fa: 0, post: 0, n: boost.map(id => `${N.L.players[id].n}:${Math.round(ovr(N.L.players[id]))}`) };
      for (let i = 0; i < 30; i++) f(H.G, N, S, { notes: [] });
      boost.forEach((id, i) => { const p = N.L.players[id]; if (p.team !== G && p.mlbY) { if (i < 3) out.fa++; else out.post++; } });
      return out; };
    const A = run(hd), B = run(hdOld);
    rec('GFA-MLB', A.fa === 0 && B.fa > 0, { note: '元のゲームのメジャー移籍（p2MLB）を30回。巨人の主力6人を29歳にして、3人はプロ10年（海外FA）、3人は6年（ポスティング）。修正後：海外FAで行く人は0人（ポスティングは行ける）。修正前は海外FAでも行く', new: A, old: B });
  }
  // ---- 5. キャリアモード：巨人の「自分」のFA宣言は残留の条件だけ ----
  if (!ONLY || ONLY.includes('5')) { const H = fresh(hd), N = H._N(); const me = N.me; const t0 = me.team; me.team = G; let offers = null, note = null, err = null;
    try { offers = H.ev('faOffers')(H.G, N); note = H.ev('gfaMeNote')(N, offers); } catch (e) { err = String(e); }
    me.team = 'D'; let offD = null; try { offD = H.ev('faOffers')(H.G, N); } catch (e) { err = err || String(e); } me.team = t0;
    rec('GFA-ME', !err && offers.length === 1 && !!offers[0].stay && /移籍できない/.test(note) && Array.isArray(offD), { note: 'キャリアモードの「自分」が巨人のとき、FA宣言の申し入れは残留だけ（説明つき）。中日のときは他球団の申し入れもある（評価によっては0球団のこともある）', G: offers, noteG: note, D: offD, err });
  }
  // ---- 6. 本物のオフを通して開幕の前まで（新旧）：エラーなし・巨人の補強（FAで取った選手・外国人）・現金 ----
  if (!ONLY || ONLY.includes('6')) { const go = async (d, tag) => { const H = fresh(d), N = H._N(); await H.run({ command: 'finishSeason' }); const f = path.join(wdir, `${tag}.json`); H.exportSave(f); fs.rmSync(f + '.manifest.json', { force: true }); const op = toOpening(d, f);
      const H2 = mk(d); H2.loadSave(f); const N2 = H2._N(), F = H2.ev('offFaY')(N2, 2004), T = N2.L.teams[G];
      const faIn = Object.entries(F.res || {}).filter(([, r]) => r.how === '移籍' && r.to === G).map(([id]) => N2.L.players[id] ? N2.L.players[id].n : id), faOut = Object.entries(F.res || {}).filter(([id, r]) => F.elig[id] && F.elig[id].team === G && r.to !== G).length;
      const fr = [...T.bat, ...T.pit].map(id => N2.L.players[id]).filter(p => p && p.fr && num(p.joinY) === 2005).map(p => p.n);
      return { y: N2.S.y, phase: op.ph, err: op.r, faIn, faOut, frNew: fr, cash: fmtM(H2.ev('offCash')(N2, G)), gElig: Object.values(F.elig || {}).filter(e => e.team === G).length }; };
    const A = await go(hd, 'new'), B = await go(hdOld, 'old');
    rec('GFA-SEASON', A.y === 2005 && !A.err && A.faOut === 0, { note: '2004年のシーズンの終わりからオフを通して2005年の開幕の前まで（AI用コマンドの offseason advance）。修正後：エラーなし、巨人のFA資格者は誰も他球団へ行かない。巨人がFAで取った選手・新外国人・現金を新旧で記録（補強資金が実際に使われるか）', new: A, old: B });
  }
  // ---- 7. 新しいFAの入札：CPUの巨人は増えた資金で積極的に提示する（必要の下限・12%上乗せ・交渉の人数+2）。監督が巨人なら変わらない ----
  if (!ONLY || ONLY.includes('7')) { const bid = async d => { const H = fresh(d), N = H._N(); await H.run({ command: 'finishSeason' }); dayUntil(H, () => faY(H).st === '交渉'); const seen = {}; let F = faY(H), days = 0;
      /* 交渉の毎日、他球団から宣言した選手への巨人の提示を記録する（はじめの版は交渉の4日めだけを見ていて、新旧とも0件だった） */
      for (; days < 120 && faY(H).st === '交渉'; days++) { F = faY(H); for (const [id, O] of Object.entries(F.offers || {})) if (O[G] && F.decl[id] && F.decl[id].team !== G && !seen[id]) seen[id] = { n: N.L.players[id].n, sal: fmtM(O[G].sal), yrs: O[G].yrs, day: days }; dayUntil(H, () => false, 1); }
      const gOff = Object.values(seen);
      dayUntil(H, () => faY(H).st === '決着' || num(N.S.curMd) >= 119, 400); const F2 = faY(H);
      const inG = Object.entries(F2.res).filter(([id, r]) => r.how === '移籍' && r.to === G).map(([id, r]) => `${N.L.players[id] ? N.L.players[id].n : id}（${fmtM(r.sal)}・${r.yrs}年）`);
      let x = null; try { const bx = H.ev('gfaBidX'); x = { cpu: bx(N, G, null), other: bx(N, 'D', null) }; const m0 = N.mgr.team; N.mgr.team = G; x.mgrG = bx(N, G, null); N.mgr.team = m0; } catch (e) { }
      return { decl: Object.keys(F.decl).length, gOff, inG, x }; };
    const A = await bid(hd), B = await bid(hdOld);
    rec('GFA-BID', A.gOff.length > B.gOff.length && A.inG.length > B.inG.length && A.x && A.x.cpu.more === 2 && A.x.other.more === 0 && A.x.mgrG.more === 0, { note: '2004年のオフの新しいFA：交渉の毎日、他球団から宣言した選手への巨人の提示（のべの人数）と、決着で巨人と契約した人数を新旧でくらべる（どちらも修正後が多いこと）。※はじめの版は交渉の4日めだけを見ていて新旧とも提示0件で不合格（試験の誤り：そのときも決着の契約は修正後5人・修正前0人）。修正後は増えた資金で積極的に提示する（総合62以上なら守る位置の必要が小さくても・提示の年俸12%上乗せ・同時に交渉できる人数2→4）。中日・監督が巨人のときは変わらない', new: A, old: B });
  }
  process.exit(0);
})().catch(e => { console.error(e); rec('GFA-ERROR', false, { err: String(e.stack || e).slice(0, 1500) }); process.exit(1); });
