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
// D46（PRG-2.5・O57zh4h の組み立て・試験の前。計画 §10 D46・D46 の追記 1。線〔bad 0〕は変えない。toolSub D46。道具/prg2f は prg2e の写し）：
//   (1) P5 の線に季節の道具（prg2_season.js D46）と同じ (p6)〜(p12) を足した（同じ D46_SRC を require して使う）。p2 は季節の道具と同じく前の球が指定の球なら食いちがい。
//   (2) 掃く形を足した（D46 の (B) の表示の除外が働く形）：
//       ・前の球が指定の球（F1＝1）：前の球を読む条件（前の球を読む条件.tsv の 52 条件）を要件に持つ規則と、PRG2_TPL_FB に brk・outer2・slowPrev を持つ規則。
//         指定の球の前の球の球種は [要求の球種, 別の 1 つ]（指定でない形は今までどおり）。広げた lastDep（前の球を言う新しい文面だけ外す）がここで働く。
//       ・前の前の球（pv2）：outer2 の規則（SIDE-02）で打席の 3 球目から、[外角・指定でない]・[外角・指定の球]・[外角でない] の 3 つ（打者の左右ごとに 1035 の finalOuter の区画）。
//       ・relFirst：XPITCH-10 の規則で [偽, 真]。priorSame：TAN-14 の規則で [無し, 要求の球種を入れない集まり, 要求の球種を入れた集まり]。
//       ・前の球の球種：slowPrev の規則（REACT-02・SPEED-02・SPEED-04〔D46 の追記 2〕）は [要求の球種, 別の 1 つ, sh, ct]（1035 の緩い球 PT_M[t][0] ≦ −8 の球と、そうでない球の両方）。
//       ・XBAT-09 の規則は打席の 1 球目と 2 球目以降を分けて数える（byFirst）。
//   (3) 1035 の条件で起こりえない形（condOut）：前の球を読む条件（表の 52 条件のうち、l＝h.last が null なら偽と式で確かめた LVER）は、打席のいまより前の
//       指定でない球の数 nf（＝n−1−前の球の指定−前の前の球の指定。それより前の球は指定でないとみなす＝多めに掃く）が 1 以上、h.prev（v）も読む 14 条件（VDEP）は 2 以上の形だけ掃く。
//       reached は s＝2・nf≧1 で、前の球が指定でなければ b≦1（D44 の追記 2 と同じ）、指定の球なら b を問わない。adapted は s＝2・nf≧2。D45 の追記 2 の 11 条件の初球の扱いはこの一般の形にふくまれる。
// D46 の追記 6（審査 2 回目の重 1・中 3。試験の前。線〔bad 0〕は変えない・厳しくする向き）：表示の層は候補が全部外れた行で記録の文でなく断りの文を出す（o.hidden。数は hide）。
//   候補が全部外れた行（why 'skip'）で記録の文が出た形は、P5 の語に当たらなくても bad に数える（kinds の recShown。res.recShown）。断りの文の形は bad に数えず hide に数える。
//       表にあって LVER に無い条件（新しいエンジン）はしぼらない（lastUnverified に書く）。前の球が指定でない形の forcedOnly（指定の球をはさむ時だけの reached）は今までどおり数える（F1＝1 の形で掃く）。
//   (4) 目的：1035 の finalFeatureValues の slow（PT_M[t][0] ≦ −8）を GOAL に足した（early_swing・slow_again）。前の球が指定の球の形では、1035 の l は前の球でない（もっと前の球）ので、
//       l を読む目的（same・change・sameZone・newZone・sameBand・newBand・sameSpeed・newSide）でしぼらない。
//   (5) 参考（線なし）：badForced（F1＝1 の形の bad）、selBad（選ばれた文が (p6)〜(p12) に食いちがう数）、d46（足した形ごとの呼んだ数。単体試験は全部 > 0 を見る）、byFirst。
const fs = require('fs'), path = require('path');
const { D46_SRC, readLastConds } = require('./prg2_season.js');
const LASTC = readLastConds(path.join(__dirname, '前の球を読む条件.tsv'));   // 無ければ止める
// D46 の実装のとき、engine.js の finalFacts が FinalFacts に渡す式を読んで、l（h.last）が null なら偽になると確かめた条件（読むだけ）。v（h.prev）も読む条件は VDEP
const LVER = ['abort', 'adapted', 'armMiss', 'chaseRecovered', 'checkSwing', 'directional', 'driftCenter', 'earlySlow', 'edgeTake', 'edgeTakeTwice', 'foul', 'foulKnown', 'foulOppo', 'foulPull', 'foulUnknown', 'gloveMiss', 'hardContact', 'hardFoul', 'last', 'lastCalled', 'lastChange', 'lastCurve', 'lastFast', 'lastFork', 'lastGround', 'lastOK', 'lastSlider', 'lastTake', 'lastWild', 'lateFast', 'lostWeak', 'miss', 'missedSetup', 'missedWhiff', 'prevHigh', 'prevInner', 'prevLow', 'prevOuter', 'prevWeapon', 'reached', 'recovery', 'repeatGood', 'repeatedMiss', 'runFast', 'softContact', 'speedAdapt', 'success', 'takeCenter', 'variedSuccess', 'velocityLoss', 'verticalMiss', 'whiff'];
const VDEP = ['edgeTakeTwice', 'repeatedMiss', 'recovery', 'runFast', 'repeatGood', 'adapted', 'chaseRecovered', 'speedAdapt', 'directional', 'driftCenter', 'armMiss', 'gloveMiss', 'verticalMiss', 'variedSuccess'];
const G3_SRC = `(() => { const X = prg2Index(), t0 = Date.now();
  const LASTC = new Set(${JSON.stringify(LASTC)}), LVER = new Set(${JSON.stringify(LVER)}), VDEP = new Set(${JSON.stringify(VDEP)}), D46 = ${D46_SRC};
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
  const p5 = (vt, ph, x, pv, A, vid, tid, c46) => { const out = [], tz = ph === 'agreement' ? x.ag[1] : x.req[1], tT = ph === 'agreement' ? x.ag[0] : x.req[0], pz = pv ? pv.z : null;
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
    if (P2_DIR.test(vt)) { const a = brkDeg('ch'), b = brkDeg(tT); if (!(pv && pv.t === 'ch' && !pv.f && a != null && b != null && Math.abs(a - b) >= 45)) out.push('p2'); }   // D46：前の球が指定の球なら食いちがい（季節の道具と同じ）
    if (P3_BALL.test(vt) && !(x.before[0] > x.before[1])) out.push('p3');
    if (P4_FINP.test(vt)) out.push('p4');
    if (tid && P5_REC.has(tid)) out.push('p5');
    if (c46) for (const k of D46(vt, { ...c46, tpl: tid || vid }).bad) out.push(k);   // D46：(p6)〜(p12)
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
    newSide: (t, z, s, l) => !!l && ((finalInner(z, s) && finalOuter(l.z, s)) || (finalOuter(z, s) && finalInner(l.z, s))),
    slow: t => !!PT_M[t] && PT_M[t][0] <= -8 };   // D46：1035 の finalFeatureValues の slow（m[0] ≦ −8）
  // D46：前の球が指定の球の形（lUnk）では 1035 の l はもっと前の球で分からないので、l を読む目的ではしぼらない
  const LGOALS = new Set(['same', 'change', 'sameZone', 'newZone', 'sameBand', 'newBand', 'sameSpeed', 'newSide']);
  const goalOK = (R, t, z, s, l, lUnk) => (R.rule[5] || []).every(g => !GOAL[g] || (lUnk && LGOALS.has(g)) || GOAL[g](t, z, s, l));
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
  // D46：CNDC・CNDF は D45 の追記 2 までの式（残す。下の condOne が使うのはカウント・走者・初球の物だけ）。前の球を読む条件は condOne の一般の形（nf）で見る
  const CNDF = { ...CNDC, reached: (b, s, n) => s === 2 && b >= 2 && n > 2 };
  const CNDC0 = { first: CNDC.first, two: CNDC.two, three: CNDC.three, full: CNDC.full, ahead: CNDC.ahead, ballsAhead: CNDC.ballsAhead, setup: CNDC.setup, runner: CNDC.runner };
  // nf＝いまより前の指定でない球の数（多めに見る）、f1＝前の球が指定の球
  const condOne = (c, b, s, n, mask, nf, f1) => { if (c === 'reached') return s === 2 && nf >= 1 && (f1 ? true : b <= 1); if (c === 'adapted') return s === 2 && nf >= 2;
    if (CNDC0[c] && !CNDC0[c](b, s, n, mask)) return false; if (LASTC.has(c) && LVER.has(c) && nf < (VDEP.has(c) ? 2 : 1)) return false; return true; };
  const condOK = (R, b, s, n, mask, nf, f1) => (R.rule[4] || []).every(c => condOne(c, b, s, n, mask, nf, f1));
  // 前の球が指定でない形で、指定の球をはさむ時だけ起こりうる reached（掃かずに数える。F1＝1 の形で掃く）
  const condForced = (R, b, s, n, mask, nf) => (R.rule[4] || []).includes('reached') && s === 2 && b >= 2 && n > 2 && (R.rule[4] || []).every(c => c === 'reached' || condOne(c, b, s, n, mask, nf, 1));
  const CNTS = [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0], [2, 1], [3, 0], [0, 2], [1, 2], [2, 2], [3, 1], [3, 2]];   // D45 の組み立ての前の審査（指摘 1）：1-0・2-1・3-0 を足して 12 のカウント全部
  const agOK = (R, q, a, rj) => (R.rule[4] || []).every(c => !COND[c] || COND[c](q, a, rj)) && (!(R.rule[5] || []).includes('alt') || !eq(q, a));
  // 掃く規則：既存の文面に照らしのビットか、選ばない・条件つきの除外の物がある規則
  const fbKeys = typeof PRG2_TPL_FB !== 'undefined' ? new Set(Object.keys(PRG2_TPL_FB)) : new Set();
  const rules = []; for (const [code, R] of X.rules) { const ts = R.rule[6].map(tp => X.tpl.get(tp[0])).filter(Boolean); if (ts.some(T => prg2ClaimMask(X, T.text) || PRG2_SKIP_TPL.has(T.id) || fbKeys.has(T.id))) rules.push(code); }
  const res = { toolVer: 'D45', toolSub: 'D46', add6: 1, add11: 1, add12: 1, styleRules: {}, styleCalls: 0, ancHit: {}, ancClaimHit: {}, rules: rules.length, goalOut: 0, condOut: 0, forcedOnly: 0, calls: 0, notCovered: 0, skip: 0, slots: 0, bad: 0, badForced: 0, selBad: 0, hide: 0, recShown: 0, byRule: {}, ex: [], selEx: [], hideBy: {}, hcBad: 0, hcEx: [],   // D46 の追記 8（審査 4 回目の軽 2）：断りの文の原因の印 hc ごとの数と、印の照らしに合わない数（合格は 0）
    d46: { f1: 0, pv2Out0: 0, pv2Out1: 0, pv2Non: 0, relT: 0, relF: 0, priNone: 0, priDiff: 0, priSame: 0, slowPrevS: 0, slowPrevN: 0, firstF: 0, firstL: 0, lastF1: 0 }, lastUnverified: [] };
  // D46：表にあって LVER（式で確かめた条件）に無い前の球の条件（しぼらずに掃く）
  { const u = new Set(); for (const code of rules) for (const c of (X.rules.get(code).rule[4] || [])) if (LASTC.has(c) && !LVER.has(c)) u.add(c); res.lastUnverified = [...u].sort(); }
  const uniq = a => [...new Set(a)], ZS = [...Array(13).keys()];
  // D46 の追記 12（審査 8 回目の軽 2。試験の前）：表示の層の can(V) と同じ照らし。差し込みの値は、モジュールの L2（行の欄 RS ＋ 記録の文面の lab）と同じにする（追記 13 で直した書き方：向きは使う所でちがう。下の claim? の行のコメントを見ること）
  const canG = (V, A, L) => V.req.every(a => A.has(a)) && !V.fb.some(a => A.has(a)) && V.slots.every(k => L[k] != null);
  const OZ = s => ZS.filter(z => z < 9 && finalOuter(z, s))[1];   // 外角の区画（右打者 5・左打者 3 の見こみ。1035 の finalOuter で決める）
  for (const code of rules) { const R = X.rules.get(code), ph = R.rule[3] === 'agreement' ? 'agreement' : 'request', st = { calls: 0, condOut: 0, forcedOnly: 0, skip: 0, slots: 0, bad: 0, badForced: 0, selBad: 0, hide: 0, recShown: 0, kinds: {}, tpl: {}, badCnt: {} }; res.byRule[code] = st;
    const fbOf = tp => typeof PRG2_TPL_FB !== 'undefined' ? PRG2_TPL_FB[tp[0]] : null, hasFb = k => R.rule[6].some(tp => fbOf(tp) && fbOf(tp)[k]);
    const ancPh = (X.anchor.get(code) || []).filter(M => M.phase === ph), nRG = X.newR.get('R.' + code) || [];   // D46 の追記 12：規則にむすんだ意味（段が同じ）と規則の新しい文面
    const brkR = hasFb('brk');   // D45：PAIR-07 の規則は前の球の球種 8 つ
    const slowR = hasFb('slowPrev'), outer2R = hasFb('outer2'), relR = hasFb('relFirst'), priR = hasFb('priorDiff'), firstR = hasFb('firstPitch');   // D46 の (B)
    const lastR = (R.rule[4] || []).some(c => LASTC.has(c));   // D46 の (C)：広げた lastDep の規則
    const F1 = lastR || brkR || slowR || outer2R, RELS = relR ? [false, true] : [false];
    if (firstR) st.byFirst = { first: [0, 0], later: [0, 0] };   // [呼んだ数, bad]
    // D46 の追記 11（審査 7 回目の軽 5。試験の前・厳しくする向き）：規則にむすんだ意味（段が同じ）が cStyle=k を要る時は、捕手の主の型 k の行（style[0]＝k）も掃く。cStyle=1 の行はいつも掃く
    const STY = uniq([1, ...(X.anchor.get(code) || []).filter(M => M.phase === ph).flatMap(M => M.req.filter(a => a.startsWith('cStyle=') && a.length > 7 && Number.isInteger(+a.slice(7))).map(a => +a.slice(7)))]), MSY = [0, 1].flatMap(m => STY.map(sy => [m, sy]));
    if (STY.length > 1) res.styleRules[code] = STY;
    const combos = ph === 'agreement' ? [['kept', 1], ['kept', 2], ['pitchOnly', 1], ['zoneOnly', 1], ['both', 1], ['pitchOnly', 2], ['zoneOnly', 2], ['both', 2]] : [['req', 0]];
    for (const side of ['R', 'L']) { const oz2 = OZ(side), PV2S = [{ z: oz2, t: 'st', k: 'ball', f: 0 }, { z: oz2, t: 'st', k: 'ball', f: 1 }, { z: 4, t: 'st', k: 'ball', f: 0 }];
    for (let tz = 0; tz <= 12; tz++) for (const tT of TYPES) for (const [cb, rj] of combos) {
      const oT = tT === 'st' ? 'cv' : 'st', oz = tz === 4 ? 0 : 4;
      const req = cb === 'req' || cb === 'kept' ? [tT, tz] : cb === 'pitchOnly' ? [oT, tz] : cb === 'zoneOnly' ? [tT, oz] : [oT, oz], ag = [tT, tz], tgt = ph === 'agreement' ? ag[0] : req[0];
      const PRIS = priR ? [null, [oT], [oT, tgt]] : [null];   // D46：priorSame（無し・要求の球種を入れない・入れる）
      for (const fin of (tT === 'fk' ? ['fk', 'st'] : ['fk', tT])) { const L = { pitch: PT_N[tT], zone: nm(tz, side), finishPitch: PT_N[fin], pitcher: '山田 太郎' };   // D44 の追記：{finishPitch} が要求の球種と同じ場合も掃く
      const PT2 = brkR ? TYPES : slowR ? uniq([tT, oT, 'sh', 'ct']).filter(t => PT_N[t]) : [tT, oT], PVS = [null, ...ZS.flatMap(pz => KS.flatMap(k => PT2.map(t => ({ z: pz, t, k, f: 0 }))))];
      const PVSF = F1 ? ZS.flatMap(pz => KS.flatMap(k => [tT, oT].map(t => ({ z: pz, t, k, f: 1 })))) : [];   // D46：前の球が指定の球
      for (const [cb0, cs0] of CNTS) { const n0 = cb0 + cs0 === 0 ? 1 : cb0 + cs0 + 1, P2L = outer2R && n0 >= 3 ? PV2S : [null];
        for (const pv of (cb0 + cs0 === 0 ? [null] : PVS.concat(PVSF))) for (const pv2 of P2L) for (const rel of RELS) for (const pri of PRIS) {
        if (!pv && pv2) continue;   // 前の球が無いのに前の前の球がある形は作らない
        L.prevPitch = pv ? PT_N[pv.t] : PT_N.sl;
        const f1 = !!(pv && pv.f), nf = (n0 - 1) - (f1 ? 1 : 0) - (pv2 && pv2.f ? 1 : 0);
        for (const [mask, sy] of MSY) {
          if (!goalOK(R, tT, tz, side, pv, f1) || (ph === 'agreement' && !agOK(R, req, ag, rj))) { res.goalOut++; continue; }
          if (!condOK(R, cb0, cs0, n0, mask, nf, f1)) { if (!f1 && condForced(R, cb0, cs0, n0, mask, nf)) { res.forcedOnly++; st.forcedOnly++; } else { res.condOut++; st.condOut++; } continue; }   // D44 の追記 2・D46：1035 の条件で起こりえない形（condOut）と、前の球が指定でない形で指定の球をはさむときだけ起こりうる形（forcedOnly。F1＝1 の形で掃く）
          const x = { id: 'G3', side, req, ag, before: [cb0, cs0], mask, outs: 1, inn: 5, diff: 1, bt: 0, n: n0, reject: rj, source: 'C', style: [sy, 0, 0] }, cx = { relFirst: rel, priorSame: pri };
          const A = prg2Atoms(x, pv ? { t: pv.t, z: pv.z, k: pv.k, az: pv.z } : null, pv2 ? { t: pv2.t, z: pv2.z, k: pv2.k, az: pv2.z } : null, null, cx);
          const F = prg2Facts(x, pv ? { z: pv.z, t: pv.t, k: pv.k, f: pv.f } : null, pv2 ? { z: pv2.z, t: pv2.t, k: pv2.k, f: pv2.f } : null, cx), RS = prg2RowSlots(x);
          const c46 = { q1: pv ? [pv.t, pv.z, pv.f, side] : null, q2: pv2 ? [pv2.t, pv2.z, pv2.f, side] : null, side, tT: tgt, relFirst: rel, priorSame: pri, first: n0 === 1 && !pv };
          for (const tp of R.rule[6]) { const T = X.tpl.get(tp[0]); if (!T) continue; if (!T.slots.every(k => L[k] != null)) { res.notCovered++; continue; }
            const lab = {}; for (const k of T.slots) lab[k] = L[k]; const orig = prg2Fill(T.text, lab); if (orig == null) { res.notCovered++; continue; }
            const o = prg2Reason({ code, template: T.id, text: orig, phase: ph }, 'G3', { has: () => false }, 'select', { atoms: A, slots: RS, usedT: new Set(), usedM: new Set(), facts: F });
            res.calls++; st.calls++; if (sy !== 1) res.styleCalls++;
            if (ancPh.length) { const L2g = Object.assign({}, RS, lab), okV = ancPh.filter(M => M.req.every(a => A.has(a)) && !M.fb.some(a => A.has(a))).flatMap(M => M.vars.filter(V => canG(V, A, L2g)));   // D46 の追記 12（審査 8 回目の軽 2。追記 13 で直した書き方：ancHit・ancClaimHit は形の数ではなく呼び出しの数）：足した道（cStyle の行・文面ごとの照らし）が通ったことを数える
              if (okV.length) { const kk = code + ':' + sy; res.ancHit[kk] = (res.ancHit[kk] || 0) + 1; if (okV.some(V => prg2ClaimMask(X, V.text))) res.ancClaimHit[kk] = (res.ancClaimHit[kk] || 0) + 1; } }
            { const d = res.d46; if (f1) d.f1++; if (f1 && lastR) d.lastF1++; if (pv2) { if (pv2.f) d.pv2Out1++; else if (pv2.z === 4) d.pv2Non++; else d.pv2Out0++; } if (relR) { if (rel) d.relT++; else d.relF++; }
              if (priR) { if (!pri) d.priNone++; else if (pri.includes(tgt)) d.priSame++; else d.priDiff++; } if (slowR && pv) { if (PT_M[pv.t] && PT_M[pv.t][0] <= -8) d.slowPrevS++; else d.slowPrevN++; } if (firstR) { if (n0 === 1) d.firstF++; else d.firstL++; } }
            const fk = n0 === 1 ? 'first' : 'later'; if (firstR) st.byFirst[fk][0]++;
            if (o.ok) { const s46 = D46(o.text, { ...c46, tpl: o.variantId }); if (s46.bad.length) { res.selBad++; st.selBad++; if (res.selEx.length < 20 && !res.selEx.some(e => e.v === o.variantId && e.kinds === s46.bad.join('+'))) res.selEx.push({ code, v: o.variantId, kinds: s46.bad.join('+'), pv, pv2, rel, pri, cnt: [cb0, cs0], text: o.text }); } continue; }   // D46：参考（選ばれた文の (p6)〜(p12)）
            if (o.hidden) { res.hide++; st.hide++;   // D46 の追記 6：断りの文（記録の文を出さない。主張は無い）
              // D46 の追記 8（審査 4 回目の軽 2・軽 3。試験の前。厳しくする向き）：印 hc を道ごとに数え、印が規則の形と合うかを照らす（G3 は差し込みの値がそろう形だけなので道は skip だけ）
              { const hk = o.why + ':' + (o.hc || '?'); res.hideBy[hk] = (res.hideBy[hk] || 0) + 1; const tags = String(o.hc || '').split('+').filter(Boolean), hb = [];
                if (o.why !== 'skip') hb.push('why'); if (!tags.length) hb.push('empty');
                for (const tg of tags) { if (tg === 'skip') { if (!R.rule[6].some(tp => PRG2_SKIP_TPL.has(tp[0]))) hb.push('skip?'); } else if (tg === 'guard' || tg === 'last') { if (!lastR) hb.push(tg + '?'); if (tg === 'guard' && !(F && (F.pF || F.pF2 || F.pFany))) hb.push('guardNoForced?'); }
                  else if (tg === 'flag') { if (!R.rule[6].some(tp => fbOf(tp))) hb.push('flag?'); } else if (tg !== 'claim') hb.push('unk:' + tg); }
                // D46 の追記 9（審査 5 回目の軽 5。試験の前・厳しくする向き）：逆向きの照らし（あるはずの印が無い）と、守り・前の球の式どおりの照らし。
                //   モジュールは 1035 の文面（差し込みが lab でそろう物）ごとに skip（PRG2_SKIP_TPL）→ guard（oldForced）→ flag の順に見る。lab は記録の文面の差し込みだけ
                { const ts9 = new Set(tags), cov9 = R.rule[6].map(tp => X.tpl.get(tp[0])).filter(T0 => T0 && T0.slots.every(k => lab[k] != null)), r4 = R.rule[4] || [];
                  const lV9 = lastR && r4.some(c => PRG2_LAST_V.has(c)), lA9 = lastR && r4.some(c => PRG2_LAST_ANY.has(c)), gOn9 = lastR && (!F || !!(F.pF || ((lV9 || lA9) && F.pF2) || (lA9 && F.pFany)));
                  if (cov9.some(T0 => PRG2_SKIP_TPL.has(T0.id)) && !ts9.has('skip')) hb.push('skipMissing');
                  if (gOn9 && cov9.some(T0 => !PRG2_SKIP_TPL.has(T0.id)) && !ts9.has('guard')) hb.push('guardMissing');
                  if (ts9.has('guard') && !gOn9) hb.push('guardFormula?');
                  if (ts9.has('last') && !gOn9) hb.push('lastFormula?');
                  const anc10 = (X.anchor.get(code) || []).filter(M => M.phase === ph && M.req.every(a => A.has(a)) && !M.fb.some(a => A.has(a)));   // D46 の追記 10（審査 6 回目の軽 6 (a)。試験の前。追記 11 で直した書き方：厳しくする向きではなく、偽の不合格を除く直し〔数を減らす向き〕）：規則にむすんだ意味（段と requires が行で成り立ち forbids が立たない物）の文面の印も見る
                  // D46 の追記 11（審査 7 回目の軽 5）：文面ごとにも、表示の層の can(V) と同じく requires・forbids・差し込みが埋まる物だけを見る（追記 12：差し込みは RS＋lab。規則の新しい文面〔X.newR〕も同じ照らし。追記 13 で直した書き方：X.newR に canG を当てたのは claim? が立ちやすくなる向き〔厳しくする向き〕。anc10 の差し込みを RS＋lab にしたのは、モジュールに合わせて偽の不合格を除く直し〔立ちにくくなる向き。いまの 82 規則では RS を要る文面 0 で数は変わらない〕）
                  if (ts9.has('claim') && !(cov9.some(T0 => prg2ClaimMask(X, T0.text)) || nRG.some(V => canG(V, A, Object.assign({}, RS, lab)) && prg2ClaimMask(X, V.text)) || anc10.some(M => M.vars.some(V => canG(V, A, Object.assign({}, RS, lab)) && prg2ClaimMask(X, V.text))))) hb.push('claim?'); }
                if (hb.length) { res.hcBad++; if (res.hcEx.length < 12) res.hcEx.push({ code, hc: o.hc, why: o.why, hb, f1, cnt: [cb0, cs0] }); } }
              continue; }
            if (o.why === 'skip') { res.skip++; st.skip++; } else { res.slots++; st.slots++; }
            const k5 = p5(o.text, ph, x, pv, A, o.variantId, T.id, c46); if (o.why === 'skip') { k5.push('recShown'); res.recShown++; st.recShown++; }   // D46 の追記 6（審査 2 回目の直し案 1）：候補が全部外れた行で記録の文（外した文面）が出たら bad
            if (!k5.length) continue;
            res.bad++; st.bad++; if (f1) { res.badForced++; st.badForced++; } if (firstR) st.byFirst[fk][1]++; st.badCnt[cb0 + '-' + cs0] = (st.badCnt[cb0 + '-' + cs0] || 0) + 1;
            st.tpl[T.id] = (st.tpl[T.id] || 0) + 1; for (const k of k5) st.kinds[k] = (st.kinds[k] || 0) + 1;
            if (res.ex.length < 40 && !res.ex.some(e => e.code === code && e.kinds === k5.join('+') && e.f1 === f1)) res.ex.push({ code, tpl: T.id, why: o.why, kinds: k5.join('+'), side, req, ag, reject: rj, pv, pv2, f1, rel, pri, cnt: [cb0, cs0], mask, fin, text: o.text });
          } } } } } } } }   // tp・mask・前の球の形・カウント・fin・要求の形・左右・規則
  for (const k of Object.keys(res.byRule)) if (!res.byRule[k].bad && !res.byRule[k].skip && !res.byRule[k].slots) delete res.byRule[k].tpl;
  res.hideRules = Object.entries(res.byRule).filter(([, v]) => v.hide).map(([k, v]) => [k, v.hide]);   // D46 の追記 6：断りの文になった形の数（規則ごと）
  res.badRules = Object.entries(res.byRule).filter(([, v]) => v.bad).map(([k, v]) => ({ code: k, bad: v.bad, badForced: v.badForced, kinds: v.kinds, tpl: v.tpl, badCnt: v.badCnt, byFirst: v.byFirst }));
  res.ms = Date.now() - t0; return res; })()`;
