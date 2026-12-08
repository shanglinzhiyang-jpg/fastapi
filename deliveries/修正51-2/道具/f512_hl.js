// 修正51-2 の試験の道具（ヘッドレス）。計画：deliveries/修正51-2/修正51-2_計画.md §2。書いた時刻はファイルの保存の時刻を見ること。
// 使い方：
//   node f512_hl.js run    <headlessDir> <tag> <作業フォルダ> [日数=5]   … 種 21・巨人・advanceGames 2 → 試合采配を「日数」日。s0（采配の前）・s1（1日目のあと）・e（終わり）のセーブと info を書く（F512-T2・T3 の元）
//   node f512_hl.js judge  <作業フォルダ> <新tag> <前tag> <out.json>     … F512-T2・T3 の判定（エンジンを使わない）
//   node f512_hl.js t6     <新headless> <前headless> <作業フォルダ> <前tag> <out.json> … F512-T6
//   node f512_hl.js t5     <新headless> <作業フォルダ> <新tag> <out.json> … F512-T5（イニングの保存からの再開）
//   node f512_hl.js t4     <新headless> <作業フォルダ> <out.json> [種の始め=21] [種の終わり=40] … F512-T4（ダブルヘッダー）
//   node f512_hl.js t10    <新headless> <1シーズンのセーブ> <out.json>   … F512-T10（毎日の付けなおしの時間）
const fs = require('fs'), path = require('path');
const [mode, ...A] = process.argv.slice(2);
const load = hd => require(path.resolve(hd) + '/headless-api.js').DotHeadless;
const run = (H, command, args) => H.run({ command, args: args || {} });
const must = (r, w) => { if (!r || r.ok === false) throw new Error(w + ' ' + JSON.stringify(r && r.error)); return r; };
const SEED = 21, TEAM0 = 'G';
const isTmp = (g, y) => typeof g === 'string' && g.startsWith(`${y}-?-`);
const isHrFb = (g, y) => { if (typeof g !== 'string') return false; const m = g.split('-'); return m.length === 4 && m[0] === String(y) && /^\d+$/.test(m[1]); };
const Yof = N => N.plog && N.plog.y ? N.plog.y[String(N.S.y)] : null;
const HRof = N => N.hrp && N.hrp.y ? N.hrp.y[String(N.S.y)] : null;
const liveGames = N => { const G = (N.S.tm && N.S.tm.games) || {}; return Object.keys(G).filter(k => G[k] && G[k].live).map(k => ({ gid: k, r: G[k].r, h: G[k].h, a: G[k].a, d: G[k].d, s: G[k].s, k: G[k].k, f: G[k].f })); };
async function liveDay(H) {
  const N0 = H._N(), d0 = N0.S.done; let r = await run(H, 'liveStart', { notify: ['every'] });
  if (!r || r.ok === false) return { ok: false, error: r && r.error, d0 };
  let i = 0; while (r && !r.done && r.ok !== false && i++ < 900) r = await run(H, 'liveCommand', { command: {} });
  return { ok: !!(r && r.done), steps: i, d0, d1: H._N().S.done, error: r && r.ok === false ? r.error : null };
}
// 数える：球団・相手球団・月の絞り込み（読み手 plogPred）と、試合采配の試合の球（自分の球団が投げた・打った）
function counts(H, liveRound) {
  const N = H._N(), y = N.S.y, my = H._myTeam(N), C = H.ev('plogCols')(N, y); if (!C) return null; H.ev('plogPrep')(C);
  const pred = f => { const p = H.ev('plogPred')(N, C, f); let n = 0; for (let i = 0; i < C.np; i++) if (p(i)) n++; return n; };
  const Y = Yof(N), tmp = `${y}-?-${liveRound}`, lg = liveGames(N).find(g => g.r === liveRound);
  const gi = Y.g.findIndex(G => G && (G.g === tmp || (lg && G.g === lg.gid))); const month = lg ? H.ev('plogMonth')(lg.d) : null;
  let n = 0, fldMy = 0, batMy = 0; if (gi >= 0 && lg) for (let i = 0; i < C.np; i++) { const a = C.P.pa[i]; if (C.A.g[a] !== gi) continue; n++; const bot = C.A.bot[a]; const fld = bot ? lg.a : lg.h, bat = bot ? lg.h : lg.a; if (fld === my) fldMy++; if (bat === my) batMy++; }
  return { my, month, team: pred({ team: my }), bteam: pred({ bteam: my }), monthN: month ? pred({ month: String(month) }) : null, live: { gi, n, fldMy, batMy } };
}
function snap(H) {
  const N = H._N(), y = N.S.y, Y = Yof(N), HR = HRof(N);
  const G = Y ? Y.g.map((g, i) => ({ i, g: g.g, d: g.d, h: g.h, a: g.a, n: g.n, sl: (g.s || '').length, xl: typeof g.x === 'string' ? g.x.length : null, xo: g.xo == null ? null : g.xo, xb: g.xb || 0 })) : [];
  const hr = HR ? HR.r.map((r, j) => ({ j, g: r[0], d: r[1], bot: r[3], bid: r[8], pid: r[7] })) : [];
  const live = liveGames(N), hrb = HR ? HR.r.map((r, j) => ({ j, g: r[0], text: (() => { try { return H.ev('hrbGame')(N, r); } catch (e) { return 'ERR ' + e.message; } })() })) : [];
  return { y, done: N.S.done, my: H._myTeam(N), on: Y && Y.on, tmpG: G.filter(g => isTmp(g.g, y)).length, hrFb: hr.filter(h => isHrFb(h.g, y)).length, G, hr, hrb, live, log: (N.S.log || []).map(e => e && { r: e.r, o: e.o, s: e.s, h: e.h }) };
}
const exportTo = async (H, f) => must(await run(H, 'exportSave', { path: f }), 'export ' + f);
const readState = f => { const d = JSON.parse(fs.readFileSync(f, 'utf8')); return { state: d.state, rng: d.meta && d.meta.rng, clock: d.meta && d.meta.clock }; };
// 2つのセーブのちがう所（パスの一覧、最大 lim）
function diffPaths(a, b, p, out, lim) {
  if (out.length >= lim) return;
  if (a === b) return; const ta = Array.isArray(a) ? 'arr' : typeof a, tb = Array.isArray(b) ? 'arr' : typeof b;
  if (ta !== tb || ta !== 'object' && ta !== 'arr' || a === null || b === null) { if (JSON.stringify(a) !== JSON.stringify(b)) out.push({ p: p.slice(), a: a === undefined ? '(なし)' : a, b: b === undefined ? '(なし)' : b }); return; }
  if (ta === 'arr') { const n = Math.max(a.length, b.length); for (let i = 0; i < n; i++) { p.push(i); diffPaths(a[i], b[i], p, out, lim); p.pop(); if (out.length >= lim) return; } return; }
  const ks = new Set([...Object.keys(a), ...Object.keys(b)]); for (const k of ks) { p.push(k); diffPaths(a[k], b[k], p, out, lim); p.pop(); if (out.length >= lim) return; }
}
// 許すちがい：付けなおした G の g・d・h・a、on.day、被本塁打の [0]。nb＝新しい版の state（試合采配の試合の一覧を読む）
function allowed(d, newState) {
  const p = d.p; const N = newState.npb, y = N && N.S && N.S.y, games = (N && N.S && N.S.tm && N.S.tm.games) || {};
  const liveByR = {}; for (const k of Object.keys(games)) { const g = games[k]; if (g && g.live && g.k === 'R') (liveByR[g.r] = liveByR[g.r] || []).push(k); }
  if (p[0] === 'npb' && p[1] === 'plog' && p[2] === 'y' && String(p[3]) === String(y) && p[4] === 'g' && ['g', 'd', 'h', 'a'].includes(p[6])) {
    const Gn = N.plog.y[String(y)].g[p[5]]; const L = games[Gn && Gn.g]; if (!L || !L.live) return false;
    if (p[6] === 'g') { const m = /^(\d+)-\?-(\d+)$/.exec(String(d.a)); return !!m && +m[2] === L.r && d.b === Gn.g; }
    return d.a === null && d.b === L[p[6]];
  }
  if (p[0] === 'npb' && p[1] === 'plog' && p[2] === 'y' && p[4] === 'on' && p[5] === 'day') return d.a === null;
  if (p[0] === 'npb' && p[1] === 'hrp' && p[2] === 'y' && String(p[3]) === String(y) && p[4] === 'r' && p[6] === 0) {
    if (!isHrFb(d.a, y)) return false; const m = String(d.a).split('-'), L = games[d.b]; return !!L && L.live && L.r === +m[1] && [L.h, L.a].includes(m[2]) && [L.h, L.a].includes(m[3]);
  }
  return false;
}
function cmpSaves(fNew, fOld) {
  const a = readState(fOld), b = readState(fNew), out = []; diffPaths(a.state, b.state, [], out, 400);
  const bad = out.filter(d => !allowed(d, b.state)), ok = out.length - bad.length;
  return { diffs: out.length, allowed: ok, bad: bad.slice(0, 20), rngSame: JSON.stringify(a.rng) === JSON.stringify(b.rng), clockSame: JSON.stringify(a.clock) === JSON.stringify(b.clock), truncated: out.length >= 400 };
}
const R = { mode, checks: [] }; let outF = null; const put = () => { if (outF) fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
const C = (id, d, ok, v) => { const st = ok === null ? 'INFO' : ok === 'UNV' ? 'UNVERIFIED' : ok ? 'PASS' : 'FAIL'; R.checks.push({ id, d, st, v }); console.log(st, id, JSON.stringify(v).slice(0, 900)); put(); };
(async () => {
  if (mode === 'run') {
    const [hd, tag, wd, nd] = A, days = +(nd || 5); fs.mkdirSync(wd, { recursive: true }); const D = load(hd), F = n => path.join(wd, `${tag}_${n}.json`);
    const H = new D({ seed: SEED, quiet: true }); must(await run(H, 'newSeason', { team: TEAM0 }), 'newSeason'); must(await run(H, 'advanceGames', { n: 2 }), 'adv2');
    await exportTo(H, F('s0')); const info = { hd: path.basename(path.resolve(hd)), days: [] };
    let got = 0, tries = 0; while (got < days && tries++ < days + 6) {
      const r = await liveDay(H); if (!r.ok) { info.days.push({ skip: 1, r }); must(await run(H, 'advanceGames', { n: 1 }), 'adv skip'); continue; }
      got++; const s = snap(H), c = counts(H, r.d0); info.days.push({ r, tmpG: s.tmpG, hrFb: s.hrFb, live: s.live, counts: c });
      if (got === 1) { await exportTo(H, F('s1')); info.s1 = s; }
      console.log('day', got, JSON.stringify({ r, tmpG: s.tmpG, hrFb: s.hrFb, counts: c }).slice(0, 600));
    }
    await exportTo(H, F('e')); info.e = snap(H); fs.writeFileSync(F('info'), JSON.stringify(info)); console.log('RUN_DONE', tag, got);
    return;
  }
  if (mode === 'judge') {
    const [wd, tn, to, of] = A; outF = of; const I = t => JSON.parse(fs.readFileSync(path.join(wd, `${t}_info.json`), 'utf8')), F = (t, n) => path.join(wd, `${t}_${n}.json`);
    const n = I(tn), o = I(to); R.new = n.hd; R.old = o.hd;
    // T2：1日目
    const s = n.s1, so = o.s1, L = s.live[0];
    C('F512-T2-pre', '直す前の版：1日目のあと仮の ID の G・4つに分かれる被本塁打の ID', null, { tmpG: so.tmpG, hrFb: so.hrFb });
    C('F512-T2a', '新しい版：1日目のあと、その年の仮の ID の G が 0', s.tmpG === 0, { tmpG: s.tmpG });
    const LG = L && s.G.find(g => g.g === L.gid);
    C('F512-T2b', '試合采配の試合の G の g が S.tm.games の live 1 の試合ID、d・h・a が同じ', !!(L && LG && LG.d === L.d && LG.h === L.h && LG.a === L.a) && s.live.length === 1, { live: L, G: LG });
    const cs = cmpSaves(F(tn, 's1'), F(to, 's1'));
    C('F512-T2c', '154 と 155 のセーブ（state・乱数・時計）が、付けなおした所のほかは同じ', cs.bad.length === 0 && cs.rngSame && cs.clockSame && !cs.truncated && cs.allowed > 0, cs);
    const cn = n.days[0].counts, co = o.days[0].counts;
    C('F512-T2d', '球団（自分の球団が投げた・打った）と月の絞り込みの球の数が、試合采配の試合の分だけ多い', cn.team - co.team === cn.live.fldMy && cn.bteam - co.bteam === cn.live.batMy && cn.monthN - co.monthN === cn.live.n && cn.live.n > 0, { new: cn, old: co });
    // T3：被本塁打（全部の日）
    const e = n.e, eo = o.e, liveIds = new Set(e.live.map(g => g.gid));
    const hrLive = e.hrb.filter(h => liveIds.has(h.g)), hrLiveOld = eo.hrb.filter(h => isHrFb(h.g, eo.y));
    if (!hrLive.length && !hrLiveOld.length) C('F512-T3', '試合采配の試合で本塁打が出なかった', 'UNV', { days: n.days.length });
    else {
      const chk = hrLive.map(h => { const g = e.live.find(x => x.gid === h.g), rec = e.hr[h.j], bat = rec.bot ? g.h : g.a, opp = bat === g.h ? g.a : g.h, my = bat === g.h ? g.s[0] : g.s[1], th = bat === g.h ? g.s[1] : g.s[0], word = my > th ? '勝ち' : my < th ? '負け' : '引き分け';
        return { j: h.j, g: h.g, text: h.text, want: `${word}（… ${my}－${th} …）`, ok: typeof h.text === 'string' && h.text.startsWith(word) && h.text.includes(` ${my}－${th} `), six: String(h.g).split('-').length === 6 }; });
      C('F512-T3', '試合采配の試合の本塁打：ID が本当の試合ID（6つに分かれる）、「場面と試合」の文がその試合の勝ち負け・点', e.hrFb === 0 && chk.length === hrLiveOld.length && chk.every(x => x.ok && x.six), { hrFb: e.hrFb, n: chk.length, nOldFallback: hrLiveOld.length, chk, oldTexts: hrLiveOld.map(h => ({ g: h.g, text: h.text })) });
    }
    C('F512-T2a-e', '新しい版：終わり（全部の日）でも仮の ID の G が 0', e.tmpG === 0 && e.live.every(g => e.G.some(G => G.g === g.gid && G.h === g.h && G.a === g.a && G.d === g.d)), { tmpG: e.tmpG, live: e.live.length, oldTmpG: eo.tmpG });
    const ce = cmpSaves(F(tn, 'e'), F(to, 'e'));
    C('F512-T2c-e', '終わりのセーブも、付けなおした所のほかは同じ', ce.bad.length === 0 && ce.rngSame && ce.clockSame && !ce.truncated, ce);
    return;
  }
  if (mode === 't6') {
    const [hdN, hdO, wd, to, of] = A; outF = of; const NEW = load(hdN), OLD = load(hdO), F = n => path.join(wd, n);
    const src = F(`${to}_s1.json`), s0 = F(`${to}_s0.json`);
    // (a)
    let H = new NEW({ seed: SEED, quiet: true }); must(await run(H, 'loadSave', { path: src }), 'load s1 new'); let b = snap(H); const tmpIdx = b.G.filter(g => isTmp(g.g, b.y)).map(g => g.i);
    must(await run(H, 'advanceGames', { n: 1 }), 'adv new'); let a = snap(H); await exportTo(H, F('t6a_new.json'));
    const fix = tmpIdx.map(i => { const g0 = b.G[i], g1 = a.G[i], L = a.live.find(x => x.gid === g1.g); return { i, before: g0.g, after: g1.g, ok: !!L && g1.d === L.d && g1.h === L.h && g1.a === L.a && g1.n === g0.n && g1.sl === g0.sl && g1.xl === g0.xl && g1.xo === g0.xo }; });
    C('F512-T6a', '前の版のセーブ（仮の ID あり）を開いて advanceGames 1：仮の ID 0・付けなおした G が S.tm.games と同じ・s・n・x は同じ・被本塁打の4つの ID 0', b.tmpG > 0 && a.tmpG === 0 && fix.every(x => x.ok) && a.hrFb === 0, { tmpBefore: b.tmpG, hrFbBefore: b.hrFb, tmpAfter: a.tmpG, hrFbAfter: a.hrFb, fix });
    H = null;
    let O = new OLD({ seed: SEED, quiet: true }); must(await run(O, 'loadSave', { path: src }), 'load s1 old'); must(await run(O, 'advanceGames', { n: 1 }), 'adv old'); await exportTo(O, F('t6b_old.json')); O = null;
    const cb = cmpSaves(F('t6a_new.json'), F('t6b_old.json'));
    C('F512-T6b', '同じセーブを 154 で進めたセーブと、付けなおした所のほかは同じ', cb.bad.length === 0 && cb.rngSame && cb.clockSame && !cb.truncated && cb.allowed > 0, cb);
    H = new NEW({ seed: SEED, quiet: true }); must(await run(H, 'loadSave', { path: s0 }), 'load s0 new'); must(await run(H, 'advanceGames', { n: 1 }), 'adv s0 new'); await exportTo(H, F('t6c_new.json')); H = null;
    O = new OLD({ seed: SEED, quiet: true }); must(await run(O, 'loadSave', { path: s0 }), 'load s0 old'); must(await run(O, 'advanceGames', { n: 1 }), 'adv s0 old'); await exportTo(O, F('t6c_old.json')); O = null;
    const cc = cmpSaves(F('t6c_new.json'), F('t6c_old.json'));
    C('F512-T6c', '仮の ID が無いセーブでは、154 と 155 で advanceGames 1 したセーブが全部同じ', cc.diffs === 0 && cc.rngSame && cc.clockSame, cc);
    return;
  }
  if (mode === 't5') {
    const [hdN, wd, tn, of] = A; outF = of; const NEW = load(hdN), F = n => path.join(wd, n), ref = JSON.parse(fs.readFileSync(F(`${tn}_info.json`), 'utf8')).s1;
    const L0 = ref.live[0], G0 = ref.G.find(g => g.g === L0.gid);
    let H = new NEW({ seed: SEED, quiet: true }); must(await run(H, 'loadSave', { path: F(`${tn}_s0.json`) }), 'load s0');
    let r = must(await run(H, 'liveStart', { notify: ['every'] }), 'liveStart'); let i = 0; while (r && !r.done && r.ok !== false && !(r.decision && r.decision.inning >= 4) && i++ < 900) r = await run(H, 'liveCommand', { command: {} });
    const V = H._live && H._live.V, k = V && V.ilJ ? V.ilJ.cks.findIndex(c => c.inn === 3 && !c.bottom) : -1; if (k < 0) throw new Error('3回表の頭の保存の位置が無い');
    let saved = null; const g0 = H.G.save; H.G.save = async () => { saved = H.saveText(); return true; }; try { await H.ev('ilsSave')(V, k); } finally { H.G.save = g0; }
    if (!saved) throw new Error('ilsSave がセーブを書かなかった'); fs.writeFileSync(F('t5_ils.json'), saved); H = null;
    H = new NEW({ seed: SEED, quiet: true }); must(await run(H, 'loadSave', { path: F('t5_ils.json') }), 'load ils');
    r = must(await run(H, 'liveStart', { notify: ['every'] }), 'liveStart resume'); i = 0; while (r && !r.done && r.ok !== false && i++ < 900) r = await run(H, 'liveCommand', { command: {} });
    const s = snap(H), L = s.live.find(x => x.r === L0.r), G = L && s.G.find(g => g.g === L.gid), N = H._N(), Yn = Yof(N), Gfull = Yn.g.find(g => g.g === (L && L.gid));
    const same = !!(G && G.g === G0.g && G.d === G0.d && G.h === G0.h && G.a === G0.a && G.n === G0.n && G.sl === G0.sl && G.xl === G0.xl);
    // s・x の中身も：F512-T2 の 155 の s1 のセーブの同じ G とくらべる
    const s1 = JSON.parse(fs.readFileSync(F(`${tn}_s1.json`), 'utf8')).state.npb.plog.y[String(s.y)].g.find(g => g.g === G0.g);
    const sameSX = !!(Gfull && s1 && Gfull.s === s1.s && Gfull.x === s1.x);
    C('F512-T5', 'イニングの保存から再開して最後まで：試合采配の G の g・d・h・a・s・n・x が止めずに進めたときと同じ', same && sameSX && s.tmpG === 0, { tmpG: s.tmpG, G, G0, sameSX, steps: i });
    return;
  }
  if (mode === 't4') {
    const [hdN, wd, of, s1, s2] = A; outF = of; const NEW = load(hdN); const lo = +(s1 || 21), hi = +(s2 || 40); R.searched = [];
    for (let seed = lo; seed <= hi; seed++) {
      const H = new NEW({ seed, quiet: true }); must(await run(H, 'newSeason', { team: TEAM0 }), 'newSeason'); let found = null, days = 0;
      for (; days < 160; days++) { const N = H._N(), S = N.S; if (!S) { const r0 = await run(H, 'advanceGames', { n: 1 }); if (!r0 || r0.ok === false) break; continue; } if (S.done >= S.N) break;   // 版3：newSeason の直後は N.S が無い（最初の試合で作られる）ので、1試合進めてから探す（版2はここでやめて、どの種も days 0 で終わった）。版4：版3はこの注を同じ行に書いたので、後ろの宣言まで注になった
        const my = H._myTeam(N), pairs = H.ev('p5Pairs')(N, S, S.done) || [], mine = pairs.filter(([h, a]) => h === my || a === my);
        if (mine.length >= 2) { found = { seed, day: days, r: S.done, pairs: mine }; break; } const r = await run(H, 'advanceGames', { n: 1 }); if (!r || r.ok === false) break; }
      R.searched.push({ seed, days, found: !!found }); put(); console.log('seed', seed, 'days', days, found ? 'FOUND ' + JSON.stringify(found) : '');
      if (!found) continue;
      const lr = await liveDay(H); const s = snap(H), Ls = s.live.filter(x => x.r === found.r), N = H._N(), games = N.S.tm.games;
      const dayGames = Object.keys(games).filter(k => games[k].k === 'R' && games[k].r === found.r && [games[k].h, games[k].a].includes(s.my));
      const ids = s.G.map(g => g.g), dup = ids.filter((g, i) => ids.indexOf(g) !== i);
      const liveG = Ls.length === 1 && s.G.find(g => g.g === Ls[0].gid), other = dayGames.filter(k => !games[k].live).map(k => ({ k, G: s.G.find(g => g.g === k) }));
      const firstFx = (N.S.tm.fx && N.S.tm.fx.byR && N.S.tm.fx.byR[found.r]) || null;
      C('F512-T4', 'ダブルヘッダーの日の試合采配：仮の ID 0・采配の試合の G が live 1 の試合ID・2つ目の試合の G は自分の試合ID・同じ試合ID の G が2つ無い', lr.ok && s.tmpG === 0 && !!liveG && liveG.h === Ls[0].h && liveG.a === Ls[0].a && dayGames.length === 2 && other.length === 1 && !!other[0].G && dup.length === 0,
        { found, lr, tmpG: s.tmpG, live: Ls, liveG, dayGames: dayGames.map(k => ({ k, live: games[k].live, dh: games[k].dh, r0: games[k].r0 })), other, dup, fx: firstFx });
      return;
    }
    C('F512-T4', 'ダブルヘッダーの日が見つからなかった', 'UNV', { searched: R.searched });
    return;
  }
  if (mode === 't10') {
    const [hdN, sv, of] = A; outF = of; const NEW = load(hdN); const H = new NEW({ seed: SEED, quiet: true }); must(await run(H, 'loadSave', { path: sv }), 'load');
    const N = H._N(), y = N.S.y, Y = Yof(N), f = H.ev('plogLvRepair'), t = () => { const a = process.hrtime.bigint(); f(N); return Number(process.hrtime.bigint() - a) / 1e6; };
    const med = v => { const s = v.slice().sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
    const a = []; for (let i = 0; i < 20; i++) a.push(t());
    const keep = Y.g.slice(0, 3).map(g => ({ g: g.g, h: g.h, a: g.a })); Y.g.slice(0, 3).forEach((g, i) => { g.g = `${y}-?-${900 + i}`; g.h = null; g.a = null; });
    const b = []; for (let i = 0; i < 20; i++) b.push(t()); Y.g.slice(0, 3).forEach((g, i) => Object.assign(g, keep[i]));
    C('F512-T10', '毎日の付けなおしの関数の時間（中央、ms）：仮の ID が無いとき・あるとき', med(a) <= 2 && med(b) <= 2, { games: Y.g.length, pitches: Y.n, liveGames: liveGames(N).length, noTmp: { med: med(a), max: Math.max(...a) }, withTmp: { med: med(b), max: Math.max(...b) } });
    return;
  }
  throw new Error('mode ' + mode);
})().then(() => { put(); process.exit(0); }).catch(e => { console.error('ERR', e && e.stack || e); C('ERROR', '道具の誤り', false, String(e && e.message || e)); process.exit(1); });   // 版2：終わったら止める（版1は RUN_DONE のあとヘッドレスの時計で終わらず、時間切れまで待った）
