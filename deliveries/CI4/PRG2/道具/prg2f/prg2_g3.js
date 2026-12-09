// CI4 PRG2 PRG-2.3（計画 §10 D44）：単体 G3「記録の文にもどる形の掃き出し」。D44 の追記：P5 の hF（finishSame の形）と、{finishPitch} が要求の球種と同じ場合の掃き出しを足した。
// D44 の追記 2（O57zh4e の組み立て・試験の前）：(1) 球種の一覧の 'cu' を 'cv' に直した（PT_N にカーブは 'cv'。前の版はカーブを一度も掃いておらず、st の別の球も無い名前だった）。
//   (2) hF に TSU-13 を足し、hW（TSU-01・NIS-01・TAN-05 で {finishPitch} が要求の球種と違う）を足した。{finishPitch} は要求の球種と同じ・違うの両方を掃く。
//   (3) カウントを 1-1・1-2 の 2 つから 0-0・0-1・1-1・2-0・0-2・1-2・2-2・3-1・3-2 の 9 つに広げた（0-0 は前の球なし・打席の 1 球目だけ）。
//   (4) 1035 の規則の条件（rule[4]）のうち、カウント・走者だけで決まる物で、起こりえない形を数えない（condOut に別に数える）。式は 1035 の finalFacts の辺り（読むだけ）：
//       first＝n===0（打席の投球数 0）、two＝s===2、three＝b===3、full＝b===3&&s===2、ahead＝s>b、ballsAhead＝b>s、setup＝s<2&&b<3&&types.length>1、
//       reached＝!!l&&l.ok&&l.hyp==='布石'&&s===2、adapted＝!!v&&v.t===l.t&&…（前の 2 球がいる）、runner＝!!bit（走者の塁のビット）。
//     d44rev3 の直し：reached の形のうち、指定の球をはさむときだけ起こりうる形（2-2・3-2）は condOut でなく forcedOnly に数える（掃かない。報告に書く）。
//     ここで使うのは、カウント・走者・打席の 1 球目かどうかだけ（前の球の種類・結果では絞らない。前の球が指定の球などで 1035 の l と記録の前の球がずれうるので、絞ると本当の行を落としうる）。
//  照らし（prg2ClaimMask）・選ばない既存の文面（PRG2_SKIP_TPL）・条件つきの除外（PRG2_TPL_FB）で既存の文面が除かれうる規則について、
//  区画 0〜12×打者の左右×球種 8×前の球（無し／区画 0〜12×結果 4×球種 2）×2 ストライクの有無×走者の有無（合意の段は要求と合意の組 4×首振り 1・2）で
//  prg2Reason（選ぶ）を呼び、候補が無くなって記録の文にもどる（why 'skip'・'slots'）場合のうち、その記録の文が P5 の線
//  （prg2_season.js の e・eSide・f・g2・gFork・hZ・hT・hS・hD と同じ語と同じ比べ方）にかかる数を規則ごとに数える。合格は 0（D44）。
//  記録の文は、その規則の文面のどれか（差し込みが全部そろう物）を当てた物（1035 はどの文面も記録の文にしうる）。
//  ゲームの状態・記録・乱数には触らない（索引の控えと PRG2_ST の数だけが動く。試験のプロセスの中だけ）。
//  使い方：node prg2_g3.js <headlessDir> <out.json>（prg2_unit.js も同じ G3_SRC を読む）。書いた時刻はファイルの保存の時刻を見ること。
// D45（PRG-2.4・O57zh4f の組み立て・試験の前）：(1) P5 の線に季節の道具（prg2_season.js D45）と同じ p1〜p5 を足した。p1＝前の球の語と軌道の語（前の球と軌道を比べる主張）、
//   p2＝「異なる変化方向」の語で (B)（前の球の実投球がチェンジアップ・指定の球でない・チェンジアップと今の球の変化の向きの角度の差 45 度以上）を満たさない、
//   p3＝「ボール先行」の語でカウントが b>s でない、p4＝「第二の決め球」のすぐあとに球種の名、p5＝記録の文（もどった文）の文面が D45 で除いた物（XSEQ-01-1〜3・TSU-13）。
//   (2) 条件つきの除外 brk（PAIR-07-1〜5）を持つ規則（change_to_break）は、前の球の球種を 2 つ（要求の球種と別の 1 つ）でなく 8 つ全部で掃く（前の球の球種 8×要求の球種 8）。
//   (3) 組み立ての前の審査（指摘 1）：カウントに 1-0・2-1・3-0 を足し、12 のカウント全部を掃く（呼ぶ数は D44 より増える）。
//   G3 の前の球は指定の球にならない（pF は偽）。例外の行（MANUAL・MANAGER・CENTER-02・FORK-HIGH）は PRG2 を通らないので掃かない（季節の道具の P5 で記録の文を数える）。
// D45 の追記 2（O57zh4f の正式の試験の U で G3 が bad を出したあと・O57zh4g の試験の前。計画 §10 D45 の追記 2。線〔bad 0〕は変えない）：
//   1035 の条件のうち前の球（h.last）を読む物（last・lastTake・lastFast・lastFork・lastSlider・lastCurve・lastChange・lastOK・lastGround・lastCalled・lastWild）を
//   CNDC に足し、打席の初球（n＝1）を起こりえない形（condOut）に数える。1035 は打席が変わると h.last を null にし（engine.js の 1035 の区間の finalSetup の行
//   『if(h.pa!==st.pa){…h.prev=h.last=null;…}』）、finalFacts は l=h.last・last=!!l・lastChange=l?.t==='ch' など、どれも l が null なら偽（読むだけで確かめた）。
//   O57zh4f の G3 では change_to_break の 0-0・前の球なし（4,160）が bad に数えられていた。打席の 2 球目からは、前の球が指定の球（G3 は掃かない）でない限り
//   h.last は前の球で、G3 は今までどおり全部の前の球を掃く（しぼるのは初球だけ。起こりうる形は減らさない）。
const fs = require('fs'), path = require('path');
const G3_SRC = `(() => { const X = prg2Index(), t0 = Date.now();
  const TYPES = ['st', 'sl', 'cv', 'fk', 'ch', 'sk', 'sh', 'ct'].filter(t => PT_N[t]), KS = ['swing', 'strike', 'foul', 'ball'];
  const HRX = /別の高さ|高さを変え(?!ず)|高さの異なる|高さの違う|高さの違い|高さをずら(?!さ)/, SRX = /反対側|逆側|逆サイド|反対のコース/;
  const AGR = [[/別の候補|別候補|選び直|見直した/, 'sel'], [/球種を変え(?!ず)|球種だけ/, 'pitch'], [/コースを変え(?!ず)|コースだけ/, 'zone']], TWO_RX = /早めに追い込|追い込みにいく|追い込みに行く/, FORK_RX = /代わりにフォーク/;
  const PTNR = Object.values(PT_N).join('|'), spd = (a, b) => a && b && PT_M[a] && PT_M[b] ? Math.abs(PT_M[a][0] - PT_M[b][0]) <= 5 : null;
  const HCL = [[/(?:前の球|直前)[^。]*(?:コースを変え(?!ず)|別のコース|コースを移)/, 'hZ', (pz, tz) => pz == null || !Number.isInteger(tz) || pz === tz],
    [new RegExp('前の球で[^。]*(?:取った|された|なった)(?:' + PTNR + ')'), 'hT', (pz, tz, pt, tt) => !pt || !tt || pt !== tt],
    [/(?:前の球|直前)[^。]*(?:同じ速度帯|速度帯の近い|速度帯は近い|速度帯[をは](?:大きく変え(?:ない|ず)|ほぼ保))/, 'hS', (pz, tz, pt, tt) => spd(pt, tt) !== true],
    [/(?:前の球|直前)[^。]*速度帯の(?:異なる|違う|ちがう)/, 'hD', (pz, tz, pt, tt) => spd(pt, tt) !== false]];
  // D45：季節の道具（prg2_season.js）と同じ語と同じ比べ方
  const P1_TRAJ = /似た軌道|同じような軌道|同じ軌道|軌道が[^。]*?重な|軌道を途中まで|途中まで[^。]*?軌道/, P1_PREV = /前の球|直前|1球前|一球前|ひとつ前の球|一つ前の球|その球|前球/;
  const P2_DIR = /異なる変化方向|変化の向きが(?:違|異|ちが)|変化方向の(?:違|異|ちが)|変化の向きの(?:違|異|ちが)/, P3_BALL = /ボール(?:が|球が)?先行/, P4_FINP = new RegExp('第二の決め球(?:' + PTNR + ')');
  const brkDeg = t => { const m = t && PT_M[t]; return m && (Math.abs(m[1]) + Math.abs(m[2]) > 0) ? Math.atan2(m[1], m[2]) * 180 / Math.PI : null; };
  const P5_REC = new Set(['XSEQ-01-1', 'XSEQ-01-2', 'XSEQ-01-3', 'TSU-13']);
  const nm = (z, s) => { try { return String(lvCourse(z, s) || ''); } catch (e) { return ''; } };
  const vb = (z, s) => { const w = nm(z, s); return /高め/.test(w) ? 'H' : /低め/.test(w) ? 'L' : 'M'; }, hb = (z, s) => { const w = nm(z, s); return /内角/.test(w) ? 'I' : /外角/.test(w) ? 'O' : 'C'; };
  // P5 の線（prg2_season.js D42・D43 と同じ。前の球は同じ打席の 1 球前で、左右は同じ）
  const FINSAME = new Set(['TAN-01', 'TAN-11', 'XSEQ-10-1', 'XSEQ-10-2', 'XSEQ-10-3', 'TSU-13']), FINDIFF = new Set(['TSU-01', 'NIS-01', 'TAN-05']);
  const p5 = (vt, ph, x, pv, A, vid, tid) => { const out = [], tz = ph === 'agreement' ? x.ag[1] : x.req[1], tT = ph === 'agreement' ? x.ag[0] : x.req[0], pz = pv ? pv.z : null;
    if (HRX.test(vt) && pz != null && vb(pz, x.side) === vb(tz, x.side)) out.push('e');
    if (SRX.test(vt) && pz != null && hb(pz, x.side) === hb(tz, x.side)) out.push('eSide');
    if (ph === 'agreement') { const sp = x.req[0] === x.ag[0], sz = x.req[1] === x.ag[1];
      for (const [rx, k] of AGR) { if (!rx.test(vt)) continue; const atom = k === 'sel' ? A.has('kept') : k === 'pitch' ? (A.has('kept') || A.has('zoneOnly')) : (A.has('kept') || A.has('pitchOnly'));
        const dir = k === 'sel' ? (sp && sz) : k === 'pitch' ? sp : sz, only = (k === 'pitch' && /球種だけ/.test(vt) && !sz) || (k === 'zone' && /コースだけ/.test(vt) && !sp); if (atom || dir || only) { out.push('f'); break; } } }
    if (A.has('two') && TWO_RX.test(vt)) out.push('g2');
    if (FORK_RX.test(vt)) out.push('gFork');
    for (const [rx, k, bad] of HCL) if (rx.test(vt) && bad(pz, tz, pv ? pv.t : null, tT)) out.push(k);
    if (vid && FINSAME.has(vid)) { const T5 = X.tpl.get(vid), l5 = T5 ? prg2Capture(T5, vt) : null; if (!l5 || l5.finishPitch == null || l5.finishPitch === PT_N[tT]) out.push('hF'); }   // D44 の追記：hF
    if (vid && FINDIFF.has(vid)) { const T6 = X.tpl.get(vid), l6 = T6 ? prg2Capture(T6, vt) : null; if (!l6 || l6.finishPitch == null || l6.finishPitch !== PT_N[tT]) out.push('hW'); }   // D44 の追記 2：hW
    if (P1_TRAJ.test(vt) && P1_PREV.test(vt)) out.push('p1');   // D45
    if (P2_DIR.test(vt)) { const a = brkDeg('ch'), b = brkDeg(tT); if (!(pv && pv.t === 'ch' && a != null && b != null && Math.abs(a - b) >= 45)) out.push('p2'); }
    if (P3_BALL.test(vt) && !(x.before[0] > x.before[1])) out.push('p3');
    if (P4_FINP.test(vt)) out.push('p4');
    if (tid && P5_REC.has(tid)) out.push('p5');
    return out; };
  // 1035 の finalEvidence は、選んだ候補で規則の目的（rule[5]。finalGoal は目的の値の積）が 0 より大きいときだけ理由に出す。
  //   コース・球種・前の球だけで決まる目的は、その形の場合だけを掃く（出ない形を数えない）。決まらない目的（cool・other・retained・alt など）はしぼらない。
  //   式は 1035 の finalFeatureValues と同じ（finalHigh・finalLow・finalInner・finalOuter は 1035 の区間の関数を読むだけ。duelBand は同じ式 z<9?floor(z/3):3 を書いた）
  const DB = z => z < 9 ? Math.floor(z / 3) : 3, PS = (a, b) => PT_M[a] && PT_M[b] ? Math.abs(PT_M[a][0] - PT_M[b][0]) : null;
  const GOAL = { high: (t, z, s) => finalHigh(z), low: (t, z, s) => finalLow(z), fork: t => t === 'fk', slider: t => t === 'sl', changeup: t => t === 'ch', fast: t => t === 'st',
    noncenter: (t, z) => z !== 4, center: (t, z) => z === 4, in: (t, z) => z < 9, outside: (t, z) => z >= 9, inner: (t, z, s) => finalInner(z, s), outer: (t, z, s) => finalOuter(z, s),
    edge: (t, z) => z < 9 && z !== 4, drop: t => ['fk', 'sk', 'ch'].includes(t),
    same: (t, z, s, l) => !!l && t === l.t, change: (t, z, s, l) => !!l && t !== l.t, sameZone: (t, z, s, l) => !!l && z === l.z, newZone: (t, z, s, l) => !!l && z !== l.z,
    sameBand: (t, z, s, l) => !!l && DB(z) === DB(l.z), newBand: (t, z, s, l) => !!l && DB(z) !== DB(l.z), sameSpeed: (t, z, s, l) => !!l && PS(t, l.t) != null && PS(t, l.t) <= 5,
    newSide: (t, z, s, l) => !!l && ((finalInner(z, s) && finalOuter(l.z, s)) || (finalOuter(z, s) && finalInner(l.z, s))) };
  const goalOK = (R, t, z, s, l) => (R.rule[5] || []).every(g => !GOAL[g] || GOAL[g](t, z, s, l));
  // 合意の段の条件（rule[4]）と目的 alt のうち、要求と合意と首振りの回数だけで決まる物（1035 の finalNegotiate の式：change＝合意≠要求、
  //   pitchOnly＝change かつ同じコース、zoneOnly＝change かつ同じ球種、catcherRetain＝要求のまま、agreeAlt・目的 alt＝投手の案＝要求とちがう、maxRounds＝首振り 2 回）
  const eq = (a, b) => a[0] === b[0] && a[1] === b[1];
  const COND = { pitchOnly: (q, a) => !eq(q, a) && q[1] === a[1], zoneOnly: (q, a) => !eq(q, a) && q[0] === a[0], catcherRetain: (q, a) => eq(q, a), agreeAlt: (q, a) => !eq(q, a), maxRounds: (q, a, rj) => rj === 2 };
  const CNDC = { first: (b, s, n) => n === 1, two: (b, s) => s === 2, three: (b, s) => b === 3, full: (b, s) => b === 3 && s === 2, ahead: (b, s) => s > b, ballsAhead: (b, s) => b > s,
    setup: (b, s) => s < 2 && b < 3, reached: (b, s, n) => s === 2 && b <= 1 && n > 1, adapted: (b, s, n) => s === 2 && n > 2, runner: (b, s, n, mask) => mask !== 0,
    ...Object.fromEntries(['last', 'lastTake', 'lastFast', 'lastFork', 'lastSlider', 'lastCurve', 'lastChange', 'lastOK', 'lastGround', 'lastCalled', 'lastWild'].map(k => [k, (b, s, n) => n > 1])) };   // D45 の追記 2：h.last は打席の初球で null（1035）
  // D44 の追記の審査（2026-12-09）：reached は 1035 で「直前の指定でない球の計画の意図が布石（setup かつ urgent でない＝b<2・s<2。urgent＝pressure||b>=2||s===2）で、いま 2 ストライク」。
  //   前の球が指定でない形（G3 が掃く形。前の球＝布石の球）では、いまの b は 1 以下。adapted は直前の指定でない 2 球が「空振りか見逃し → ファウルか打球」なので、いまかならず 2 ストライク。
  // D44 の追記 2 の審査（d44rev3）の直し：布石の球と今の球の間に指定の球（1035 は h.last を書きかえない）をはさむと、2-2・3-2 でも reached が立ちうる（O57zh4d の 8 シーズンでは 0）。
  //   G3 は前の球が指定の球の形を掃かない（前の球を指定の球にする道を作っていない）ので、この形は掃かず、起こりえない形（condOut）とは別に forcedOnly に数えて報告に書く。
  //   この形が試合で出て記録の文にもどれば、季節の道具の P5（hW・hF）に出る。前の版の式（reached＝s===2&&n>1）はこの形を前の球が指定でない形として掃いていた（試行 1）。
  const CNDF = { ...CNDC, reached: (b, s, n) => s === 2 && b >= 2 && n > 2 };
  const condOK = (R, b, s, n, mask) => (R.rule[4] || []).every(c => !CNDC[c] || CNDC[c](b, s, n, mask));
  const condForced = (R, b, s, n, mask) => (R.rule[4] || []).includes('reached') && (R.rule[4] || []).every(c => !CNDF[c] || CNDF[c](b, s, n, mask));
  const CNTS = [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0], [2, 1], [3, 0], [0, 2], [1, 2], [2, 2], [3, 1], [3, 2]];   // D45 の組み立ての前の審査（指摘 1）：1-0・2-1・3-0 を足して 12 のカウント全部
  const agOK = (R, q, a, rj) => (R.rule[4] || []).every(c => !COND[c] || COND[c](q, a, rj)) && (!(R.rule[5] || []).includes('alt') || !eq(q, a));
  // 掃く規則：既存の文面に照らしのビットか、選ばない・条件つきの除外の物がある規則
  const fbKeys = typeof PRG2_TPL_FB !== 'undefined' ? new Set(Object.keys(PRG2_TPL_FB)) : new Set();
  const rules = []; for (const [code, R] of X.rules) { const ts = R.rule[6].map(tp => X.tpl.get(tp[0])).filter(Boolean); if (ts.some(T => prg2ClaimMask(X, T.text) || PRG2_SKIP_TPL.has(T.id) || fbKeys.has(T.id))) rules.push(code); }
  const res = { toolVer: 'D45', toolSub: 'D45-2', rules: rules.length, goalOut: 0, condOut: 0, forcedOnly: 0, calls: 0, notCovered: 0, skip: 0, slots: 0, bad: 0, byRule: {}, ex: [] };
  for (const code of rules) { const R = X.rules.get(code), ph = R.rule[3] === 'agreement' ? 'agreement' : 'request', st = { calls: 0, condOut: 0, forcedOnly: 0, skip: 0, slots: 0, bad: 0, kinds: {}, tpl: {} }; res.byRule[code] = st;
    const brkR = R.rule[6].some(tp => typeof PRG2_TPL_FB !== 'undefined' && PRG2_TPL_FB[tp[0]] && PRG2_TPL_FB[tp[0]].brk);   // D45：PAIR-07 の規則は前の球の球種 8 つ
    const combos = ph === 'agreement' ? [['kept', 1], ['kept', 2], ['pitchOnly', 1], ['zoneOnly', 1], ['both', 1], ['pitchOnly', 2], ['zoneOnly', 2], ['both', 2]] : [['req', 0]];
    for (const side of ['R', 'L']) for (let tz = 0; tz <= 12; tz++) for (const tT of TYPES) for (const [cb, rj] of combos) {
      const oT = tT === 'st' ? 'cv' : 'st', oz = tz === 4 ? 0 : 4;
      const req = cb === 'req' || cb === 'kept' ? [tT, tz] : cb === 'pitchOnly' ? [oT, tz] : cb === 'zoneOnly' ? [tT, oz] : [oT, oz], ag = [tT, tz];
      for (const fin of (tT === 'fk' ? ['fk', 'st'] : ['fk', tT])) { const L = { pitch: PT_N[tT], zone: nm(tz, side), finishPitch: PT_N[fin], pitcher: '山田 太郎' };   // D44 の追記：{finishPitch} が要求の球種と同じ場合も掃く
      const PT2 = brkR ? TYPES : [tT, oT], PVS = [null, ...[...Array(13).keys()].flatMap(pz => KS.flatMap(k => PT2.map(t => ({ z: pz, t, k }))))];
      for (const [cb0, cs0] of CNTS) for (const pv of (cb0 + cs0 === 0 ? [null] : PVS)) {
        L.prevPitch = pv ? PT_N[pv.t] : PT_N.sl; const n0 = cb0 + cs0 === 0 ? 1 : cb0 + cs0 + 1;
        for (const mask of [0, 1]) {
          if (!goalOK(R, tT, tz, side, pv) || (ph === 'agreement' && !agOK(R, req, ag, rj))) { res.goalOut++; continue; }
          if (!condOK(R, cb0, cs0, n0, mask)) { if (condForced(R, cb0, cs0, n0, mask)) { res.forcedOnly++; st.forcedOnly++; } else { res.condOut++; st.condOut++; } continue; }   // D44 の追記 2：1035 の条件で起こりえない形（condOut）と、指定の球をはさむときだけ起こりうる形（forcedOnly。掃かない）
          const x = { id: 'G3', side, req, ag, before: [cb0, cs0], mask, outs: 1, inn: 5, diff: 1, bt: 0, n: n0, reject: rj, source: 'C', style: [1, 0, 0] };
          const A = prg2Atoms(x, pv ? { t: pv.t, z: pv.z, k: pv.k, az: pv.z } : null, null, null), F = prg2Facts(x, pv ? { z: pv.z, t: pv.t, k: pv.k, f: 0 } : null), RS = prg2RowSlots(x);
          for (const tp of R.rule[6]) { const T = X.tpl.get(tp[0]); if (!T) continue; if (!T.slots.every(k => L[k] != null)) { res.notCovered++; continue; }
            const lab = {}; for (const k of T.slots) lab[k] = L[k]; const orig = prg2Fill(T.text, lab); if (orig == null) { res.notCovered++; continue; }
            const o = prg2Reason({ code, template: T.id, text: orig, phase: ph }, 'G3', { has: () => false }, 'select', { atoms: A, slots: RS, usedT: new Set(), usedM: new Set(), facts: F });
            res.calls++; st.calls++; if (o.ok) continue;
            if (o.why === 'skip') { res.skip++; st.skip++; } else { res.slots++; st.slots++; }
            const k5 = p5(o.text, ph, x, pv, A, o.variantId, T.id); if (!k5.length) continue;
            res.bad++; st.bad++; st.tpl[T.id] = (st.tpl[T.id] || 0) + 1; for (const k of k5) st.kinds[k] = (st.kinds[k] || 0) + 1;
            if (res.ex.length < 40 && !res.ex.some(e => e.code === code && e.kinds === k5.join('+'))) res.ex.push({ code, tpl: T.id, why: o.why, kinds: k5.join('+'), side, req, ag, reject: rj, pv, cnt: [cb0, cs0], mask, fin, text: o.text });
          } } } } } }
  for (const k of Object.keys(res.byRule)) if (!res.byRule[k].bad && !res.byRule[k].skip && !res.byRule[k].slots) delete res.byRule[k].tpl;
  res.badRules = Object.entries(res.byRule).filter(([, v]) => v.bad).map(([k, v]) => ({ code: k, bad: v.bad, kinds: v.kinds, tpl: v.tpl }));
  res.ms = Date.now() - t0; return res; })()`;
module.exports = { G3_SRC };
if (require.main === module) (async () => {
  const [hd, outF] = process.argv.slice(2);
  const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
  const H = new DotHeadless({ seed: 601, quiet: true });
  const r0 = await H.run({ command: 'newSeason', args: { team: 'G' } }); if (!r0 || r0.ok === false) throw new Error('newSeason');
  const g3 = H.ev(G3_SRC);
  fs.writeFileSync(outF, JSON.stringify({ hd: path.basename(hd), ...g3 }, null, 1));
  console.log('PRG2_G3', path.basename(hd), 'rules', g3.rules, 'goalOut', g3.goalOut, 'condOut', g3.condOut, 'forcedOnly', g3.forcedOnly, 'calls', g3.calls, 'skip', g3.skip, 'slots', g3.slots, 'bad', g3.bad, 'badRules', JSON.stringify(g3.badRules.map(r => [r.code, r.bad, r.kinds])), 'ms', g3.ms);
  process.exit(0);
})().catch(e => { console.error('ERR', e && e.stack || e); process.exit(1); });
