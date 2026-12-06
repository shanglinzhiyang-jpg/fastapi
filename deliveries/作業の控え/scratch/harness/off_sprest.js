// 修正11：先発の登板間隔（中2日・中3日・中4日）と緊急先発が「表示だけでなく、実際の起用に使われる」かの試験（ヘッドレス＝ゲームと同じエンジン）
// node off_sprest.js <headlessDir（修正11）> <headlessDirBefore（修正10）> <aprilSave.json> <workDir> <out.json> [days]
const fs = require('fs'), path = require('path'), crypto = require('crypto'), cp = require('child_process');
const [hdir, hprev, apr, wdir, outF, ndA] = process.argv.slice(2), HD = path.resolve(hdir), CLI = path.join(HD, 'ai-manager.mjs'), ND = +(ndA || 10);
fs.rmSync(wdir, { recursive: true, force: true }); fs.mkdirSync(wdir, { recursive: true });
const R = {}; const rec = (id, ok, ev) => { R[id] = { status: ok === null ? 'INFO' : ok ? 'PASS' : 'FAIL', evidence: ev }; fs.writeSync(1, `${id} ${R[id].status} ${JSON.stringify(ev).slice(0, 1800)}\n`); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
const sha = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 16);
const run = args => { const r = cp.spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8', maxBuffer: 1 << 28 }); try { return JSON.parse(r.stdout); } catch (e) { return { ok: false, parseError: String(e), stderr: String(r.stderr).slice(-600) }; } };
const mk = (hd, file) => { const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js'); const H = new DotHeadless({ seed: 7, quiet: true }); H.loadSave(file); return H; };
const stHash = H => { const N = H._N(), S = N.S; return sha(JSON.stringify([S.st, S.bs, S.ps, (S.log || []).map(e => [e.r, e.s, e.ls]), S.tm, H._rngState()])); };
/* 自分の球団の先発（登板の台帳：[日, 球数, アウト, 先発, 試合ID]）。rest＝前回の先発からの暦日の差（中N日＝rest−1） */
function starts(H, d0) { const N = H._N(), S = N.S, my = H._myTeam(N), out = [];
  for (const [id, e] of Object.entries(S.tm.pen || {})) { const p = N.L.players[id]; if (!p || p.team !== my) continue; let prev = null;
    for (const x of e.e) { if (!x[3]) continue; if (x[0] >= d0) out.push({ id, n: p.n, role: p.role, day: x[0], np: x[1], outs: x[2], rest: prev == null ? 99 : x[0] - prev, gid: x[4] }); prev = x[0]; } }
  const gn = g => { const m = /g(\d+)$/.exec(String(g || '')); return m ? +m[1] : 0; }; /* 同じ日に2試合（ダブルヘッダー）のときは試合の番号の順 */
  return out.sort((a, b) => (a.day - b.day) || (gn(a.gid) - gn(b.gid))); }
/* ローテーションの順番を守っているか：順番の次の投手を飛ばしたときは、その日に登板間隔が足りない（need 未満）か故障だったときだけ。skip の投手（中N日の指定・緊急先発）は数えない */
function hist(H) { const N = H._N(), S = N.S, m = {}; for (const [id, e] of Object.entries(S.tm.pen || {})) m[id] = e.e.filter(x => x[3]).map(x => x[0]); return m; }
function orderCheck(rot, seq, hs, need, skip) { const bad = []; let ptr = null; const restOn = (id, day) => { const d = (hs[id] || []).filter(x => x < day); return d.length ? day - d[d.length - 1] : 99; };
  for (const s of seq) { if (!rot.includes(s.id) || skip.includes(s.id)) continue; const k = rot.indexOf(s.id); if (ptr == null) { ptr = k; continue; }
    for (let i = (ptr + 1) % rot.length; i !== k; i = (i + 1) % rot.length) { const q = rot[i]; if (skip.includes(q)) continue; const r = restOn(q, s.day); if (r >= need) bad.push({ day: s.day, started: s.n, skipped: q, daysRest: `中${r - 1}日` }); }
    ptr = k; }
  return bad; }
const act = (H, a) => H.ev('hlTeamAct')(H._N(), a);
const top = (H, n) => { const N = H._N(), T = N.L.teams[H._myTeam(N)], spv = H.ev('spvOf'); return T.pit.map(id => N.L.players[id]).filter(p => p && !(p.inj > 0) && p.role === 'SP').sort((a, b) => spv(b) - spv(a)).slice(0, n).map(p => p.id); };
const setRot = (H, ids) => H.ev('kmSetRotation')(H._N(), ids);
const go = (H, nd) => { const d0 = H.ev('tmNowDay')(H._N()); for (let i = 0; i < nd; i++) H._day(); return starts(H, d0); };
(async () => {
  // ---- 1. 設定なし：修正10のエンジンと試合がまったく同じ ----
  { const a = mk(hprev, apr), b = mk(hdir, apr); for (let i = 0; i < 8; i++) { a._day(); b._day(); } const ha = stHash(a), hb = stHash(b);
    rec('SR-OFF', ha === hb, { note: '設定を使わないとき（初期の状態）、修正10のエンジンと8日進めた結果（順位・成績・試合・登板の台帳・乱数）がまったく同じ', before: ha, after: hb }); }
  // ---- 2. チームの登板間隔：4人ローテ＋緊急先発の自動 ----
  { const A = mk(hdir, apr), B = mk(hdir, apr), r4 = top(A, 4); setRot(A, r4); setRot(B, r4);
    act(A, { type: 'rotation.emAuto', mode: 'on' }); act(B, { type: 'rotation.emAuto', mode: 'on' }); const s3 = act(A, { type: 'rotation.rest', n: '3' });
    /* 試験のための記録だけ：試合の中で、先発の球数の目安を計算したときに、修正11で値が変わった回（ゲームの状態は変えない） */
    A.ev(`(() => { const o = srLimAdj; window.__SRL = []; srLimAdj = function (p, st, v) { const r = o.apply(this, arguments); if (st && r !== v) window.__SRL.push([p.id, Math.round(v), Math.round(r), TM_CUR && TM_CUR.gid]); return r; }; })()`);
    const sa = go(A, ND), sb = go(B, ND);
    const relA = sa.filter(x => !r4.includes(x.id)), relB = sb.filter(x => !r4.includes(x.id)), minA = Math.min(...sa.filter(x => r4.includes(x.id)).map(x => x.rest)), minB = Math.min(...sb.filter(x => r4.includes(x.id)).map(x => x.rest));
    const sh = sa.filter(x => r4.includes(x.id) && x.rest === 4), badR = orderCheck(r4, sa, hist(A), 4, []);
    rec('SR-REST', s3.ok && relA.length === 0 && minA >= 4 && sh.length > 0 && badR.length === 0 && relB.length > 0 && minB >= 5,
      { note: '4人のローテーション・緊急先発の自動あり。中3日にすると、ローテの4人が中3日で回る（救援の緊急先発なし）。中4日（ふつう）のままだと、4人とも中4日に足りない日は、救援の投手が緊急先発になる（ローテの投手は中4日未満で投げない）', rotation: r4,
        rest3: { starts: sa.length, minDaysRest: `中${minA - 1}日`, shortRestStarts: sh.length, relieverStarts: relA.length, unexplainedSkips: badR, seq: sa.map(x => `${x.n}${x.rest >= 99 ? '' : `(中${x.rest - 1})`}${x.np}球`) },
        rest4: { starts: sb.length, minDaysRest: `中${minB - 1}日`, relieverStarts: relB.map(x => x.n), seq: sb.map(x => `${x.n}${x.rest >= 99 ? '' : `(中${x.rest - 1})`}${x.np}球`) }, srLog: A._N().mgr.srLog });
    // 中3日の球数の目安が少ない（試合の中の継投の判断に入る）
    const npS = sh.map(x => x.np), npN = sa.filter(x => r4.includes(x.id) && x.rest >= 5).map(x => x.np), avg = a => a.length ? a.reduce((s, v) => s + v, 0) / a.length : null;
    const lim = A.ev(`(() => { const t0 = TM_CUR; try { const p = { id: 'zz', role: 'SP', sta: 60 }; TM_CUR = { srk: { zz: { kind: 'rot', rest: 4 } } }; const a = srLimAdj(p, true, 120); TM_CUR.srk.zz.rest = 3; const b = srLimAdj(p, true, 120); TM_CUR.srk.zz = { kind: 'em', rest: 99, lim: 60 }; const c = srLimAdj(p, true, 120); p.role = 'RP'; TM_CUR.srk.zz = { kind: 'em', rest: 99 }; const d = srLimAdj(p, true, 120); const e = srLimAdj(p, false, 30); TM_CUR = { srk: {} }; const f = srLimAdj(p, true, 120); return [a, b, c, d, e, f]; } finally { TM_CUR = t0; } })()`);
    const SRL = A.ev('window.__SRL').filter(z => z[0] !== 'zz'), used = sh.map(x => ({ start: `${x.n}(中${x.rest - 1}日)${x.np}球`, inGame: SRL.filter(z => z[0] === x.id && z[3] === x.gid).slice(0, 1).map(z => `${z[1]}→${z[2]}球`)[0] || null }));
    rec('SR-LIMIT', used.length > 0 && used.every(u => u.inGame) && SRL.every(z => Math.abs(z[2] - (z[1] - 12)) <= 1) && lim[0] === 108 && lim[1] === 95 && lim[2] === 60 && lim[3] === 70 && lim[4] === 30 && lim[5] === 120,
      { note: '球数の目安（ゲームの継投の判断に使う値）：中3日は−12球・中2日は−25球・指定の球数まで・救援の緊急先発は40＋スタミナ×0.5まで・救援の登板や設定のない先発は変えない', values: { '中3日(120→)': lim[0], '中2日(120→)': lim[1], '緊急先発60球指定': lim[2], '救援スタミナ60の緊急先発': lim[3], '救援の登板(30→)': lim[4], '設定なし(120→)': lim[5] }, shortRestStartsInGame: used, limitEvaluations: SRL.length, otherEvals: SRL.filter(z => Math.abs(z[2] - (z[1] - 12)) > 1).slice(0, 6), avgPitchesShortRest: avg(npS), avgPitchesNormal: avg(npN), note2: '中3日の先発の試合では、試合の中の継投の判断（球数の目安）に、12球少ない値が使われた。平均の球数は試合の展開（失点・イニング）でも変わるので、少ない試合数では差が出ないことがある' }); }
  // ---- 3. 中N日で先発させる投手（エース中3日・6人ローテ） ----
  { const A = mk(hdir, apr), B = mk(hdir, apr), r6 = top(A, 6), ace = r6[0]; setRot(A, r6); setRot(B, r6); const s = act(A, { type: 'rotation.restFor', player: ace, n: 3 });
    const sa = go(A, ND + 4), sb = go(B, ND + 4), aA = sa.filter(x => x.id === ace), aB = sb.filter(x => x.id === ace);
    const gapsA = aA.filter(x => x.rest < 99).map(x => x.rest), gapsB = aB.filter(x => x.rest < 99).map(x => x.rest);
    const badA = orderCheck(r6, sa, hist(A), 5, [ace]), badB = orderCheck(r6, sb, hist(B), 5, []), cyc = badA.length === 0;
    rec('SR-PRI', s.ok && aA.length > aB.length && gapsA.length > 0 && gapsA.every(g => g >= 4) && gapsA.some(g => g === 4) && cyc,
      { note: '6人のローテーションで、エースを「中3日で先発させる」に指定 → エースは中3日があいたら順番より先に先発する（中3日未満では投げない）。ほかの5人は順番どおり（順番を飛ばさない）', ace: A._N().L.players[ace].n,
        set: { aceStarts: aA.length, daysRest: gapsA.map(g => `中${g - 1}日`), othersInOrder: cyc, unexplainedSkips: badA, seq: sa.map(x => `${x.n}${x.rest >= 99 ? '' : `(中${x.rest - 1})`}`) }, normal: { aceStarts: aB.length, unexplainedSkips: badB, daysRest: gapsB.map(g => `中${g - 1}日`), seq: sb.map(x => `${x.n}${x.rest >= 99 ? '' : `(中${x.rest - 1})`}`) } }); }
  // ---- 4. 緊急先発（救援の投手・球数の目安50球）：次の試合に先発・指名は消える・ローテの順番はそのまま ----
  { const A = mk(hdir, apr), B = mk(hdir, apr), r6 = top(A, 6); setRot(A, r6); setRot(B, r6);
    const N = A._N(), T = N.L.teams[A._myTeam(N)], rel = T.pit.map(id => N.L.players[id]).filter(p => p && p.role !== 'SP' && !(p.inj > 0) && !r6.includes(p.id) && p.id !== N.mgr.cl).sort((a, b) => b.sta - a.sta)[0];
    const e = act(A, { type: 'rotation.emergency', player: rel.id, lim: 50 }); const nx = A.ev('hlTeamList')(A._N(), 'bullpen', {}).starters.nextStarter, pv = A.ev('kmNextSP')(A._N());
    const sa = go(A, 4), sb = go(B, 4), f = sa[0] || {};
    const badA = orderCheck(r6, sa, hist(A), 5, []), badB = orderCheck(r6, sb, hist(B), 5, []), shift = badA.length === 0 && badB.length === 0 && sa[1] && sa[1].id === sb[0].id;
    rec('SR-EM', e.ok && nx && nx.id === rel.id && pv && pv.id === rel.id && f.id === rel.id && f.np <= 50 * 1.25 + 8 && A._N().mgr.emSP == null && shift && sa.slice(1).every(x => x.id !== rel.id),
      { note: '救援の投手を緊急先発（50球まで）に指名 → 予告先発・次の試合の先発（登板の台帳）がその投手、球数は目安の近くで交代、投げたら指名は消える、ローテーションの順番はそのまま（緊急先発のあとは、指名しなかったときに投げるはずだった投手から。順番の次の投手を飛ばすのは登板間隔が足りないときだけ）', pitcher: rel.n, role: rel.role, preview: pv && pv.n, firstStart: f, emSPafter: A._N().mgr.emSP, emLast: A._N().mgr.emLast,
        seqWith: sa.map(x => `${x.n}${x.np}球`), seqWithout: sb.map(x => `${x.n}${x.np}球`), rotationKept: shift, unexplainedSkips: { with: badA, without: badB } }); }
  // ---- 5. 拒否・保存（セーブして読みこみ直しても同じ） ----
  { const A = mk(hdir, apr), N = A._N(), T = N.L.teams[A._myTeam(N)], P = id => N.L.players[id];
    const farm = Object.values(N.L.players).find(p => p.team === A._myTeam(N) && p.pos === 'P' && !T.pit.includes(p.id)), bat = T.bat[0];
    const bad = [act(A, { type: 'rotation.rest', n: '1' }), act(A, { type: 'rotation.rest', n: '5' }), act(A, { type: 'rotation.emergency', player: bat }), farm ? act(A, { type: 'rotation.emergency', player: farm.id }) : { ok: false, error: '(二軍の投手なし)' }, act(A, { type: 'rotation.emergency', player: T.pit[0], lim: 5 }), act(A, { type: 'rotation.emAuto', mode: 'x' }), act(A, { type: 'rotation.restFor', player: T.pit.find(id => P(id).role === 'RP'), n: 3 })];
    const r6 = top(A, 6); setRot(A, r6); act(A, { type: 'rotation.rest', n: 3 }); act(A, { type: 'rotation.restFor', player: r6[0], n: 2 }); act(A, { type: 'rotation.emAuto', mode: 'on' });
    const f = path.join(wdir, 'srsave.json'); A.exportSave(f); const B = mk(hdir, f); const kA = JSON.stringify([N.mgr.spRest, N.mgr.spRestBy, N.mgr.emAuto]), kB = JSON.stringify([B._N().mgr.spRest, B._N().mgr.spRestBy, B._N().mgr.emAuto]);
    for (let i = 0; i < 6; i++) { A._day(); B._day(); } const same = stHash(A) === stHash(B);
    rec('SR-SAVE', bad.every(x => !x.ok) && kA === kB && same, { note: '間違った指定は拒否（何も変えない）。設定はセーブに入り、読みこみ直して6日進めた結果が、続けて進めたときとまったく同じ', rejected: bad.map(x => x.error), settings: { before: kA, reloaded: kB }, sameAfter6Days: same }); }
  // ---- 6. 本物のコマンドライン（AI DIRECT COMMAND） ----
  { const f = path.join(wdir, 'adc.json'); fs.copyFileSync(apr, f); const bp = run(['bullpen', '--save', f]); const sps = (bp.pitchers || []).filter(p => p.role === 'SP').map(p => p.id), rel = (bp.pitchers || []).find(p => p.role !== 'SP' && p.available && !p.closer);
    const c1 = run(['bullpen', '--save', f, '--sp-rest', '3']), c2 = run(['bullpen', '--save', f, '--sp-rest-for', `${sps[0]}:3`]), c3 = run(['bullpen', '--save', f, '--emergency', rel.id, '--em-limit', '60']), c4 = run(['bullpen', '--save', f, '--em-auto', 'on']);
    const bad = run(['bullpen', '--save', f, '--sp-rest', '1']), ls = run(['bullpen', '--save', f]); const st = ls.starters || {};
    const ad = run(['advance', '--save', f, '--games', '1']); const ls2 = run(['bullpen', '--save', f]); const raw = JSON.parse(fs.readFileSync(f, 'utf8')), pen = raw.state.npb.S.tm.pen[rel.id];
    const started = !!(pen && pen.e.some(x => x[3]));
    rec('SR-ADC', c1.ok && c2.ok && c3.ok && c4.ok && !bad.ok && st.rest === 3 && st.emergency && st.emergency.id === rel.id && st.emergency.limit === 60 && st.emergencyAuto === true && st.nextStarter && st.nextStarter.id === rel.id && ad.ok && started && ls2.starters && ls2.starters.emergency == null,
      { note: 'bullpen --sp-rest 3・--sp-rest-for 投手:3・--emergency 投手 --em-limit 60・--em-auto on → 一覧（starters）に出る → advance --games 1 で、指名した救援の投手が実際に先発（登板の台帳）し、指名は消える。--sp-rest 1 は拒否', c1: c1.ok, c2: c2.ok, c3: c3.result || c3.actions, c4: c4.ok, bad: bad.error || bad.code, starters: st, advance: ad.ok, emergencyStarted: started, ledger: pen && pen.e.slice(-2), after: ls2.starters && { emergency: ls2.starters.emergency, lastEmergency: ls2.starters.lastEmergency } }); }
  process.exit(0);
})().catch(e => { fs.writeSync(1, 'ERROR ' + (e && e.stack || e) + '\n'); process.exit(1); });
