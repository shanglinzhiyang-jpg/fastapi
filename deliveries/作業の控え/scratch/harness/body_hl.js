// 体の記録（BODY 1.0）の試験：ヘッドレス（同じプロセスで、新しいエンジンと前のエンジンをくらべる）
// node body_hl.js <newHeadlessDir> <oldHeadlessDir> <workDir> <out.json>
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const [hdN, hdO, wdir, outF] = process.argv.slice(2);
fs.rmSync(wdir, { recursive: true, force: true }); fs.mkdirSync(wdir, { recursive: true });
const { DotHeadless: DN } = require(path.resolve(hdN) + '/headless-api.js');
const { DotHeadless: DO } = require(path.resolve(hdO) + '/headless-api.js');
const R = []; const T = (id, name, ok, detail) => { R.push({ id, name, ok: !!ok, detail }); fs.writeSync(1, (ok ? 'PASS ' : 'FAIL ') + id + ' ' + name + ' ' + JSON.stringify(detail).slice(0, 900) + '\n'); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
const sha = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 16);
const num = v => Number.isFinite(+v) ? +v : 0;
const AB = ['con', 'pow', 'eye', 'spd', 'fld', 'arm', 'vel', 'ctl', 'sta', 'brk'];
function gameHash(H) {
  const N = H._N(), S = N.S, pl = {}, TT = {};
  for (const [id, p] of Object.entries(N.L.players)) pl[id] = [p.team, num(p.inj), p.injKey || 0, p.role || null, ...AB.map(k => p[k])];
  for (const [t, x] of Object.entries(N.L.teams)) TT[t] = [x.bat, x.pit, x.fb, x.fp];
  return sha(JSON.stringify({ st: S.st, bs: S.bs, ps: S.ps, done: S.done, pn: S.pn, farm: S.farm, tm: S.tm, pl, TT, rng: H._rngState(), day: H.G.state.day }));
}
function stateNoBd(H) { const c = JSON.parse(JSON.stringify(H.G.state)); if (c.npb) delete c.npb.bd; return c; }
function diffKeys(a, b, pre = '', out = [], depth = 0) { if (out.length > 12) return out; if (JSON.stringify(a) === JSON.stringify(b)) return out; if (depth > 3 || typeof a !== 'object' || typeof b !== 'object' || !a || !b) { out.push(pre || '(root)'); return out; } for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) diffKeys(a[k], b[k], pre + '.' + k, out, depth + 1); return out; }
const run = async (H, command, args) => { const r = await H.run({ command, args: args || {} }); if (r.ok === false) throw new Error(command + ' ' + JSON.stringify(r.error)); return r; };
(async () => {
  const t0 = Date.now();
  const HN = new DN({ seed: 11, quiet: true }), HO = new DO({ seed: 11, quiet: true });
  await run(HN, 'newSeason', { team: 'T' }); await run(HO, 'newSeason', { team: 'T' });
  // ---- 60試合 ----
  await run(HN, 'advanceGames', { n: 60 }); await run(HO, 'advanceGames', { n: 60 });
  const fN60 = path.join(wdir, 'n60.json'), fO60 = path.join(wdir, 'o60.json');
  await run(HN, 'exportSave', { path: fN60 }); await run(HO, 'exportSave', { path: fO60 });
  const sN = stateNoBd(HN), sO = stateNoBd(HO), eq60 = JSON.stringify(sN) === JSON.stringify(sO);
  const bd60 = JSON.parse(JSON.stringify(HN._N().bd || null));
  T('BD-01a', '60試合のところで、ゲームの状態（体の記録をのぞく全部）が前のエンジンとまったく同じ', eq60 && gameHash(HN) === gameHash(HO) && !!bd60 && !HO._N().bd, { eq60, hashN: gameHash(HN), hashO: gameHash(HO), diff: eq60 ? [] : diffKeys(sN, sO), bdN: !!bd60, bdO: !!HO._N().bd });
  // ---- シーズンの終わりまで ----
  await run(HN, 'finishSeason'); await run(HO, 'finishSeason');
  const sNe = stateNoBd(HN), sOe = stateNoBd(HO), eqE = JSON.stringify(sNe) === JSON.stringify(sOe);
  T('BD-01b', 'シーズンの終わり（全試合）でも、試合の結果・成績・故障・能力・乱数・ゲームの状態が前のエンジンとまったく同じ（体の記録は記録するだけ）', eqE && gameHash(HN) === gameHash(HO), { eqE, games: HN._N().S.done, hashN: gameHash(HN), hashO: gameHash(HO), diff: eqE ? [] : diffKeys(sNe, sOe) });
  const N = HN._N(), S = N.S, B = N.bd, ev = HN.ev.bind(HN), P = id => N.L.players[id];
  const bdPartOf = ev('bdPartOf'), PN_INJ = ev('PN_INJ'), CR_INJ = ev('CR_INJ'), BI = ev('B'), PI = ev('Pp');
  // ---- 出場と負荷の記録が、ゲームの出場の台帳と合う ----
  { let nF = 0, okF = 0, okPA = 0, nP = 0, okP = 0, okNP = 0; const badF = [], badP = [];
    for (const t of Object.keys(N.L.teams)) { const TT = N.L.teams[t]; for (const id of [...TT.bat, ...TT.pit, ...(TT.fb || []), ...(TT.fp || [])]) { const p = P(id), r = B.P[id]; if (!p) continue;
      if (p.pos !== 'P') { const L = S.tm.load[id]; if (!L) continue; nF++; if (r && r.g === L.n) okF++; else if (badF.length < 5) badF.push([id, r && r.g, L.n]); const pa = S.bs[id] ? S.bs[id][BI.PA] : 0; if (r && r.pa === pa) okPA++; }
      else { const E = S.tm.pen[id]; if (!E) continue; nP++; if (r && r.g === E.app + E.gs) okP++; else if (badP.length < 5) badP.push([id, r && r.g, E.app + E.gs]); if (r && r.np === E.np) okNP++; } } }
    T('BD-02', '一軍の出場の数・打席・球数が、ゲームの台帳（チームマネジメントの負荷台帳・登板台帳・打撃成績）とすべて同じ（記録は実際の出場から）', nF > 150 && okF === nF && okPA === nF && nP > 150 && okP === nP && okNP === nP, { fielders: nF, gamesMatch: okF, paMatch: okPA, pitchers: nP, appsMatch: okP, pitchesMatch: okNP, badF, badP }); }
  // ---- 二軍の試合の記録 ----
  { let n = 0, ok = 0, okV = 0; const bad = [], badV = []; for (const [id, F] of Object.entries(S.farm || {})) { const p = P(id); if (!p || !F) continue; const g = p.pos === 'P' ? num(F.p && F.p[0]) : num(F.b && F.b[0]); if (!g) continue; n++; const r = B.P[id]; if (r && r.g2 === g) ok++; else if (bad.length < 6) bad.push([id, p.pos, r && r.g2, g]);
      const v = p.pos === 'P' ? num(F.p && F.p[17]) : num(F.b && F.b[1]), rv = r ? (p.pos === 'P' ? num(r.np2) : num(r.pa2)) : null; if (rv === v) okV++; else if (badV.length < 6) badV.push([id, p.pos, rv, v]); }
    T('BD-03', '二軍の試合の出場の数・打席・球数が、二軍の成績（試合・登板・打席・球数）と同じ（一軍の数とは分けて記録）', n > 100 && ok / n >= 0.99 && okV / n >= 0.99, { players: n, match: ok, paOrPitchesMatch: okV, bad, badV }); }
  // ---- 故障と部位 ----
  { const names = PN_INJ.map(x => x[0]), parts = names.map(bdPartOf), crN = CR_INJ.flat(), crP = crN.map(bdPartOf);
    const yInj = (S.pn && S.pn.inj || []).filter(e => num(e.y) === num(S.y)), evI = B.ev.filter(e => e.k === 'inj');
    const miss = yInj.filter(e => !evI.some(x => x.id === e.id && x.what === e.what && x.src === 'pn'));
    const wrong = evI.filter(e => e.what && e.part !== bdPartOf(e.what));
    const srcCount = {}; for (const e of evI) srcCount[e.src] = (srcCount[e.src] || 0) + 1;
    const noPart = evI.filter(e => !e.part).map(e => [e.src, e.what]);
    T('BD-04', 'シーズン中の故障（ゲームの故障の記録 S.pn.inj）がすべて体の記録にあり、部位が故障の名前と合う（10種類の故障→10部位）', new Set(parts).size === 10 && parts.every(Boolean) && yInj.length > 10 && !miss.length && !wrong.length,
      { pnNames: Object.fromEntries(names.map((n, i) => [n, parts[i]])), newsNames: Object.fromEntries(crN.map((n, i) => [n, crP[i]])), seasonInj: yInj.length, recorded: evI.length, miss: miss.slice(0, 5), wrong: wrong.slice(0, 5), bySource: srcCount, noPartSample: noPart.slice(0, 8) }); }
  // ---- 復帰・離脱の日数・いまの故障 ----
  { const evI = B.ev.filter(e => e.k === 'inj'), evR = B.ev.filter(e => e.k === 'ret'); let badD = [], okN = 0;
    for (const r of evR) { const i = evI.slice().reverse().find(e => e.id === r.id && e.d <= r.d && e.what === r.what); if (i && i.days === r.days && r.days === r.d - i.d && r.days >= 0) okN++; else if (badD.length < 5) badD.push(r); }
    const cur = []; for (const t of Object.keys(N.L.teams)) for (const id of [...N.L.teams[t].bat, ...N.L.teams[t].pit, ...(N.L.teams[t].fb || []), ...(N.L.teams[t].fp || [])]) { const inj = num(P(id) && P(id).inj) > 0, r = B.P[id]; if (inj !== !!(r && r.inj)) cur.push([id, inj, r && r.inj]); }
    const pnD = evI.filter(e => e.src === 'pn' && e.days != null).map(e => e.days), avg = pnD.length ? pnD.reduce((s, v) => s + v, 0) / pnD.length : 0;
    T('BD-05', '復帰の記録：離脱の日数＝復帰の日−故障の日。いま故障中の選手と、体の記録の「故障中」が一致する', evR.length > 10 && okN === evR.length && !cur.length, { returns: evR.length, ok: okN, bad: badD, mismatch: cur.slice(0, 5), avgDaysOutPn: +avg.toFixed(1) }); }
  // ---- 部位の値・体調の中身 ----
  { const T0 = N.L.teams.T, X = [...T0.bat, ...T0.pit].map(id => ev('bdPlayer')(N, id, {})).filter(Boolean); const bad = [];
    for (const x of X) { if (x.parts.filter(q => !q.injuryOnly).length !== 10) bad.push([x.id, 'parts']); if (!x.injury && (x.condition.score == null || x.condition.score < 0 || x.condition.score > 100)) bad.push([x.id, 'score']); if (x.recentDays.length < 1) bad.push([x.id, 'days']); if (x.pos === 'P' && x.form !== null) bad.push([x.id, 'form']); const d0 = x.recentDays[0]; if (!d0 || d0.day !== x.day || (!x.injury && d0.condition !== x.condition.score)) bad.push([x.id, 'today', x.day, x.condition.score, d0 && d0.day, d0 && d0.condition]); }
    const C = X.filter(x => x.pos === 'C' && x.season && x.season.games > 60), SP = X.filter(x => x.pos === 'P' && x.season && x.season.pitches > 1500);
    const topC = C.map(x => { const r = B.P[x.id]; let k = 0; for (let i = 1; i < 10; i++) if (r.s[i] > r.s[k]) k = i; return k; }), topSP = SP.map(x => { const r = B.P[x.id]; let k = 0; for (let i = 1; i < 10; i++) if (r.s[i] > r.s[k]) k = i; return k; });
    T('BD-06', '選手ごとの体調・10部位・日ごとの記録・試合ごとの負荷が出る（日ごとの記録のいちばん新しい日は、いまの日付・いまの体調と同じ。投手の調子はゲームに値がないので出さない）。正捕手の今季の負荷はひざ、先発投手は肩がいちばん大きい', X.length === T0.bat.length + T0.pit.length && X.length >= 25 && !bad.length && C.length >= 1 && topC.every(k => k === 8) && SP.length >= 3 && topSP.every(k => k === 0),
      { players: X.length, roster: T0.bat.length + T0.pit.length, bad: bad.slice(0, 5), catchers: C.map(x => [x.name, x.season.games]), topC, starters: SP.map(x => [x.name, x.season.pitches]), topSP, sample: (() => { const x = X.find(q => q.pos === 'SS') || X[0]; return { name: x.name, condition: x.condition, topPart: x.topPart, fatigue: x.fatigue, form: x.form, season: x.season, days: x.recentDays.slice(0, 3), games: x.recentGames.slice(0, 2) }; })() }); }
  // ---- 読むだけの命令 ----
  { const rng0 = JSON.stringify(HN._rngState()), h0 = sha(JSON.stringify(HN.G.state)), ro0 = HN.roChanged || 0;
    const a = await HN.run({ command: 'getBody', args: {} }), b = await HN.run({ command: 'getBody', args: { team: 'all' } }), id0 = N.L.teams.T.bat[0], c = await HN.run({ command: 'getBody', args: { id: id0, days: 10 } }), d = await HN.run({ command: 'getBody', args: { id: 'nobody' } }), e = await HN.run({ command: 'getBody', args: { team: 'XX' } });
    const same = JSON.stringify(HN._rngState()) === rng0 && sha(JSON.stringify(HN.G.state)) === h0 && (HN.roChanged || 0) === ro0; const myT = ev('tmMyTeam')(N), nMy = N.L.teams[myT].bat.length + N.L.teams[myT].pit.length;
    T('BD-07', 'ヘッドレスの getBody（球団・全球団・選手1人）が使え、読むだけ（乱数・ゲームの状態が変わらない）。ない選手・ない球団はエラー', a.ok !== false && Array.isArray(a.players) && a.players.length === nMy && b.ok !== false && Object.keys(b.players).length === 12 && c.ok !== false && c.player && c.player.id === id0 && c.player.recentDays.length === 10 && d.ok === false && d.error.code === 'NO_PLAYER' && e.ok === false && same,
      { teamPlayers: a.players && a.players.length, myTeam: myT, roster: nMy, injuries: a.injuries && a.injuries.length, allTeams: b.players && Object.keys(b.players).length, player: c.player && { name: c.player.name, days: c.player.recentDays.length, keys: Object.keys(c.player) }, noPlayer: d.error, badTeam: e.error, readOnly: same }); }
  // ---- 大きさ ----
  { const fE = path.join(wdir, 'nEnd.json'); await run(HN, 'exportSave', { path: fE }); const all = fs.statSync(fE).size, bd = JSON.stringify(B).length;
    T('BD-08', '1シーズンの終わりの体の記録の大きさ（セーブの中）', bd < 1200000, { bdBytes: bd, saveBytes: all, ratio: +(bd / all).toFixed(3), records: Object.keys(B.P).length, events: B.ev.length }); }
  // ---- セーブ→読みこみ→続きが同じ ----
  { const H2 = new DN({ seed: 11, quiet: true }); await run(H2, 'loadSave', { path: fN60 }); const bdL = JSON.stringify(H2._N().bd), same0 = bdL === JSON.stringify(bd60);
    await run(H2, 'finishSeason'); const same1 = JSON.stringify(H2._N().bd) === JSON.stringify(B) && gameHash(H2) === gameHash(HN);
    T('BD-09', '60試合のセーブを読みこむと体の記録がそのまま戻り、続きを進めると、セーブしないで進めたときと体の記録・ゲームがまったく同じ', same0 && same1, { restored: same0, continued: same1 }); }
  // ---- 前のエンジンのセーブ（体の記録なし）を読みこむ ----
  { const H3 = new DN({ seed: 11, quiet: true }), H4 = new DO({ seed: 11, quiet: true }); await run(H3, 'loadSave', { path: fO60 }); await run(H4, 'loadSave', { path: fO60 });
    const noBd = !H3._N().bd, inj0 = []; for (const t of Object.keys(H3._N().L.teams)) for (const id of [...H3._N().L.teams[t].bat, ...H3._N().L.teams[t].pit]) if (num(H3._N().L.players[id].inj) > 0) inj0.push(id);
    await run(H3, 'advanceGames', { n: 12 }); await run(H4, 'advanceGames', { n: 12 });
    const B3 = H3._N().bd, pre = B3 ? B3.ev.filter(e => e.k === 'inj' && e.src === 'pre') : [], preIds = new Set(pre.map(e => e.id));
    const covered = inj0.filter(id => preIds.has(id) || (B3.ev.some(e => e.k === 'inj' && e.id === id)));
    T('BD-10', '前の版のセーブ（体の記録なし）を読みこんで進めると、体の記録が始まり（読みこんだときの故障者は「記録を始める前からの故障」）、試合は前のエンジンと同じ', noBd && !!B3 && covered.length === inj0.length && gameHash(H3) === gameHash(H4) && !H3.errors.filter(e => /body/.test(e)).length,
      { noBdAtLoad: noBd, injuredAtLoad: inj0.length, preRecorded: pre.length, preWithName: pre.filter(e => e.what).length, preSample: pre.slice(0, 3), sameGames: gameHash(H3) === gameHash(H4), records: B3 && Object.keys(B3.P).length }); }
  T('BD-ERR', 'エンジンのエラーがない', !(HN.errors || []).length, (HN.errors || []).slice(0, 5));
  console.log(`${R.filter(x => x.ok).length}/${R.length} PASS  ${Math.round((Date.now() - t0) / 1000)}s`);
  process.exit(0);
})().catch(e => { console.error(e); T('BD-CRASH', '試験が最後まで動く', false, String(e && e.stack || e).slice(0, 800)); process.exit(1); });
