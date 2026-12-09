// CI4 本体B-2a-6：ヘッドレスの試験（計画 deliveries/CI4/本体B/CI4_BODY_B2a6_PLAN.md §2 の T2・T3・T4・T5）。ゲームのコードは変えない（命令と関数を呼ぶだけ）。
// b2a4/b2a4_hl.js を写して、B-2a-6 の計画に合わせて書きなおした（審査 B2A4-T11 の指摘5・6）。書いた時刻はファイルの保存の時刻を見ること。
// node b2a6_hl.js <新版の headlessDir（headless171e）> <土台の headlessDir（headless171d）> <作業のフォルダ> <out.json> [--games 30] [--games4 10]
//  T2：newSeason の4つの別々の設定（巨人 2004・阪神 leagueYear 2011・ソフトバンク leagueYear 2007・custom＝広島で全球団 2016 年を1つずつ指定し events on・ラッキーゾーン・130 試合・ダブルヘッダー・セの DH・延長 15 回）。
//      最初の試合の前に getCi4Mode が strict・inSave 真・N.ci4Mode が strict。年は st.lgYear・dateOf(day) と、最初の試合（advanceExactGames {n:1}）のあとの N.S.y で記録し、設定の年と同じか見る。
//      直し（2026-12-09、1回目の回のあと）：1回目は「advanceExactGames {n:1} のあとの自分の試合がちょうど 1」も求めていたが（計画 §2 の T2 に無い、道具の思いこみ）、
//      新しいペナントからは 2 試合進んだ（myGames 2。計画の基準のモード・年はすべて合っていた）。計画の基準どおり「最初の試合が行われた（1 以上）」にし、進んだ数と土台の同じ手順の数（ref.baseAdvance1）を出力に書く。1回目の出力は hl_run1.json。
//      ヘッドレスの newSeason には、ブラウザの「オリジナル球団（build custom）」を作る引数が無いので、custom は「引数を1つずつ指定した設定」とした（events は headless-api.js の newSeason が読む cfg.events）。
//  T3：新版と土台で、既定（strict）と setCi4Mode legacy のそれぞれ 30 試合（2004 年 種 601・2011 年 種 602）のセーブの文字（saveText の sha256）・乱数の状態が同じ。モードも出力に書く。
//  T4：土台で作ったキーの無いセーブ（newSeason → setCi4Mode legacy → 3 試合 → exportSave）を新版で読むと legacy・inSave 偽、10 試合で土台と同じ（セーブの文字・乱数）・キーが増えない。
//  T5：okN の単体。N.L.players が配列のリーグ：create 真で元の getN がリーグを作りなおし、新版は包みが strict を置く・土台は置かない。create 偽は null で何も変えない。
//      あわせて B-2a-4 の U1〜U5（getN の包み）を新版で回す（土台の U1〜U5 は参考）。
//  作業のフォルダのセーブ（6 MB ほど）は、使いおわったら消す（sha256 と大きさを出力に残す）。
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const a = process.argv.slice(2), [hdNew, hdBase, W, outF] = a, opt = (k, d) => { const i = a.indexOf('--' + k); return i > 3 ? a[i + 1] : d; };
const GAMES = Number(opt('games', 30)), G4 = Number(opt('games4', 10)), hh = s => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16);
const mods = {}; const mk = (hd, seed) => { const p = path.resolve(hd) + '/headless-api.js'; mods[p] = mods[p] || require(p); return new mods[p].DotHeadless({ seed, quiet: true }); };
const run = (H, command, args) => H.run({ command, args: args || {} });
const must = async (H, c, x) => { const r = await run(H, c, x); if (!r || r.ok === false) throw new Error(c + ' ' + JSON.stringify(r && r.error)); return r; };
const cfgOf = (team, year) => { const c = { team }; if (year !== 2004) c.leagueYear = year; return c; };
const isO = v => !!v && typeof v === 'object' && !Array.isArray(v);
const mo = async H => { const m = await must(H, 'getCi4Mode', {}); return { mode: m.mode, inSave: m.inSave }; };
const fp = H => { const s = H.saveText(), N = H._N(); return { save: hh(s), bytes: Buffer.byteLength(s), rng: String(H._rngState()), hasKey: /"ci4Mode"/.test(s), myGames: H._myGames(N), y: N.S ? N.S.y : null }; };
const fileHash = f => { const b = fs.readFileSync(f); return { sha16: crypto.createHash('sha256').update(b).digest('hex').slice(0, 16), bytes: b.length, hasKey: /"ci4Mode"/.test(b.toString('utf8')) }; };
const R = {}, why = {}, ref = {};
const put = (k, pass, w) => { R[k] = !!pass; why[k] = w; console.log((pass ? 'PASS ' : 'FAIL ') + k + ' ' + JSON.stringify(w).slice(0, 400)); };
// 時間は process.hrtime で測る（ヘッドレスの環境は決まった結果のために Date を置きかえるので、Date.now は使えない。1回目の回では Date.now を使っていて、秒が負の数で出た）
const t0 = process.hrtime.bigint(), secs = () => Number((process.hrtime.bigint() - t0) / 1000000000n), lap = s => console.log('INFO', s, secs() + 's');
// B-2a-4 の U1〜U5（b2a4_hl.js と同じ手順）
async function uTests(hd) {
  const H = mk(hd, 601); await must(H, 'newSeason', { team: 'G' });
  const G = H.G, st = G.state, getN = H.ev('getN'), N0 = st.npb, u = {};
  delete N0.ci4Mode; getN(G, true); u.U2 = { after: st.npb.ci4Mode === undefined ? null : st.npb.ci4Mode, same: st.npb === N0 };
  getN(G, false); u.U3 = { after: st.npb.ci4Mode === undefined ? null : st.npb.ci4Mode };
  N0.ci4Mode = 'shadow'; getN(G, true); u.U4 = { after: st.npb.ci4Mode }; N0.ci4Mode = 'strict';
  st.npb = undefined; const r5 = getN(G, false); u.U5 = { ret: r5 === null ? null : typeof r5, npb: st.npb === undefined ? null : typeof st.npb };
  const N1 = getN(G, true); u.U1 = { after: N1 && N1.ci4Mode, made: !!(N1 && N1 !== N0 && N1.L && N1.L.teams) };
  st.npb = N0; getN(G, true);
  return { U1_new_league_strict: [u.U1.after === 'strict' && u.U1.made, u.U1], U2_existing_keyless_stays: [u.U2.after === null && u.U2.same, u.U2], U3_create_false_untouched: [u.U3.after === null, u.U3],
    U4_shadow_stays: [u.U4.after === 'shadow', u.U4], U5_no_league_create_false: [u.U5.ret === null && u.U5.npb === null, u.U5] };
}
// okN の単体：N.L.players を配列にした（壊れた）リーグ
async function okNUnit(hd) {
  const H = mk(hd, 601); await must(H, 'newSeason', { team: 'G' });
  const G = H.G, st = G.state, getN = H.ev('getN'), N0 = st.npb;
  N0.L.players = Object.values(N0.L.players); delete N0.ci4Mode;   // 配列の players・キー無し
  const rF = getN(G, false);
  const createFalse = { ret: rF === null ? null : typeof rF, same: st.npb === N0, key: st.npb && st.npb.ci4Mode !== undefined ? st.npb.ci4Mode : null, arr: !!(st.npb && st.npb.L && Array.isArray(st.npb.L.players)) };
  const rT = getN(G, true);
  const createTrue = { rebuilt: !!rT && rT !== N0 && st.npb === rT, playersObj: isO(rT && rT.L && rT.L.players), teamsObj: isO(rT && rT.L && rT.L.teams), nPlayers: rT && rT.L && isO(rT.L.players) ? Object.keys(rT.L.players).length : 0,
    key: rT && rT.ci4Mode !== undefined ? rT.ci4Mode : null, getCi4Mode: await mo(H) };
  // 参考：N.L.teams を配列にしたリーグ（create 真）
  const N2 = st.npb; N2.L.teams = Object.values(N2.L.teams); delete N2.ci4Mode; const r3 = getN(G, true);
  const teamsArr = { rebuilt: !!r3 && r3 !== N2 && st.npb === r3, key: r3 && r3.ci4Mode !== undefined ? r3.ci4Mode : null };
  return { createFalse, createTrue, teamsArrRef: teamsArr };
}
(async () => {
  fs.mkdirSync(W, { recursive: true });
  // ---- T2：newSeason の4つの別々の設定 ----
  { const LG12 = ['G', 'T', 'D', 'YB', 'C', 'S', 'H', 'L', 'F', 'M', 'Bu', 'BW'];
    const cases = [
      { tag: 'G_2004', cfg: { team: 'G' }, year: 2004 },
      { tag: 'T_2011', cfg: { team: 'T', leagueYear: 2011 }, year: 2011 },
      { tag: 'H_2007', cfg: { team: 'H', leagueYear: 2007 }, year: 2007 },
      { tag: 'custom_C_2016_events', cfg: { team: 'C', name: '試験 監督', league: Object.fromEntries(LG12.map(t => [t, 2016])), events: 'on', luckyZone: true, games: 130, doubleHeader: true, ceDH: 'on', extraInnings: 15 }, year: 2016, wantEvents: true },
    ], out = [];
    for (const c of cases) {
      const H = mk(hdNew, 601); const r = await must(H, 'newSeason', c.cfg); const m = await mo(H), N = H._N(), st = H.G.state;
      const date0 = H._dateOfDay(st.day); let C = {}; try { const x = H.ev('npbCfg')(N); C = { lucky: x.lucky, dblh: x.dblh, ceDH: x.ceDH, games: x.games }; } catch (e) { C = { err: String(e) }; }
      const optEv = N.opt ? N.opt.ev : null;
      const before = { mode: m.mode, inSave: m.inSave, key: N.ci4Mode === undefined ? null : N.ci4Mode, myGames: H._myGames(N), Sy: N.S ? N.S.y : null };
      const ad = await must(H, 'advanceExactGames', { n: 1 }); const m2 = await mo(H), N2 = H._N();
      const after = { mode: m2.mode, inSave: m2.inSave, Sy: N2.S ? N2.S.y : null, date: H._date(), myGames: H._myGames(N2), gamesAdvanced: ad.gamesAdvanced, advWarnings: ad.warnings || [] };
      out.push({ tag: c.tag, cfg: c.cfg, team: c.cfg.team, year: c.year, wantEvents: !!c.wantEvents, lgYear: st.lgYear == null ? null : st.lgYear, day: st.day, date0, yearDate: date0 ? Number(date0.slice(0, 4)) : null,
        optEv, events: optEv != null && optEv !== 'off', npbCfg: C, warnings: r.warnings || [], before, after }); lap('T2 ' + c.tag); }
    const distinct = new Set(out.map(x => JSON.stringify(x.cfg))).size === 4 && new Set(out.map(x => [x.team, x.yearDate, x.events].join('/'))).size === 4;
    const ok = distinct && out.every(x => x.before.mode === 'strict' && x.before.inSave === true && x.before.key === 'strict' && x.before.myGames === 0 && x.yearDate === x.year && (x.year === 2004 ? (x.lgYear == null || x.lgYear === 2004) : x.lgYear === x.year)
      && x.after.Sy === x.year && x.after.mode === 'strict' && x.after.myGames >= 1 && !x.warnings.length && x.events === x.wantEvents);
    put('T2_newSeason_strict', ok, { distinct, cases: out });
    // 参考：1回目の回で、新しいペナントから advanceExactGames {n:1} が自分の試合を 2 つ進めた（myGames 2）。土台でも同じかを見る（この版の変更と関係があるか）
    { const H = mk(hdBase, 601); await must(H, 'newSeason', { team: 'G' }); const ad = await must(H, 'advanceExactGames', { n: 1 }); ref.baseAdvance1 = { myGames: H._myGames(H._N()), gamesAdvanced: ad.gamesAdvanced, steps: ad.steps, roundSteps: ad.roundSteps, daySteps: ad.daySteps, date: H._date(), warnings: ad.warnings || [] }; } }
  // ---- T3：新版と土台、既定（strict）と legacy ----
  { const rows = [];
    for (const [y, seed] of [[2004, 601], [2011, 602]]) for (const mode of ['default', 'legacy']) {
      const row = { y, seed, mode };
      for (const [v, hd] of [['new', hdNew], ['base', hdBase]]) {
        const H = mk(hd, seed); await must(H, 'newSeason', cfgOf('G', y)); if (mode === 'legacy') await must(H, 'setCi4Mode', { mode: 'legacy' });
        const m0 = await mo(H); await must(H, 'advanceExactGames', { n: GAMES }); const m1 = await mo(H);
        row[v] = { m0: m0.mode, i0: m0.inSave, m1: m1.mode, i1: m1.inSave, ...fp(H) }; }
      const em = mode === 'default' ? 'strict' : 'legacy', ei = mode === 'default';
      row.modeOk = ['new', 'base'].every(v => row[v].m0 === em && row[v].i0 === ei && row[v].m1 === em && row[v].i1 === ei && row[v].hasKey === ei);
      row.same = row.new.save === row.base.save && row.new.rng === row.base.rng && row.new.myGames === GAMES && row.base.myGames === GAMES;
      rows.push(row); lap(`T3 ${y}/${seed}/${mode}`); }
    put('T3_same_as_base', rows.length === 4 && rows.every(x => x.same && x.modeOk), rows); }
  // ---- T4：土台のキーの無いセーブを新版で読む ----
  { const f0 = path.join(W, 'base_keyless.json'), G0 = 3;
    const B0 = mk(hdBase, 601); await must(B0, 'newSeason', { team: 'G' }); await must(B0, 'setCi4Mode', { mode: 'legacy' }); const mB0 = await mo(B0); await must(B0, 'advanceExactGames', { n: G0 }); await must(B0, 'exportSave', { path: f0 });
    const fi = fileHash(f0);
    const B1 = mk(hdBase, 601); await must(B1, 'loadSave', { path: f0 }); const baseLoad = await mo(B1); await must(B1, 'advanceExactGames', { n: G4 }); const fb = fp(B1), baseAfter = await mo(B1);
    const N1 = mk(hdNew, 601); await must(N1, 'loadSave', { path: f0 }); const newLoad = await mo(N1); await must(N1, 'advanceExactGames', { n: G4 }); const fn = fp(N1), newAfter = await mo(N1);
    try { fs.unlinkSync(f0); } catch (e) { }
    const w = { made: mB0, file: fi, fileHasKey: fi.hasKey, games0: G0, baseLoad, baseAfter, newLoad, newAfter, base: fb, new: fn, same: fn.save === fb.save && fn.rng === fb.rng, removed: !fs.existsSync(f0) };
    put('T4_old_save_legacy', !fi.hasKey && mB0.mode === 'legacy' && newLoad.mode === 'legacy' && newLoad.inSave === false && newAfter.mode === 'legacy' && newAfter.inSave === false && baseLoad.mode === 'legacy'
      && w.same && !fn.hasKey && !fb.hasKey && fn.myGames === G0 + G4 && fb.myGames === fn.myGames, w); lap('T4'); }
  // ---- T5：okN の単体＋U1〜U5 ----
  { const un = await uTests(hdNew); for (const [k, [ok, w]] of Object.entries(un)) put(k, ok, w);
    const ub = await uTests(hdBase); ref.uBase = Object.fromEntries(Object.entries(ub).map(([k, [ok, w]]) => [k, { ok, w }]));
    const nw = await okNUnit(hdNew), bs = await okNUnit(hdBase);
    const cfOk = x => x.createFalse.ret === null && x.createFalse.same && x.createFalse.key === null && x.createFalse.arr;
    const rbOk = x => x.createTrue.rebuilt && x.createTrue.playersObj && x.createTrue.nPlayers > 100;
    const ok = rbOk(nw) && nw.createTrue.key === 'strict' && nw.createTrue.getCi4Mode.mode === 'strict' && nw.createTrue.getCi4Mode.inSave === true && cfOk(nw)
      && rbOk(bs) && bs.createTrue.key === null && bs.createTrue.getCi4Mode.mode === 'legacy' && bs.createTrue.getCi4Mode.inSave === false && cfOk(bs)
      && Object.values(un).every(([o]) => o);
    put('T5_okN', ok, { new: nw, base: bs }); lap('T5'); }
  const o = { tool: 'b2a6_hl', ver: 1, hdNew: path.basename(path.resolve(hdNew)), hdBase: path.basename(path.resolve(hdBase)), games: GAMES, games4: G4, ...R, why, ref, sec: secs() };
  fs.writeFileSync(outF, JSON.stringify(o, null, 1));
  console.log('B2A6_HL', Object.values(R).filter(Boolean).length + '/' + Object.keys(R).length, 'FAIL', Object.keys(R).filter(k => !R[k]).join(',') || 'none');
  process.exit(0);
})().catch(e => { console.error('ERR', e && e.stack || e); process.exit(1); });
