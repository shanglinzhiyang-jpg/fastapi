// CI4 第2段.2b-3 の試験（ヘッドレス）：説明の直し（I-T4〜I-T7）と、生中継の途中で読む試験（I-T9）。計画：work/ci4e/CI4_S2_2b3_PLAN.md §2（基準は試験の前に決めた）。
// 書いた時刻はファイルの保存の時刻を見ること。node ci4_own3.js <headlessDir> <out.json> --save <save.json> [--games 2] [--seed 31] [--pa 15]
//   ・記録を書きかえる検査（I-T7）は別に開いた実行で行い、セーブしない（捨てる）。I-T7 は作った記録（本物の試合の行を写して 600 行にし、pitches を書きかえる）。
//   ・I-T9：同じセーブ・同じ種の2つの実行。A は生中継の途中（自分の試合の --pa 打席目以降で止まった所）で読み、B は読まない。
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const a = process.argv.slice(2), hd = a[0], outF = a[1], opt = k => { const i = a.indexOf('--' + k); return i > 0 ? a[i + 1] : null; };
const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
const hh = o => crypto.createHash('sha256').update(JSON.stringify(o === undefined ? null : o)).digest('hex').slice(0, 16);
const shaF = f => { try { return crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex'); } catch (e) { return null; } };
const body = r => { if (!r || typeof r !== 'object' || Array.isArray(r)) return r; const { ms, requestId, ...x } = r; return x; };
const R = { hd: path.basename(path.resolve(hd)), checks: [], data: {} }, put = () => fs.writeFileSync(outF, JSON.stringify(R, null, 1));
const C = (id, d, ok, v) => { const st = ok === null ? 'INFO' : ok === 'UNV' ? 'UNVERIFIED' : ok ? 'PASS' : 'FAIL'; R.checks.push({ id, d, st, v }); console.log(st, id, JSON.stringify(v).slice(0, 700)); put(); };
const cp = o => JSON.parse(JSON.stringify(o));
const seed = +(opt('seed') || 31), PA = +(opt('pa') || 15), games = +(opt('games') || 0), saveP = path.resolve(opt('save'));
async function open() { const H = new DotHeadless({ seed, quiet: true }); const r = await H.run({ command: 'loadSave', args: { path: saveP } }); if (r.ok === false) throw new Error('loadSave ' + JSON.stringify(r.error));
  if (games > 0) { const s = await H.run({ command: 'advanceGames', args: { n: games } }); if (s.ok === false) throw new Error('advanceGames ' + JSON.stringify(s.error)); } return H; }
const isOwn = (g, my) => g && (g.home === my || g.away === my);
const own = (H, args) => H.run({ command: 'getOwnSignHistory', args: args || {} });
(async () => {
  R.data.cond = { seed, games, pa: PA, save: path.basename(saveP), saveSha256: shaF(saveP), hd: R.hd, engineSha256: shaF(path.join(hd, 'engine.js')), apiSha256: shaF(path.join(hd, 'headless-api.js')), readmeSha256: shaF(path.join(hd, 'README.md')) };
  C('I-COND', '試験の条件（種・セーブ・エンジン・headless-api.js・README の sha256）', !!(R.data.cond.saveSha256 && R.data.cond.engineSha256 && R.data.cond.apiSha256), R.data.cond);
  const H = await open(); const N = () => H._need(), my = H._myTeam(N());
  const fp = () => ({ save: hh(H.saveText()), rng: String(H._rngState()), clk: String(H.w.__detGet ? H.w.__detGet() : null), ai: hh(N().S.ai1035 || null) });
  // ---- I-T4 ----
  const fb = fp(), r4 = await H.run({ command: 'getOwnBatterySign', args: {} }), fa = fp(), msg = String(r4.error && r4.error.message || '');
  const w4 = ['未対応', 'サインが決まったあと・投げる前', '生中継', '打席の前', 'まだ作られていない', 'getOwnSignHistory'];
  C('I-T4a', 'getOwnBatterySign が NOT_READY。文に「未対応」「サインが決まったあと・投げる前」「生中継」「打席の前」「まだ作られていない」「getOwnSignHistory」がある', r4.ok === false && r4.error && r4.error.code === 'NOT_READY' && w4.every(w => msg.includes(w)), { code: r4.error && r4.error.code, msg, missing: w4.filter(w => !msg.includes(w)) });
  C('I-T4b', '呼ぶ前と後で、セーブ・乱数・時計・1035 の記録が同じ', hh(fb) === hh(fa), { before: fb, after: fa });
  // ---- I-T5 ----
  const base = await own(H, {}), src = String(base.source || ''), rec = (N().S.ai1035 || {}).recent || [];
  const w5 = ['記録が詳しく残った試合の直近3つ', 'ふつうは自分の球団の試合だけ', '押し出される'];
  C('I-T5a', 'source に「記録が詳しく残った試合の直近3つ」「ふつうは自分の球団の試合だけ」「押し出される」があり、「のうち、記録が詳しく残った試合」が無い', base.ok !== false && w5.every(w => src.includes(w)) && !src.includes('のうち、記録が詳しく残った試合'), { source: src, missing: w5.filter(w => !src.includes(w)) });
  R.data.recent = rec.map(g => ({ key: g.key, home: g.home, away: g.away, rows: (g.rows || []).length, pitches: g.pitches })); R.data.log = N().ai1035Log == null ? null : N().ai1035Log;
  C('I-T5b', 'ふつうの設定のセーブで、recent の試合がすべて自分の球団の試合（説明と合っているかの確かめ）', rec.length > 0 && rec.every(g => isOwn(g, my)) && N().ai1035Log !== 'all', { my, ai1035Log: R.data.log, recent: R.data.recent });
  // ---- I-T6（README） ----
  const rd = fs.readFileSync(path.join(hd, 'README.md'), 'utf8'), at = rd.lastIndexOf('## CI4 第2段.2b：'), sec = at >= 0 ? rd.slice(at) : '';
  const w6 = ['記録が詳しく残った試合の直近3つ', 'ふつうは自分の球団の試合だけ', '最初のサインと同じとはかぎらない', 'いつも未対応（CI-311）として扱う', '`game`（省略可。試合の key の文字', '`v`（答えの形の版）', '`team:null`', 'key の無い試合'], n6 = ['行の `req` に残る', '自分の球団の直近3試合ではない'];
  C('I-T6', 'README の第2段.2b の節に決めた言葉があり、誤りの言葉が無い', !!sec && w6.every(w => sec.includes(w)) && n6.every(w => !sec.includes(w)), { missing: w6.filter(w => !sec.includes(w)), stillThere: n6.filter(w => sec.includes(w)), secChars: sec.length });
  // ---- I-T7（作った記録。別の実行・セーブしない） ----
  { const H2 = await open(); const N2 = H2._need(), my2 = H2._myTeam(N2), rec2 = N2.S.ai1035.recent, g0 = rec2.find(g => isOwn(g, my2)), r0 = g0.rows, p0 = g0.pitches, hadP = 'pitches' in g0;
    const pad = n => { const x = []; for (let i = 0; x.length < n; i++) x.push(cp(r0[i % r0.length])); return x; }, cv = () => { const x = H2.getOwnSignHistory({ game: g0.key }); return x && x.games && x.games[0] ? x.games[0].cut : 'none'; };
    g0.rows = pad(600); g0.pitches = 650; const c1 = cv(); g0.pitches = 600; const c2 = cv(); delete g0.pitches; const c3 = cv(); g0.pitches = 'x'; const c4 = cv();
    g0.rows = pad(599); delete g0.pitches; const c5 = cv();
    g0.rows = r0; if (hadP) g0.pitches = p0; else delete g0.pitches;
    C('I-T7a', '作った記録：行 600・pitches 650 → 真、600 → 偽、pitches 無し → null、pitches \'x\' → null、行 599・pitches 無し → 偽', c1 === true && c2 === false && c3 === null && c4 === null && c5 === false, { key: g0.key, c600_650: c1, c600_600: c2, c600_none: c3, c600_x: c4, c599_none: c5 });
    const real = (base.games || []).map(g => ({ key: g.key, cut: g.cut })), recM = new Map(rec.map(g => [g.key, g]));
    const exp = real.map(g => { const s = recM.get(g.key), n = (s.rows || []).length; return n < 600 ? false : Number.isFinite(Number(s.pitches)) && s.pitches !== null && s.pitches !== '' ? Number(s.pitches) > n : null; });
    C('I-T7b', '本物の記録の試合の cut が、記録の行と球の数から決めた値と同じ（どれも偽）', real.length > 0 && real.every((g, i) => g.cut === exp[i] && g.cut === false), { real, exp }); }
  // ---- I-T9（生中継の途中） ----
  const live = async withReads => { const L = await open(); const o = {}; const h0 = await own(L, {}); o.h0 = hh(body(h0)); o.h0keys = (h0.games || []).map(g => g.key);
    const ls = await L.run({ command: 'liveStart', args: { notify: ['every'] } }); o.liveStart = { ok: ls.ok, err: ls.error, decision: !!ls.decision, done: !!ls.done };
    let st = await L.run({ command: 'liveStatus', args: {} }), k = 0, lc = null;
    while (st.ok !== false && st.active && (st.pa || 0) < PA && k < 200) { lc = await L.run({ command: 'liveCommand', args: { command: { auto: 'both' } } }); if (lc.ok === false || lc.done) break; st = await L.run({ command: 'liveStatus', args: {} }); k++; }
    o.mid = { pa: st.pa, journal: st.journal, active: st.active, steps: k, done: !!(lc && lc.done), err: lc && lc.error };
    if (withReads) { const hm = await own(L, {}); o.hMid = hh(body(hm)); o.midKeys = (hm.games || []).map(g => g.key); let bad = 0; for (let i = 0; i < 100; i++) { const x = await own(L, {}); if (hh(body(x)) !== o.hMid) bad++; } o.badReads = bad; }
    lc = await L.run({ command: 'liveCommand', args: { command: { auto: 'both', notify: [] } } }); let n = 1;
    while (lc.ok !== false && !lc.done && n < 60) { lc = await L.run({ command: 'liveCommand', args: { command: { auto: 'both' } } }); n++; }
    o.live = { ok: lc.ok, done: !!lc.done, calls: n, err: lc.error }; o.game = hh(lc.game || body(lc)); o.save = hh(L.saveText()); o.rng = String(L._rngState());
    const ha = await own(L, {}), rc = (L._need().S.ai1035 || {}).recent || [], last = rc[rc.length - 1]; o.lastKey = last && last.key; o.lastOwn = isOwn(last, L._myTeam(L._need())); o.lastRows = last && (last.rows || []).length; o.afterKeys = (ha.games || []).map(g => g.key); return o; };
  const A = await live(true), B = await live(false); R.data.live = { A, B };
  C('I-T9a', `生中継の途中で止まった所が自分の試合の ${PA} 打席目以降（打席の数と記録の数を記録）`, A.liveStart.ok !== false && A.mid.active && A.mid.pa >= PA && !A.mid.done, A.mid);
  C('I-T9b', '途中で読んだ getOwnSignHistory の答えが liveStart の前と同じ（途中の試合の行が無い）。各 100 回で毎回同じ', A.hMid === A.h0 && A.badReads === 0 && !A.midKeys.includes(A.lastKey), { h0: A.h0, hMid: A.hMid, badReads: A.badReads, midKeys: A.midKeys, lastKey: A.lastKey });
  C('I-T9c', '読む A と読まない B で、試合の結果・終わったあとのセーブ・乱数が同じ', A.live.done && B.live.done && A.game === B.game && A.save === B.save && A.rng === B.rng, { A: { game: A.game, save: A.save, rng: A.rng, mid: A.mid }, B: { game: B.game, save: B.save, rng: B.rng, mid: B.mid } });
  C('I-T9d', '終わったあとの答えにその試合（自分の試合）が入る', A.live.done && A.lastOwn && A.afterKeys.includes(A.lastKey) && !A.h0keys.includes(A.lastKey), { lastKey: A.lastKey, lastRows: A.lastRows, before: A.h0keys, after: A.afterKeys });
  console.log('CI4_OWN3_DONE'); process.exit(process.exitCode || 0);
})().catch(e => { console.error(e); R.error = String(e && e.stack || e); put(); process.exit(2); });