module.exports = { G3_SRC, LASTC, LVER, VDEP };   // D46：単体試験 F46B が LVER を読む
if (require.main === module) (async () => {
  const [hd, outF] = process.argv.slice(2);
  const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
  const H = new DotHeadless({ seed: 601, quiet: true });
  const r0 = await H.run({ command: 'newSeason', args: { team: 'G' } }); if (!r0 || r0.ok === false) throw new Error('newSeason');
  const g3 = H.ev(G3_SRC);
  fs.writeFileSync(outF, JSON.stringify({ hd: path.basename(hd), ...g3 }, null, 1));
  console.log('PRG2_G3', path.basename(hd), g3.toolSub, 'rules', g3.rules, 'goalOut', g3.goalOut, 'condOut', g3.condOut, 'forcedOnly', g3.forcedOnly, 'calls', g3.calls, 'skip', g3.skip, 'slots', g3.slots, 'hide', g3.hide, 'recShown', g3.recShown, 'hideBy', JSON.stringify(g3.hideBy), 'hcBad', g3.hcBad, 'bad', g3.bad, 'badForced', g3.badForced, 'selBad（参考）', g3.selBad, 'lastUnverified', JSON.stringify(g3.lastUnverified), 'd46', JSON.stringify(g3.d46), 'badRules', JSON.stringify(g3.badRules.map(r => [r.code, r.bad, r.kinds, r.badCnt])), 'styleRules', JSON.stringify(g3.styleRules), 'styleCalls', g3.styleCalls, 'ancHit', JSON.stringify(g3.ancHit), 'ancClaimHit', JSON.stringify(g3.ancClaimHit), 'ms', g3.ms);
  process.exit(0);
})().catch(e => { fs.writeSync(2, 'ERR ' + (e && e.stack || e) + '\n'); process.exit(1); });   // D46 の追記 10（審査 6 回目の軽 8）：ヘッドレスの quiet が console.error を差しかえるので、止まった理由は fd 2 に書く（季節の道具と同じ）
