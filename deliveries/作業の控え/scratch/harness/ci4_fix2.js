// ci4_fix2：ci4_fix.js の写し。ちがいは C6-a CI-267 を第1段.2 B-2(b) の設計に合わせて3つに分けたところだけ（2026-12-07）。
// CI4 第1段：fixture の試験（作り物の入力で、手で数えた値と比べる。C6 は本物の行を書きかえた「まちがった例」を見つけるか）
// node ci4_fix.js <headlessDir> <save.json（本物の記録）> <out.json>
//   C1-b（辞書の重複を見つける）・C1-c（反復を手で数えた値）・C3-a/b・C5-a・C4-a（作り物の一球の記録）・C2-a〜d（生中継の段）・C6-a（CI ごとの正しい例と、まちがった例）
const fs = require('fs'), path = require('path');
const [hd, saveF, outF] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
const R = { checks: [] }; let pass = 0, fail = 0, unk = 0;
const C = (id, d, ok, v) => { const st = ok === null ? 'UNVERIFIED' : ok ? 'PASS' : 'FAIL'; R.checks.push({ id, d, st, v }); if (ok === null) unk++; else if (ok) pass++; else fail++; console.log(st, id, d, JSON.stringify(v).slice(0, 500)); };
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const clone = o => JSON.parse(JSON.stringify(o));
// 作り物の一球の記録（N.plog の形）を作る：'.'＋13文字の打席の頭、5文字の一球（64進の下の桁から）
const AL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const en = (v, n) => { let s = ''; for (let k = 0; k < n; k++) { s += AL[v % 64]; v = Math.floor(v / 64); } return s; };
function mkPlog(ids, tps, rks, games) { // games: [{h,a,pas:[{p,c,bt,no,bot,side,pitches:[{t,z,rt,rz,rk,b,s,ibb}]}]}]
  let n = 0; const g = games.map((G, gi) => { let s = '', np = 0; for (const A of G.pas) { s += '.' + en(ids.indexOf(A.p), 2) + en(A.c ? ids.indexOf(A.c) + 1 : 0, 2) + en(ids.indexOf(A.bt || A.p), 2) + en(A.no, 2) + en(1, 1) + en(A.bot ? 1 : 0, 1) + en((A.side === 'L' ? 1 : 0) | (16 << 1), 1) + en(0, 2);
      for (const q of A.pitches) { const v = q.t + 32 * (q.z + 16 * (q.rt + 32 * (q.rz + 16 * (q.rk + 64 * (q.b + 4 * (q.s + 4 * (q.ibb ? 1 : 0))))))); s += en(v, 5); np++; } } n += np; return { g: 'fx-' + gi, d: 0, h: G.h, a: G.a, p: np, n: np, s }; });
  return { id: ids, tp: tps, rk: rks, g, n, on: {} };
}
(async () => {
  const H = new DotHeadless({ seed: 41, quiet: true }); const r0 = await H.run({ command: 'loadSave', args: { path: path.resolve(saveF) } }); if (r0.ok === false) throw new Error('loadSave ' + JSON.stringify(r0.error));
  const ev = n => H.ev(n), N = H._need(), PT_N = ev('PT_N'), lvCourse = ev('lvCourse');
  // ---------------- C1-b：辞書の重複 ----------------
  { const D = ev('ci4DictStats'), fake = [['a', 0, -1, 'request', ['first'], ['x'], [['T-1', '{pitch}で入る。']]], ['a', 1, -1, 'request', [], ['x'], [['T-1', '別の文。']]], ['b', 2, 0, 'agreement', [], ['x'], [['T-2', '同じ文。'], ['T-3', '同じ文。']]], ['bad']];
    const r = D(fake), real = D(ev('FINAL_RULES'));
    C('C1-b', '辞書の ID の重複：作り物の辞書で規則コード a・文面 T-1 の重複と同じ文・形の壊れた規則を見つけ、本物の辞書では重複 0', eq(r.dupCodes, [['a', 2]]) && eq(r.dupTemplates, [['T-1', 2]]) && r.dupTexts === 1 && eq(r.bad, [3]) && real.dupCodes.length === 0 && real.dupTemplates.length === 0, { fake: { dupCodes: r.dupCodes, dupTemplates: r.dupTemplates, dupTexts: r.dupTexts, bad: r.bad }, real: [real.dupCodes.length, real.dupTemplates.length] }); }
  // ---------------- C1-c：反復（手で数えた値） ----------------
  { const Rp = ev('ci4Repeat'), rr = (team, pa, ts) => ({ team, pa, reason: ts.map(([t, c]) => ({ template: t, code: c, phase: 'request' })) });
    const rows = [rr('A', 1, [['T1', 'c1']]), rr('B', 1, [['T1', 'c1']]), rr('A', 1, [['T1', 'c1'], ['T2', 'c2']]), rr('A', 2, [['T3', 'c1']])]; for (let i = 0; i < 8; i++) rows.push(rr('A', 2, [])); rows.push(rr('A', 3, [['T1', 'c1']]));
    const a = Rp([{ rows }], {}), b = Rp([{ rows }], { team: 'A' });
    // 手で数えた値：理由 6 件（A 5・B 1）。直近8球の同じ文面 1（3行目の T1）・同じ規則 2（3行目の c1・4行目の c1）。同じ打席の文面 1・規則 1。同じ試合の文面 2（3行目・13行目）・規則 3（3・4・13行目）
    const want = { items: 6, rep8: [1, 2], pa: [1, 1], game: [2, 3] }, got = { items: a.items, rep8: [a.repeat8.k, a.repeat8Code.k], pa: [a.samePA.k, a.samePACode.k], game: [a.sameGame.k, a.sameGameCode.k] };
    C('C1-c', '文面の反復：fixture（13行・2球団）で手で数えた値と一致。守備球団で絞ると B の1件が消える', eq(want, got) && b.items === 5 && a.templates === 3 && a.codes === 2, { want, got, teamA: b.items }); }
  // ---------------- C3・C5・C4：作り物の一球の記録 ----------------
  { const ids = ['c1', 'p1', 'c2', 'p2', 'b1'], tps = ['st', 'cv'], rks = ['/', 'inplay/1B', 'ball/', 'ball/BB'];
    const P = (rt, rz, t, z, b, s, rk, ibb) => ({ rt, rz, t, z, b, s, rk: rk || 0, ibb: !!ibb });
    const Y = mkPlog(ids, tps, rks, [{ h: 'H', a: 'A', pas: [
      { p: 'p1', c: 'c1', bt: 'b1', no: 1, bot: 0, side: 'R', pitches: [P(0, 1, 0, 4, 0, 0), P(0, 4, 0, 4, 0, 1), P(0, 4, 1, 5, 0, 2, 1)] },              // 要求1→実投球4（逆球）・要求4→4・要求4→5（外れ）
      { p: 'p1', c: 'c1', bt: 'b1', no: 2, bot: 0, side: 'R', pitches: [P(0, 0, 1, 0, 0, 0, 2), P(0, 0, 0, 0, 1, 0, 2), P(0, 0, 0, 0, 2, 0, 2), P(0, 0, 0, 0, 3, 0, 3)] }, // 3ボールから四球（1球目は要求ストレート・実投球カーブ＝区画だけ一致）
      { p: 'p1', c: 'c1', bt: 'b1', no: 3, bot: 0, side: 'R', pitches: [P(30, 13, 30, 13, 0, 0, 2, 1), P(30, 13, 30, 13, 1, 0, 2, 1)] },              // 申告敬遠
      { p: 'p2', c: 'c2', bt: 'b1', no: 4, bot: 1, side: 'L', pitches: [P(30, 13, 0, 4, 0, 0)] }]}]);                                                   // 要求の記録なし（相手の守備：A）
    const N2 = { S: { y: 2099, ai1035: { stat: { Cc1: { n: 250, shake: 50, miss: 25, normal: 240 }, Cc2: { n: 10, shake: 1, miss: 0 }, 'Xc1|p1': { n: 120, shake: 30, miss: 10, same: 80, diagN: 100 } }, tuning: 'fx', games: 1 } }, plog: { v: 1, y: { 2099: Y } } };
    const Cc = ev('plogCols')(N2, 2099), Ce = ev('ci4Center')(Cc, {}, 'team'), all = Ce.all;
    const got = { n: all.n, ibb: all.ibb, req: [all.req.k, all.req.n], act: [all.actual.k, all.actual.n], off: [all.offToCenter.k, all.offToCenter.n], cen: [all.centerMissed.k, all.centerMissed.n], bb3: [all.threeBallWalk.k, all.threeBallWalk.n] };
    const want = { n: 8, ibb: 2, req: [2, 7], act: [3, 8], off: [1, 5], cen: [1, 2], bb3: [1, 1] };
    C('C3-a', '中央の集計（fixture）：要求1→実投球が中央の球は「実投球が中央」に入り「要求が中央」に入らない。手で数えた値と一致', eq(want, got), { want, got });
    C('C3-b', '申告敬遠の2球は「要求」の分母にも、ほかの分母にも入らない（数は ibb に出す）。守備球団 H の行は申告敬遠を除いた7球', all.ibb === 2 && Ce.rows.find(r => r.key === 'H').n === 7 && Ce.rows.find(r => r.key === 'A').req.n === 0, { rows: Ce.rows.map(r => [r.key, r.n, r.ibb, r.req.n]) });
    C('C4-b/C5-b', '少ない標本：守備球団 H（要求7球＜200）を「形成中」、全体の行は形成中にしない。幅（Wilson）を出す', Ce.rows.every(r => r.forming) && !all.forming && Array.isArray(all.req.ci) && all.req.ci[0] < 2 / 7 && all.req.ci[1] > 2 / 7, { ci: all.req.ci });
    const Q = ev('ci4Count12')(Cc, {}), c00 = Q.rows.find(r => r.key === '0-0'), c30 = Q.rows.find(r => r.key === '3-0');
    const g00 = { n: c00.n, high: c00.high, mid: c00.mid, low: c00.low, inner: c00.inner, middle: c00.middle, outer: c00.outer, zin: c00.zin, center: c00.center, actN: c00.actN, actZin: c00.actZin, types: c00.types };
    const w00 = { n: 2, high: 2, mid: 0, low: 0, inner: 1, middle: 1, outer: 0, zin: 2, center: 0, actN: 2, actZin: 2, types: [['st', 2]] };
    C('C5-a', '12カウント（fixture）：0-0 は要求2球（高め2・内角1・真ん中1・ゾーン内2）、3-0 は1球で結果は四球。12行・形成中', eq(g00, w00) && c30.n === 1 && c30.k.ball === 1 && Q.rows.length === 12 && Q.rows.every(r => r.forming), { got: g00, c30: { n: c30.n, k: c30.k } });
    const Bc = ev('ci4Battery')(N2, 'C', 2099), Bx = ev('ci4Battery')(N2, 'X', 2099), c1 = Bc.rows.find(r => r.id === 'c1'), c2 = Bc.rows.find(r => r.id === 'c2'), x1 = Bx.rows[0];
    const gC = { n: c1.n, shake: [c1.shake.k, c1.shake.n], agreed: [c1.agreedZone.k, c1.agreedZone.n], req: [c1.reqN, c1.reqTZ.k, c1.reqZ.k], forming: [c1.forming, c2.forming] };
    const wC = { n: 250, shake: [50, 250], agreed: [225, 250], req: [7, 4, 5], forming: [false, true] };
    C('C4-a', '首振り・合意・要求の達成（fixture）：捕手 c1 は首振り 50/250・合意区画どおり 225/250・要求7球のうち球種と区画 4・区画 5。c2（10球）は形成中。組 c1×p1 の首振りなし 80/100。定義が6つ', eq(gC, wC) && x1.id === 'c1|p1' && x1.noShake.k === 80 && x1.noShake.n === 100 && !x1.forming && Bc.def.length === 6, { got: gC, pair: x1 && [x1.id, x1.noShake, x1.forming] });
  }
  // ---------------- C2：生中継の段 ----------------
  { const LR = ev('ci4LeadRows'), AUD = ev('CI4_AUD'), pz = (t, z) => `${PT_N[t]}・${lvCourse(z, 'R')}`;
    const audit = { reason: [{ text: '要求の理由A', candidate: 0 }], agreement: [] }; AUD.set(audit, { req: ['st', 6], first: ['sl', 2], pitcher: ['sl', 2], agreed: ['sl', 2], rc: [['st', 6]], gc: [] });
    const dP = { source: 'P', initial: { t: 'sl', z: 2 }, agreed: { t: 'sl', z: 2 }, pitcherTop: { t: 'sl', z: 2 }, rejects: 0, audit };
    const a = LR(dP, null, null, 'R'), row = k => a.rows.find(r => r.k === k);
    C('C2-a', '投手主導の初球：「捕手の要求（1035の第1候補）」は捕手の候補（ストレート）、「最初のサイン（投手）」は投手のサイン（スライダー）として分けて出す', row('req').v === pz('st', 6) && row('first').label === '最初のサイン（投手）' && row('first').v === pz('sl', 2) && row('req').v !== row('first').v, { rows: a.rows });
    const dS = { ...dP, source: 'C', initial: { t: 'st', z: 6 }, rejects: 1, pitcherTop: { t: 'sl', z: 2 } }, b0 = LR({ ...dS, rejects: 0 }, null, null, 'R'), b1 = LR(dS, null, null, 'R');
    C('C2-b', '首振りが無いとき「投手の対案」は「なし」、首振りがあるとき投手の第1希望を出す（要求と別の行）', b0.rows.find(r => r.k === 'alt').v === 'なし' && b1.rows.find(r => r.k === 'alt').v === pz('sl', 2) && b1.rows.find(r => r.k === 'req').v === pz('st', 6), { b0: b0.rows.map(r => r.v), b1: b1.rows.map(r => r.v) });
    // 投球のあと（記録 t）：合意と実投球がちがう球
    const t = { reject: 1, req: ['st', 6], ag: ['sl', 2], prop: ['sl', 2], actual: ['sl', 5, 128], lead: 'C', source: 'C', exception: null, reason: [{ phase: 'request', text: '要求の理由', ca: ['st', 6] }, { phase: 'agreement', text: '合意の理由', ca: ['sl', 2] }], why: 'read' };
    const c = LR(null, t, { call: { t: 'st', z: 6 } }, 'R'), cpre = LR(dS, null, null, 'R');
    C('C2-c', '合意が要求より上（1行目）。投球のあとは実投球を合意と別の行で出し（合意 スライダー外角高め／実投球 区画5）、投球の前は実投球の行を出さない', c.rows[0].k === 'agreed' && c.rows.find(r => r.k === 'actual').v.startsWith(pz('sl', 5)) && c.rows[0].v.startsWith(pz('sl', 2)) && !cpre.rows.some(r => r.k === 'actual'), { post: c.rows.map(r => [r.k, r.v]), pre: cpre.rows.map(r => r.k) });
    const one = LR(dP, null, null, 'R'), d2 = LR(null, t, { call: { t: 'st', z: 6 } }, 'R');
    C('C2-d', '理由が1つでも段階（要求）が付き、印を付けられる（hasAudit）。投球のあとは記録の文のまま（合意→要求の順。文を作らない）', one.why.length === 1 && one.why[0].phase === 'request' && one.hasAudit && eq(d2.why.map(w => [w.phase, w.text]), [['agreement', '合意の理由'], ['request', '要求の理由']]), { pre: one.why, post: d2.why });
    // 本物の記録：全行で、投球のあとの段の理由の文が記録の文と同じ（数も同じ）
    let bad = 0, n = 0; for (const g of N.S.ai1035.recent) for (const x of g.rows) { const L = LR(null, x, null, x.side); n++; const want = [...(x.reason || []).filter(r => r.phase === 'agreement'), ...(x.reason || []).filter(r => r.phase !== 'agreement')].map(r => r.text); if (!eq(L.why.map(w => w.text), want)) bad++; }
    C('C2-d2', '本物の記録の全行：投球のあとの段の理由の文と数が記録と同じ（あとで見なおしても当時の文）', bad === 0 && n > 0, { rows: n, bad });
  }
  // ---------------- C6-a：正しい例・まちがった例 ----------------
  { const AU = ev('ci4Audit'), RULES = ev('FINAL_RULES'), byCode = new Map(RULES.map(r => [r[0], r])), games = N.S.ai1035.recent;
    const run = g => AU({ S: { ai1035: { recent: [g] } }, L: N.L }, {});
    const flagOf = (A, id) => (A.flagged.find(f => f.row === id) || { checks: [] }).checks;
    const base = games.map(run);
    // 本物の行のうち、検査に通る行（正しい例）を、条件ごとに探す
    const find = pred => { for (let gi = 0; gi < games.length; gi++) { const rows = games[gi].rows; for (let i = 0; i < rows.length; i++) { const x = rows[i]; if (flagOf(base[gi], x.id).length) continue; const r = pred(x, i, rows); if (r) return { gi, i, x, r }; } } return null; };
    const mutate = (hit, f) => { const g = clone(games[hit.gi]); f(g.rows[hit.i], g.rows, hit.i); return run(g); };
    const T = (ci, label, pred, f, check, why) => { const hit = find(pred); if (!hit) { C('C6-a ' + ci, label + '（本物の記録に例が無い）', null, { why }); return; }
      const after = mutate(hit, f), fl = flagOf(after, hit.x.id);
      C('C6-a ' + ci, label, flagOf(base[hit.gi], hit.x.id).length === 0 && fl.includes(check), { row: hit.x.id, code: hit.r.code || null, flagged: fl }); };
    const rq = x => (x.reason || []).filter(r => r.phase !== 'agreement'), ag = x => (x.reason || []).filter(r => r.phase === 'agreement');
    const ruleHas = (x, cs, ph) => (x.reason || []).find(r => (!ph || (ph === 'agreement') === (r.phase === 'agreement')) && byCode.get(r.code) && byCode.get(r.code)[4].some(c => cs.includes(c)));
    const otherPitch = t => Object.keys(PT_N).find(k => k !== t && PT_N[k] && !String(PT_N[k]).includes(PT_N[t]) && !String(PT_N[t]).includes(PT_N[k]));
    T('CI-264 要求', '捕手のサインでない球（source を P に書きかえ）に要求の理由 → stage.request', x => x.source === 'C' && rq(x).length && rq(x)[0], x => { x.source = 'P'; }, 'stage.request');
    T('CI-264 合意', '首振りの無い球（reject を 0 に書きかえ）に合意の理由 → stage.agreement', x => num(x.reject) > 0 && ag(x).length && ag(x)[0], x => { x.reject = 0; }, 'stage.agreement');
    T('CI-265', '合意の理由の候補が記録の合意とちがう（合意の区画を書きかえ）→ stage.agreement', x => num(x.reject) > 0 && ag(x).length && ag(x)[0], x => { x.ag = [x.ag[0], (x.ag[1] + 1) % 9]; }, 'stage.agreement');
    // ci4_fix2（2026-12-07、第1段.3 の C-T3 の対策）：第1段.2 B-2(b) で stage.manual の確かめを変えた（作戦・手動の球〔forced〕は、画面が捕手の判断と分けて出せば通る。申告敬遠・手動〔MANUAL〕に理由があれば通らない）のに、
    //   ci4_fix の CI-267 は前の設計（forced に理由があれば通らない）のままだった。B-2(b) の設計に合わせて3つに分ける。基準は走らせる前に決めた（3つとも期待どおり）。
    T('CI-267 MANUAL', '申告敬遠・手動の球（exception を MANUAL に書きかえ）に自動の理由 → stage.manual', x => (x.reason || []).length && x.reason[0], x => { x.exception = 'MANUAL'; }, 'stage.manual');
    { const LR3 = ev('ci4LeadRows'), hit = find(x => (x.reason || []).length && !x.forced && x.exception !== 'MANUAL' && x.reason[0]);
      if (!hit) C('C6-a CI-267 forced・分ける', '作戦・手動の球（forced を真に書きかえ）で、画面が捕手の判断と分けて出すなら stage.manual は通る（本物の記録に例が無い）', null, {});
      else { const g = clone(games[hit.gi]); g.rows[hit.i].forced = true; const A = run(g), fl = flagOf(A, hit.x.id), lr = LR3(null, g.rows[hit.i], null, g.rows[hit.i].side), sm = A.checks.find(c => c.id === 'stage.manual'), sm0 = base[hit.gi].checks.find(c => c.id === 'stage.manual');
        C('C6-a CI-267 forced・分ける', '作戦・手動の球（forced を真に書きかえ）で、画面が捕手の判断と分けて出す（ci4LeadRows の manual が真）なら stage.manual は通る（対象の数は1増える）', !!(lr && lr.manual) && !fl.includes('stage.manual') && sm.n === sm0.n + 1 && sm.fail === sm0.fail, { row: hit.x.id, manual: !!(lr && lr.manual), flagged: fl, n: [sm0.n, sm.n], fail: [sm0.fail, sm.fail] });
        // 画面が分けて出さない場合：ci4LeadRows を一時だけ包み manual を偽にする（試験の中だけ。終わったら元にもどし、もどったことを確かめる）
        ev("window.__fx2LR = ci4LeadRows; ci4LeadRows = function () { const r = window.__fx2LR.apply(this, arguments); if (r) r.manual = false; return r; }; 1");
        // 検査のメモ（P-1）は記録の JSON が同じなら前の値を返すので、この2回はメモを止めて計算しなおす（終わったら元の状態にもどす）
        const MC = ev('ci4MemoCtl'), memo0 = MC({}).off; MC({ off: true });
        let A2 = null, A3 = null; try { try { A2 = run(g); } finally { ev("ci4LeadRows = window.__fx2LR; delete window.__fx2LR; 1"); } A3 = run(g); } finally { MC({ off: memo0 }); }
        const fl2 = flagOf(A2, hit.x.id), back = ev('ci4LeadRows') === LR3, fl3 = flagOf(A3, hit.x.id);
        C('C6-a CI-267 forced・分けない', '作戦・手動の球（forced を真に書きかえ）で、画面が捕手の判断と分けて出さない（manual を偽にした）なら stage.manual で通らない。もどしたあとは通る', fl2.includes('stage.manual') && back && !fl3.includes('stage.manual'), { row: hit.x.id, flagged: fl2, restored: back, after: fl3 }); } }
    T('CI-270', '同じ球・同じ段階に同じ群の理由を重ねる（理由を複製）→ group.dup', x => (x.reason || []).length && x.reason[0], x => { x.reason.push(clone(x.reason[0])); }, 'group.dup');
    T('CI-271', '比べた候補が候補と同じ（alternative＝candidate）→ compare', x => (x.reason || []).length && x.reason[0], x => { x.reason[0].alternative = x.reason[0].candidate; x.reason[0].aa = x.reason[0].ca; }, 'compare');
    const slotT = (ci, slot, label, repl) => T(ci, label, x => (x.reason || []).find(r => { const rule = byCode.get(r.code), tp = rule && rule[6].find(t => t[0] === r.template); return tp && tp[1].includes('{' + slot + '}') && r.ca; }), x => { const r = x.reason.find(r => { const rule = byCode.get(r.code), tp = rule && rule[6].find(t => t[0] === r.template); return tp && tp[1].includes('{' + slot + '}') && r.ca; }); r.text = repl(r, x); }, 'text.slots');
    slotT('CI-206', 'pitch', '文面の球種（{pitch}）を別の球種に書きかえ → text.slots', r => { const a = PT_N[r.ca[0]], b = PT_N[otherPitch(r.ca[0])]; return r.text.split(a).join(b); });
    slotT('CI-207', 'zone', '文面のコース（{zone}）を別のコースに書きかえ → text.slots', (r, x) => { const a = lvCourse(r.ca[1], x.side), b = lvCourse(r.ca[1] === 4 ? 0 : 4, x.side); return r.text.split(a).join(b); });
    slotT('CI-248', 'prevPitch', '文面の前の球（{prevPitch}）を別の球種に書きかえ → text.slots', r => { for (const k of Object.keys(PT_N)) { if (r.text.includes(PT_N[k])) { const o = otherPitch(k); return r.text.split(PT_N[k]).join(PT_N[o]); } } return r.text + '（書きかえ）'; });
    slotT('CI-253', 'pitcher', '文面の投手の名前（{pitcher}）を別の名前に書きかえ → text.slots', (r, x) => { const nm = N.L.players[x.p] && N.L.players[x.p].n; return nm ? r.text.split(nm).join('別人') : r.text + '（書きかえ）'; });
    // 条件（記録で決まるもの）
    const condT = (ci, conds, label, f) => T(ci, label, x => ruleHas(x, conds), f, 'cond');
    condT('CI-237', ['c01', 'ahead'], '規則の条件 c01・ahead（投手有利）の理由で、カウントを打者有利（2-0）に書きかえ → cond', x => { x.before = [2, 0]; });
    condT('CI-239', ['c10', 'ballsAhead'], '規則の条件 c10・ballsAhead（ボール先行）の理由で、カウントを 0-2 に書きかえ → cond', x => { x.before = [0, 2]; });
    condT('CI-249', ['foul', 'whiff', 'lastCalled', 'success'], '前の球の結果（ファウル・空振り・見逃し）を使う理由で、前の球を書きかえ（同じ対戦の前の行の結果をボールに）→ cond', (x, rows, i) => { for (let j = i - 1; j >= 0; j--) { const y = rows[j]; if (y.c === x.c && y.p === x.p && y.b === x.b && y.side === x.side && y.pa === x.pa) { y.k = 'ball'; y.flight = undefined; return; } } x.before = [x.before[0], x.before[1]]; });
    condT('CI-259', ['dp'], '規則の条件 dp（併殺が取れる：一塁走者・2アウト未満）の理由で、走者を無しに書きかえ → cond', x => { x.mask = 0; });
    condT('CI-260', ['third', 'scoring'], '規則の条件 third・scoring（得点圏）の理由で、走者を無しに書きかえ → cond', x => { x.mask = 0; });
    condT('CI-261', ['loaded', 'three', 'full'], '規則の条件 loaded・three・full の理由で、走者を無し・カウントを 0-0 に書きかえ → cond', x => { x.mask = 0; x.before = [0, 0]; });
    T('CI-265 条件', '合意の規則の条件 zoneOnly・pitchOnly（コースだけ・球種だけ変えた）の理由で、合意の球種と区画を両方書きかえ → cond', x => rq(x)[0] && rq(x)[0].ca && ruleHas(x, ['zoneOnly', 'pitchOnly'], 'agreement'), x => { const o = otherPitch(x.ag[0]); x.ag = [o, (x.ag[1] + 3) % 9]; }, 'cond');
    // 正しい例：本物の記録で、まちがいの印が付かなかった行の数と、付いた行の数（検査ごと）
    const tot = {}; for (const A of base) for (const c of A.checks) { const t = tot[c.id] || (tot[c.id] = { n: 0, fail: 0, skip: 0 }); t.n += c.n; t.fail += c.fail; t.skip += c.skip; }
    R.realByCheck = tot; R.realCondFails = base.flatMap(A => A.conds.filter(c => c.fail).map(c => ({ cond: c.cond, ci: c.ci, n: c.n, fail: c.fail, ex: c.ex.slice(0, 2) })));
    console.log('本物の記録（検査ごと）', JSON.stringify(tot));
    // ---------------- C6-b：検査に通らない理由は、印を付けるだけ（文を消さない・変えない）。2026-12-06 20:1x に足した（計画 3.2 の C6-b に試験が無かった。基準は変えない） ----------------
    // (1) 検査は記録を書きかえない：本物の全試合で、検査の前と後の記録の JSON が同じ
    const before = JSON.stringify(games); base.length = 0; for (const g of games) base.push(run(g));
    const sameRec = JSON.stringify(games) === before;
    // (2) まちがった例（文面の球種を書きかえた行）で、印の付いた理由の文が、書きかえた記録の文のまま出る（検査の例・生中継の段の両方）
    const hit6 = find(x => (x.reason || []).find(r => { const rule = byCode.get(r.code), tp = rule && rule[6].find(t => t[0] === r.template); return tp && tp[1].includes('{pitch}') && r.ca; }));
    let c6b = null;
    if (hit6) {
      const g = clone(games[hit6.gi]), x = g.rows[hit6.i], r = x.reason.find(r => { const rule = byCode.get(r.code), tp = rule && rule[6].find(t => t[0] === r.template); return tp && tp[1].includes('{pitch}') && r.ca; });
      const a = PT_N[r.ca[0]], b = PT_N[otherPitch(r.ca[0])]; r.text = r.text.split(a).join(b); const wrong = r.text, g0 = JSON.stringify(g);
      const A = run(g), fl = flagOf(A, x.id), A1 = run({ ...g, rows: [x] }), ex = A1.checks.flatMap(c => c.ex).filter(e => e.row === x.id).map(e => e.text); // 例は検査ごとに 8 件までなので、この行だけの試合でも数える
      const LR2 = ev('ci4LeadRows'), L = LR2(null, x, null, x.side), live = L.why.map(w => w.text);
      c6b = { row: x.id, flagged: fl, wrong, exTexts: ex, liveHas: live.includes(wrong), recUnchanged: JSON.stringify(g) === g0, nReasons: [live.length, (x.reason || []).length] };
      C('C6-b', '検査に通らない理由（文面の球種を書きかえた行）：印（text.slots）が付き、検査の例と生中継の段に書きかえた文がそのまま出る（消さない・変えない）。検査で記録が変わらない', fl.includes('text.slots') && ex.length > 0 && ex.every(t => t === wrong || t == null) && ex.includes(wrong) && c6b.liveHas && c6b.recUnchanged && live.length === (x.reason || []).length && sameRec, { ...c6b, sameRec });
    } else C('C6-b', '検査に通らない理由は印だけ（本物の記録に {pitch} の例が無い）', null, { sameRec });
  }
  R.summary = { pass, fail, unverified: unk }; fs.writeFileSync(outF, JSON.stringify(R, null, 1)); console.log('SUMMARY pass', pass, 'fail', fail, 'unverified', unk); process.exit(0);   // 版2：終わったら閉じる
})().catch(e => { console.error('ERR', e.stack); fs.writeFileSync(outF, JSON.stringify({ ...R, err: String(e.stack) }, null, 1)); process.exit(1); });
function num(v, d = 0) { return v !== null && v !== '' && Number.isFinite(Number(v)) ? Number(v) : d; }
