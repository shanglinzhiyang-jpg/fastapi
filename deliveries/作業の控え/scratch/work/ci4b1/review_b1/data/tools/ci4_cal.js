// CI4 本体B-1 の校正の道具（計画 deliveries/CI4/本体B/CI4_BODY_B_PLAN.md §7.2・§7.3・§7.8）。書いた時刻はファイルの保存の時刻を見ること。
// node ci4_cal.js <headlessDir> <out.json> --team G [--year 2004] --seed 101 [--games 0（0＝そのシーズンの公式戦を最後まで）] [--capture <out.jsonl.gz> [--every 4]]
//  ・newSeason（team・leagueYear）→ setCi4Mode shadow → advanceGames 1 を公式戦が終わるまでくり返す。1回ごとに getCi4Shadow で、その回に足された記録を読む
//    （1球の鍵 key で重なりを除く。読む前に上限で消えた数は要約の dropped の増えで数える）。
//  ・指標（§7.2）：(a) react.act の6区分の対数損失・Brier（結果の印 res を6区分に直す）。(b) 区分ごとの「その区分か否か」の予測を 10 の帯に分けた ECE を、
//    区分の実際の数の割合で重みをつけて合わせる（§7.8 で書いた定義）。(c) カウント 12 ごとの見逃し・空振り・ファウル・インプレーの予測の平均と実際（球数 200 以上のカウント）。
//    (d) 打席ごと：打席の最初の球の記録の model（walk・k・hr）を予測、打席の終わりの印（end：K・BB・HR）を実際として、リーグの割合を比べる。
//    参考：react.agr（合意した狙いの6区分）の対数損失・Brier も同じに出す。
//  ・--capture：試験の道具の側で leadCommit を外から包み（ゲームのコードは変えない）、N のある試合の球の every 球に1球、_test.view の写しと実投球・結果の印を
//    gzip の JSONL に書く（係数合わせの場面。§7.3）。敬遠の指示の球（d.reason==='ibb'）は書かない。包みは view を読むだけで、引数・戻り値・例外を変えない。
const fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto');
const a = process.argv.slice(2), hd = a[0], outF = a[1], opt = (k, d) => { const i = a.indexOf('--' + k); return i > 0 ? a[i + 1] : d; };
if (!hd || !outF) { console.error('usage: node ci4_cal.js <headlessDir> <out.json> --team G [--year 2004] --seed 101 [--games 0] [--capture f.jsonl.gz [--every 4]]'); process.exit(2); }
const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
const run = (H, command, args) => H.run({ command, args: args || {} });
const must = (r, w) => { if (!r || r.ok === false) throw new Error(w + ' ' + JSON.stringify(r && (r.error || r.err))); return r; };
const hh = o => crypto.createHash('sha256').update(JSON.stringify(o === undefined ? null : o)).digest('hex').slice(0, 16);
const CLS = { ball: 0, strike: 1, swing: 2, foul: 3, hbp: 4, inplay: 5 }, CN = ['ball', 'called', 'whiff', 'foul', 'hbp', 'inplay'];
const EPS = 1e-6;
function Acc() { return { n: 0, ll: 0, br: 0, ece: Array.from({ length: 6 }, () => Array.from({ length: 10 }, () => [0, 0, 0])), cnt: Array.from({ length: 6 }, () => 0) }; }
function accAdd(A, p, k) {
  let s = 0; for (let c = 0; c < 6; c++) s += Math.max(0, p[c]);
  const q = p.map(x => Math.max(0, x) / (s || 1));
  A.n++; A.ll += -Math.log(Math.max(EPS, q[k])); A.cnt[k]++;
  for (let c = 0; c < 6; c++) { const y = c === k ? 1 : 0; A.br += (q[c] - y) ** 2; const b = Math.min(9, Math.floor(q[c] * 10)), E = A.ece[c][b]; E[0]++; E[1] += q[c]; E[2] += y; }
}
function accOut(A) {
  if (!A.n) return null; const per = [];
  for (let c = 0; c < 6; c++) { let e = 0; for (const [n, sp, sy] of A.ece[c]) if (n) e += (n / A.n) * Math.abs(sp / n - sy / n); per.push(e); }
  const w = A.cnt.map(x => x / A.n), ece = per.reduce((s, e, c) => s + w[c] * e, 0);
  return { n: A.n, logLoss: A.ll / A.n, brier: A.br / A.n, ece, ecePer: Object.fromEntries(CN.map((c, i) => [c, per[i]])), actualShare: Object.fromEntries(CN.map((c, i) => [c, w[i]])) };
}
(async () => {
  const team = opt('team', 'G'), year = Number(opt('year', 2004)), seed = Number(opt('seed', 101)), games = Number(opt('games', 0)), capF = opt('capture', null), every = Number(opt('every', 4));
  const t0 = process.hrtime.bigint(), H = new DotHeadless({ seed, quiet: true }), cfg = { team }; if (year !== 2004) cfg.leagueYear = year;
  must(await run(H, 'newSeason', cfg), 'newSeason'); must(await run(H, 'setCi4Mode', { mode: 'shadow' }), 'setCi4Mode');
  const API = H.ev('CI4SH_API'), T = API && API._test; if (!T || typeof T.view !== 'function') throw new Error('CI4SH_API._test.view が無い');
  // 係数合わせの場面を書く（--capture）
  let cap = null, capN = 0, capSeen = 0, capSkipIbb = 0, capErr = 0;
  if (capF) {
    const gz = zlib.createGzip({ level: 6 }), ws = fs.createWriteStream(capF); gz.pipe(ws); cap = { gz, ws };
    H.w.__ci4calHook = (st, q, d, policy, phase, box) => {
      if (phase === 0) { // 元を呼ぶ前：view を読む（N のある試合だけ。敬遠の指示は書かない）
        if (!(st && st.ctx && st.ctx.N && typeof st.ctx.N === 'object')) return;
        capSeen++; if (capSeen % every !== 0) return;
        if (d && d.reason === 'ibb') { capSkipIbb++; return; }
        try { const v = T.view(st, d, policy); box.v = v; } catch (e) { capErr++; }
        return;
      }
      if (!box.v) return; const v = box.v; // 元を呼んだあと：実投球（j・z・t）と結果の印
      const o = Object.assign({}, v, { est: Array.from(v.est, x => Math.round(x * 1e6) / 1e6) });
      o.q = q ? { j: Number.isInteger(q.j) ? q.j : null, z: Number.isInteger(q.z) ? q.z : null, t: q.t != null ? String(q.t) : null, k: q.k != null ? String(q.k) : null } : null;
      o.agr = d && d.agreed && Number.isInteger(d.agreed.j) && Number.isInteger(d.agreed.z) ? { j: d.agreed.j, z: d.agreed.z } : null;
      // 照合の値：書く前の view で評価した、着いた所の6区分（読みなおした view で同じ値が出るかを係数合わせの道具で確かめる）
      try { const R = T.evaluate(v), j = o.q && o.q.j, z = o.q && o.q.z; if (R.R0 && Number.isInteger(j) && Number.isInteger(z) && j >= 0 && j < v.types.length && z >= 0 && z < 13) { const k = (j * 13 + z) * 10, R0 = R.R0; o.chk = [R0[k], R0[k + 1], R0[k + 2], R0[k + 3], R0[k + 4], R0[k + 5] + R0[k + 6] + R0[k + 7]]; } else o.chk = null; o.chkBest = R.best; } catch (e) { o.chk = null; capErr++; }
      o.y = year; o.seed = seed; o.team = team;
      cap.gz.write(JSON.stringify(o) + '\n'); capN++;
    };
    H.ev(`{ const _lc = leadCommit; leadCommit = function (st, q, d, ret, policy) { const h = window.__ci4calHook, box = {}; if (h) { try { h(st, q, d, policy, 0, box); } catch (e) { } }
      const out = _lc.apply(this, arguments); if (h && box.v) { try { h(st, q, d, policy, 1, box); } catch (e) { } } return out; }; }`);
  }
  // 指標を集める
  const seen = new Set(), act = Acc(), agr = Acc(), byCnt = {}, pa = new Map(); let nRec = 0, dup = 0, actNull = 0, agrNull = 0, resBad = 0, dropped0 = 0, loops = 0, myGames = 0;
  // 版2（確かめの種を回す前に足した）：B1-T4 の数。react.act・react.agr のある記録ごとに、6区分の和と 1 の差の最大・値の最小・最大・はずれの数（和の差 > 1e-9、値 < 0、値 > 1、有限でない）
  const T4 = { act: { n: 0, sumDevMax: 0, min: Infinity, max: -Infinity, bad: 0, ex: [] }, agr: { n: 0, sumDevMax: 0, min: Infinity, max: -Infinity, bad: 0, ex: [] } };
  const t4 = (o, p, key) => { if (!Array.isArray(p) || p.length !== 6) { o.bad++; if (o.ex.length < 5) o.ex.push({ key, why: 'len' }); return; } o.n++; let s = 0, b = 0; for (const x of p) { if (!Number.isFinite(x)) b = 1; s += x; if (x < o.min) o.min = x; if (x > o.max) o.max = x; if (x < 0 || x > 1) b = 1; }
    const d = Math.abs(s - 1); if (!(d <= 1e-9)) b = 1; if (d > o.sumDevMax || !Number.isFinite(d)) o.sumDevMax = d; if (b) { o.bad++; if (o.ex.length < 5) o.ex.push({ key, p, sum: s }); } };
  let lastN = 0, gapSuspect = 0;
  const readNew = async () => {
    const f = must(await run(H, 'getCi4Shadow', { limit: 1 }), 'getCi4Shadow'), total = f.total, add = f.summary.n - lastN; lastN = f.summary.n;
    // 読んでいない記録だけ：この回に足された数（要約の n の増え）より 50 多く、新しい方から読む。重なりは鍵で除く。
    // 読みはじめの記録がまだ見ていない鍵なら（最初の回のほか）読みもらしの疑いとして数える
    let off = Math.max(0, total - add - 50), first = true;
    for (; off < total; off += 500) {
      const r = must(await run(H, 'getCi4Shadow', { limit: 500, offset: off }), 'getCi4Shadow');
      if (first && off > 0 && r.records.length && !seen.has(r.records[0].key)) gapSuspect++; first = false;
      for (const x of r.records) {
        if (seen.has(x.key)) { dup++; continue; } seen.add(x.key); nRec++;
        if (x.react && x.react.act != null) t4(T4.act, x.react.act, x.key); if (x.react && x.react.agr != null) t4(T4.agr, x.react.agr, x.key);   // 版2：B1-T4（結果の印にかかわらず、書いた予測すべて）
        const k = CLS[x.res];
        if (k == null) { resBad++; } else {
          if (x.react && Array.isArray(x.react.act)) { accAdd(act, x.react.act, k); const ck = `${x.b}-${x.s}`, B = byCnt[ck] || (byCnt[ck] = { n: 0, p: [0, 0, 0, 0, 0, 0], y: [0, 0, 0, 0, 0, 0] }); B.n++; let s = 0; for (const p of x.react.act) s += Math.max(0, p); x.react.act.forEach((p, c) => { B.p[c] += Math.max(0, p) / (s || 1); }); B.y[k]++; } else actNull++;
          if (x.react && Array.isArray(x.react.agr)) accAdd(agr, x.react.agr, k); else agrNull++;
        }
        const pk = `${x.gid}|${x.pa}|${x.bat}`; let P = pa.get(pk);
        if (!P) { P = { m: x.n === 1 && x.model ? x.model : null, end: null }; pa.set(pk, P); } else if (!P.m && x.n === 1 && x.model) P.m = x.model;
        if (x.end) P.end = x.end;
      }
      dropped0 = r.summary.dropped;
    }
  };
  for (;;) {
    const r = await run(H, 'advanceGames', { n: 1 }); loops++;
    if (r.ok === false) throw new Error('advanceGames ' + JSON.stringify(r.error));
    await readNew();
    const got = r.gamesAdvanced || 0; myGames += got;
    if (got === 0 || (games > 0 && myGames >= games)) break;
    const N = H._N(); if (H._phase(N) !== 'regularSeason') break;
    if (loops % 20 === 0) console.log('PROG', loops, 'myGames', myGames, 'rec', nRec, 'cap', capN, Number((process.hrtime.bigint() - t0) / 1000000000n) + 's');
  }
  const f = must(await run(H, 'getCi4Shadow', { limit: 1 }), 'getCi4Shadow'), sum = f.summary;
  // (c) カウントごと
  const cnt = {}; for (const [ck, B] of Object.entries(byCnt)) cnt[ck] = { n: B.n, used: B.n >= 200, pred: { called: B.p[1] / B.n, whiff: B.p[2] / B.n, foul: B.p[3] / B.n, inplay: B.p[5] / B.n }, actual: { called: B.y[1] / B.n, whiff: B.y[2] / B.n, foul: B.y[3] / B.n, inplay: B.y[5] / B.n } };
  // (d) 打席ごと
  let pn = 0, pw = 0, pk = 0, ph = 0, ew = 0, ek = 0, eh = 0, paNoM = 0, paNoEnd = 0;
  for (const P of pa.values()) { if (!P.end) { paNoEnd++; continue; } if (!P.m) { paNoM++; continue; } pn++; pw += P.m.walk; pk += P.m.k; ph += P.m.hr; if (P.end === 'BB') ew++; if (P.end === 'K') ek++; if (P.end === 'HR') eh++; }
  if (cap) { await new Promise(res => { cap.ws.on('finish', res); cap.gz.end(); }); }
  const N = H._N(), S = N.S || {};
  const out = { hd: path.basename(path.resolve(hd)), team, year, seed, games, loops, myGames, model: sum.model, configHash: sum.configHash,
    t4: T4, records: { read: nRec, dup, gapSuspect, dropped: sum.dropped, droppedSeenAtLastRead: dropped0, resBad, actNull, agrNull, summaryN: sum.n, summaryAct: sum.act || null, err: sum.err, lastErr: sum.lastErr || null },
    act: accOut(act), agr: accOut(agr), byCount: cnt,
    pa: { n: pn, noModel: paNoM, noEnd: paNoEnd, pred: pn ? { walk: pw / pn, k: pk / pn, hr: ph / pn } : null, actual: pn ? { walk: ew / pn, k: ek / pn, hr: eh / pn } : null },
    capture: capF ? { file: path.basename(capF), every, seen: capSeen, written: capN, skipIbb: capSkipIbb, err: capErr } : null,
    state: hh([S.st, S.bs, S.ps, S.done]), rng: H._rngState ? H._rngState() : null, engineErrors: (H.errors || []).length, sec: Number((process.hrtime.bigint() - t0) / 1000000000n) };   // ヘッドレスは Date を決まった時計にするので、実時間は hrtime で測る
  fs.writeFileSync(outF, JSON.stringify(out, null, 1));
  console.log('CAL', out.hd, team, year, seed, 'rec', nRec, 'dropped', sum.dropped, 'act', out.act && out.act.logLoss.toFixed(4), 'ece', out.act && out.act.ece.toFixed(4), 'agr', out.agr && out.agr.logLoss.toFixed(4), 'cap', capN, 'state', out.state, out.sec + 's');
  console.log('CI4_CAL_DONE'); process.exit(0);
})().catch(e => { console.error('ERR', e.stack); process.exit(1); });
