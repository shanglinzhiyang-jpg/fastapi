// CI4 第3段.2 の試験の道具（ヘッドレス）：S32-T4（S3-T11 の指摘1）。試合采配の試合で「監督の1球」と申告敬遠を入れ、足した値（plogRow）を
// 渡した球・HL_PDB・1035 の詳しい記録（S.ai1035.recent）と比べる。計画 deliveries/CI4/第3段/CI4_S3_2_PLAN.md §2（基準は試験の前に書いた）。
// 書いた時刻はファイルの保存の時刻を見ること。
// node s32_t4m.js <headlessDir> <out.json> [--seed 21] [--team G] [--every 3] [--games 2]
//  ・ヘッドレスの試合采配の命令には「監督の1球」が無い（ゲームでは BallLiveScene の自分で投げる球だけが manualBall を渡す）。そこで、この道具の中だけで
//    ゲームの leadPolicy（試合采配の1球ごとの方針）を包み、自分の球団が投げる打席のうち --every ごとの打席の1球目に manualBall を足す。ゲームのコードは変えない。
//  ・申告敬遠：自分の球団の守りで判断を求められた打席のうち、--every ごとに1回 { ibb: true } を出す（出せないときは {}）。
const fs = require('fs'), path = require('path');
const a = process.argv.slice(2), hd = a[0], outF = a[1], opt = (k, d) => { const i = a.indexOf('--' + k); return i > 0 ? a[i + 1] : d; };
const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
const run = (H, command, args) => H.run({ command, args: args || {} });
const R = { hd: path.basename(path.resolve(hd)), args: { seed: +opt('seed', 21), team: opt('team', 'G'), every: +opt('every', 3), games: +opt('games', 2) }, games: [], checks: [] };
const put = () => fs.writeFileSync(outF, JSON.stringify(R, null, 1));
const C = (id, d, ok, v) => { const st = ok === null ? 'INFO' : ok === 'UNV' ? 'UNVERIFIED' : ok ? 'PASS' : 'FAIL'; R.checks.push({ id, d, st, v }); console.log(st, id, JSON.stringify(v).slice(0, 900)); put(); };
const must = (r, w) => { if (!r || r.ok === false) throw new Error(w + ' ' + JSON.stringify(r).slice(0, 400)); return r; };
const nz = v => v === undefined ? null : v, rej3 = v => v == null ? null : Math.min(3, Math.max(0, +v || 0));
(async () => {
  const H = new DotHeadless({ seed: R.args.seed, quiet: true });
  must(await run(H, 'newSeason', { team: R.args.team }), 'newSeason');
  must(await run(H, 'advanceGames', { n: 1 }), 'advance1');   // N.S を作る
  // 監督の1球を足す包み（この実行の中だけ）
  const LZ = H.ev('LEAD_ZONES'), pset = H.ev('pitchSet'), lzone = H.ev('leadZone');
  const M = H.w.__mb = { on: true, list: [], seen: new Map(), every: R.args.every, k: 0 };
  M.pick = (V, e) => {
    if (!e || !e.cnt || e.cnt.n !== 0 || (e.pa % M.every) !== 0) return null;
    if (M.ibbNow) { M.skipIbb = (M.skipIbb || 0) + 1; return null; }   // 申告敬遠を出した命令の処理のあいだは渡さない（ゲームは申告敬遠を先にする。試しの回で、申告敬遠と重なった6球が投げられなかった。V.cmd では見分けられなかった）
    const key = `${V && V.round}|${e.pa}|${e.cnt.n}`; if (M.seen.has(key)) return M.seen.get(key).m;
    const types = [...new Set(pset(e.p))], t = types[M.k % types.length], z = (M.k * 4 + 1) % 9, [tu, tv] = LZ[z];
    const m = { t, tu, tv, u: tu, v: tv, vel: Math.round(Number(e.p && e.p.vel) || 140) }; M.k++;
    const rec = { key, round: V && V.round, pa: e.pa, inn: e.inn, bottom: !!e.bottom, pid: e.pid, bid: e.bid, cnt: { ...e.cnt }, t, z, zChk: lzone(tu, tv), m };
    M.seen.set(key, rec); M.list.push(rec); return m;
  };
  H.ev(`leadPolicy = (function (o) { return function (V, e) { const p = o.apply(this, arguments); try { const M = window.__mb; if (M && M.on && e && e.side === 'pit') { const m = M.pick(V, e); if (m) return Object.assign({}, p || {}, { manualBall: m }); } } catch (er) { window.__mbErr = String(er && er.message || er); } return p; }; })(leadPolicy)`);
  let ibbTry = 0, ibbSent = 0, ibbErr = [];
  for (let gN = 0; gN < R.args.games; gN++) {
    const N0 = H._N(), d0 = N0.S.done, gi0 = (N0.plog && N0.plog.y && N0.plog.y[String(N0.S.y)] && N0.plog.y[String(N0.S.y)].g.length) || 0;
    let r = await run(H, 'liveStart', { notify: ['every'] }); if (!r || r.ok === false) { R.games.push({ gN, start: false, error: r && r.error }); put(); break; }
    let steps = 0, fld = 0;
    while (r && r.ok !== false && !r.done && steps++ < 1500) {
      const dsc = r.decision || {}; let cmd = {};
      if (dsc.side === 'fielding') { fld++; if (fld % M.every === 0) { cmd = { ibb: true }; ibbTry++; } }
      M.ibbNow = !!cmd.ibb; let r2 = await run(H, 'liveCommand', { command: cmd }); M.ibbNow = false;
      if (cmd.ibb) { if (r2 && r2.ok === false) { ibbErr.push(r2.error); r2 = await run(H, 'liveCommand', { command: {} }); } else ibbSent++; }
      r = r2;
    }
    const N = H._N(), y = N.S.y, Y = N.plog && N.plog.y && N.plog.y[String(y)];
    R.games.push({ gN, done: !!(r && r.done), steps, d0, d1: N.S.done, gi0, gi1: Y ? Y.g.length : 0, error: r && r.ok === false ? r.error : null }); put();
    if (!(r && r.done)) break;
  }
  M.on = false;
  const N = H._N(), y = N.S.y, Cc = H.ev('plogCols')(N, y), rowF = H.ev('plogRow'); if (!Cc) throw new Error('plogCols null');
  const rows = []; for (let i = 0; i < Cc.np; i++) rows.push({ ...rowF(Cc, i), gi: Cc.A.g[Cc.P.pa[i]] });
  const hasX = rows.length > 0 && Object.prototype.hasOwnProperty.call(rows[0], 'hx');
  // 試合采配の試合＝このあいだに足された試合のうち、自分の球団の試合（g の ID は修正51-2 で本当の ID に付けなおされる）。渡した球の打者・投手で見つける
  const my = H._myTeam(N), byG = new Map(); for (const r0 of rows) { if (!byG.has(r0.gi)) byG.set(r0.gi, []); byG.get(r0.gi).push(r0); }
  const gi0 = R.games.length ? R.games[0].gi0 : 0, liveG = [...byG.keys()].filter(gi => gi >= gi0 && byG.get(gi).some(r0 => r0.fld === my || r0.bat === my));
  // (a) 渡した球：同じ試合で、同じ打席の番号・投手・打者の打席の1球目
  const F6 = ['at', 'az', 'it', 'iz', 'src', 'rej'], abad = []; let aFound = 0, aOk = 0;
  for (const m of M.list) {
    let hit = null; for (const gi of liveG) { const rs = byG.get(gi); const k = rs.findIndex(r0 => r0.pa === m.pa && r0.pid === m.pid && r0.bid === m.bid); if (k >= 0) { hit = rs[k]; break; } }
    if (!hit) { if (abad.length < 10) abad.push({ m: { pa: m.pa, pid: m.pid, bid: m.bid }, why: '打席が見つからない' }); continue; }
    aFound++; const want = { hx: 1, src: 'M', at: m.t, it: m.t, az: m.z, iz: m.z, rej: 0 };
    const ok = Object.keys(want).every(f => JSON.stringify(nz(hit[f])) === JSON.stringify(want[f])) && m.zChk === m.z;
    if (ok) aOk++; else if (abad.length < 10) abad.push({ m: { pa: m.pa, t: m.t, z: m.z, zChk: m.zChk }, got: { hx: hit.hx, src: hit.src, at: hit.at, az: hit.az, it: hit.it, iz: hit.iz, rej: hit.rej, t: hit.t, z: hit.z } });
  }
  C('S32-T4a', '監督の1球として渡した球が 5 球以上あり、その 100% で plogRow が hx 1・src M・at と it が渡した球種・az と iz が渡した区画・rej 0',
    hasX ? (M.list.length >= 5 && aFound === M.list.length && aOk === M.list.length) : 'UNV', { hasX, given: M.list.length, skippedIbb: M.skipIbb || 0, found: aFound, ok: aOk, bad: abad, mbErr: H.w.__mbErr || null, liveGames: liveG.length });
  // (b) HL_PDB と1球ずつ（試合の並びで合わせる）
  const pdb = H.memPdb ? [...H.memPdb.values()].filter(o => o && o.y === y && Array.isArray(o.p) && o.p.length) : [];
  const PF = pdb.length ? pdb[0].pf : null, ix = f => PF ? PF.indexOf(f) : -1;
  const I = { pid: ix('pid'), bid: ix('bid'), t: ix('t'), z: ix('z'), b: ix('b'), s: ix('s'), reqT: ix('reqT'), reqZ: ix('reqZ'), agT: ix('agT'), agZ: ix('agZ'), src: ix('src'), rej: ix('rej') };
  const sigRow = r0 => [r0.pid, r0.bid, r0.t, r0.z, r0.b, r0.s].join(','), sigP = p => [p[I.pid], p[I.bid], p[I.t], p[I.z], p[I.b], p[I.s]].join(',');
  const pdbBySig = new Map(); for (const o of pdb) { const k = o.p.map(sigP).join(';'); if (!pdbBySig.has(k)) pdbBySig.set(k, []); pdbBySig.get(k).push(o); }
  const eq = Object.fromEntries(F6.map(f => [f, 0])), bbad = []; let gM = 0, gU = 0, cmp = 0, nM = 0;
  for (const gi of liveG) {
    const rs = byG.get(gi), L = pdbBySig.get(rs.map(sigRow).join(';')); if (!L || !L.length) { gU++; continue; } const o = L.shift(); gM++;
    rs.forEach((r0, j) => { if (!r0.hx) return; cmp++; const p = o.p[j]; if (r0.src === 'M') nM++;
      const want = { at: nz(p[I.agT]), az: nz(p[I.agZ]), it: nz(p[I.reqT]), iz: nz(p[I.reqZ]), src: nz(p[I.src]), rej: rej3(p[I.rej]) };
      for (const f of F6) { if (JSON.stringify(nz(r0[f])) === JSON.stringify(want[f])) eq[f]++; else if (bbad.length < 12) bbad.push({ gi, j, f, got: r0[f], want: want[f] }); } });
  }
  const livePitches = liveG.reduce((s, gi) => s + byG.get(gi).length, 0), liveHx = liveG.reduce((s, gi) => s + byG.get(gi).filter(r0 => r0.hx).length, 0);
  C('S32-T4b', '試合采配の試合のすべての球（hx 1）で、plogRow の at・az・it・iz・src・rej が HL_PDB と 100% 同じ（試合の並びが合う）',
    hasX ? (liveG.length > 0 && gU === 0 && cmp > 0 && cmp === liveHx && F6.every(f => eq[f] === cmp)) : 'UNV', { liveGames: liveG.length, matched: gM, unmatched: gU, livePitches, liveHx, compared: cmp, srcM: nM, eq, bad: bbad, pdbGames: pdb.length });
  // (c) 申告敬遠の球
  const ibbRows = liveG.flatMap(gi => byG.get(gi).filter(r0 => r0.ibb));
  C('S32-T4c', '申告敬遠の球が1球以上あり、どれも src M', hasX ? (ibbRows.length > 0 && ibbRows.every(r0 => r0.src === 'M')) : 'UNV', { ibbTry, ibbSent, ibbErr: ibbErr.slice(0, 3), ibbPitches: ibbRows.length, src: [...new Set(ibbRows.map(r0 => r0.src))] });
  // (d) 1035 の詳しい記録
  const rec = (N.S.ai1035 && Array.isArray(N.S.ai1035.recent)) ? N.S.ai1035.recent : [];
  const sigT = t => [t.p, t.b, t.actual && t.actual[0], t.actual && t.actual[1], t.before && t.before[0], t.before && t.before[1]].join(',');
  let dG = 0, dCmp = 0; const deq = { ag: 0, src: 0, rej: 0 }, dbad = [];
  for (const gi of liveG) {
    // S3-T4 と同じ合わせ方：1035 の行（600 球まで）が、その試合の行の頭と同じ並び
    const rs = byG.get(gi), G = rec.find(G0 => Array.isArray(G0.rows) && G0.rows.length && rs.length >= G0.rows.length && rs.slice(0, G0.rows.length).map(sigRow).join(';') === G0.rows.map(sigT).join(';')); if (!G) continue; dG++;
    G.rows.forEach((t, j) => { const r0 = rs[j]; if (!r0.hx) return; dCmp++;
      if (JSON.stringify([nz(r0.at), nz(r0.az)]) === JSON.stringify(t.ag ? [t.ag[0], t.ag[1]] : [null, null])) deq.ag++; else if (dbad.length < 8) dbad.push({ j, f: 'ag', got: [r0.at, r0.az], want: t.ag });
      if (nz(r0.src) === nz(t.source)) deq.src++; else if (dbad.length < 8) dbad.push({ j, f: 'src', got: r0.src, want: t.source });
      if (nz(r0.rej) === rej3(t.reject)) deq.rej++; else if (dbad.length < 8) dbad.push({ j, f: 'rej', got: r0.rej, want: t.reject }); });
  }
  C('S32-T4d', '1035 の詳しい記録（S.ai1035.recent）と並びが合う試合の球で ag・src・rej が同じ', hasX ? (dG > 0 ? (dCmp > 0 && deq.ag === dCmp && deq.src === dCmp && deq.rej === dCmp) : 'UNV') : 'UNV', { matchedGames: dG, compared: dCmp, eq: deq, bad: dbad, recentGames: rec.length });
  // 版どうしの比べに使う：試合采配の試合の行（全部の欄）のハッシュ
  const crypto = require('crypto'); R.liveRowsHash = crypto.createHash('sha256').update(JSON.stringify(liveG.map(gi => byG.get(gi).map(r0 => { const o = { ...r0 }; delete o.gi; return o; })))).digest('hex').slice(0, 16);
  R.given = M.list.map(m => ({ pa: m.pa, t: m.t, z: m.z })); put();
  console.log('S32_T4M_DONE', R.hd, 'liveRowsHash', R.liveRowsHash); process.exit(0);
})().catch(e => { console.error('ERR', e && e.stack || e); R.error = String(e && e.stack || e); put(); process.exit(1); });
