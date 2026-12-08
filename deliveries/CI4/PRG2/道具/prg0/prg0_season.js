// CI4 PRG2 PRG-0：1シーズンの記録を集める道具（計画 deliveries/CI4/PRG2/CI4_PRG2_PLAN.md §6 P2・P5・P6・P7・P9、§10 D7・D8）。ゲームのコードは変えない（読むだけ）。
// node prg0_season.js <headlessDir> <outPrefix> --mode strict|legacy [--year 2004] [--seed 601] [--team G] [--opts '{...}'] [--call 1|0] [--games 0（0＝シーズンの終わりまで）]
//  ・新しいシーズン → モード → AI の設定 → 自分の球団の試合を1試合ずつ進める（advanceExactGames 1）。
//  ・--call 1：新しく S.ai1035.recent に入った試合ごとに getPitchReasons（audit つき・tier standard）を呼び、行を <outPrefix>.games.jsonl.gz に書く（1行＝1試合）。
//    あわせてエンジンの中で D8 の (a)〜(d)・中央・分類・A（mode record で記録の文と同じか）を数える（__prg0chk。読むだけ。ci4Audit を写しで回すときだけ、
//    写しの理由の物に元の理由の判断のときの事実（CI4_DEEP の値）を引けるようにする。CI4_DEEP は WeakMap で、写しは数えたらすぐ捨てる。記録・セーブは変えない）。
//    20 試合ごとに：同じ試合を10回作る（メモを消して）・短文／標準／詳細の3つ（P9 のヘッドレスの分）。
//    gz の1行の rows の要素：[id, 守備の球団, 打席, 球, 打者の左右, forced, exception, 要求, 合意, 投手名, [[意味 ID, 文面 ID, 段, 主体, 全文, 1035 の記録の文, 照らしの成否, 理由, 候補の数, 全部除いた, 確かめの不成立, 確かめの不明]…], 投げる前の場面（before）]
//  ・--call 0：同じ進め方で、命令を呼ばない（P2 の「呼ぶ／呼ばない」の比べ・P12 の (a)）。
//  ・終わりに <outPrefix>.json：状態の指紋（セーブの文字の sha256・乱数の状態）・リーグの成績・数・時間。
//  書いた時刻はファイルの保存の時刻を見ること。
const fs = require('fs'), path = require('path'), crypto = require('crypto'), zlib = require('zlib');
const a = process.argv.slice(2), hd = a[0], outP = a[1], opt = (k, d) => { const i = a.indexOf('--' + k); return i > 1 ? a[i + 1] : d; };
const hh = s => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16);
const hr = () => Number(process.hrtime.bigint()) / 1e6;
const run = async (H, command, args) => { const r = await H.run({ command, args: args || {} }); if (!r || r.ok === false) throw new Error(command + ' ' + JSON.stringify(r && (r.error || r.err))); return r; };
const CHK = `window.__prg0chk = function (N, key) {
  const g = (N.S.ai1035.recent || []).find(x => x && x.key === key); if (!g) return null;
  const X = prg2Index(), M = prg2Game(g, 'select'), pname = id => { const p = N && N.L && N.L.players && N.L.players[id]; return p ? p.n : undefined; };
  const o = { rows: 0, reasons: 0, noOut: 0, a: 0, b: 0, bN: 0, c: { pitch: [0, 0], zone: [0, 0], pitcher: [0, 0] }, cEx: [], center: { slot: 0, words: 0, rows: 0, manualSlot: 0 }, cls: { exc: 0, excRows: 0, phase: 0 }, ex: [] };
  const cen = s => { try { return lvCourse(4, s); } catch (e) { return null; } };
  const viewO = { ...g, rows: [] }, viewN = { ...g, rows: [] };
  for (const x of g.rows) {
    if (!x) { viewO.rows.push(x); viewN.rows.push(x); continue; }
    const rs = Array.isArray(x.reason) ? x.reason : [], R = M.res.get(String(x.id)), out = R ? R.out : [];
    o.rows++; const ro = [], rn = [];
    if (x.exception) { o.cls.excRows++; if (out.length) o.cls.exc++; }
    const manual = (x.req && x.req[1] === 4) || (x.ag && x.ag[1] === 4);
    rs.forEach((r, j) => {
      o.reasons++; const y = out[j];
      const c0 = { ...r }; const d = CI4_DEEP.get(r); if (d) CI4_DEEP.set(c0, d); ro.push(c0);
      const c1 = { ...r, text: y ? y.text : r.text, template: y ? y.variantId : r.template }; if (d) CI4_DEEP.set(c1, d); rn.push(c1);
      if (!y) { o.noOut++; o.ex.length < 20 && o.ex.push({ k: 'noOut', id: x.id, j }); return; }
      if (y.meaningId !== 'R.' + r.code) { o.a++; o.ex.length < 20 && o.ex.push({ k: 'a', id: x.id, j }); }
      if ((y.phase === 'agreement') !== (r.phase === 'agreement')) o.cls.phase++;
      const T0 = X.tpl.get(r.template), T1 = X.tpl.get(y.variantId);
      if (!y.ok || !T0 || !T1) return;
      const l0 = prg2Capture(T0, r.text), l1 = prg2Capture(T1, y.text); o.bN++;
      if (!l0 || !l1 || T1.slots.some(k => l1[k] !== l0[k])) { o.b++; o.ex.length < 20 && o.ex.push({ k: 'b', id: x.id, j, l0, l1 }); return; }
      if (r.ca) {
        if (l1.pitch != null) { o.c.pitch[0]++; if (l1.pitch !== PT_N[r.ca[0]]) { o.c.pitch[1]++; o.cEx.length < 20 && o.cEx.push({ k: 'pitch', id: x.id, j, v: l1.pitch, want: PT_N[r.ca[0]] }); } }
        if (l1.zone != null) { o.c.zone[0]++; if (l1.zone !== lvCourse(r.ca[1], x.side)) { o.c.zone[1]++; o.cEx.length < 20 && o.cEx.push({ k: 'zone', id: x.id, j, v: l1.zone, want: lvCourse(r.ca[1], x.side) }); } }
      }
      if (l1.pitcher != null) { o.c.pitcher[0]++; if (l1.pitcher !== pname(x.p)) { o.c.pitcher[1]++; o.cEx.length < 20 && o.cEx.push({ k: 'pitcher', id: x.id, j, v: l1.pitcher, want: pname(x.p) }); } }
      if (l1.zone != null && l1.zone === cen(x.side)) { if (manual) o.center.manualSlot++; else { o.center.slot++; o.ex.length < 20 && o.ex.push({ k: 'center', id: x.id, j }); } }
      if (/中央|真ん中/.test(y.text) && !/中央|真ん中/.test(r.text)) o.center.words++;
    });
    if (!manual) o.center.rows++;
    viewO.rows.push({ ...x, reason: ro }); viewN.rows.push({ ...x, reason: rn });
  }
  const aud = v => { const A = ci4Audit({ S: { ai1035: { recent: [v] } }, L: N.L }, {}); const ck = {}; for (const c of A.checks) ck[c.id] = [c.n, c.fail, c.skip]; const cd = {}; for (const c of A.conds) cd[c.cond] = [c.n, c.fail, c.skip, c.deep, c.deepFail, c.diff]; return { ck, cd, deep: A.deep, reasons: A.reasons }; };
  o.d = { orig: aud(viewO), prg2: aud(viewN) };
  // A（D7）：文面を記録の文面に固定すると記録の文と同じか
  const MA = prg2Game(g, 'record'); let aN = 0, aBad = 0;
  for (const x of g.rows) { if (!x) continue; const R = MA.res.get(String(x.id)); if (!R) continue; (x.reason || []).forEach((r, j) => { const y = R.out[j]; aN++; if (!y || y.text !== r.text || y.variantId !== r.template) aBad++; }); }
  o.A = [aN, aBad];
  // P6（D8）：Repeat-8。窓＝同じ試合・同じ守備の球団の、記録の順で前の PRG2_WIN 行（理由の無い行もふくむ。prg2Game の窓と同じ数え方）。分母は cand ≥ 2 の理由。1035 の記録の文も同じ分母
  const rep = { win: PRG2_WIN, n: 0, prg2: 0, orig: 0, clPrg2: 0, clOrig: 0, excluded: 0, single: 0, singleRepPrg2: 0, singleRepOrig: 0, ex: [] }, wins = new Map();
  const cl = s => String(s || '').split('。').map(t => t.trim()).filter(Boolean).sort().join('|');
  for (const x of g.rows) { if (!x) continue; const R = M.res.get(String(x.id)), out = R ? R.out : [], rs = Array.isArray(x.reason) ? x.reason : [];
    const w = wins.get(x.team) || { p: [], o: [], cp: [], co: [] }, hp = new Set(w.p.flat()), ho = new Set(w.o.flat()), hcp = new Set(w.cp.flat()), hco = new Set(w.co.flat());
    out.forEach((y, j) => { const ot = rs[j] && typeof rs[j].text === 'string' ? rs[j].text : '';
      if (y.cand >= 2) { rep.n++; if (hp.has(y.text)) { rep.prg2++; rep.ex.length < 10 && rep.ex.push({ id: x.id, j, t: y.text.slice(0, 40), excl: y.excluded }); } if (ho.has(ot)) rep.orig++; if (hcp.has(cl(y.text))) rep.clPrg2++; if (hco.has(cl(ot))) rep.clOrig++; if (y.excluded) rep.excluded++; }
      else { rep.single++; if (hp.has(y.text)) rep.singleRepPrg2++; if (ho.has(ot)) rep.singleRepOrig++; } });
    w.p.push(out.map(y => y.text)); w.o.push(rs.map(r => r && typeof r.text === 'string' ? r.text : '')); w.cp.push(out.map(y => cl(y.text))); w.co.push(rs.map(r => cl(r && r.text)));
    for (const k of ['p', 'o', 'cp', 'co']) if (w[k].length > PRG2_WIN) w[k].shift();
    wins.set(x.team, w); }
  o.rep = rep;
  return JSON.parse(JSON.stringify(o));
};`;
(async () => {
  const mode = opt('mode', 'legacy'), year = Number(opt('year', 2004)), seed = Number(opt('seed', 601)), team = opt('team', 'G'), opts = opt('opts', null), call = opt('call', '1') === '1', maxG = Number(opt('games', 0));
  const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
  const H = new DotHeadless({ seed, quiet: true }), cfg = { team }; if (year !== 2004) cfg.leagueYear = year;
  const t0 = hr();
  await run(H, 'newSeason', cfg);
  if (mode !== 'legacy') await run(H, 'setCi4Mode', { mode });
  if (opts) { const N = H._N(); N.gopt = Object.assign({}, N.gopt || {}, JSON.parse(opts)); }
  const has = call ? !!H.ev('typeof hlPrg2 === "function"') : false;
  if (call && !has) throw new Error('このエンジンに hlPrg2 が無い（--call 0 で回すこと）');
  if (call) H.ev(CHK);
  const gz = call ? zlib.createGzip({ level: 6 }) : null, ws = call ? fs.createWriteStream(outP + '.games.jsonl.gz') : null; if (gz) gz.pipe(ws);
  const seen = new Set(), agg = { games: 0, lost: 0, steps: 0, rows: 0, reasons: 0, noOut: 0, callMs: [], chkMs: [], a: 0, b: 0, bN: 0, c: { pitch: [0, 0], zone: [0, 0], pitcher: [0, 0] }, cEx: [], center: { slot: 0, words: 0, rows: 0, manualSlot: 0 },
    cls: { exc: 0, excRows: 0, phase: 0, forcedRows: 0, forcedNotM: 0, actorBad: 0 }, ex: [], A: [0, 0], rep: { n: 0, prg2: 0, orig: 0, clPrg2: 0, clOrig: 0, excluded: 0, single: 0, singleRepPrg2: 0, singleRepOrig: 0, ex: [] }, d: { orig: {}, prg2: {}, origCond: {}, prg2Cond: {}, deep: { orig: {}, prg2: {} } }, p9: { checked: 0, sameBad: 0, tierBad: 0, ex: [] } };
  const addArr = (dst, k, v) => { const t = dst[k] || (dst[k] = v.map(() => 0)); v.forEach((x, i) => { t[i] += x || 0; }); };
  let lastAdv = null;
  for (let step = 0; step < 400; step++) {
    if (maxG && agg.games + agg.lost >= maxG) break;
    const r = await run(H, 'advanceExactGames', { n: 1 }); agg.steps++; lastAdv = r;
    if (!r.gamesAdvanced) break;
    if (!call) continue;
    const N = H._N(), rec = (N.S.ai1035 && N.S.ai1035.recent) || [], fresh = rec.filter(g => g && !seen.has(g.key));
    agg.lost += Math.max(0, r.gamesAdvanced - fresh.length);
    for (const g of fresh) {
      seen.add(g.key);
      const c0 = hr(), P = await run(H, 'getPitchReasons', { game: g.key, tier: 'standard' }), c1 = hr(); agg.callMs.push(c1 - c0);
      const G = P.games[0]; if (!G) continue;
      const k0 = hr(), C = H.ev('window.__prg0chk')(N, g.key), k1 = hr(); agg.chkMs.push(k1 - k0);
      agg.games++; agg.rows += C.rows; agg.reasons += C.reasons; agg.noOut += C.noOut; agg.a += C.a; agg.b += C.b; agg.bN += C.bN; agg.A[0] += C.A[0]; agg.A[1] += C.A[1];
      for (const k of ['pitch', 'zone', 'pitcher']) { agg.c[k][0] += C.c[k][0]; agg.c[k][1] += C.c[k][1]; }
      for (const k of Object.keys(agg.center)) agg.center[k] += C.center[k];
      for (const k of Object.keys(agg.rep)) if (k !== 'ex') agg.rep[k] += C.rep[k] || 0; for (const e of C.rep.ex) if (agg.rep.ex.length < 30) agg.rep.ex.push({ game: g.key, ...e });
      agg.cls.exc += C.cls.exc; agg.cls.excRows += C.cls.excRows; agg.cls.phase += C.cls.phase;
      for (const e of C.cEx) if (agg.cEx.length < 40) agg.cEx.push({ game: g.key, ...e });
      for (const e of C.ex) if (agg.ex.length < 40) agg.ex.push({ game: g.key, ...e });
      for (const v of ['orig', 'prg2']) { for (const [k, x] of Object.entries(C.d[v].ck)) addArr(agg.d[v], k, x); for (const [k, x] of Object.entries(C.d[v].cd)) addArr(agg.d[v + 'Cond'], k, x); for (const [k, x] of Object.entries(C.d[v].deep)) if (typeof x === 'number') agg.d.deep[v][k] = (agg.d.deep[v][k] || 0) + x; }
      // 主体（forced は M、ほかは要求 C・合意 P）
      const rows = G.rows.map(x => { if (x.forced) agg.cls.forcedRows++;
        for (const y of x.reasons) { const want = x.forced ? 'M' : y.phase === 'agreement' ? 'P' : 'C'; if (y.actor !== want) { agg.cls.actorBad++; if (x.forced) agg.cls.forcedNotM++; } }
        return [x.id, x.team, x.pa, x.n, x.side, x.forced ? 1 : 0, x.exception, x.req, x.ag, x.pitcher, x.reasons.map(y => [y.meaningId, y.variantId, y.phase, y.actor, y.full, y.orig, y.ok ? 1 : 0, y.why, y.cand, y.excluded ? 1 : 0, y.audit ? y.audit.fail : null, y.audit ? y.audit.skip : null]), x.before || null]; });
      gz.write(JSON.stringify({ key: G.key, y: G.y, round: G.round, day: G.day, home: G.home, away: G.away, rowsAll: G.rowsAll, n: G.n, rows }) + '\n');
      // P9（ヘッドレス）：20 試合ごとに、メモを消して同じ試合を10回・3つの表示の量
      if (agg.games % 20 === 1) {
        const ref = JSON.stringify((await run(H, 'getPitchReasons', { game: g.key, tier: 'standard', audit: false })).games[0].rows); let same = 0;
        for (let i = 0; i < 10; i++) { H.ev('PRG2_MEMO.clear()'); const s = JSON.stringify((await run(H, 'getPitchReasons', { game: g.key, tier: 'standard', audit: false })).games[0].rows); if (s === ref) same++; }
        const sig = rs => rs.map(x => x.reasons.map(y => [y.meaningId, y.variantId, y.phase, y.full].join('|')).join('/')).join('\n'); let tb = 0; const s0 = sig(JSON.parse(ref));
        for (const tier of ['short', 'detail']) { const s = sig((await run(H, 'getPitchReasons', { game: g.key, tier, audit: false })).games[0].rows); if (s !== s0) tb++; }
        agg.p9.checked++; if (same !== 10) { agg.p9.sameBad++; agg.p9.ex.push({ game: g.key, same }); } if (tb) { agg.p9.tierBad++; agg.p9.ex.push({ game: g.key, tierDiff: tb }); }
      }
    }
  }
  if (gz) { await new Promise(res => { ws.on('finish', res); gz.end(); }); }
  // 状態の指紋とリーグの成績（b2a_season.js と同じ数え方）
  const N = H._N(), S = N.S, B = H.ev('B'), Pp = H.ev('Pp'), sum = (tab, idx) => { let x = 0; for (const r of Object.values(tab || {})) if (Array.isArray(r)) x += Number(r[idx]) || 0; return x; };
  const bt = k => sum(S.bs, B[k]), pt = k => sum(S.ps, Pp[k]); const PA = bt('PA'), BB = bt('BB'), K = bt('K'), HR = bt('HR'), R = bt('R'), OUT = pt('OUT'), ER = pt('ER'), GS = pt('GS');
  const lg = { PA, BB, K, HR, R, OUT, ER, teamGames: GS, bbPA: PA ? BB / PA : null, kPA: PA ? K / PA : null, hrPA: PA ? HR / PA : null, era: OUT ? ER * 27 / OUT : null, rG: GS ? R / GS : null };
  const t1 = hr(), q = xs => { const s = xs.slice().sort((p, q) => p - q); const at = f => s.length ? s[Math.min(s.length - 1, Math.floor(f * s.length))] : null; return { n: s.length, p50: at(0.5), p95: at(0.95), p99: at(0.99), max: s.length ? s[s.length - 1] : null, sum: s.reduce((p, q) => p + q, 0) }; };
  let dict = null; if (call) dict = (await run(H, 'getReasonDictionary', {}));
  const o = { hd: path.basename(hd), mode, year, seed, team, opts: opts ? JSON.parse(opts) : null, call, fp: { save: hh(H.saveText()), rng: String(H._rngState()), saveBytes: Buffer.byteLength(H.saveText()) }, lg,
    lastDate: lastAdv && lastAdv.nextDate, agg: { ...agg, callMs: q(agg.callMs), chkMs: q(agg.chkMs) }, dict: dict ? { registered: dict.registered, meanings: dict.meanings, stats: dict.stats, memo: dict.memo } : null,
    errors: (H.errors || []).slice(0, 20), ms: Math.round(t1 - t0) };
  fs.writeFileSync(outP + '.json', JSON.stringify(o));
  console.log('PRG0_SEASON', o.hd, mode, year, seed, call ? 'call' : 'nocall', `games=${agg.games} lost=${agg.lost} rows=${agg.rows} reasons=${agg.reasons} a=${agg.a} b=${agg.b}/${agg.bN} c=${JSON.stringify(agg.c)} center=${JSON.stringify(agg.center)} A=${agg.A} rep8=${agg.rep.prg2}/${agg.rep.orig}/${agg.rep.n} p9=${agg.p9.sameBad}/${agg.p9.tierBad}/${agg.p9.checked}`, 'fp', o.fp.save, `${o.ms}ms`);
  process.exit(0);
})().catch(e => { console.error('ERR', e && e.stack || e); process.exit(1); });
