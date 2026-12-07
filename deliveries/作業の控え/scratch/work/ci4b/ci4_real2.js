// CI4 第1段.2 の写し（harness/ci4_real.js から。ちがいは C6 の手動・作戦の数えなおしの1行だけ。書いた時刻はファイルの保存の時刻を見ること）
// CI4 第1段：本物の記録での数えなおし（試験の道具が、ゲームの関数を使わずに記録を読みなおし、ヘッドレスの命令の答えと比べる）
// node ci4_real.js <html> <save.json> <quick.json（ci4_quick.js の出力）> <out.json>
//   C1-a（辞書の静的な数：計画の値 415・1035・57・要求 402・合意 13 と比べる）・C1 の発火・C1-c（文面の反復）
//   C3-a（中央の集計：全体と守備球団別）・C3-b（申告敬遠を要求から除く）・C4-a（首振り・合意・達成：捕手・組）・C5-a（12カウント）
//   C6（段階と主体・同じ群・比べた候補の数を、記録の行から数えなおして、getReasonAudit の「通らない」の数と比べる）
// 数えなおしは、ゲームの plogCols・ci4* を使わない（一球の記録の文字列を、この道具の中で読みなおす）。
const fs = require('fs'), vm = require('vm');
const [html, saveF, quickF, outF] = process.argv.slice(2);
const R = { checks: [] }; let pass = 0, fail = 0;
const C = (id, d, ok, v) => { R.checks.push({ id, d, st: ok ? 'PASS' : 'FAIL', v }); ok ? pass++ : fail++; console.log(ok ? 'PASS' : 'FAIL', id, d, JSON.stringify(v).slice(0, 600)); };
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const Q = JSON.parse(fs.readFileSync(quickF, 'utf8')), J = JSON.parse(fs.readFileSync(saveF, 'utf8')), N = (J.state || J).npb, B = N.S.ai1035;
// ---- FINAL_RULES を HTML から取り出す（式としてだけ評価する。関数を呼ばない）----
const src = fs.readFileSync(html, 'utf8'), m = src.match(/^const FINAL_RULES=(\[.*\]);?\s*$/m); if (!m) throw new Error('FINAL_RULES が見つからない');
const RULES = vm.runInNewContext('(' + m[1].replace(/;$/, '') + ')', {});
// C1-a
{ const groups = new Set(), ph = {}; let tpl = 0; const codes = {}, tids = {};
  for (const r of RULES) { groups.add(r[1]); ph[r[3]] = (ph[r[3]] || 0) + 1; tpl += r[6].length; codes[r[0]] = (codes[r[0]] || 0) + 1; for (const t of r[6]) tids[t[0]] = (tids[t[0]] || 0) + 1; }
  const mine = { rules: RULES.length, templates: tpl, groups: groups.size, request: ph.request || 0, agreement: ph.agreement || 0, dupCodes: Object.values(codes).filter(n => n > 1).length, dupTemplates: Object.values(tids).filter(n => n > 1).length };
  const D = Q.getLeadDictionary.r.dict, theirs = { rules: D.rules, templates: D.templates, groups: D.groups, request: D.phase.request || 0, agreement: D.phase.agreement || 0, dupCodes: D.dupCodes.length, dupTemplates: D.dupTemplates.length };
  const plan = { rules: 415, templates: 1035, groups: 57, request: 402, agreement: 13, dupCodes: 0, dupTemplates: 0 };
  C('C1-a', '辞書の静的な数：命令の答え＝道具の数えなおし＝計画（監査）の値', eq(mine, theirs) && eq(mine, plan), { mine, theirs, plan });
  // 今季の発火
  const fired = RULES.filter(r => (B.codes[r[0]] || 0) > 0).length, firedT = RULES.reduce((s, r) => s + r[6].filter(t => (B.templates[t[0]] || 0) > 0).length, 0), F = Q.getLeadDictionary.r.fire;
  const unk = Object.keys(B.codes).filter(k => !codes[k]).length;
  C('C1-fire', '今季の発火：使われた規則・文面・辞書に無い番号が、記録（S.ai1035.codes・templates）の数えなおしと一致', F.firedRules === fired && F.firedTemplates === firedT && F.unknownCodes.length === unk, { fired, firedT, unk, cmd: [F.firedRules, F.firedTemplates, F.unknownCodes.length] });
}
// C1-c 反復（ゲームの ci4Repeat と別の書き方：行ごとに「前の8行の文面の集合」を毎回作りなおす）
{ let items = 0, r8 = 0, r8c = 0, pa = 0, pac = 0, gm = 0, gmc = 0;
  for (const g of B.recent) { const byTeam = {}; for (const x of g.rows) (byTeam[x.team] = byTeam[x.team] || []).push(x);
    for (const rows of Object.values(byTeam)) rows.forEach((x, i) => { const rs = x.reason || []; const prev8 = rows.slice(Math.max(0, i - 8), i), before = rows.slice(0, i), samePa = before.filter(y => y.pa === x.pa);
      const has = (L, f, v) => L.some(y => (y.reason || []).some(r => r[f] === v));
      for (const r of rs) { items++; if (has(prev8, 'template', r.template)) r8++; if (has(prev8, 'code', r.code)) r8c++; if (has(samePa, 'template', r.template)) pa++; if (has(samePa, 'code', r.code)) pac++; if (has(before, 'template', r.template)) gm++; if (has(before, 'code', r.code)) gmc++; } }); }
  const P = Q.getLeadDictionary.r.repeat, mine = [items, r8, r8c, pa, pac, gm, gmc], theirs = [P.items, P.repeat8.k, P.repeat8Code.k, P.samePA.k, P.samePACode.k, P.sameGame.k, P.sameGameCode.k];
  C('C1-c', '文面の反復（分母＝理由の件数・直近8球・同じ打席・同じ試合、文面と規則の両方）が数えなおしと一致', eq(mine, theirs) && P.repeat8.n === items, { mine, theirs, rate8: P.repeat8.rate });
}
// ---- 一球の記録を読みなおす（plog の文字列：'.'＋13文字の打席の頭、5文字の一球。64進の下の桁から）----
const AL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', DG = {}; for (let i = 0; i < 64; i++) DG[AL[i]] = i;
const rd = (s, i, n) => { let v = 0; for (let k = n - 1; k >= 0; k--) v = v * 64 + (DG[s[i + k]] || 0); return v; };
const y = String(N.S.y), Y = N.plog.y[y], pitches = [];
Y.g.forEach((G, gi) => { const s = G.s || ''; let i = 0, head = null;
  while (i < s.length) { if (s[i] === '.') { const f9 = rd(s, i + 10, 1), f10 = rd(s, i + 11, 1); head = { gi, p: Y.id[rd(s, i + 1, 2)], c: rd(s, i + 3, 2) - 1 >= 0 ? Y.id[rd(s, i + 3, 2) - 1] : null, no: rd(s, i + 7, 2), bot: f9 & 1, side: (f10 & 1) ? 'L' : 'R', fld: (f9 & 1) ? G.a : G.h }; i += 14; continue; }
    if (!head) { i += 5; continue; } let v = rd(s, i, 5); i += 5; const o = { ...head };
    o.t = v % 32; v = Math.floor(v / 32); o.z = v % 16; v = Math.floor(v / 16); o.rt = v % 32; v = Math.floor(v / 32); o.rz = v % 16; v = Math.floor(v / 16); o.rk = v % 64; v = Math.floor(v / 64); o.b = v % 4; v = Math.floor(v / 4); o.s = v % 4; v = Math.floor(v / 4); o.ibb = v % 2; pitches.push(o); } });
const hasR = o => o.rt < 30 && o.rz < 13, hasZ = o => o.z < 13, res = o => String(Y.rk[o.rk] || '/').split('/')[1] || '';
// C3-a・C3-b
{ const agg = key => { const L = pitches.filter(o => key == null || o.fld === key), nI = L.filter(o => !o.ibb); const r = { n: nI.length, ibb: L.length - nI.length };
    const R1 = nI.filter(hasR), Z1 = nI.filter(hasZ), off = nI.filter(o => hasR(o) && hasZ(o) && o.rz !== 4), cen = nI.filter(o => hasR(o) && hasZ(o) && o.rz === 4);
    Object.assign(r, { req: [R1.filter(o => o.rz === 4).length, R1.length], act: [Z1.filter(o => o.z === 4).length, Z1.length], off: [off.filter(o => o.z === 4).length, off.length], cen: [cen.filter(o => o.z !== 4).length, cen.length] });
    const pas = new Map(); for (const o of L) { const k = o.gi + ':' + o.no; let p = pas.get(k); if (!p) { p = { ibb: false, three: false, last: '' }; pas.set(k, p); } if (o.ibb) p.ibb = true; else { if (o.b === 3) p.three = true; if (res(o)) p.last = res(o); } }
    const P3 = [...pas.values()].filter(p => !p.ibb && p.three && p.last); r.bb3 = [P3.filter(p => p.last === 'BB').length, P3.length]; return r; };
  const cmd = Q.getCenterStats.r, pick = x => ({ n: x.n, ibb: x.ibb, req: [x.req.k, x.req.n], act: [x.actual.k, x.actual.n], off: [x.offToCenter.k, x.offToCenter.n], cen: [x.centerMissed.k, x.centerMissed.n], bb3: [x.threeBallWalk.k, x.threeBallWalk.n] });
  const mineAll = agg(null), bad = [];
  if (!eq(mineAll, pick(cmd.all))) bad.push({ key: 'all', mine: mineAll, cmd: pick(cmd.all) });
  const teams = [...new Set(pitches.map(o => o.fld))].sort(); for (const t of teams) { const row = cmd.rows.find(r => r.key === t); const a = agg(t); if (!row || !eq(a, pick(row))) bad.push({ key: t, mine: a, cmd: row ? pick(row) : null }); }
  C('C3-a', `中央の集計（全体と守備球団 ${teams.length}）が、一球の記録の数えなおしと一致（中央以外の要求→中央の球は実投球の中央にだけ入る）`, bad.length === 0, { all: mineAll, bad: bad.slice(0, 3), pitches: pitches.length });
  // 逆球の球が「要求の中央」に入っていないこと（定義の確認）：要求の中央の分子＝要求の区画が4の球だけ
  const offIn = pitches.filter(o => !o.ibb && hasR(o) && o.rz !== 4 && o.z === 4).length;
  C('C3-a2', '中央以外の要求→中央に入った球は、実投球の中央の分子に入り、要求の中央の分子に入らない', offIn === cmd.all.offToCenter.k && cmd.all.req.k === pitches.filter(o => !o.ibb && hasR(o) && o.rz === 4).length, { offIn });
  const ibbN = pitches.filter(o => o.ibb).length, ibbR = pitches.filter(o => o.ibb && hasR(o)).length;
  C('C3-b', '申告敬遠の球は新しい集計の「要求」の分母に入らない（記録の申告敬遠の球の数＝ibb、要求の分母に入った申告敬遠の球＝0）', cmd.all.ibb === ibbN && cmd.all.req.n === pitches.filter(o => !o.ibb && hasR(o)).length, { ibbN, ibbWithReq: ibbR, reqN: cmd.all.req.n });
}
// C5-a
{ const low = z => z === 10 || (z >= 6 && z <= 8), high = z => z === 9 || (z >= 0 && z <= 2), inner = (z, sd) => sd === 'R' ? (z === 11 || (z < 9 && z % 3 === 0)) : (z === 12 || (z < 9 && z % 3 === 2)), outer = (z, sd) => sd === 'R' ? (z === 12 || (z < 9 && z % 3 === 2)) : (z === 11 || (z < 9 && z % 3 === 0));
  const bad = [];
  for (const row of Q.getCountTable.r.rows) { const [b, s] = [+row.key[0], +row.key[2]], L = pitches.filter(o => !o.ibb && hasR(o) && o.b === b && o.s === s);
    const types = {}; for (const o of L) { const t = Y.tp[o.rt]; types[t] = (types[t] || 0) + 1; }
    const mine = { n: L.length, high: L.filter(o => high(o.rz)).length, low: L.filter(o => !high(o.rz) && low(o.rz)).length, inner: L.filter(o => inner(o.rz, o.side)).length, outer: L.filter(o => !inner(o.rz, o.side) && outer(o.rz, o.side)).length,
      zin: L.filter(o => o.rz < 9).length, center: L.filter(o => o.rz === 4).length, actN: L.filter(hasZ).length, actZin: L.filter(o => hasZ(o) && o.z < 9).length, types: Object.entries(types).sort((a, c) => c[1] - a[1] || (a[0] < c[0] ? -1 : 1)) };
    const theirs = { n: row.n, high: row.high, low: row.low, inner: row.inner, outer: row.outer, zin: row.zin, center: row.center, actN: row.actN, actZin: row.actZin, types: row.types };
    if (!eq(mine, theirs)) bad.push({ key: row.key, mine, theirs }); }
  C('C5-a', '12カウントの表（要求の数・球種・高低・内外・ゾーン内・中央・実投球のゾーン内）が数えなおしと一致', bad.length === 0 && Q.getCountTable.r.rows.length === 12, { bad: bad.slice(0, 2) });
}
// C4-a
{ const st = B.stat, bad = [];
  for (const K of ['C', 'X']) { const rows = Q['getBatteryTable:' + K].r.rows, pl = {};
    for (const o of pitches) { if (o.ibb || !hasR(o) || !(o.t < 30 && hasZ(o))) continue; const id = K === 'C' ? o.c : (o.c ? o.c + '|' + o.p : null); if (!id) continue; const q = pl[id] || (pl[id] = [0, 0, 0]); q[0]++; if (o.rz === o.z) { q[2]++; if (o.rt === o.t) q[1]++; } }
    const keys = Object.keys(st).filter(k => k[0] === K).sort();
    if (keys.length !== rows.length) bad.push({ K, rowsN: rows.length, keys: keys.length });
    for (const k of keys) { const a = st[k], id = k.slice(1), r = rows.find(x => x.id === id), q = pl[id] || [0, 0, 0];
      const mine = { n: a.n, shake: [a.shake || 0, a.n], agreed: [a.n - (a.miss || 0), a.n], noShake: K === 'X' ? [a.same || 0, a.diagN || 0] : null, reqN: q[0], tz: q[1], z: q[2], forming: a.n < (K === 'X' ? 100 : 200) };
      const theirs = r ? { n: r.n, shake: [r.shake.k, r.shake.n], agreed: [r.agreedZone.k, r.agreedZone.n], noShake: r.noShake ? [r.noShake.k, r.noShake.n] : null, reqN: r.reqN, tz: r.reqTZ.k, z: r.reqZ.k, forming: r.forming } : null;
      if (!eq(mine, theirs)) bad.push({ K, id, mine, theirs }); } }
  C('C4-a', '首振り・合意・要求の達成（捕手・バッテリー）が、年の集計と一球の記録の数えなおしと一致。形成中の印（捕手 200 球・組 100 球未満）も一致', bad.length === 0, { bad: bad.slice(0, 3) });
}
// C6：段階と主体・同じ群・比べた候補・手動（数えなおし）
{ const same = (a, b) => !!a && !!b && a[0] === b[0] && a[1] === b[1]; const k = { req: [0, 0], ag: [0, 0], man: [0, 0], dup: [0, 0], cmp: [0, 0] };
  for (const g of B.recent) for (const x of g.rows) { const rs = x.reason || [], rq = rs.filter(r => r.phase !== 'agreement'), ag = rs.filter(r => r.phase === 'agreement');
    if (rq.length) { k.req[0]++; if (x.source !== 'C' || rq.some(r => r.ca && !same(r.ca, x.req))) k.req[1]++; }
    if (ag.length) { k.ag[0]++; if (!(x.reject > 0) || ag.some(r => r.ca && !same(r.ca, x.ag))) k.ag[1]++; }
    // CI4 第1段.2 B-2(b)：検査の stage.manual の決まりが変わった（計画 work/ci4b/CI4B_PLAN.md）。申告敬遠・手動（MANUAL）の球は前と同じく理由があれば通らない。
    //   作戦・手動の球（forced）は、記録の印（forced）か最初のサインが手動（source M）なら、画面で捕手の判断と分けて出すので通る（この道具では記録の印だけを読む）。
    if (x.forced || x.exception === 'MANUAL') { k.man[0]++; if (x.exception === 'MANUAL' ? rs.length : !(x.forced || x.source === 'M')) k.man[1]++; }
    if (rs.length > 1) { k.dup[0]++; const gq = rq.map(r => r.group), ga = ag.map(r => r.group); if (new Set(gq).size < gq.length || new Set(ga).size < ga.length || new Set(rs.map(r => r.code)).size < rs.length) k.dup[1]++; }
    for (const r of rs) { k.cmp[0]++; if (!((r.alternative ?? -1) >= 0 && r.alternative !== r.candidate && r.delta > 0) || (r.ca && r.aa && same(r.ca, r.aa))) k.cmp[1]++; } }
  const A = Q.getReasonAudit.r, ch = id => { const c = A.checks.find(c => c.id === id); return [c.n, c.fail]; };
  const theirs = { req: ch('stage.request'), ag: ch('stage.agreement'), man: ch('stage.manual'), dup: ch('group.dup'), cmp: ch('compare') };
  C('C6-count', '理由の検査の「対象」と「通らない」の数（段階と主体・手動・同じ群・比べた候補）が、記録の行の数えなおしと一致', eq(k, theirs), { mine: k, theirs });
  R.audit = { games: A.games, rows: A.rows, reasons: A.reasons, checks: A.checks.map(c => ({ id: c.id, n: c.n, fail: c.fail, skip: c.skip, ex: c.ex.slice(0, 3) })), condFails: A.conds.filter(c => c.fail).map(c => ({ cond: c.cond, ci: c.ci, n: c.n, fail: c.fail, ex: c.ex.slice(0, 2) })) };
}
// 性能（P-3：1回 1 秒以下）
{ const ms = Object.entries(Q).filter(([k, v]) => v && typeof v.ms === 'number').map(([k, v]) => [k, v.ms]);
  C('P-3', 'ヘッドレスの新しい命令（1シーズン分の記録）1回 1 秒以下', ms.every(([, t]) => t <= 1000), { ms }); }
C('K-3a', '読むだけの命令で roChanged が 0（乱数・時計・演出の乱数が変わらない）', (Q.roChanged || 0) === 0, { roChanged: Q.roChanged });
R.summary = { pass, fail }; fs.writeFileSync(outF, JSON.stringify(R, null, 1)); console.log('SUMMARY pass', pass, 'fail', fail);
