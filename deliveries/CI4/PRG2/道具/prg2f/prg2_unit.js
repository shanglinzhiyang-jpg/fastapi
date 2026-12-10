// CI4 PRG2 PRG-2：prg1_unit.js の写し（prg1_unit.js は変えない。計画 §10 D22）。PRG-2 で足した所：
//  ・E1 の写しに主の型（style0＝st.prof.main）を足し、記録の行の style[0] と照らす。
//  ・S1 原子 cStyle：記録の行の style[0]（0〜13 の整数）だけから1つ作る。副の型・対戦の型（style[1]・style[2]）は原子にしない。欄が無い・範囲の外は作らない。
//  ・S2 型の家族 S. の意味：主の型が k（cStyle=k）のときだけ選ばれる。同じ規則が副の型として動いた場面（主の型が k でない）・型の欄が無い場面では選ばれない。
//    S. の意味の anchor の規則はすべて型 k の規則（FINAL_RULES の3つ目）で、文面に型の名前がある。
//  ・N1（新しい意味）は S.・O. もふくめて同じ形で回す（requires に cStyle がある S. は、cStyle を抜くと選ばれないことも N1 の req の確かめで見る）。
//  ・F9 の写し（CI4_PRE）に主の型 style を足した（1回目の試験 04:34 のあとの直し。zzci4a の写しには PRG-2 で style が入ったのに、この道具の写しに入れ忘れていて、
//    型の家族 S. を選ぶ 13 行が投げる前だけ R. になった。判定の条件は変えていない。計画 §10 D34）。
//  ・PRG-2.2（計画 §10 D40・D42。O57zh4c の正式の試験の前に足した）：
//    U8 要求のコースの区分の原子 reqHigh・reqLow・reqInner・reqOuter が、全部のコース（0〜12）と打者の左右で 1035 の区間の finalHigh・finalLow・finalInner・finalOuter と同じ（試験の側だけが区間の関数を呼ぶ）。
//       要求が無い・コースが整数でない時は作らない。
//    V1 文面の forbids：forbids を持つ新しい文面ごとに、requires だけなら選ばれ、forbids の原子を 1 つ足すと選ばれない（原子ごと）。行の事実が無い時も選ばれない。
//    T1 既存の文面の条件つきの除外（PRG2_TPL_FB）：COUNT-02-1〜5 は 2 ストライク（原子 two）で選ばれず、two が無ければ選ばれる。XPITCH-06-1・-3 は差し込みの球種がフォークの時は選ばれず、
//       ほかの球種なら選ばれる。記録に固定（record）では除かない。
//  ・PRG-2.2 の D43（O57zh4d の前に足した。計画 §10 D43）：
//    A1 の首振りの 5 場面（req ['st',3]・左右の欄なし）に、D40 で足した原子 reqOuter を足した（D40 の前に書いた期待で、O57zh4c の前の試しで A1 が不合格だった。原子の作りは変えていない）。
//    G1 文の主張の照らし PRG2_CLAIM：高さ・左右は全部のコースの組と左右と段（要求・合意）で、試験の側が 1035 の区間の finalHigh・finalLow・finalInner・finalOuter で帯（H・M・L／内・中・外）を出し、
//       同じ帯の時だけ除く。前の球が無い時は除かない。合意の「別の候補・球種を変え・コースを変え・球種だけ・コースだけ」は要求と合意の組 4 つで照らし、要求の段では除かない。
//       2 ストライクの「早めに追い込み」、「代わりにフォーク」と「代わりに{pitch}」（差し込みがフォークの時だけ）。語の形（否定の「変えず」は主張にしない）。
//       既存の文面（主張が 1 つだけの物。主張 1・2・4・128。合意の段で 8・16 だけの文面は辞書に無い）で、同じ帯なら選ばれず（同じ規則に主張の無い文面があればそれが選ばれ、無ければ除いた印 skip）、
//       ちがう帯なら選ばれる。記録に固定（record）では除かない。
//    G2 代わりの文面の足りぐあい：照らしで除く文面を持つ規則ごとに、前の球の結果 4 つ（空振り・見逃し・ファウル・ボール）で同じ帯の行を作り、
//       その規則の意味（またはその規則にむすんだ意味）の文で、主張が食いちがわない物が選ばれる（記録の文にもどらない）。read_low は要求が高め、abe_ahead は 2 ストライク、agree_reject_risky は要求のまま（首振り 1・2）。
//  ・PRG-2.3 の D44（O57zh4e の前に足した。計画 §10 D44 とその追記。厳しくする向きだけ）：
//    G2 に 6 規則の形を足した：side_avoid_hot（区画 4・前の球の結果 4 つ）、agree_reject_risky（要求＝合意＝区画 4・kept・首振り 1・2）、tsu_primary_block_tradeoff（{pitch} フォーク・走者 r1・r2・r3）、
//       tan_setup・tan_tunnel_setup・seq_finish_reserve（{finishPitch} が要求の球種と同じ＝finishSame。初球・先行・ボール先行）。記録の文にもどらず、選んだ文が照らしと hF に食いちがわないこと。足した形が試されなければ不合格。
//    G3 記録の文にもどる形の掃き出し（prg2_g3.js の G3_SRC）：P5 の線にかかる数 0。
//  ・D44 の追記 2（O57zh4e の組み立て・試験の前。厳しくする向きだけ）：G2 の (4) の球種を 'cu' から 'cv' に直した（PT_N にカーブは 'cv'。前の版は差し込みが無く、
//       (4) の 9 つの形が「試されていない」で落ちていた）。(4) のカウントは setup の条件（2 ストライク未満・3 ボール未満）の中で 初球・0-1・1-0・1-1・2-1。
//    G2 に (5) tsu_secondary_setup の finishSame（TSU-13。{pitch}＝{finishPitch}。adapted の条件で 2 ストライクの 4 つ。D44 の追記の審査の前は 8 つ）と、
//       (6) finishDiff（TSU-01・NIS-01・TAN-05 の {finishPitch} が要求の球種と違う。tan_finish は 0-2・1-2〔審査の前は 2 ストライクの 4 つ〕、nis_finish は 2 ストライクの 4 つ、tsu_weapon は 12 のカウント全部）を足した。
//       選んだ文が hF・hW にかからないこと。足した 10 規則の形が全部とおること。
//  ・PRG-2.4 の D45（O57zh4f の組み立て・試験の前に足した。計画 §10 D45。厳しくする向きだけ）：
//    F13 の選ばない既存の文面に XSEQ-01-1〜3・TSU-13 を足した（9 つ → 13）。
//    F45B PAIR-07-1〜5 の条件つきの除外 (B)：前の球の球種 8×要求の球種 8×前の球が指定の球かどうか×段（要求・合意）で prg2TplFb を呼び、候補に残るのが
//       「前の球がチェンジアップ・指定の球でない・要求（合意の段は合意）の球種が ct・sl・sh・sk」の 8 つ（段 2×球種 4）だけ。前の球の事実が無い時も外す。
//       あわせて、選ぶ（select）で前の球がチェンジアップでない行は PAIR-07 を選ばず、記録に固定（record）では記録の文面のまま。
//    F45D D45 で外した文面（drop 15 本）が索引に無く、代わりの文面 7 本（R.seq_tunnel_pair/301〜304・R.change_to_break/311〜313。組み立ての前の審査で /305 をやめた）が索引にある。
//       あわせて R.tsu_secondary_setup/305 が索引に無い。
//       「ボール先行」の語を持つ新しい文面で requires behind の物は forbids に two を持つ。
//    G3 は prg2_g3.js の版 D45（p1〜p5 の線と PAIR-07 の前の球の球種 8 つ）。
//  ・PRG-2.5 の D46（O57zh4h の組み立て・試験の前に足した。計画 §10 D46・D46 の追記 1・追記 2。厳しくする向きだけ。道具/prg2f は prg2e の写し）：
//    F46A 行の事実 (A)：表示の層が prg2Game の中で作る行の事実（prg2LazyRc に渡る prg2Cx の値・prg2Facts の relFirst・priorSame・pz2・pT2・pF2・pN・pz・pT・pF・原子 relFirst）を、
//       試験の道具の別の実装（prg2_season.js の cxRows）と、試験の側で手で書いた答え（relFirst の 6 行・priorSame の 6 行・前の前の球の 7 行・前の球が指定の球の 2 行）と照らす。
//       合成の試合の行 29（先発・試合の途中の交代・打席の途中の交代・同じ投手と打者の打席のくりかえし・別の投手との打席のくりかえし・同じカウントの 2 球・指定の球・例外の行・null の行）。
//       救援の投手がまた投げる形（B-C-B）は参考（合否に使わない。計画の定義と prg2Cx が分かれうる形）。
//    F46B 前の球を読む条件 (C)：prg2_lastconds.py を engine.js に当てて作った表（終了コード 0＝CI4 の ci4Facts とちがい 0）の条件が、表示の層の PRG2_LAST_CONDS と、
//       道具/prg2f の 前の球を読む条件.tsv（季節の道具と G3 が読む表）の両方と同じ。表は <out.json>.lastconds.tsv に書く。
//    F46C 条件つきの除外 (B)：XPITCH-10・XBAT-09・SIDE-02・REACT-02・SPEED-04（追記 2）・SPEED-02・TAN-14・ABE-08 の 27 文面に、作った行の事実を 215 形当て、
//       残す・外すが計画のとおり（照らせない時は外す）。外す形では選ぶ（select）で選ばれず、記録に固定（record）では記録の文面のまま。PT_M の緩い球の区分も確かめる。
//    F46D 前の前の球・打席の流れ（D46 の追記 5）：PRG2_LAST_V・PRG2_LAST_ANY が prg2_condepth.py の表と同じで、その規則の前の球を言う新しい文面が pF2・pFany の時に候補にならない
//    G3 は prg2_g3.js の版 D46（toolSub）で、足した形（前の球が指定の球・前の前の球・relFirst・priorSame・緩い球とそうでない前の球・XBAT-09 の 1 球目と 2 球目以降）がどれも呼ばれ、bad 0。
// node prg2_unit.js <headlessDir> <out.json>
// --- 以下は prg1_unit.js の説明 ---
// CI4 PRG2 PRG-1：単体の試験（U・F は PRG-0 の prg0_unit.js を写した物）と PRG-1 の足し（計画 §6 U・P4、§10 D11・D13・D13 の追記）。
//  ・PRG-0 の U1〜U5・F1〜F12 を同じ形で回す。変えた所：F1・F2 の規則は、新しい文面・新しい意味の無い規則から選ぶ（PRG-0 と同じ意味の試し）。
//    F9 は、投げる前の写し（CI4_PRE。ここでは記録の行の欄から作る）と要求（CI4_AUD）・合意・首振り・出し手を渡し、V.my をわざとちがう球団にして、写しの球団が使われることも確かめる。
//  ・A1 事実の原子（27 の場面。あるべき原子は試験の側で書く）。A2 行の欄の差し込み。
//  ・D30：N1・N2 は場面で出た文（posTxt）も出す（判定が中央の語・差し込みの残りを照らす）。
//  ・N1・N2 は場面で選ばれた新しい文面の ID（posIds）を出す（判定の P7 の「場面だけで発火」の数に使う）。
//  ・N2 新しい R. の文面：requires が全部成り立ち差し込みの値があるときだけ選ばれる（1つ欠けると選ばれない）。N1 新しい意味：むすんだ規則・同じ段・requires・forbids・mutex・同じ行の2回目。
//  ・F8b 例外の4つの値（MANUAL・MANAGER・CENTER-02・FORK-HIGH）の行に PRG2 の理由 0（計画 §10 D15。PRG-0 の F8 は理由の空の行で試していて弱かった）。
//  ・F13 選ばない既存の文面 9 つ（計画 §10 D16。PRG-0 の P8 の指摘）が選ぶでは選ばれず、記録に固定では記録の文面のまま。
//  ・E1 判断のときの写しと記録の行の欄が同じ（試験のプロセスの中だけで finalEvidence・finalCommit を外から包む。元を先に呼び、読むだけ）。
//  書いた時刻はファイルの保存の時刻を見ること。
const fs = require('fs'), path = require('path');
const [hd, outF] = process.argv.slice(2);
const run = async (H, command, args) => { const r = await H.run({ command, args: args || {} }); if (!r || r.ok === false) throw new Error(command + ' ' + JSON.stringify(r && (r.error || r.err))); return r; };
const res = {}, put = (k, pass, info) => { res[k] = { pass: !!pass, ...info }; console.log((pass ? 'PASS ' : 'FAIL ') + k, JSON.stringify(info).slice(0, 300)); };
(async () => {
  const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
  const H = new DotHeadless({ seed: 601, quiet: true });
  await run(H, 'newSeason', { team: 'G' }); await run(H, 'setCi4Mode', { mode: 'strict' });
  const E = s => H.ev(s);
  // E1 の包み（試験のプロセスの中だけ。元を先に呼んでから読むだけ。返り値・引数を変えない）
  E(`(() => { const P = new WeakMap(), st = { rows: 0, noSnap: 0, bad: 0, byField: {}, ex: [], err: 0 }; globalThis.__PRG1_E1 = st;
    const fe = finalEvidence; finalEvidence = function (r) { const out = fe.apply(this, arguments); try { const s0 = r && r.st; if (Array.isArray(out) && s0 && s0.cnt && s0.F && s0.F.T && s0.b && s0.p) { const sn = { pa: s0.pa, n: (s0.cnt.n | 0) + 1, before: [s0.cnt.b, s0.cnt.s], mask: s0.bit, outs: s0.outs, diff: s0.diff, inn: s0.inn, bt: +s0.bottom, side: s0.side, b: s0.b.id, p: s0.p.id, team: s0.F.T.id, style0: s0.prof ? s0.prof.main : null }; for (const x of out) if (x && typeof x === 'object') P.set(x, sn); } } catch (e) { st.err++; } return out; };
    const fc = finalCommit; finalCommit = function (s1, q) { const ret = fc.apply(this, arguments); try { const t = q && q.final1035; if (t && Array.isArray(t.reason) && t.reason.length) { st.rows++; const sn = P.get(t.reason[0]); if (!sn) st.noSnap++; else { let b = false; for (const k of Object.keys(sn)) { const tv = k === 'style0' ? (Array.isArray(t.style) ? t.style[0] : null) : t[k]; if (JSON.stringify(sn[k]) !== JSON.stringify(tv)) { st.byField[k] = (st.byField[k] || 0) + 1; b = true; if (st.ex.length < 6) st.ex.push({ id: t.id, k, snap: sn[k], rec: tv }); } } if (b) st.bad++; } } } catch (e) { st.err++; } return ret; };
    return 'ok'; })()`);
  await run(H, 'advanceExactGames', { n: 2 });
  const e1 = E('JSON.parse(JSON.stringify(globalThis.__PRG1_E1))');
  put('E1_decision_snapshot_equals_record', e1.rows > 100 && e1.noSnap === 0 && e1.bad === 0 && e1.err === 0, e1);
  // U1
  const fnv = E('[prg2Fnv(""), prg2Fnv("a"), prg2Fnv("foobar")]');
  put('U1_fnv', fnv[0] === 0x811c9dc5 && fnv[1] === 0xe40c292c && fnv[2] === 0xbf9cf968, { got: fnv.map(x => x.toString(16)) });
  // U2
  const u2 = E(`(() => { const X = prg2Index(), L = { pitch: 'カーブ', prevPitch: 'スライダー', finishPitch: 'フォーク', zone: lvCourse(0, 'R'), pitcher: '山田 太郎' }; let n = 0, bad = [];
    for (const T of X.tpl.values()) { n++; const t = prg2Fill(T.text, L); const l = t == null ? null : prg2Capture(T, t); if (!l || T.slots.some(k => l[k] !== L[k])) bad.push(T.id); } return { n, bad: bad.slice(0, 20), badN: bad.length }; })()`);
  put('U2_tpl_roundtrip', u2.n === 1035 && u2.badN === 0, u2);
  // U3
  // window.__N を置く（試験の中だけ。H._N() の参照）
  H.w.__N = H._N();
  const u3b = E(`(() => { const X = prg2Index(), rec = window.__N.S.ai1035.recent; let n = 0, bad = []; for (const g of rec) for (const x of g.rows) for (const r of (x.reason || [])) { n++; const T = X.tpl.get(r.template); const l = T && prg2Capture(T, r.text); if (!l || prg2Fill(T.text, l) !== r.text) bad.push([x.id, r.template]); } return { games: rec.length, n, badN: bad.length, bad: bad.slice(0, 10) }; })()`);
  put('U3_record_roundtrip', u3b.n > 0 && u3b.badN === 0, u3b);
  // 材料の試合（いちばん新しい試合の写し）
  const g0 = JSON.parse(JSON.stringify(H._N().S.ai1035.recent.slice(-1)[0]));
  H.w.__G0 = g0;
  const text0 = E('JSON.stringify(prg2GameText(window.__G0, "select"))');
  // U4
  const H2 = new DotHeadless({ seed: 999, quiet: true }); await run(H2, 'newSeason', { team: 'T' }); H2.w.__G0 = JSON.parse(JSON.stringify(g0));
  const text1 = H2.ev('JSON.stringify(prg2GameText(window.__G0, "select"))');
  put('U4_other_instance_same', text0 === text1 && text0.length > 10, { len: text0.length });
  // U5
  const u5 = E(`(() => { PRG2_MEMO.clear(); for (let i = 0; i < 12; i++) prg2Game({ key: 'memo' + i, rows: window.__G0.rows }, 'select'); return PRG2_MEMO.size; })()`);
  put('U5_memo_cap', u5 <= 8, { size: u5 });
  // 場面の材料：規則ごとの文面の数
  const R = E(`FINAL_RULES.map(r => [r[0], r[6].map(t => t[0]), r[6].map(t => t[1])])`);
  const NEWR = new Set(E('[...prg2Index().newR.keys(), ...[...prg2Index().anchor.keys()].map(k => "R." + k)]'));
  const pickRule = f => R.find(r => !NEWR.has('R.' + r[0]) && f(r));
  put('N0_dict_has_new', NEWR.size > 0, { rulesWithNew: NEWR.size });
  const team = g0.rows.find(x => x && x.reason && x.reason.length).team;
  const mkRow = (i, reason, extra) => ({ id: 'F:' + i, team, pa: i, n: 1, side: 'R', c: 'c', p: 'p', b: 'b' + i, req: ['st', 0], ag: ['st', 0], reason, ...(extra || {}) });
  // F1：差し込みの無い文面が3つ以上の規則を9行つづける
  const r3 = pickRule(r => r[1].length >= 3 && r[2].every(t => !/\{/.test(t)));
  H.w.__F1 = { key: 'F1', rows: Array.from({ length: 9 }, (_, i) => mkRow(i, [{ code: r3[0], template: r3[1][0], text: r3[2][0], phase: 'request' }])) };
  const f1 = E('prg2GameText(window.__F1, "select")');
  let f1bad = 0; for (let i = 0; i < f1.length; i++) { const t = f1[i][1][0][2], prev = f1.slice(Math.max(0, i - 8), i).map(x => x[1][0][2]); const distinctBefore = new Set(prev).size; if (prev.includes(t) && distinctBefore < r3[1].length) f1bad++; }
  put('F1_CI272_no_repeat_with_alternative', f1bad === 0 && new Set(f1.slice(0, r3[1].length).map(x => x[1][0][2])).size === r3[1].length, { rule: r3[0], variants: r3[1].length, texts: f1.map(x => x[1][0][1]) });
  // F2：文面が1つの規則
  const r1 = pickRule(r => r[1].length === 1 && !/\{/.test(r[2][0]));
  H.w.__F2 = { key: 'F2', rows: Array.from({ length: 4 }, (_, i) => mkRow(i, [{ code: r1[0], template: r1[1][0], text: r1[2][0], phase: 'request' }])) };
  const f2 = E('prg2GameText(window.__F2, "select")');
  put('F2_CI273_single_variant_reused', f2.every(x => x[1][0][0] === 'R.' + r1[0] && x[1][0][1] === r1[1][0] && x[1][0][2] === r1[2][0]), { rule: r1[0] });
  // F3・F4・F5
  const rp = pickRule(r => r[2].some(t => /\{pitch\}/.test(t)) && r[1].length >= 2); const ti = rp[2].findIndex(t => /\{pitch\}/.test(t));
  const good = rp[2][ti].replace(/\{pitch\}/g, 'カーブ').replace(/\{zone\}/g, '外角低め').replace(/\{pitcher\}/g, '山田').replace(/\{prevPitch\}/g, 'スライダー').replace(/\{finishPitch\}/g, 'フォーク');
  H.w.__F3 = { key: 'F3', rows: [mkRow(0, [{ code: rp[0], template: rp[1][ti], text: good + 'X', phase: 'request' }]), mkRow(1, [{ code: rp[0], template: 'NO-SUCH-1', text: good, phase: 'request' }]),
    mkRow(2, [{ code: rp[0], template: rp[1][ti], text: rp[2][ti].replace(/\{pitch\}/g, 'ナックルカーブ改').replace(/\{zone\}/g, '外角低め').replace(/\{pitcher\}/g, '山田').replace(/\{prevPitch\}/g, 'スライダー').replace(/\{finishPitch\}/g, 'フォーク'), phase: 'request' }])] };
  const f3 = E('JSON.parse(JSON.stringify(prg2Reasons({ S: { ai1035: { recent: [window.__F3] } }, L: window.__N.L }, { audit: false })))').games[0].rows;
  put('F3_text_mismatch_keeps_record', f3[0].reasons[0].why === 'slots' && f3[0].reasons[0].full === good + 'X', { why: f3[0].reasons[0].why });
  put('F4_unknown_template_keeps_record', f3[1].reasons[0].why === 'dict' && f3[1].reasons[0].full === good, { why: f3[1].reasons[0].why });
  put('F5_CI234_unknown_pitch_name_keeps_record', f3[2].reasons[0].why === 'slots' && !f3[2].reasons[0].ok, { why: f3[2].reasons[0].why, pitchInPT_N: E('Object.values(PT_N).includes("ナックルカーブ改")') });
  // F6：読みもどせない差し込みの文面は選ばない。既存の辞書はどの規則も文面どうしの差し込みの組が同じ（prg2_lib で確かめた）ので、
  //     試験の中だけの仮の規則（索引 PRG2_IDX の写しに足す。終わったら元にもどす。FINAL_RULES・記録は変えない）で確かめる
  const f6 = E(`(() => { const old = prg2Index(), rules = new Map(old.rules), tpl = new Map(old.tpl);
    const rule = ['zz_prg0_f6', 'zz', -1, 'request', [], [], [['ZZ-1', '{pitch}で勝負する形にする。'], ['ZZ-2', '前の{prevPitch}を見せたあと{pitch}で勝負する。'], ['ZZ-3', '{pitch}で押す。決め球は{finishPitch}。'], ['ZZ-4', 'ここは{pitch}で勝負にいく。']]];
    rules.set(rule[0], { i: -1, rule }); for (const tp of rule[6]) tpl.set(tp[0], { i: -1, rule, id: tp[0], text: tp[1], slots: [...tp[1].matchAll(/\{(\w+)\}/g)].map(m => m[1]) });
    PRG2_IDX = { ...old, rules, tpl, rx: new Map() }; PRG2_MEMO.clear();
    try { const g = { key: 'F6', rows: Array.from({ length: 9 }, (_, i) => ({ id: 'F6:' + i, team: 'X', reason: [{ code: rule[0], template: 'ZZ-1', text: 'カーブで勝負する形にする。', phase: 'request' }] })) };
      const o = prg2GameText(g, 'select'); return { picked: o.map(x => x[1][0][1]), bad: o.filter(x => x[1][0][1] === 'ZZ-2' || x[1][0][1] === 'ZZ-3').length, okAll: o.every(x => x[1][0][3] === 1) }; }
    finally { PRG2_IDX = old; PRG2_MEMO.clear(); } })()`);
  const f6back = E('prg2Index().rules.has("zz_prg0_f6")');
  put('F6_unrecoverable_slot_not_selected', f6.bad === 0 && f6.okAll && new Set(f6.picked).size === 2 && f6back === false, { ...f6, restored: !f6back });
  // F7・F8
  const rr = g0.rows.find(x => x && x.reason && x.reason.length);
  H.w.__F7 = { key: 'F7', rows: [{ ...rr, id: 'F7:0', forced: true }, { ...rr, id: 'F7:1', exception: 'MANUAL', reason: [] }] };
  const f7 = E('JSON.parse(JSON.stringify(prg2Reasons({ S: { ai1035: { recent: [window.__F7] } }, L: window.__N.L }, { audit: false })))').games[0].rows;
  // F7（計画 §10 D18 で直した）：forced の行（作戦・指示がからんだ球）でも、理由の主体は段で決まる（要求 C・合意 P）。forced は行の tactic で出す。監督の指定の球（例外）は理由が無い
  const f7n = E('JSON.parse(JSON.stringify(prg2Reasons({ S: { ai1035: { recent: [{ key: "F7n", rows: [{ ...window.__F7.rows[0], id: "F7n:0", forced: false }] }] } }, L: window.__N.L }, { audit: false })))').games[0].rows;
  const f7want = r => r.reasons.map(y => y.phase === 'agreement' ? 'P' : 'C');
  put('F7_forced_actor_by_phase', f7.length >= 1 && f7[0].reasons.length > 0 && JSON.stringify(f7[0].reasons.map(y => y.actor)) === JSON.stringify(f7want(f7[0])) && f7[0].tactic === true && !f7[0].reasons.some(y => y.actor === 'M')
    && f7n.length === 1 && f7n[0].tactic === false && JSON.stringify(f7n[0].reasons.map(y => y.actor)) === JSON.stringify(f7want(f7n[0])),
    { actors: f7[0] && f7[0].reasons.map(y => y.actor), phases: f7[0] && f7[0].reasons.map(y => y.phase), tactic: f7[0] && f7[0].tactic, ctrlTactic: f7n[0] && f7n[0].tactic });
  put('F8_exception_no_reason', !f7.some(x => x.id === 'F7:1'), { rows: f7.map(x => x.id) });
  // F8b（計画 §10 D15）：4 つの例外の値それぞれで、理由のある行に PRG2 の理由 0（ヘッドレスの命令の選ぶ／記録・詳細ログの一球の頁）。生中継の投げる前（判断の物の exception）でも文が記録のまま（元の物を返す）。比べの行（例外なし）は出る
  H.w.__F8 = { key: 'F8', rows: ['MANUAL', 'MANAGER', 'CENTER-02', 'FORK-HIGH'].map((e, i) => ({ ...rr, id: 'F8:' + i, exception: e })).concat([{ ...rr, id: 'F8:9', exception: null }]) };
  const f8 = E(`(() => { const g = window.__F8, N = { S: { ai1035: { recent: [g] } }, L: window.__N.L }, o = {}; PRG2_MEMO.clear();
    for (const mode of ['select', 'record']) o[mode] = prg2Reasons(N, { audit: false, mode }).games[0].rows.map(x => x.id);
    o.alog = g.rows.map(r => { const a = prg2AlogRow(N, { meta: { key: 'F8alog' }, rows: g.rows }, r); return a ? a.length : null; });
    const ctx = {}, fin = { key: 'F8#live', records: [] }; CI4_LIVE.set(ctx, fin); const x = g.rows[3];
    const req = x.reason.filter(r => r.phase !== 'agreement'), ag = x.reason.filter(r => r.phase === 'agreement');
    const sn = { pa: x.pa, n: x.n, before: x.before, mask: x.mask, outs: x.outs, diff: x.diff, inn: x.inn, bt: x.bt, side: x.side, b: x.b, p: x.p, team: x.team }; for (const r of x.reason) CI4_PRE.set(r, sn);
    const V = { ctx, my: x.team, N: { ai1035Text: 'standard' } }, mk = e => { const au = { id: x.id, reason: req, agreement: ag, exception: e }; CI4_AUD.set(au, { req: x.req }); return { audit: au, agreed: { t: x.ag[0], z: x.ag[1] }, rejects: x.reject, source: x.source }; };
    const L = { rows: [], why: [...ag, ...req].map(r => ({ phase: r.phase, text: r.text })) }, L2 = { rows: [], why: L.why.map(w => ({ ...w })) };
    o.liveSame = prg2LiveWhy(L, V, mk('FORK-HIGH'), null) === L; o.liveCtrl = prg2LiveWhy(L2, V, mk(null), null) !== L2;
    return o; })()`);
  put('F8b_exception_kinds_no_reason', ['select', 'record'].every(m => f8[m].length === 1 && f8[m][0] === 'F8:9') && f8.alog.slice(0, 4).every(n => n === 0) && f8.alog[4] > 0 && f8.liveSame && f8.liveCtrl, f8);
  // F13（計画 §10 D16。PRG-0 の P8 の指摘）：選ばない既存の文面 9 つ。選ぶ（select）では、記録の文面がそれでも、ほかの文面を履歴で全部除いても選ばれない。
  //   記録の文面に固定する（record）では記録の文面のまま。候補がほかに無いときは記録の文（why skip）。試験の側の一覧はエンジンの一覧を読まずに書く。
  const SKIP = ['XBAT-09-3', 'XGAME-02-3', 'XRUN-02-3', 'XRUN-10-3', 'UMPIRE-02-2', 'HISTORY-05-2', 'WEAK-01-2', 'XPITCH-06-2', 'XSAFE-05-2', 'XSEQ-01-1', 'XSEQ-01-2', 'XSEQ-01-3', 'TSU-13'];   // D45：4 つ足した
  const f13 = E(`(() => { const X = prg2Index(), L = { pitch: 'カーブ', prevPitch: 'スライダー', finishPitch: 'フォーク', zone: lvCourse(0, 'R'), pitcher: '山田 太郎' }, out = { n: 0, found: 0, selBad: [], recBad: [], allExclBad: [], skipWhy: 0 };
    for (const id of ${JSON.stringify(SKIP)}) { const T = X.tpl.get(id); if (!T) continue; out.found++; const code = [...X.rules.keys()].find(k => X.rules.get(k).rule === T.rule);
      const lab = {}; for (const k of T.slots) lab[k] = L[k]; const r = { code, template: id, text: prg2Fill(T.text, lab), phase: T.rule[3] === 'agreement' ? 'agreement' : 'request' };
      out.n++; const a = prg2Reason(r, 'F13:' + id, { has: () => false }, 'select', null); if (a.ok && a.variantId === id) out.selBad.push(id); if (!a.ok && a.why === 'skip') out.skipWhy++;
      const b = prg2Reason(r, 'F13:' + id, { has: () => false }, 'record', null); if (b.variantId !== id || b.text !== r.text) out.recBad.push(id);
      for (const tp of T.rule[6]) { if (tp[0] === id) continue; const S = X.tpl.get(tp[0]); if (!S.slots.every(k => L[k] != null)) continue; const lab2 = {}; for (const k of S.slots) lab2[k] = L[k];
        const r2 = { code, template: S.id, text: prg2Fill(S.text, lab2), phase: r.phase }, target = prg2Fill(T.text, lab2); if (target == null) continue;
        const c = prg2Reason(r2, 'F13b:' + id, { has: t => t !== target }, 'select', null); if (c.ok && c.variantId === id) out.allExclBad.push(id); break; } }
    return out; })()`);
  put('F13_skip_templates_not_selected', f13.found === SKIP.length && f13.n === SKIP.length && !f13.selBad.length && !f13.recBad.length && !f13.allExclBad.length, f13);
  // F45B（D45 の (B)）：PAIR-07-1〜5 の条件つきの除外。試験の側の期待は角度を PT_M から計算せずに、計画 D45 の表（ch→ct・sl・sh・sk が残る）で書く
  const f45b = E(`(() => { const T8 = ['st', 'sl', 'cv', 'fk', 'ch', 'sk', 'sh', 'ct'], KEEP = new Set(['ct', 'sl', 'sh', 'sk']), out = { n: 0, kept: [], bad: [], noFacts: 0, sel: { n: 0, bad: [] }, rec: { n: 0, bad: [] } };
    for (const id of ['PAIR-07-1', 'PAIR-07-2', 'PAIR-07-3', 'PAIR-07-4', 'PAIR-07-5']) {
      if (prg2TplFb(id, {}, null, 'request') !== true || prg2TplFb(id, {}, { facts: null }, 'request') !== true) out.bad.push({ id, why: 'no facts not excluded' }); else out.noFacts++;
      for (const ph of ['request', 'agreement']) for (const pT of [...T8, null]) for (const pF of [false, true]) for (const t of T8) {
        const fx = { pT, pF, rT: ph === 'agreement' ? 'st' : t, aT: ph === 'agreement' ? t : 'st' }, ex = prg2TplFb(id, {}, { facts: fx }, ph), want = !(pT === 'ch' && !pF && KEEP.has(t));
        out.n++; if (ex !== want) out.bad.push({ id, ph, pT, pF, t, ex }); else if (!ex && id === 'PAIR-07-1') out.kept.push(ph + ':' + pT + '>' + t); } }
    // 選ぶ・記録に固定：change_to_break の記録の文面 PAIR-07-1、要求はスライダー。前の球がチェンジアップ（指定でない）なら候補に残りうる。ほかの球種・指定の球なら選ばない
    const X = prg2Index(), T = X.tpl.get('PAIR-07-1'), L = { pitch: PT_N.sl, prevPitch: PT_N.ch, finishPitch: PT_N.fk, zone: lvCourse(7, 'R'), pitcher: '山田 太郎' }, lab = {}; for (const k of T.slots) lab[k] = L[k];
    const r = { code: 'change_to_break', template: T.id, text: prg2Fill(T.text, lab), phase: 'request' };
    for (const pT of T8) for (const pF of [0, 1]) { const x = { side: 'R', req: ['sl', 7], ag: ['sl', 7], before: [1, 1], n: 3 }, F = prg2Facts(x, { z: 3, t: pT, k: 'ball', f: pF }), A = prg2Atoms(x, { t: pT, z: 3, k: 'ball', az: 3 }, null, null);
      const o = prg2Reason(r, 'F14:' + pT + pF, { has: () => false }, 'select', { atoms: A, slots: prg2RowSlots(x), usedT: new Set(), usedM: new Set(), facts: F }); out.sel.n++;
      if (!(pT === 'ch' && !pF) && /^PAIR-07/.test(String(o.variantId)) && o.ok) out.sel.bad.push({ pT, pF, got: o.variantId });
      if (!o.ok && /異なる変化方向/.test(String(o.text)) && !(pT === 'ch' && !pF)) out.sel.bad.push({ pT, pF, why: 'fallback ' + o.why });
      const b = prg2Reason(r, 'F14r:' + pT + pF, { has: () => false }, 'record', { atoms: A, slots: prg2RowSlots(x), usedT: new Set(), usedM: new Set(), facts: F }); out.rec.n++; if (b.variantId !== T.id || b.text !== r.text) out.rec.bad.push({ pT, pF, got: b.variantId }); }
    return out; })()`);
  put('F45B_D45_pair07_direction', f45b.n === 5 * 2 * 9 * 2 * 8 && !f45b.bad.length && f45b.noFacts === 5 && f45b.kept.length === 8 && f45b.sel.n === 16 && !f45b.sel.bad.length && f45b.rec.n === 16 && !f45b.rec.bad.length, f45b);
  // F45D（D45 の辞書）：外した文面が索引に無く、代わりの文面がある。「ボール先行」の新しい文面で requires behind の物は forbids two を持つ
  const DROP45 = ['R.seq_tunnel_pair/1', 'R.seq_tunnel_pair/2', 'R.seq_tunnel_pair/3', 'R.seq_tunnel_pair/4', 'R.seq_tunnel_pair/101', 'R.seq_tunnel_pair/102', 'R.seq_tunnel_pair/103', 'S.hid_recover/3', 'R.read_low/201',
    'R.pitch_fork_high_avoid/201', 'R.seq_same_zone_new_shape/21', 'S.tan_samecount/1', 'R.two_ball_zone/102', 'R.agree_reject_risky/101', 'R.agree_reject_risky/102'], ADD45 = ['R.seq_tunnel_pair/301', 'R.seq_tunnel_pair/302', 'R.seq_tunnel_pair/303', 'R.seq_tunnel_pair/304', 'R.change_to_break/311', 'R.change_to_break/312', 'R.change_to_break/313'];   // 組み立ての前の審査：/305 をやめ change_to_break の 3 本
  // D46 の追記 5（試験の道具。試験の前に書いた）：D46 の追記 1 で change_to_break/311〜313 を版9 (g6) で落ちる文面として上書き（drop）で先に落とした（辞書/新6/上書き_D46.tsv）。
  //   この 3 本は D46 では索引に無いのが正しいので、ADD45 の「ある」の照らしから外し、「無い」を照らす（dropLeft に数える）。ほかの照らしは変えない
  const D46DROP = ['R.change_to_break/311', 'R.change_to_break/312', 'R.change_to_break/313'];
  const f45d = E(`(() => { const X = prg2Index(), out = { dropLeft: [], addMissing: [], ball: 0, ballBad: [] };
    for (const id of [...${JSON.stringify(DROP45)}, 'R.tsu_secondary_setup/305', ...${JSON.stringify(D46DROP)}]) if (X.newIds.has(id)) out.dropLeft.push(id);
    for (const id of ${JSON.stringify(ADD45.filter(id => !D46DROP.includes(id)))}) if (!X.newIds.has(id)) out.addMissing.push(id);
    out.d46Drop = ${JSON.stringify(D46DROP)}.length;
    const all = []; for (const [, vs] of X.newR) all.push(...vs); for (const [, ms] of X.anchor) for (const M of ms) all.push(...M.vars);
    const seen = new Set(); for (const V of all) { if (seen.has(V.id)) continue; seen.add(V.id); if (!/ボール(?:が|球が)?先行/.test(V.text)) continue; out.ball++;
      if ((V.req || []).includes('behind') && !(V.fb || []).includes('two')) out.ballBad.push(V.id); }
    return out; })()`);
  put('F45D_D45_dictionary', !f45d.dropLeft.length && !f45d.addMissing.length && f45d.ball > 0 && !f45d.ballBad.length, f45d);
  // F9：投げる前と投げたあと（全部の行）。生中継の試合の記録の参照（CI4_LIVE）を写しの ctx に置いて、prg2LiveWhy に投げる前の判断の形（d.audit）を渡す
  const f9 = E(`(() => { const g = window.__G0, rows = g.rows, ctx = {}; let n = 0, nNew = 0, bad = []; PRG2_MEMO.clear(); const nf0 = PRG2_ST.liveNoFacts;
    const after = prg2Game({ key: g.key, rows }, 'select');
    for (let k = 0; k < rows.length; k++) { const x = rows[k]; if (!x || !x.reason || !x.reason.length) continue;
      const fin = { key: g.key + '#live', records: rows.slice(0, k) }; CI4_LIVE.set(ctx, fin);
      const req = x.reason.filter(r => r.phase !== 'agreement'), ag = x.reason.filter(r => r.phase === 'agreement');
      // 投げる前の写し（zzci4a の包みが置くのと同じ欄。ここでは記録の行から作る）を理由の物に置く。要求は CI4_AUD、合意・首振り・出し手は判断の形で渡す
      const sn = { pa: x.pa, n: x.n, before: x.before, mask: x.mask, outs: x.outs, diff: x.diff, inn: x.inn, bt: x.bt, side: x.side, b: x.b, p: x.p, team: x.team, style: Array.isArray(x.style) ? Object.freeze([x.style[0]]) : null };   // PRG-2：zzci4a の写しと同じく主の型 style を置く（patch_prg2.py。E1 で st.prof.main＝記録の行の style[0] を確かめている）
      for (const r of x.reason) CI4_PRE.set(r, sn);
      const au = { id: x.id, reason: req, agreement: ag, exception: x.exception || null }; CI4_AUD.set(au, { req: x.req });   // 判断の物（finalNegotiate の audit）は exception を持つ（計画 §10 D15）
      const L = { rows: [], why: [...ag, ...req].map(r => ({ phase: r.phase, text: r.text })) };
      const V = { ctx, my: 'ZZ-ちがう球団', N: { ai1035Text: 'standard' } }, d = { audit: au, agreed: { t: x.ag[0], z: x.ag[1] }, rejects: x.reject, source: x.source };
      const out = prg2LiveWhy(L, V, d, null); n++;
      const A = after.res.get(String(x.id)).out; if (A.some(o => o.meaningId !== 'R.' + o.rule || prg2Index().newIds.has(o.variantId))) nNew++;
      const used = new Set(), want = L.why.map(w => { const j = A.findIndex((o, i) => !used.has(i) && o.phase === w.phase && o.orig === w.text); used.add(j); return j < 0 ? null : [A[j].meaningId, A[j].variantId, A[j].text]; });
      const got = out.why.map(w => w.prg2 ? [w.prg2.meaningId, w.prg2.variantId, w.prg2.text] : null);
      if (JSON.stringify(got) !== JSON.stringify(want)) bad.push({ id: x.id, got, want }); }
    return { n, nNew, badN: bad.length, bad: bad.slice(0, 5), liveNoFacts: PRG2_ST.liveNoFacts - nf0 }; })()`);
  put('F9_before_equals_after_all_rows', f9.n > 100 && f9.badN === 0 && f9.liveNoFacts === 0, f9);
  // F10：600 球の上限
  const f10 = E(`(() => { const g = window.__G0, x = g.rows.find(x => x && x.reason && x.reason.length), ctx = {}; CI4_LIVE.set(ctx, { key: 'cap', records: new Array(600).fill(null) });
    const L = { rows: [], why: x.reason.map(r => ({ phase: r.phase, text: r.text })) }; const out = prg2LiveWhy(L, { ctx, my: x.team, N: {} }, { audit: { id: x.id, reason: x.reason, agreement: [] } }, null); return out === L; })()`);
  put('F10_cap600_keeps_record', f10 === true, {});
  // F11：切りかえ
  const f11 = E(`(() => { const g = window.__G0, x = g.rows.find(x => x && x.reason && x.reason.length), ctx = {}; CI4_LIVE.set(ctx, { key: g.key, records: g.rows });
    const L = { rows: [], why: x.reason.map(r => ({ phase: r.phase, text: r.text })) }, V = { ctx, my: x.team, N: {} };
    window.__PRG2_OFF = true; const a = prg2LiveWhy(L, V, null, x) === L, b = prg2AlogRow({}, { meta: { key: g.key }, rows: g.rows }, x) === null; window.__PRG2_OFF = false;
    let c = null; try { if (typeof localStorage !== 'undefined') { localStorage.setItem('dotnpb_prg2', '1035'); c = prg2LiveWhy(L, V, null, x) === L; localStorage.removeItem('dotnpb_prg2'); } } catch (e) { c = 'err'; }
    const on = prg2LiveWhy(L, V, null, x); return { off: a, alogOff: b, pref1035: c, onChanged: on !== L, onHasPrg2: !!on.prg2 }; })()`);
  put('F11_switch_off_keeps_old', f11.off && f11.alogOff && (f11.pref1035 === true || f11.pref1035 === null) && f11.onChanged, f11);
  // F12：表示の長さ
  const f12 = E(`(() => { const o = prg2Game({ key: window.__G0.key, rows: window.__G0.rows }, 'select'); let n = 0, bad = 0, hid = 0; for (const R of o.res.values()) for (const y of R.out) { n++; const s = prg2Show(y, 'short'), d = prg2Show(y, 'detail'), t = prg2Show(y, 'standard');
    // D46 の追記 6（試験の道具の直し。正式の試験の前。試しの単体で 4 件の断りの文の行に当たって分かった）：断りの文（hidden）の行は、詳細でも記録の文を出さない設計なので、
    //   記録の文をふくまない・断りの文で始まり規則と文面の ID をふくむ・短文と標準は断りの文だけ、を見る（前の決まりの「記録の文をふくむ」はこの行では逆）
    const i = y.text.indexOf('。');
    if (y.hidden) { hid++; if (y.text !== PRG2_HIDE_TEXT || t !== y.text || s !== y.text || !d.startsWith(y.text) || !d.includes(y.meaningId) || !d.includes(y.variantId) || (y.orig && d.includes(y.orig)) || d.includes('記録の文')) bad++; continue; }   // 追記 7（審査 3 回目の軽 6。厳しくする向き）：「記録の文」の語も出さない
    if (t !== y.text || s !== (i >= 0 ? y.text.slice(0, i + 1) : y.text) || !d.startsWith(y.text) || !d.includes(y.meaningId) || !d.includes(y.variantId) || (y.text !== y.orig && !d.includes(y.orig))) bad++; } return { n, bad, hid }; })()`);
  put('F12_tiers', f12.n > 0 && f12.bad === 0, f12);
  // ======================== PRG-1 の足し（計画 §10 D11・D13・D13 の追記） ========================
  // A1：事実の原子（場面ごとに、あるべき原子の集まりを試験の側で書く。モジュールの prg2Atoms の答えと比べる）
  const a1 = E(`(() => { const C = [
      ['0-0 初球', { before: [0, 0], n: 1, side: 'R' }, null, null, null, ['cnt=0-0', 'first']],
      ['1-2', { before: [1, 2], n: 4, side: 'R' }, null, null, null, ['cnt=1-2', 'two', 'ahead']],
      ['3-1', { before: [3, 1], n: 5, side: 'R' }, null, null, null, ['cnt=3-1', 'three', 'behind']],
      ['3-2', { before: [3, 2], n: 6, side: 'R' }, null, null, null, ['cnt=3-2', 'three', 'two', 'behind']],
      ['一塁 無死', { mask: 1, outs: 0 }, null, null, null, ['r1', 'dpPossible', 'outs=0']],
      ['一塁 二死', { mask: 1, outs: 2 }, null, null, null, ['r1', 'outs=2']],
      ['満塁 一死', { mask: 7, outs: 1 }, null, null, null, ['r1', 'r2', 'r3', 'loaded', 'dpPossible', 'outs=1']],
      ['二・三塁', { mask: 6, outs: 1 }, null, null, null, ['r2', 'r3', 'outs=1']],
      ['7回 2点', { inn: 7, diff: 2 }, null, null, null, ['late', 'close']],
      ['8回 3点', { inn: 8, diff: 3 }, null, null, null, ['late', 'big']],
      ['6回 同点', { inn: 6, diff: 0 }, null, null, null, ['tie']],
      ['9回 同点', { inn: 9, diff: 0 }, null, null, null, ['late', 'close', 'tie']],
      ['3点ビハインド', { inn: 3, diff: -3 }, null, null, null, []],
      ['前の球 右 内角高め 空振り', { side: 'R' }, { t: 'sl', z: 0, k: 'swing', az: 0 }, null, null, ['prevType=sl', 'prevHigh', 'prevInner', 'prevResult=swing']],
      ['前の球 左 低め 狙いから外れ', { side: 'L' }, { t: 'fk', z: 8, k: 'ball', az: 6 }, null, null, ['prevType=fk', 'prevLow', 'prevInner', 'prevResult=ball', 'prevMissed']],
      ['前の球 右 外角', { side: 'R' }, { t: 'st', z: 5, k: 'foul', az: 5 }, null, null, ['prevType=st', 'prevOuter', 'prevResult=foul']],
      ['同じ外れ球を2球見送り', { side: 'R' }, { t: 'st', z: 9, k: 'ball', az: 0 }, { t: 'st', z: 9, k: 'ball', az: 0 }, null, ['prevType=st', 'prevHigh', 'prevResult=ball', 'prevMissed', 'samePrevTake2']],
      ['2球見送りでもコースがちがう', { side: 'R' }, { t: 'st', z: 9, k: 'ball', az: 9 }, { t: 'st', z: 10, k: 'ball', az: 10 }, null, ['prevType=st', 'prevHigh', 'prevResult=ball']],
      ['打者が代わった', { b: 'y', p: 'p' }, null, null, { b: 'x', p: 'p' }, ['newBatter']],
      ['投手が代わった', { b: 'x', p: 'q' }, null, null, { b: 'x', p: 'p' }, ['newPitcher']],
      ['首振り1・要求のまま', { reject: 1, req: ['st', 3], ag: ['st', 3] }, null, null, null, ['reject=1', 'kept', 'reqOuter']],
      ['首振り1・球種だけ', { reject: 1, req: ['st', 3], ag: ['sl', 3] }, null, null, null, ['reject=1', 'pitchOnly', 'reqOuter']],
      ['首振り2・コースだけ', { reject: 2, req: ['st', 3], ag: ['st', 6] }, null, null, null, ['reject=2', 'maxRounds', 'zoneOnly', 'reqOuter']],
      ['首振り1・両方ちがう', { reject: 1, req: ['st', 3], ag: ['sl', 6] }, null, null, null, ['reject=1', 'reqOuter']],
      ['首振り0', { reject: 0, req: ['st', 3], ag: ['st', 3] }, null, null, null, ['reject=0', 'reqOuter']],
      ['出し手 捕手', { source: 'C' }, null, null, null, ['src=C']],
      ['監督の指定は原子にしない', { forced: true, exception: 'MANUAL' }, null, null, null, []] ];
    const bad = []; for (const [nm, x, pv, pv2, lt, want] of C) { const got = [...prg2Atoms(x, pv, pv2, lt)].sort(), w = [...want].sort(); if (JSON.stringify(got) !== JSON.stringify(w)) bad.push({ nm, got, want: w }); }
    return { n: C.length, badN: bad.length, bad }; })()`);
  put('A1_atoms_fixture', a1.n >= 27 && a1.badN === 0, a1);
  // U6：モジュールのコースの区分（PRG2_ZN）が 1035 の区間の finalHigh・finalLow・finalInner・finalOuter と、全部のコースと左右で同じ（計画 §10 D18。試験の側だけが区間の関数を呼ぶ）
  const u6 = E(`(() => { const bad = []; let n = 0; for (let z = 0; z <= 12; z++) for (const sd of ['R', 'L']) { n++;
      const a = [finalHigh(z), finalLow(z), finalInner(z, sd), finalOuter(z, sd)].map(Boolean), b = [PRG2_ZN.high(z), PRG2_ZN.low(z), PRG2_ZN.inner(z, sd), PRG2_ZN.outer(z, sd)].map(Boolean);
      if (JSON.stringify(a) !== JSON.stringify(b)) bad.push({ z, sd, a, b }); } return { n, badN: bad.length, bad }; })()`);
  put('U6_zone_copy_equals_1035', u6.n === 26 && u6.badN === 0, u6);
  // U7：近い文の組（PRG2_NEAR。計画 §10 D18）の形：鍵と代表がどれも辞書の文面、代表は自分自身を指す、数が組み立ての数と同じ、組は同じ規則（か、その規則にむすんだ新しい意味）の中だけ
  const u7 = E(`(() => { const X = prg2Index(), ids = new Set([...X.tpl.keys(), ...X.newIds]), keys = Object.keys(PRG2_NEAR), bad = [];
      const ruleOf = id => { const T = X.tpl.get(id); if (T) return [T.rule[0]]; const V = PRG2_NEW_VARIANTS.find(v => v.variantId === id); if (!V) return []; if (V.meaningId.startsWith('R.')) return [V.meaningId.slice(2)]; const M = X.newM.get(V.meaningId); return M ? M.anchor : []; };
      const reps = new Map(); for (const k of keys) { const r = PRG2_NEAR[k]; if (!ids.has(k) || !ids.has(r)) bad.push(['id', k, r]); else if (PRG2_NEAR[r] !== r) bad.push(['rep', k, r]); const L = reps.get(r) || []; L.push(k); reps.set(r, L); }
      for (const [r, L] of reps) { if (L.length < 2) bad.push(['single', r]); const rr = ruleOf(r); if (!L.every(k => ruleOf(k).some(c => rr.includes(c)))) bad.push(['rule', r, L.slice(0, 4)]); }
      return { members: keys.length, clusters: reps.size, build: PRG2_BUILD.near || null, badN: bad.length, bad: bad.slice(0, 10) }; })()`);
  put('U7_near_map', u7.members > 0 && u7.badN === 0 && !!u7.build && u7.build.members === u7.members && u7.build.clusters === u7.clusters, u7);
  // F14：近い文の組を避ける（D18。版2：版1は「組の外の既存の文面がある規則」を探したが、既存の規則の文面は、組み立ての近い文の組で規則ごとに1つの組に
  //      まとまる〔差し込みの無い規則で組の外の既存の文面がある物 0。開発の回し dev_b〕ので探せなかった。計画 D19）。
  //      新しい R. の文面がある規則で、記録の文面が組（2つ以上）にある物を探す。直前の行に記録の文と組の鍵を入れ、新しい文面の事実が成り立つときは、組の外（新しい文面）を選ぶ（40 行）。
  //      新しい文面の事実が無いとき（その規則にむすぶ新しい意味が無く、新しい文面は全部 requires を持つ規則）は、記録の文と同じでない組の文面を選び、印 near が立ち、excluded は立たない
  const f14 = E(`(() => { const X = prg2Index(), L = { pitch: 'カーブ', prevPitch: 'スライダー', zone: lvCourse(0, 'R'), pitcher: '山田 太郎', finishPitch: 'フォーク' }, RS = { count: '2ボール1ストライク', outs: '一死', runners: '一・三塁', inning: '7回表', agPitch: PT_N.sl, agZone: lvCourse(6, 'R') };
      const o = { found: null, n: 0, bad: [], fb: null };
      for (const [mid, vs] of X.newR) { const code = mid.slice(2), R = X.rules.get(code); if (!R || (X.anchor.get(code) || []).length || vs.some(V => !V.req.length)) continue;
        let T = null; for (const tp of R.rule[6]) { const t = X.tpl.get(tp[0]); if (!PRG2_SKIP_TPL.has(t.id) && t.slots.every(k => L[k] != null)) { T = t; break; } } if (!T) continue;
        const kc = prg2NK(T.id), mates = R.rule[6].map(t => t[0]).filter(id => prg2NK(id) === kc && !PRG2_SKIP_TPL.has(id)); if (mates.length < 2) continue;
        const V = vs.find(V => V.slots.every(k => (L[k] != null && T.slots.includes(k)) || RS[k] != null)); if (!V) continue;
        const lab = {}; for (const k of T.slots) lab[k] = L[k]; const orig = prg2Fill(T.text, lab), r = { code, template: T.id, text: orig, phase: R.rule[3] === 'agreement' ? 'agreement' : 'request' };
        o.found = { code, T: T.id, V: V.id, mates: mates.length, newVariants: vs.length };
        for (let i = 0; i < 40; i++) { const y = prg2Reason(r, 'F14:' + i, new Set([orig, kc]), 'select', { atoms: new Set(V.req), slots: RS, usedT: new Set(), usedM: new Set() }); o.n++;
          if (!y.ok || prg2NK(y.variantId) === kc || y.near || y.text === orig) o.bad.push([i, y.variantId, y.near]); }
        const y2 = prg2Reason(r, 'F14:x', new Set([orig, kc]), 'select', { atoms: new Set(), slots: {}, usedT: new Set(), usedM: new Set() });
        o.fb = { ok: y2.ok, near: y2.near, excluded: y2.excluded, v: y2.variantId, inCluster: prg2NK(y2.variantId) === kc, sameText: y2.text === orig };
        break; }
      return o; })()`);
  put('F14_near_dup_avoided', !!f14.found && f14.n === 40 && f14.bad.length === 0 && !!f14.fb && f14.fb.ok && f14.fb.near === true && f14.fb.excluded === false && f14.fb.inCluster && !f14.fb.sameText, f14);
  // A2：行の欄の差し込み
  const a2 = E(`(() => { const z6 = lvCourse(6, 'R'), C = [
      [{ before: [0, 0] }, {}], [{ before: [2, 1], outs: 1, mask: 5, inn: 9, bt: 1, side: 'R', ag: ['sl', 6] }, { count: '2ボール1ストライク', outs: '一死', runners: '一・三塁', inning: '9回裏', agPitch: PT_N.sl, agZone: z6 }],
      [{ before: [0, 2], outs: 2, mask: 0, inn: 1, bt: 0 }, { count: '0ボール2ストライク', outs: '二死', inning: '1回表' }], [{ mask: 7, outs: 0 }, { outs: '無死', runners: '満塁' }] ];
    const bad = []; for (const [x, w] of C) { const g = prg2RowSlots(x); if (JSON.stringify(Object.keys(g).sort().map(k => [k, g[k]])) !== JSON.stringify(Object.keys(w).sort().map(k => [k, w[k]]))) bad.push({ x, got: g, want: w }); }
    return { n: C.length, badN: bad.length, bad }; })()`);
  put('A2_row_slots_fixture', a2.badN === 0, a2);
  // N2：新しい R. の文面。requires が全部成り立ち差し込みの値があるときだけ選ばれる（ほかの候補を履歴で除いて、その文面だけを残して確かめる）
  const n2 = E(`(() => { const X = prg2Index(), L = { pitch: 'カーブ', prevPitch: 'スライダー', zone: lvCourse(0, 'R'), pitcher: '山田 太郎', finishPitch: 'フォーク' }, RS = { count: '2ボール1ストライク', outs: '一死', runners: '一・三塁', inning: '7回表', agPitch: PT_N.sl, agZone: lvCourse(6, 'R') };
    let n = 0, pos = 0, negReq = 0, negReqN = 0, negSlot = 0, negSlotN = 0, unsel = []; const bad = [], posIds = [], posTxt = {};
    for (const [mid, vs] of X.newR) { const code = mid.slice(2), R = X.rules.get(code); if (!R) { bad.push({ mid, why: 'no rule' }); continue; }
      for (const V of vs) { n++; let T = null; for (const tp of R.rule[6]) { const t = X.tpl.get(tp[0]); if (V.slots.every(k => L[k] != null && t.slots.includes(k) || RS[k] != null) && t.slots.every(k => L[k] != null)) { T = t; break; } }
        if (!T) { unsel.push(V.id); continue; }
        const lab = {}; for (const k of T.slots) lab[k] = L[k]; const orig = prg2Fill(T.text, lab), r = { code, template: T.id, text: orig, phase: R.rule[3] === 'agreement' ? 'agreement' : 'request' };
        const target = prg2Fill(V.text, Object.assign({}, RS, lab)), hist = { has: t => t !== target };
        const go = (atoms, slots) => prg2Reason(r, 'N2:' + V.id, hist, 'select', { atoms: new Set(atoms), slots, usedT: new Set(), usedM: new Set() });
        const a = go(V.req, RS); if (a.variantId === V.id && a.text === target) { pos++; posIds.push(V.id); posTxt[V.id] = a.text; } else bad.push({ id: V.id, why: 'not picked', got: a.variantId });
        if (V.req.length) { negReqN++; const b = go(V.req.slice(1), RS); if (b.variantId !== V.id) negReq++; else bad.push({ id: V.id, why: 'picked without ' + V.req[0] }); }
        const rk = V.slots.find(k => RS[k] != null && !lab[k]); if (rk) { negSlotN++; const s2 = Object.assign({}, RS); delete s2[rk]; const c = go(V.req, s2); if (c.variantId !== V.id) negSlot++; else bad.push({ id: V.id, why: 'picked without slot ' + rk }); } } }
    return { n, pos, posIds, posTxt, negReqN, negReq, negSlotN, negSlot, unselN: unsel.length, unsel: unsel.slice(0, 20), badN: bad.length, bad: bad.slice(0, 10) }; })()`);
  put('N2_new_variant_requires', n2.n > 0 && n2.badN === 0 && n2.unselN === 0 && n2.pos === n2.n, n2);   // 開発の回し1で {finishPitch}、回し2で {agPitch}・{agZone} の値が無く試せない物があったので値を足し、試せない物 0 を条件にした（強める向き）
  // N1：新しい意味。むすんだ規則で、段が同じで requires が成り立ち forbids が成り立たないときだけ。むすんでいない規則・段がちがう・forbids・requires の欠け・mutex・同じ行の2回目では選ばれない
  const n1 = E(`(() => { const X = prg2Index(), L = { pitch: 'カーブ', prevPitch: 'スライダー', zone: lvCourse(0, 'R'), pitcher: '山田 太郎', finishPitch: 'フォーク' }, RS = { count: '2ボール1ストライク', outs: '一死', runners: '一・三塁', inning: '7回表', agPitch: PT_N.sl, agZone: lvCourse(6, 'R') };
    const T0 = code => { const R = X.rules.get(code); if (!R) return null; for (const tp of R.rule[6]) { const t = X.tpl.get(tp[0]); if (t.slots.every(k => L[k] != null)) { const lab = {}; for (const k of t.slots) lab[k] = L[k]; return { R, t, lab, r: { code, template: t.id, text: prg2Fill(t.text, lab), phase: R.rule[3] === 'agreement' ? 'agreement' : 'request' } }; } } return null; };
    let n = 0, pos = 0; const c = { fb: [0, 0], req: [0, 0], other: [0, 0], phase: [0, 0], mutex: [0, 0], once: [0, 0] }, bad = [], conflict = [], posIds = [], posTxt = {};
    for (const M of X.newM.values()) for (const V of M.vars) { n++; const A = [...new Set([...M.req, ...V.req])]; if (M.fb.some(f => A.includes(f))) { conflict.push(V.id); continue; }
      const code = M.anchor.find(k => T0(k)); if (!code) { bad.push({ id: V.id, why: 'no anchor template' }); continue; }
      const F = T0(code), target = prg2Fill(V.text, Object.assign({}, RS, F.lab)), hist = { has: t => t !== target };
      const go = (atoms, r, usedM) => prg2Reason(r || F.r, 'N1:' + V.id, hist, 'select', { atoms: new Set(atoms), slots: RS, usedT: new Set(), usedM: usedM || new Set() });
      const ok = o => o.variantId === V.id && o.meaningId === M.id;
      const o0 = go(A); if (ok(o0)) { pos++; posIds.push(V.id); posTxt[V.id] = o0.text; } else bad.push({ id: V.id, why: 'not picked at anchor ' + code });
      if (M.fb.length) { c.fb[0]++; if (!ok(go([...A, M.fb[0]]))) c.fb[1]++; else bad.push({ id: V.id, why: 'picked with forbid ' + M.fb[0] }); }
      if (M.req.length) { c.req[0]++; if (!ok(go(A.filter(a => a !== M.req[0])))) c.req[1]++; else bad.push({ id: V.id, why: 'picked without ' + M.req[0] }); }
      const oc = [...X.rules.keys()].find(k => !M.anchor.includes(k) && (X.rules.get(k).rule[3] === 'agreement' ? 'agreement' : 'request') === M.phase && T0(k));
      if (oc) { c.other[0]++; const G = T0(oc); if (!ok(go(A, G.r))) c.other[1]++; else bad.push({ id: V.id, why: 'picked at non-anchor ' + oc }); }
      c.phase[0]++; if (!ok(go(A, { ...F.r, phase: M.phase === 'agreement' ? 'request' : 'agreement' }))) c.phase[1]++; else bad.push({ id: V.id, why: 'picked at other phase' });
      if (M.mutex.length) { c.mutex[0]++; if (!ok(go(A, null, new Set([M.mutex[0]])))) c.mutex[1]++; else bad.push({ id: V.id, why: 'picked with mutex ' + M.mutex[0] }); }
      c.once[0]++; if (!ok(go(A, null, new Set([M.id])))) c.once[1]++; else bad.push({ id: V.id, why: 'picked twice in a row' }); }
    return { meanings: X.newM.size, n, pos, posIds, posTxt, checks: c, conflictN: conflict.length, conflict: conflict.slice(0, 10), badN: bad.length, bad: bad.slice(0, 10) }; })()`);
  put('N1_new_meaning_gating', n1.meanings > 0 && n1.n > 0 && n1.badN === 0 && n1.conflictN === 0 && n1.pos === n1.n && Object.values(n1.checks).every(([a, b]) => a === b), n1);
  // S1：原子 cStyle（記録の行の style[0] だけ。0〜13 の整数）
  const s1 = E(`(() => { const cs = x => [...prg2Atoms(x, null, null, null)].filter(a => a.startsWith('cStyle')).sort();
    const cases = [[{ style: [3, 5, 7] }, ['cStyle=3']], [{ style: [0, 13, 13] }, ['cStyle=0']], [{ style: [13] }, ['cStyle=13']], [{ style: [null, 4, 4] }, []], [{}, []], [{ style: [14, 1, 1] }, []], [{ style: [-1, 2, 2] }, []], [{ style: [2.5] }, []], [{ style: 'x' }, []]];
    const bad = []; for (const [x, want] of cases) { const got = cs(x); if (JSON.stringify(got) !== JSON.stringify(want)) bad.push({ x, got, want }); } return { n: cases.length, bad }; })()`);
  put('S1_cstyle_atom', s1.bad.length === 0, s1);
  // S2：型の家族 S. の意味は主の型が k のときだけ（副の型として動いた場面・型の欄が無い場面では選ばれない）。anchor はすべて型 k の規則・文面に型の名前
  const s2 = E(`(() => { const X = prg2Index(), L = { pitch: 'カーブ', prevPitch: 'スライダー', zone: lvCourse(0, 'R'), pitcher: '山田 太郎', finishPitch: 'フォーク' }, RS = { count: '2ボール1ストライク', outs: '一死', runners: '一・三塁', inning: '7回表', agPitch: PT_N.sl, agZone: lvCourse(6, 'R') };
    const T0 = code => { const R = X.rules.get(code); if (!R) return null; for (const tp of R.rule[6]) { const t = X.tpl.get(tp[0]); if (t.slots.every(k => L[k] != null)) { const lab = {}; for (const k of t.slots) lab[k] = L[k]; return { R, t, lab, r: { code, template: t.id, text: prg2Fill(t.text, lab), phase: R.rule[3] === 'agreement' ? 'agreement' : 'request' } }; } } return null; };
    let meanings = 0, n = 0, pos = 0, subN = 0, noneN = 0; const bad = [], posIds = [];
    for (const M of X.newM.values()) { if (!M.id.startsWith('S.')) continue; meanings++;
      const cs = M.req.filter(a => /^cStyle=\\d+$/.test(a)); if (cs.length !== 1) { bad.push({ id: M.id, why: 'cStyle の数 ' + cs.length }); continue; }
      const k = Number(cs[0].slice(7)), k2 = (k + 1) % 14;
      for (const c of M.anchor) { const R = X.rules.get(c); if (!R || R.rule[2] !== k) bad.push({ id: M.id, why: 'anchor ' + c + ' の型 ' + (R && R.rule[2]) }); }
      for (const V of M.vars) { n++; if (!V.text.includes(LEAD_STYLE_MSG[k])) bad.push({ id: V.id, why: '型の名前が無い' });
        const code = M.anchor.find(c => T0(c)); if (!code) { bad.push({ id: V.id, why: 'no anchor template' }); continue; }
        const F = T0(code), target = prg2Fill(V.text, Object.assign({}, RS, F.lab)), hist = { has: t => t !== target }, base = [...new Set([...M.req, ...V.req])].filter(a => !a.startsWith('cStyle'));
        const go = atoms => prg2Reason(F.r, 'S2:' + V.id, hist, 'select', { atoms: new Set(atoms), slots: RS, usedT: new Set(), usedM: new Set() }), ok = o => o.variantId === V.id && o.meaningId === M.id;
        if (ok(go([...base, 'cStyle=' + k]))) { pos++; posIds.push(V.id); } else bad.push({ id: V.id, why: 'not picked with main style ' + k });
        subN++; if (ok(go([...base, 'cStyle=' + k2]))) bad.push({ id: V.id, why: 'picked with main style ' + k2 + '（型 ' + k + ' は副の型）' });
        noneN++; if (ok(go(base))) bad.push({ id: V.id, why: 'picked without style' }); } }
    return { meanings, n, pos, posIds, subN, noneN, badN: bad.length, bad: bad.slice(0, 10) }; })()`);
  put('S2_style_family_main_only', s2.meanings > 0 && s2.n > 0 && s2.badN === 0 && s2.pos === s2.n, s2);
  // C1（計画 §10 D26）：新しい文面は、差し込んだ文が中央の名前（中央・真ん中）をふくむ時は選ばれない。コースの差し込み（{zone}・{agZone}）を中央にして、
  //   新しい文面（新の R.・新しい意味）が1つも選ばれないこと。同じ文面がほかのコースなら選ばれることは N2・N1・S2 で見ている
  const c1 = E(`(() => { const X = prg2Index(), CEN = lvCourse(4, 'R'), L = { pitch: 'カーブ', prevPitch: 'スライダー', zone: CEN, pitcher: '山田 太郎', finishPitch: 'フォーク' }, RS = { count: '2ボール1ストライク', outs: '一死', runners: '一・三塁', inning: '7回表', agPitch: PT_N.sl, agZone: CEN };
    const T0 = (code, need) => { const R = X.rules.get(code); if (!R) return null; for (const tp of R.rule[6]) { const t = X.tpl.get(tp[0]); if (t.slots.every(k => L[k] != null) && need.every(k => t.slots.includes(k) || RS[k] != null)) { const lab = {}; for (const k of t.slots) lab[k] = L[k]; return { lab, r: { code, template: t.id, text: prg2Fill(t.text, lab), phase: R.rule[3] === 'agreement' ? 'agreement' : 'request' } }; } } return null; };
    let n = 0, untested = 0; const bad = [], st0 = PRG2_ST.centerSkip;
    const one = (V, mid, code, req) => { const F = T0(code, V.slots); if (!F) { untested++; return; } n++;
      const target = prg2Fill(V.text, Object.assign({}, RS, F.lab)), hist = { has: t => t !== target };
      if (target == null || !/中央|真ん中/.test(target)) { bad.push({ id: V.id, why: '差し込んだ文に中央の名前が無い（試しの作りの誤り）', target }); return; }
      const o = prg2Reason(F.r, 'C1:' + V.id, hist, 'select', { atoms: new Set(req), slots: RS, usedT: new Set(), usedM: new Set() });
      if (o.variantId === V.id) bad.push({ id: V.id, why: 'picked with center', text: o.text }); };
    for (const [mid, vs] of X.newR) for (const V of vs) if (V.slots.includes('zone') || V.slots.includes('agZone')) one(V, mid, mid.slice(2), V.req);
    for (const M of X.newM.values()) for (const V of M.vars) if (V.slots.includes('zone') || V.slots.includes('agZone')) { const code = M.anchor.find(k => T0(k, V.slots)); if (!code) { untested++; continue; } one(V, M.id, code, [...new Set([...M.req, ...V.req])]); }
    return { n, untested, skipCount: PRG2_ST.centerSkip - st0, badN: bad.length, bad: bad.slice(0, 10) }; })()`);
  put('C1_new_variant_no_center', c1.n > 0 && c1.badN === 0 && c1.untested === 0 && c1.skipCount >= c1.n, c1);
  // U8（D42）：要求のコースの区分の原子
  const u8 = E(`(() => { const bad = []; let n = 0; const rq = x => [...prg2Atoms(x, null, null, null)].filter(a => a.startsWith('req')).sort();
      for (let z = 0; z <= 12; z++) for (const sd of ['R', 'L']) { n++; const w = [];
        if (finalHigh(z)) w.push('reqHigh'); if (finalLow(z)) w.push('reqLow'); if (finalInner(z, sd)) w.push('reqInner'); if (finalOuter(z, sd)) w.push('reqOuter'); w.sort();
        const g = rq({ req: ['st', z], side: sd }); if (JSON.stringify(g) !== JSON.stringify(w)) bad.push({ z, sd, got: g, want: w }); }
      for (const x of [{ side: 'R' }, { req: null, side: 'R' }, { req: ['st', 2.5], side: 'R' }, { req: ['st'], side: 'L' }, { req: 'st', side: 'L' }]) { n++; const g = rq(x); if (g.length) bad.push({ x, got: g, want: [] }); }
      return { n, badN: bad.length, bad }; })()`);
  put('U8_req_zone_atoms_equal_1035', u8.n === 31 && u8.badN === 0, u8);
  // V1（D42）：文面の forbids（新しい R. の文面と新しい意味の文面）
  const v1 = E(`(() => { const X = prg2Index(), L = { pitch: 'カーブ', prevPitch: 'スライダー', zone: lvCourse(0, 'R'), pitcher: '山田 太郎', finishPitch: 'フォーク' }, RS = { count: '2ボール1ストライク', outs: '一死', runners: '一・三塁', inning: '7回表', agPitch: PT_N.sl, agZone: lvCourse(6, 'R') };
    const T0 = (code, need) => { const R = X.rules.get(code); if (!R) return null; for (const tp of R.rule[6]) { const t = X.tpl.get(tp[0]); if (t.slots.every(k => L[k] != null) && need.every(k => t.slots.includes(k) || RS[k] != null)) { const lab = {}; for (const k of t.slots) lab[k] = L[k]; return { lab, r: { code, template: t.id, text: prg2Fill(t.text, lab), phase: R.rule[3] === 'agreement' ? 'agreement' : 'request' } }; } } return null; };
    let n = 0, pos = 0, neg = 0, negN = 0, noAt = 0, noAtN = 0, untested = 0; const bad = [], ids = [];
    const one = (V, mid, code, A) => { const F = T0(code, V.slots); if (!F) { untested++; return; } n++; ids.push(V.id);
      const target = prg2Fill(V.text, Object.assign({}, RS, F.lab)), hist = { has: t => t !== target }, ok = o => o.variantId === V.id && o.meaningId === mid;
      const go = atoms => prg2Reason(F.r, 'V1:' + V.id, hist, 'select', { atoms: atoms ? new Set(atoms) : null, slots: RS, usedT: new Set(), usedM: new Set() });
      if (ok(go(A))) pos++; else bad.push({ id: V.id, why: 'not picked with requires only' });
      for (const f of V.fb) { negN++; if (!ok(go([...A, f]))) neg++; else bad.push({ id: V.id, why: 'picked with forbid ' + f }); }
      if (!A.length) { noAtN++; if (!ok(go(null))) noAt++; else bad.push({ id: V.id, why: 'picked without row facts' }); } };
    for (const [mid, vs] of X.newR) for (const V of vs) if (V.fb.length) one(V, mid, mid.slice(2), V.req);
    for (const M of X.newM.values()) for (const V of M.vars) if (V.fb.length) { const A = [...new Set([...M.req, ...V.req])]; const code = M.anchor.find(k => T0(k, V.slots)); if (!code) { untested++; continue; } one(V, M.id, code, A); }
    return { n, pos, negN, neg, noAtN, noAt, untested, ids, badN: bad.length, bad: bad.slice(0, 10) }; })()`);
  put('V1_variant_forbids', v1.n > 0 && v1.untested === 0 && v1.badN === 0 && v1.pos === v1.n && v1.neg === v1.negN && v1.negN > 0 && v1.noAt === v1.noAtN, v1);
  // T1（D42）：既存の文面の条件つきの除外 PRG2_TPL_FB
  const t1 = E(`(() => { const X = prg2Index(), out = { n: 0, neg: 0, pos: 0, rec: 0, bad: [] };
    const one = (id, pitch, atoms, wantOut) => { const T = X.tpl.get(id); if (!T) { out.bad.push({ id, why: 'no tpl' }); return; } out.n++;
      const code = [...X.rules.keys()].find(k => X.rules.get(k).rule === T.rule), lab = {}; for (const k of T.slots) lab[k] = k === 'pitch' ? pitch : k === 'zone' ? lvCourse(0, 'R') : 'X';
      const orig = prg2Fill(T.text, lab), r = { code, template: id, text: orig, phase: 'request' }, hist = { has: t => t !== orig };
      const go = mode => prg2Reason(r, 'T1:' + id, hist, mode, { atoms: new Set(atoms), slots: {}, usedT: new Set(), usedM: new Set() });
      const o = go('select'), picked = o.ok && o.variantId === id;
      if (wantOut) { if (picked) out.bad.push({ id, pitch, atoms, why: 'picked although excluded' }); else out.neg++; } else { if (picked) out.pos++; else out.bad.push({ id, pitch, atoms, why: 'not picked', got: o.variantId, w: o.why }); }
      const q = go('record'); if (q.variantId === id && q.text === orig) out.rec++; else out.bad.push({ id, why: 'record mode changed', got: q.variantId }); };
    for (let k = 1; k <= 5; k++) { one('COUNT-02-' + k, 'カーブ', ['cnt=1-2', 'two', 'ahead'], true); one('COUNT-02-' + k, 'カーブ', ['cnt=1-0', 'ahead'], false); }
    for (const id of ['XPITCH-06-1', 'XPITCH-06-3']) { one(id, 'フォーク', ['cnt=0-0'], true); one(id, PT_N.st, ['cnt=0-0'], false); }
    return out; })()`);
  put('T1_template_conditional_exclusion', t1.n === 14 && t1.neg === 7 && t1.pos === 7 && t1.rec === 14 && !t1.bad.length, t1);
  // G1（D43）：文の主張と行の事実の照らし PRG2_CLAIM（表示だけ）
  const g1 = E(`(() => { const X = prg2Index(), out = { n: 0, badN: 0, bad: [], words: 0, integ: 0, integSkip: 0, rec: 0 }, chk = (nm, got, want) => { out.n++; if (!!got !== !!want) { out.badN++; if (out.bad.length < 12) out.bad.push({ nm, got: !!got, want: !!want }); } };
    const bad = (t, F, ph, fill) => prg2ClaimBad(prg2ClaimMask(X, t), F, ph, fill || (() => t));
    const vb = z => finalHigh(z) ? 'H' : finalLow(z) ? 'L' : 'M', hb = (z, sd) => finalInner(z, sd) ? 'I' : finalOuter(z, sd) ? 'O' : 'C';
    // (a) 語の形
    for (const [w, b] of [['別の高さ', 1], ['高さを変えて', 1], ['高さの異なる', 1], ['高さの違う', 1], ['高さの違い', 1], ['高さをずらして', 1], ['異なる高さ', 1], ['高さを変えず', 0], ['高さをずらさず', 0],
        ['反対側', 2], ['逆側', 2], ['逆サイド', 2], ['反対のコース', 2], ['別の候補', 4], ['別候補', 4], ['選び直し', 4], ['見直した', 4], ['球種を変えて', 8], ['球種を変えず', 0], ['コースを変えて', 16], ['コースを変えず', 0],
        ['球種だけ', 8 | 32], ['コースだけ', 16 | 64], ['早めに追い込む', 128], ['追い込みにいく', 128], ['追い込みに行く', 128], ['代わりにフォーク', 256], ['代わりに{pitch}', 512], ['低めを使う', 0],
        ['前の球からコースを変えて', 1024 | 16], ['前の球と別のコース', 1024], ['前の球からコースを移して', 1024], ['前の球からコースを変えず', 0], ['コースを移して', 0], ['前の球でボールになった{pitch}', 2048],
        ['前の球とほぼ同じ速度帯', 4096], ['前の球と速度帯の近い', 4096], ['前の球と速度帯は大きく変えない', 4096], ['前の球と速度帯をほぼ保ち', 4096], ['速度帯の近い', 0], ['前の球とは速度帯の異なる', 8192]]) { out.words++; const m = prg2ClaimMask(X, 'ここは' + w + '。'); if (m !== b) { out.badN++; out.bad.push({ w, m, want: b }); } }
    // (b) 高さ・左右：全部のコースの組・左右・段
    const HT = '前の球と別の高さを使う。', ST = '前の球と反対側を使う。';
    for (const sd of ['R', 'L']) for (let pz = 0; pz <= 12; pz++) for (let z = 0; z <= 12; z++) for (const ph of ['request', 'agreement']) {
      const o = (z + 4) % 13, x = ph === 'request' ? { side: sd, req: ['st', z], ag: ['sl', o] } : { side: sd, req: ['sl', o], ag: ['st', z] }, F = prg2Facts(x, { z: pz });
      chk('H ' + [sd, pz, z, ph], bad(HT, F, ph), vb(pz) === vb(z)); chk('S ' + [sd, pz, z, ph], bad(ST, F, ph), hb(pz, sd) === hb(z, sd)); }
    // (c) 前の球が無い・行の事実が無い
    chk('no prev H', bad(HT, prg2Facts({ side: 'R', req: ['st', 0] }, null), 'request'), false); chk('no prev S', bad(ST, prg2Facts({ side: 'R', req: ['st', 0] }, null), 'request'), false); chk('no facts H', bad(HT, null, 'request'), false);
    // (d) 合意の主張：要求と合意の組 4 つ
    const AG = { '別の候補を選んだ。': [1, 0, 0, 0], '球種を変えて投げる。': [1, 0, 1, 0], 'コースを変えて投げる。': [1, 1, 0, 0], '球種だけを変える。': [1, 0, 1, 1], 'コースだけを変える。': [1, 1, 0, 1] };
    const PAIRS = [[['st', 3], ['st', 3]], [['st', 3], ['sl', 3]], [['st', 3], ['st', 7]], [['st', 3], ['sl', 7]]];
    for (const t in AG) PAIRS.forEach(([rq, ag], i) => { const F = prg2Facts({ side: 'R', req: rq, ag }, null); chk('AG ' + t + i, bad(t, F, 'agreement'), AG[t][i]); chk('AG req ' + t + i, bad(t, F, 'request'), false); });
    // (e) 2 ストライク・フォーク
    const TW = '早めに追い込みにいく。'; chk('two 1-2', bad(TW, prg2Facts({ side: 'R', before: [1, 2] }, null), 'request'), true); chk('two 1-1', bad(TW, prg2Facts({ side: 'R', before: [1, 1] }, null), 'request'), false); chk('two none', bad(TW, prg2Facts({ side: 'R' }, null), 'request'), false);
    chk('fork', bad('代わりにフォークを使う。', null, 'request'), true); chk('fork slot fk', bad('代わりに{pitch}を使う。', null, 'request', () => '代わりにフォークを使う。'), true); chk('fork slot cv', bad('代わりに{pitch}を使う。', null, 'request', () => '代わりにカーブを使う。'), false);
    // (f) 既存の文面（主張が 1 つだけの物）を prg2Reason で：同じ帯は選ばれない・ちがう帯は選ばれる・記録に固定は変えない
    const L = { pitch: 'カーブ', prevPitch: 'スライダー', finishPitch: PT_N.st, zone: lvCourse(5, 'R'), pitcher: '山田 太郎' }, RS = { count: '1ボール1ストライク', outs: '一死', runners: '走者なし', inning: '5回表', agPitch: PT_N.sl, agZone: lvCourse(6, 'R') };
    const ruleOf = T => [...X.rules.keys()].find(k => X.rules.get(k).rule === T.rule);
    const lowZ = [...Array(13).keys()].find(z => vb(z) === 'L'), outZ = [...Array(13).keys()].find(z => hb(z, 'R') === 'O' && vb(z) === 'H'), inZ = [...Array(13).keys()].find(z => hb(z, 'R') === 'I' && vb(z) === 'H');
    // 合意の段で主張が「球種を変え」「コースを変え」だけの既存の文面は無い（8・16 は (d) だけで照らす）。同じ規則に主張の無い文面がある物を先に選ぶ（同じ帯の時にその文が選ばれることも見る）
    const fit = T => !X.newIds.has(T.id) && !PRG2_SKIP_TPL.has(T.id) && T.slots.every(k => L[k] != null), plain = T => X.rules.get(ruleOf(T)).rule[6].some(tp => tp[0] !== T.id && fit(X.tpl.get(tp[0])) && prg2ClaimMask(X, X.tpl.get(tp[0]).text) === 0);
    out.alt = 0;
    for (const bit of [1, 2, 4, 128]) { const okT = T => fit(T) && prg2ClaimMask(X, T.text) === bit && X.rules.get(ruleOf(T)).rule[6].length >= 2 && ((bit & 28) ? X.rules.get(ruleOf(T)).rule[3] === 'agreement' : true);
      const T = [...X.tpl.values()].find(T => okT(T) && plain(T)) || [...X.tpl.values()].find(okT), hasAlt = !!T && plain(T); if (hasAlt) out.alt++;
      if (!T) { out.badN++; out.bad.push({ bit, why: 'no template' }); continue; }
      const code = ruleOf(T), ph = X.rules.get(code).rule[3] === 'agreement' ? 'agreement' : 'request', lab = {}; for (const k of T.slots) lab[k] = L[k];
      const orig = prg2Fill(T.text, lab), r = { code, template: T.id, text: orig, phase: ph }, hist = { has: t => t !== orig };
      const mk = isBad => { const z0 = bit === 2 ? inZ : 0, zt = isBad ? z0 : (bit === 1 ? lowZ : bit === 2 ? outZ : z0);
        const x = (bit & 28) ? { side: 'R', req: isBad ? ['st', 3] : ['st', 3], ag: isBad ? ['st', 3] : ['sl', 7] } : ph === 'agreement' ? { side: 'R', req: ['sl', (zt + 4) % 13], ag: ['st', zt] } : { side: 'R', req: ['st', zt], ag: ['sl', (zt + 4) % 13] };
        if (bit === 128) x.before = isBad ? [0, 2] : [0, 1]; return prg2Facts(x, (bit & 3) ? { z: z0 } : null); };
      const go = (F, mode) => prg2Reason(r, 'G1:' + T.id, hist, mode, { atoms: new Set(), slots: RS, usedT: new Set(), usedM: new Set(), facts: F });
      const Fb = mk(true), Fo = mk(false), ob = go(Fb, 'select'), oo = go(Fo, 'select'), orb = go(Fb, 'record'); out.integ++;
      if (!ob.ok) { if (ob.why === 'skip' && !hasAlt) out.integSkip++; else { out.badN++; out.bad.push({ bit, id: T.id, why: 'not ok ' + ob.why, hasAlt }); } }
      else if (ob.variantId === T.id) { out.badN++; out.bad.push({ bit, id: T.id, why: 'picked although claim is false' }); }
      else if (bad(ob.text, Fb, ph)) { out.badN++; out.bad.push({ bit, id: T.id, why: 'picked text also false', got: ob.variantId }); }
      if (oo.variantId !== T.id) { out.badN++; out.bad.push({ bit, id: T.id, why: 'not picked although claim is true', got: oo.variantId, w: oo.why }); }
      if (orb.variantId === T.id && orb.text === orig) out.rec++; else { out.badN++; out.bad.push({ bit, id: T.id, why: 'record mode changed' }); } }
    // (g) D43 の追記 2：前の球と比べる主張（1024 コースを変えた・2048 同じ球種・4096 速度帯が近い・8192 速度帯が異なる）は表示の前の球（pv）と照らす。
    //     期待は試験の側で書く：コースは区画の番号が同じか、球種は同じか、速度帯は 1035 の sameSpeed と同じ |PT_M の速さの差| ≤ 5（PT_M は読むだけ）。前の球・球種が無い時は除く
    const TY = Object.keys(PT_M), near = (a, b) => Math.abs(PT_M[a][0] - PT_M[b][0]) <= 5;
    const CZ = '前の球と別のコースへ{pitch}を投げる。', CT = '前の球で空振りを取った{pitch}を要求する。', CS = '前の球とほぼ同じ速度帯の{pitch}を使う。', CD = '前の球とは速度帯の異なる{pitch}を使う。';
    const xs = (ph, t, z) => ph === 'request' ? { side: 'R', req: [t, z], ag: ['zz', (z + 4) % 13] } : { side: 'R', req: ['zz', (z + 4) % 13], ag: [t, z] };
    out.seqN = 0; const n0 = out.n;
    for (let pz = 0; pz <= 12; pz++) for (let z = 0; z <= 12; z++) for (const ph of ['request', 'agreement']) chk('CZ ' + [pz, z, ph], bad(CZ, prg2Facts(xs(ph, 'st', z), { z: pz, t: 'st' }), ph), pz === z);
    for (const a of TY) for (const b of TY) for (const ph of ['request', 'agreement']) { const F = prg2Facts(xs(ph, b, 0), { z: 9, t: a });
      chk('CT ' + [a, b, ph], bad(CT, F, ph), a !== b); chk('CS ' + [a, b, ph], bad(CS, F, ph), !near(a, b)); chk('CD ' + [a, b, ph], bad(CD, F, ph), near(a, b)); }
    for (const t of [CZ, CT, CS, CD]) { chk('no prev ' + t, bad(t, prg2Facts(xs('request', 'st', 0), null), 'request'), true); chk('no req ' + t, bad(t, prg2Facts({ side: 'R' }, { z: 9, t: 'st' }), 'request'), true); }
    for (const t of [CT, CS, CD]) chk('unknown type ' + t, bad(t, prg2Facts(xs('request', 'st', 0), { z: 9, t: 'xx' }), 'request'), true);
    chk('no zone CZ', bad(CZ, prg2Facts(xs('request', 'st', 0), { t: 'st' }), 'request'), true);
    for (const t of ['別のコースへ{pitch}を投げる。', 'ほぼ同じ速度帯の{pitch}を使う。', '空振りを取った{pitch}を要求する。']) chk('no 前の球 ' + t, bad(t, prg2Facts(xs('request', 'st', 0), { z: 0, t: 'sl' }), 'request'), false);
    out.seqN = out.n - n0;
    // (h) 前の球が指定の球（forced。pv.f）のとき、前の球を材料にする規則（FINAL_RULES の要件に last）の新しい文面は候補にしない。1035 の文面は残す（記録の文にもどさない）。
    //     要件 last でない規則（height_avoid_hot）は今までどおり新しい文面を選ぶ。記録に固定（record）は変えない。前の球は区画 9（高めボール）、要求は区画 7（低め）＝1035 の文面の主張は成り立つ形
    out.lf = 0; const lf = (code, f, wantNew) => { const R = X.rules.get(code); if (!R) { out.badN++; out.bad.push({ code, why: 'no rule' }); return; }
      const T = R.rule[6].map(tp => X.tpl.get(tp[0])).find(T => T.slots.every(k => L[k] != null)), lab = {}; for (const k of T.slots) lab[k] = L[k];
      const orig = prg2Fill(T.text, lab), r = { code, template: T.id, text: orig, phase: 'request' }, olds = new Set(R.rule[6].map(tp => { const V = X.tpl.get(tp[0]), l2 = {}; for (const k of V.slots) l2[k] = L[k]; return prg2Fill(V.text, l2); }));
      const F = prg2Facts({ side: 'R', req: ['st', 7], ag: ['st', 7], before: [1, 1] }, { z: 9, t: 'st', k: 'swing', f }), at = new Set(['prevResult=swing', 'prevHigh', 'prevType=st', 'reqLow', 'cnt=1-1']), s0 = PRG2_ST.lastForced, o0 = PRG2_ST.lastForcedOld;
      const o = prg2Reason(r, 'G1h:' + code + f, { has: t => olds.has(t) }, 'select', { atoms: at, slots: RS, usedT: new Set(), usedM: new Set(), facts: F }), d = PRG2_ST.lastForced - s0;
      const q = prg2Reason(r, 'G1h:' + code + f, { has: () => false }, 'record', { atoms: at, slots: RS, usedT: new Set(), usedM: new Set(), facts: F });
      // D46 の追記 5（試験の道具。試験の前に書いた）：前の球が指定の球（f）で、規則の既存の文面が全部 PRG2_TPL_FB の notPF・notPF2・notPFany か PRG2_SKIP_TPL（D46 の追記 4）なら、
      //   新しい文面（追記 3 の lastOnly）も既存の文面も候補に残らず、記録の文（1035 が書いた文）にもどる（skip）のが追記 4 の設計。その時は skip・lastForced が数えられ・記録に固定が変わらないことを見る。
      //   そうでない時は前のとおり（既存の文面が選ばれる）に加え、選ばれた既存の文面が指定の球のあとで外す物（notPF など）でないことも見る（厳しくする向き）
      const fbOf = id => { const g = PRG2_TPL_FB[id]; return !!(g && (g.notPF || g.notPF2 || g.notPFany)); };
      const fbAll = !!f && R.rule[6].every(tp => PRG2_SKIP_TPL.has(tp[0]) || fbOf(tp[0])), recOk = q.variantId === T.id && q.text === orig;
      const isNew = X.newIds.has(o.variantId), last = R.rule[4].includes('last'), dOld = PRG2_ST.lastForcedOld - o0;
      // D46 の追記 6（審査 2 回目の重 1・中 4。試験の道具。試験の前に書いた）：前の球を読む条件（PRG2_LAST_CONDS）の規則で、前の球が指定の球（f）なら、
      //   既存の文面は条件で選ぶ守り（lastForcedOld）で全部外れ、条件 last の規則は新しい文面も外れるので、記録の文の代わりに断りの文（PRG2_HIDE_TEXT・hidden・orig は記録の文のまま）を出す。
      //   前の追記 5 の fbAll（記録の文にもどる skip）はこの形にふくまれる（どちらも断りの文。記録の文を出さない）。lastDep でない規則（height_avoid_hot）と f＝0 は前のとおり、lastForcedOld は 0
      const lastDep = R.rule[4].some(c => PRG2_LAST_CONDS.has(c)), hideWant = !!f && last;
      const good = hideWant ? (!o.ok && o.hidden === true && o.why === 'skip' && o.text === PRG2_HIDE_TEXT && o.orig === orig && d > 0 && dOld > 0 && recOk && !q.hidden)
        : (o.ok && !o.hidden && isNew === wantNew && (last && f ? d > 0 : d === 0) && (f && lastDep ? dOld > 0 : dOld === 0) && recOk && (!isNew || !bad(o.text, F, 'request')) && !(f && !isNew && fbOf(o.variantId)) && !(f && lastDep && !isNew));
      if (fbAll) out.lfFbAll = (out.lfFbAll || 0) + 1; if (hideWant) out.lfHide = (out.lfHide || 0) + (good ? 1 : 0);
      if (good) out.lf++; else { out.badN++; out.bad.push({ code, f, why: 'lastForced', fbAll, hideWant, ok: o.ok, hidden: !!o.hidden, w: o.why, got: o.variantId, isNew, d, dOld, rec: q.variantId }); } };
    lf('seq_same_pitch_new_height', 0, true); lf('seq_same_pitch_new_height', 1, false); lf('seq_vertical_same_speed', 0, true); lf('seq_vertical_same_speed', 1, false); lf('height_avoid_hot', 1, true);
    return out; })()`);
  put('G1_claim_guard', g1.n > 2000 && g1.words === 41 && g1.integ === 4 && g1.rec === 4 && g1.seqN === 737 && g1.lf === 5 && g1.lfFbAll === 2 && g1.lfHide === 2 && g1.badN === 0, g1);   // D46 の追記 6：lfHide（条件 last の 2 規則の f＝1 で断りの文）   // D46 の追記 5：lfFbAll（seq_same_pitch_new_height・seq_vertical_same_speed の f＝1）
  // G2（D43）：代わりの文面の足りぐあい（照らしで既存の文面を除く行でも、その規則の意味の、主張の食いちがわない文が選ばれる）
  const g2 = E(`(() => { const X = prg2Index(), out = { n: 0, ok: 0, byRule: {}, badN: 0, bad: [], d44: 0, d44By: {} };
    const bad = (t, F, ph) => prg2ClaimBad(prg2ClaimMask(X, t), F, ph, () => t);
    const L = { pitch: 'カーブ', prevPitch: 'スライダー', finishPitch: PT_N.st, zone: lvCourse(0, 'R'), pitcher: '山田 太郎' }, RS = { count: '1ボール2ストライク', outs: '一死', runners: '走者なし', inning: '5回表', agPitch: PT_N.st, agZone: lvCourse(0, 'R') };
    // D44 の追記：ov（差し込みの値と行の差し込みの上書き。ov.filled は差し込んだ文で除かれる文面を選ぶ〔「代わりに{pitch}」のフォーク・finishSame〕）。上書きの無い呼び方は前のまま
    const FINSAME = new Set(['TAN-01', 'TAN-11', 'XSEQ-10-1', 'XSEQ-10-2', 'XSEQ-10-3', 'TSU-13']), FINDIFF = new Set(['TSU-01', 'NIS-01', 'TAN-05']);   // D44 の追記 2：TSU-13・FINDIFF
    const hF = (id, t, LL) => { const fs = FINSAME.has(id), fd = FINDIFF.has(id); if (!fs && !fd) return false; const l5 = prg2Capture(X.tpl.get(id), t); if (!l5 || l5.finishPitch == null) return true; return fs ? l5.finishPitch === LL.pitch : l5.finishPitch !== LL.pitch; };
    const one = (code, tag, F, atoms, wantM, ov) => { const R = X.rules.get(code); if (!R) { out.badN++; out.bad.push({ code, why: 'no rule' }); return; } const ph = R.rule[3] === 'agreement' ? 'agreement' : 'request';
      const LL = ov && ov.L ? { ...L, ...ov.L } : L, RR = ov && ov.RS ? { ...RS, ...ov.RS } : RS, fl = !!(ov && ov.filled); let tried = 0;
      for (const tp of R.rule[6]) { const T = X.tpl.get(tp[0]); if (!T.slots.every(k => LL[k] != null)) continue;
        const lab = {}; for (const k of T.slots) lab[k] = LL[k]; const orig = prg2Fill(T.text, lab), r = { code, template: T.id, text: orig, phase: ph };
        if (fl ? !(bad(orig, F, ph) || hF(T.id, orig, LL)) : (!bad(T.text, F, ph) && !(prg2ClaimMask(X, T.text) & 256))) continue; tried++;
        const o = prg2Reason(r, 'G2:' + code + tag + T.id, { has: () => false }, 'select', { atoms: new Set(atoms), slots: RR, usedT: new Set(), usedM: new Set(), facts: F }); out.n++; out.byRule[code] = (out.byRule[code] || 0) + 1;
        if (!o.ok) { out.badN++; out.bad.push({ code, tag, id: T.id, why: 'fallback to record text: ' + o.why }); continue; }
        if (!(wantM ? wantM(o.meaningId) : true) || wantM === undefined && !(o.meaningId === 'R.' + code || (X.anchor.get(code) || []).some(M => M.id === o.meaningId))) { out.badN++; out.bad.push({ code, tag, id: T.id, why: 'other meaning', got: o.meaningId }); continue; }
        if (bad(o.text, F, ph) || hF(o.variantId, o.text, LL)) { out.badN++; out.bad.push({ code, tag, id: T.id, why: 'picked text false', got: o.variantId }); continue; }
        out.ok++; if (ov) { out.d44++; out.d44By[code] = (out.d44By[code] || 0) + 1; } }
      if (ov && !tried) { out.badN++; out.bad.push({ code, tag, why: 'D44 case not exercised (no excluded template)' }); } };
    // D43 の追記 2：前の球は要求と同じ帯（高さ・横）で別のコース（区画 9「高めボール」→ 1「高め」）・同じ球種（直球）。高さ・横の主張は食いちがい、コースを変えた・同じ球種・速度帯の主張は成り立つ
    const same = (pz, z, k) => prg2Facts({ side: 'R', req: ['st', z], ag: ['st', z], before: [1, 1] }, { z: pz, t: 'st', k, f: 0 });
    for (const code of ['height_avoid_hot', 'side_avoid_hot', 'seq_vertical_same_speed', 'tan_height', 'seq_same_pitch_new_height']) for (const k of ['swing', 'strike', 'foul', 'ball']) {
      const F = same(9, 1, k), atoms = ['prevResult=' + k, 'prevHigh', 'prevType=st', 'reqHigh', 'cnt=1-1'];
      one(code, k, F, atoms); }
    one('read_low', 'H', same(1, 0, 'ball'), ['reqHigh', 'prevHigh', 'prevResult=ball', 'prevType=st', 'cnt=1-1']);
    one('abe_ahead', 'two', prg2Facts({ side: 'R', req: ['st', 8], ag: ['st', 8], before: [0, 2] }, null), ['cnt=0-2', 'two', 'ahead', 'reqLow']);
    for (const [rj, at] of [[1, ['reject=1', 'kept']], [2, ['reject=2', 'maxRounds', 'kept']]]) one('agree_reject_risky', 'kept' + rj, prg2Facts({ side: 'R', req: ['st', 3], ag: ['st', 3], before: [1, 1], reject: rj }, null), [...at, 'cnt=1-1'], () => true);
    // D44 の追記：(1) side_avoid_hot を区画 4（真ん中。legacy だけで出る）・前の球は区画 1（同じ横の帯）・結果 4 つ。差し込み {zone} は真ん中の名
    const Z4 = lvCourse(4, 'R');
    for (const k of ['swing', 'strike', 'foul', 'ball']) one('side_avoid_hot', 'c4' + k, prg2Facts({ side: 'R', req: ['st', 4], ag: ['st', 4], before: [1, 1] }, { z: 1, t: 'st', k, f: 0 }), ['prevResult=' + k, 'prevHigh', 'prevType=st', 'cnt=1-1'], undefined, { L: { zone: Z4 } });
    // (2) agree_reject_risky を要求＝合意＝区画 4・kept・首振り 1 と 2。差し込み {agZone} も真ん中の名
    for (const [rj, at] of [[1, ['reject=1', 'kept']], [2, ['reject=2', 'maxRounds', 'kept']]]) one('agree_reject_risky', 'c4kept' + rj, prg2Facts({ side: 'R', req: ['st', 4], ag: ['st', 4], before: [1, 1], reject: rj }, null), [...at, 'cnt=1-1'], () => true, { L: { zone: Z4, pitch: PT_N.st }, RS: { agZone: Z4, agPitch: PT_N.st }, filled: true });
    // (3) tsu_primary_block_tradeoff を {pitch} フォーク・走者 r1・r2・r3（「代わりにフォーク」は gFork）
    for (const [rn, mk] of [['r1', 1], ['r2', 2], ['r3', 4]]) one('tsu_primary_block_tradeoff', 'fk' + rn, prg2Facts({ side: 'R', req: ['fk', 7], ag: ['fk', 7], before: [1, 1], mask: mk }, null), [rn, 'cnt=1-1'], undefined, { L: { pitch: PT_N.fk, zone: lvCourse(7, 'R') }, filled: true });
    // (4) finishSame：TAN-01・TAN-11・XSEQ-10-1〜3 の {finishPitch} が要求の球種（カーブ）と同じ。初球・ストライク先行・ボール先行
    for (const code of ['tan_setup', 'tan_tunnel_setup', 'seq_finish_reserve']) for (const [tg, bf, at] of [['first', [0, 0], ['first', 'cnt=0-0']], ['ahead', [0, 1], ['ahead', 'cnt=0-1']], ['behind', [1, 0], ['behind', 'cnt=1-0']]])
      one(code, 'fin' + tg, prg2Facts({ side: 'R', req: ['cv', 7], ag: ['cv', 7], before: bf }, null), at, undefined, { L: { pitch: PT_N.cv, finishPitch: PT_N.cv, zone: lvCourse(7, 'R') }, filled: true });
    // D44 の追記 2：(4) に 1-1・2-1 を足す（setup の条件の中。1-1 は辞書/新4 の文面_D44追記の /301 など）
    const CA = (b, s) => { const a = ['cnt=' + b + '-' + s]; if (s === 2) a.push('two'); if (b === 3) a.push('three'); if (s > b) a.push('ahead'); if (b > s) a.push('behind'); if (!b && !s) a.push('first'); return a; };
    for (const code of ['tan_setup', 'tan_tunnel_setup', 'seq_finish_reserve']) for (const [b, s] of [[1, 1], [2, 1]])
      one(code, 'fin' + b + s, prg2Facts({ side: 'R', req: ['cv', 7], ag: ['cv', 7], before: [b, s] }, null), CA(b, s), undefined, { L: { pitch: PT_N.cv, finishPitch: PT_N.cv, zone: lvCourse(7, 'R') }, filled: true });
    // (5) TSU-13 の finishSame（{pitch}＝{finishPitch}＝スライダー）。adapted（直前の指定でない 2 球が「空振りか見逃し → ファウルか打球」）のときはかならず 2 ストライク
    //   （D44 の追記の審査〔審査_D44追記.txt〕で 1035 の式を確かめた。前は 1-1・2-0・2-1・3-1 もふくめていた）
    for (const [b, s] of [[0, 2], [1, 2], [2, 2], [3, 2]])
      one('tsu_secondary_setup', 'fin' + b + s, prg2Facts({ side: 'R', req: ['sl', 7], ag: ['sl', 7], before: [b, s] }, null), CA(b, s), undefined, { L: { pitch: PT_N.sl, finishPitch: PT_N.sl, zone: lvCourse(7, 'R') }, filled: true });
    // (6) finishDiff：{finishPitch}＝フォーク、要求の球種＝ストレート。tan_finish（reached）は 0-2・1-2、nis_finish（two）は 2 ストライクの 4 つ、tsu_weapon（knownWeapon）は全部のカウント
    //   reached は「直前の指定でない球の計画の意図が布石（b<2・s<2 でしか付かない）で、いま 2 ストライク」なので、指定の球をはさまなければ b は 1 以下（D44 の追記の審査。G3 の CNDC と同じ）
    const C12 = [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2], [2, 0], [2, 1], [2, 2], [3, 0], [3, 1], [3, 2]];
    for (const [code, cs] of [['tan_finish', C12.filter(c => c[1] === 2 && c[0] <= 1)], ['nis_finish', C12.filter(c => c[1] === 2)], ['tsu_weapon', C12]]) for (const [b, s] of cs)
      one(code, 'diff' + b + s, prg2Facts({ side: 'R', req: ['st', 7], ag: ['st', 7], before: [b, s] }, null), CA(b, s), undefined, { L: { pitch: PT_N.st, finishPitch: PT_N.fk, zone: lvCourse(7, 'R') }, filled: true });
    return out; })()`);
  put('G2_safe_variant_coverage', g2.n >= 20 && g2.ok === g2.n && g2.badN === 0 && Object.keys(g2.byRule).length >= 7 && Object.keys(g2.d44By).length === 10, g2);   // D44 の追記：6 規則（side_avoid_hot・agree_reject_risky・tsu・tan_setup・tan_tunnel_setup・seq_finish_reserve）の足した形が全部とおる。D44 の追記 2：tsu_secondary_setup・tan_finish・nis_finish・tsu_weapon を足して 10 規則
  // F46A（D46 の (A)）：表示の層の行の事実（prg2Game が prg2LazyRc に渡す prg2Cx の値と、prg2Facts の relFirst・priorSame・pz2・pT2・pF2・pN・pz・pT・pF、原子 relFirst）を、
  //   試験の道具の別の実装（prg2_season.js の cxRows）と、試験の側で手で書いた答えの両方と照らす。合成の試合の行：先発・試合の途中の交代・打席の途中の交代・同じ投手との打席のくりかえし・
  //   別の投手との打席のくりかえし・同じカウントの球が 2 つ・指定の球・例外の行・null の行。prg2LazyRc の包みは試験のプロセスの中だけ（元を先に呼び、読むだけ。終わったら元にもどす）
  const { cxRows } = require('./prg2_season.js');
  const f46a = (() => {
    const mk = (team, pa, n, p, b, before, actual, o = {}) => ({ id: 'F46A:' + team + pa + '.' + n, team, pa, n, p, b, before, actual, side: o.side || 'R', forced: !!o.forced, exception: o.exc || null, k: o.k || 'ball',
      req: actual.slice(), ag: actual.slice(), reason: [], mask: 0, outs: 0, inn: 1, diff: 0, bt: team === 'V' ? 1 : 0, source: o.exc ? 'M' : 'C', style: [1, 0, 0] });
    const rows = [mk('H', 1, 1, 'P1', 'B1', [0, 0], ['st', 3]), mk('H', 1, 2, 'P1', 'B1', [0, 1], ['sl', 5]), mk('H', 1, 3, 'P1', 'B1', [1, 1], ['st', 7], { forced: 1 }), mk('H', 1, 4, 'P1', 'B1', [1, 2], ['st', 2], { k: 'foul' }), mk('H', 1, 5, 'P1', 'B1', [1, 2], ['fk', 7]),
      mk('H', 2, 1, 'P1', 'B2', [0, 0], ['cv', 1], { exc: 'MANUAL' }), mk('H', 2, 2, 'P1', 'B2', [0, 1], ['st', 5]),
      mk('V', 1, 1, 'Q1', 'C1', [0, 0], ['st', 4], { side: 'L' }), mk('V', 1, 2, 'Q1', 'C1', [1, 0], ['fk', 7], { side: 'L' }), null,
      mk('H', 3, 1, 'P1', 'B1', [0, 0], ['sl', 4]), mk('H', 3, 2, 'P1', 'B1', [0, 1], ['ch', 6]), mk('H', 3, 3, 'P1', 'B1', [1, 1], ['st', 3]), mk('H', 3, 4, 'P1', 'B1', [1, 2], ['cv', 7]),
      mk('H', 4, 1, 'P2', 'B3', [0, 0], ['st', 4]), mk('H', 4, 2, 'P2', 'B3', [0, 1], ['sl', 2], { forced: 1 }), mk('H', 4, 3, 'P2', 'B3', [0, 2], ['st', 5]), mk('H', 5, 1, 'P2', 'B4', [0, 0], ['st', 4]),
      mk('H', 6, 1, 'P2', 'B5', [0, 0], ['ch', 7]), mk('H', 6, 2, 'P2', 'B5', [1, 0], ['st', 3]), mk('H', 6, 3, 'P3', 'B5', [1, 1], ['sl', 5]), mk('H', 6, 4, 'P3', 'B5', [1, 2], ['st', 1]),
      mk('H', 7, 1, 'P3', 'B6', [0, 0], ['st', 4]), mk('H', 8, 1, 'P3', 'B1', [0, 0], ['cv', 6]),
      mk('H', 9, 1, 'P3', 'B5', [0, 0], ['st', 4]), mk('H', 9, 2, 'P3', 'B5', [1, 0], ['st', 4]), mk('H', 9, 3, 'P3', 'B5', [1, 1], ['ch', 7]), mk('H', 9, 4, 'P3', 'B5', [1, 2], ['sl', 8]),
      mk('V', 2, 1, 'Q2', 'C2', [0, 0], ['st', 4], { side: 'L' }), mk('V', 3, 1, 'Q2', 'C3', [0, 0], ['sl', 4], { side: 'L' })];
    // 手で書いた答え（計画 D46 の (A) の定義から）
    const WANT_REL = new Set(['H4.1', 'H4.2', 'H4.3', 'H6.3', 'H6.4', 'V2.1'].map(s => 'F46A:' + s));
    const WANT_PRI = { 'F46A:H3.1': ['st'], 'F46A:H3.2': ['sl'], 'F46A:H3.3': ['st'], 'F46A:H3.4': ['fk', 'st'], 'F46A:H9.3': ['sl'], 'F46A:H9.4': ['st'] };
    const WANT_P2 = { 'F46A:H1.3': ['st', 3, false], 'F46A:H1.4': ['sl', 5, false], 'F46A:H1.5': ['st', 7, true], 'F46A:H4.3': ['st', 4, false], 'F46A:H6.3': ['ch', 7, false], 'F46A:H6.4': ['st', 3, false], 'F46A:H3.4': ['ch', 6, false] };
    const WANT_PF = new Set(['F46A:H1.4', 'F46A:H4.3']);
    const eng = rs => E(`(() => { const rows = ${JSON.stringify(rs)}, cap = [], orig = prg2LazyRc;
      prg2LazyRc = function (x, pv, pv2, lt, cx) { const rc = orig.apply(this, arguments); try { const f = rc.facts, a = rc.atoms; cap.push({ id: x.id, relFirst: f.relFirst, priorSame: f.priorSame, pz: f.pz, pT: f.pT, pF: f.pF, pz2: f.pz2, pT2: f.pT2, pF2: f.pF2, pN: f.pN, aRel: a.has('relFirst'), cxRel: cx ? cx.relFirst : null }); } catch (e) { cap.push({ id: x && x.id, err: String(e && e.message || e) }); } return rc; };
      try { prg2Game({ key: 'F46A:' + rows.length + ':' + (rows[0] && rows[0].id), rows }, 'select'); } finally { prg2LazyRc = orig; }
      return { cap: JSON.parse(JSON.stringify(cap)), restored: prg2LazyRc === orig }; })()`);
    const srt = a => Array.isArray(a) ? [...a].sort() : null, J = v => JSON.stringify(v);
    const out = { n: 0, bad: [], want: { rel: 0, pri: 0, p2: 0, pF: 0 }, cover: { relT: 0, priT: 0, pN2: 0, pF2: 0, exc: 0 }, restored: false, ret: null };
    const Z = eng(rows), T = cxRows(rows), byT = new Map(); rows.forEach((x, i) => { if (x) byT.set(x.id, T[i]); }); out.restored = Z.restored;
    if (Z.cap.length !== rows.filter(Boolean).length) out.bad.push({ why: 'rows', eng: Z.cap.length, rows: rows.filter(Boolean).length });
    for (const z of Z.cap) { out.n++; const t = byT.get(z.id); if (!t || z.err) { out.bad.push({ id: z.id, why: 'no tool row / err', err: z.err }); continue; }
      const tf = { relFirst: t.relFirst, priorSame: srt(t.priorSame), pz: t.p1 ? t.p1[1] : null, pT: t.p1 ? t.p1[0] : null, pF: !!(t.p1 && t.p1[2]), pz2: t.p2 ? t.p2[1] : null, pT2: t.p2 ? t.p2[0] : null, pF2: !!(t.p2 && t.p2[2]), pN: t.nPrev };
      const zf = { relFirst: z.relFirst, priorSame: srt(z.priorSame), pz: z.pz, pT: z.pT, pF: z.pF, pz2: z.pz2, pT2: z.pT2, pF2: z.pF2, pN: z.pN };
      for (const k of Object.keys(tf)) if (J(tf[k]) !== J(zf[k])) out.bad.push({ id: z.id, k, eng: zf[k], tool: tf[k] });
      if (z.aRel !== z.relFirst || z.cxRel !== z.relFirst) out.bad.push({ id: z.id, k: 'atom relFirst', atom: z.aRel, cx: z.cxRel, facts: z.relFirst });
      if (t.relFirst !== WANT_REL.has(z.id)) out.bad.push({ id: z.id, k: 'want relFirst', want: WANT_REL.has(z.id), tool: t.relFirst }); else out.want.rel++;
      if (J(srt(t.priorSame)) !== J(WANT_PRI[z.id] || null)) out.bad.push({ id: z.id, k: 'want priorSame', want: WANT_PRI[z.id] || null, tool: t.priorSame }); else out.want.pri++;
      if (WANT_P2[z.id]) { if (J([tf.pT2, tf.pz2, tf.pF2]) !== J(WANT_P2[z.id])) out.bad.push({ id: z.id, k: 'want p2', want: WANT_P2[z.id], tool: [tf.pT2, tf.pz2, tf.pF2] }); else out.want.p2++; }
      if (tf.pF !== WANT_PF.has(z.id)) out.bad.push({ id: z.id, k: 'want pF', want: WANT_PF.has(z.id), tool: tf.pF }); else out.want.pF++;
      if (t.relFirst) out.cover.relT++; if (t.priorSame) out.cover.priT++; if (t.nPrev === 2) out.cover.pN2++; if (tf.pF2) out.cover.pF2++; }
    out.cover.exc = rows.filter(x => x && x.exception).length;
    // 参考（合否に使わない）：救援の投手がいったん下がって同じ試合でまた投げる形（B-C-B）。計画の定義（その投手が最初に出た打席）では偽、表示の層の prg2Cx（直前の投手が別なら真）では真になりうる
    const ret = [mk('V', 1, 1, 'Q1', 'C1', [0, 0], ['st', 4]), mk('V', 2, 1, 'Q2', 'C2', [0, 0], ['st', 4]), mk('V', 3, 1, 'Q3', 'C3', [0, 0], ['st', 4]), mk('V', 4, 1, 'Q2', 'C4', [0, 0], ['st', 4])];
    const Zr = eng(ret), Tr = cxRows(ret); out.ret = { id: 'F46A:V4.1', eng: (Zr.cap.find(z => z.id === 'F46A:V4.1') || {}).relFirst, tool: Tr[3] && Tr[3].relFirst, note: '参考：B-C-B の形。合否に使わない' };
    return out; })();
  put('F46A_row_facts_vs_tool', f46a.n === 29 && !f46a.bad.length && f46a.restored && f46a.want.rel === 29 && f46a.want.pri === 29 && f46a.want.p2 === 7 && f46a.want.pF === 29 && f46a.cover.relT === 6 && f46a.cover.priT === 6 && f46a.cover.pN2 > 5 && f46a.cover.pF2 > 0 && f46a.cover.exc === 1, f46a);
  // F46B（D46 の (C)）：表示の層の PRG2_LAST_CONDS が、prg2_lastconds.py が engine.js の 1035 の FinalFacts の式から作った表（「1035が前の球を読む」が True の条件）と同じ。
  //   prg2_lastconds.py は CI4 の ci4Facts の式と照らし、共通の条件でちがえば終了コード 1（それも不合格）。道具/prg2f の 前の球を読む条件.tsv（季節の道具・G3 が読む表）とも同じ
  const f46b = (() => { const cp = require('child_process'), S = require('./prg2_season.js'), tsvOut = outF + '.lastconds.tsv';
    const r = cp.spawnSync('python3', ['-I', path.join(__dirname, 'prg2_lastconds.py'), path.join(path.resolve(hd), 'engine.js'), tsvOut], { encoding: 'utf8', timeout: 120000 });
    let gen = null, com = null, err = null; try { gen = S.readLastConds(tsvOut); com = S.readLastConds(path.join(__dirname, '前の球を読む条件.tsv')); } catch (e) { err = String(e && e.message || e); }
    const eng = E('[...PRG2_LAST_CONDS].sort()'), same = (a, b) => !!a && !!b && JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
    const lver = require('./prg2_g3.js').LVER || null;
    return { exit: r.status, out: String(r.stdout || '').slice(0, 600), stderr: String(r.stderr || '').slice(0, 300), err, nEng: eng.length, nGen: gen ? gen.length : null, nCommitted: com ? com.length : null,
      genEqEng: same(gen, eng), committedEqEng: same(com, eng), engOnly: gen ? eng.filter(c => !gen.includes(c)) : null, genOnly: gen ? gen.filter(c => !eng.includes(c)) : null, notVerifiedInG3: lver ? eng.filter(c => !lver.includes(c)) : null }; })();
  put('F46B_last_conds_table', f46b.exit === 0 && !f46b.err && f46b.nEng > 0 && f46b.genEqEng && f46b.committedEqEng, f46b);
  // F46C（D46 の (B)）：PRG2_TPL_FB に足した条件つきの除外を、作った行の事実で prg2TplFb に当て、残す・外すを確かめる（答えは計画 D46 の (B) から試験の側で書いた）。
  //   照らせない（行の事実・原子が無い）時は外す。あわせて、外す形の行の事実で、選ぶ（select）ではその文面が選ばれず、記録に固定（record）では記録の文面のまま
  const f46c = E(`(() => { const X = prg2Index(), out = { n: 0, keep: 0, excl: 0, bad: [], ids: 0, sel: 0, rec: 0, ptm: null };
    const SLOW = ['sl', 'cv', 'fk', 'ch', 'sk'], NSLOW = ['st', 'sh', 'ct'];   // 計画 D46 の (B)：1035 の緩い球（PT_M[t][0] ≦ −8）とそうでない球
    out.ptm = SLOW.every(t => PT_M[t] && PT_M[t][0] <= -8) && NSLOW.every(t => PT_M[t] && PT_M[t][0] > -8);
    const fx = o => Object.assign({ pV: 'M', pH: 'C', rV: 'M', rH: 'C', aV: 'M', aH: 'C', rq: ['st', 4], ag: ['st', 4], two: false, pz: 4, pT: 'st', pF: false, rz: 4, az: 4, rT: 'st', aT: 'st', pz2: 4, pH2: 'C', pT2: 'st', pF2: false, pN: 2, relFirst: false, priorSame: null }, o);
    const AT = (...a) => new Set(a), lab = { pitch: PT_N.st, zone: lvCourse(4, 'R') };
    const one = (id, name, rc, phase, keep) => { out.n++; if (!PRG2_TPL_FB[id]) { out.bad.push({ id, name, why: 'not in PRG2_TPL_FB' }); return; }
      let ex; try { ex = prg2TplFb(id, lab, rc, phase); } catch (e) { out.bad.push({ id, name, err: String(e && e.message || e) }); return; }
      if (ex === !keep) { if (keep) out.keep++; else out.excl++; } else out.bad.push({ id, name, phase, want: keep ? 'keep' : 'exclude', got: ex ? 'exclude' : 'keep' }); };
    const R_ = 'request', A_ = 'agreement', EXCL = {};
    for (let k = 1; k <= 3; k++) { const id = 'XPITCH-10-' + k; EXCL[id] = { facts: fx({ relFirst: false }), atoms: AT('relFirst') };
      one(id, 'relFirst', { facts: fx({ relFirst: true }), atoms: AT() }, R_, true); one(id, 'notRelFirst', EXCL[id], R_, false); one(id, 'noFacts', { atoms: AT('relFirst') }, R_, false); }
    for (let k = 1; k <= 2; k++) { const id = 'XBAT-09-' + k; EXCL[id] = { facts: fx({ pN: 1 }), atoms: AT('first') };
      one(id, 'first', { facts: fx({ pN: 0 }), atoms: AT('first', 'cnt=0-0') }, R_, true); one(id, 'pN1', EXCL[id], R_, false); one(id, 'pN2', { facts: fx({ pN: 2 }), atoms: AT('first') }, R_, false);
      one(id, 'noFirstAtom', { facts: fx({ pN: 0 }), atoms: AT('cnt=0-0') }, R_, false); one(id, 'noFacts', { atoms: AT('first') }, R_, false); }
    for (let k = 1; k <= 5; k++) { const id = 'SIDE-02-' + k; EXCL[id] = { facts: fx({ pH: 'O', pH2: 'C' }), atoms: AT('prevOuter') };
      one(id, 'outer2', { facts: fx({ pH: 'O', pH2: 'O' }), atoms: AT('prevOuter') }, R_, true); one(id, 'prev2NotOuter', EXCL[id], R_, false); one(id, 'prevNotOuter', { facts: fx({ pH: 'C', pH2: 'O' }), atoms: AT() }, R_, false);
      one(id, 'prevForced', { facts: fx({ pH: 'O', pH2: 'O', pF: true }), atoms: AT('prevOuter') }, R_, false); one(id, 'prev2Forced', { facts: fx({ pH: 'O', pH2: 'O', pF2: true }), atoms: AT('prevOuter') }, R_, false);
      one(id, 'noPrev2', { facts: fx({ pH: 'O', pH2: null, pz2: null, pN: 1 }), atoms: AT('prevOuter') }, R_, false); one(id, 'noFacts', { atoms: AT('prevOuter') }, R_, false); }
    for (const id of [1, 2, 3, 4, 5].flatMap(k => ['REACT-02-' + k, 'SPEED-04-' + k])) { EXCL[id] = { facts: fx({ pT: 'sh' }), atoms: AT('prevType=sh') };   // D46 の追記 2：SPEED-04 も slowPrev
      for (const t of SLOW) one(id, 'slow:' + t, { facts: fx({ pT: t }), atoms: AT() }, R_, true); for (const t of NSLOW) one(id, 'notSlow:' + t, { facts: fx({ pT: t }), atoms: AT() }, R_, false);
      one(id, 'slowForced', { facts: fx({ pT: 'sl', pF: true }), atoms: AT() }, R_, false); one(id, 'noPrev', { facts: fx({ pT: null, pN: 0 }), atoms: AT() }, R_, false); one(id, 'noFacts', { atoms: AT() }, R_, false); }
    for (let k = 1; k <= 5; k++) { const id = 'SPEED-02-' + k; EXCL[id] = { facts: fx({ pT: 'cv', rT: 'st' }), atoms: AT() };
      one(id, 'slowSlow', { facts: fx({ pT: 'cv', rT: 'sl' }), atoms: AT() }, R_, true); one(id, 'tgtFast', EXCL[id], R_, false); one(id, 'tgtSh', { facts: fx({ pT: 'cv', rT: 'sh' }), atoms: AT() }, R_, false);
      one(id, 'prevSh', { facts: fx({ pT: 'sh', rT: 'sl' }), atoms: AT() }, R_, false); one(id, 'prevForced', { facts: fx({ pT: 'cv', pF: true, rT: 'sl' }), atoms: AT() }, R_, false);
      one(id, 'agreeSlow', { facts: fx({ pT: 'cv', rT: 'st', aT: 'sl' }), atoms: AT() }, A_, true); one(id, 'agreeNotSlow', { facts: fx({ pT: 'cv', rT: 'sl', aT: 'ct' }), atoms: AT() }, A_, false); one(id, 'noFacts', { atoms: AT() }, R_, false); }
    { const id = 'TAN-14'; EXCL[id] = { facts: fx({ priorSame: ['st', 'sl'], rT: 'sl' }), atoms: AT() };
      one(id, 'diff', { facts: fx({ priorSame: ['st'], rT: 'sl' }), atoms: AT() }, R_, true); one(id, 'contains', EXCL[id], R_, false); one(id, 'none', { facts: fx({ priorSame: null, rT: 'sl' }), atoms: AT() }, R_, false);
      one(id, 'empty', { facts: fx({ priorSame: [], rT: 'sl' }), atoms: AT() }, R_, false); one(id, 'noTarget', { facts: fx({ priorSame: ['st'], rT: null, rq: null }), atoms: AT() }, R_, false);
      one(id, 'agreeDiff', { facts: fx({ priorSame: ['sl'], rT: 'sl', aT: 'cv' }), atoms: AT() }, A_, true); one(id, 'agreeContains', { facts: fx({ priorSame: ['cv'], rT: 'sl', aT: 'cv' }), atoms: AT() }, A_, false); one(id, 'noFacts', { atoms: AT() }, R_, false); }
    { const id = 'ABE-08'; EXCL[id] = { facts: fx({}), atoms: AT('behind', 'cnt=2-1') };
      one(id, 'ahead', { facts: fx({}), atoms: AT('ahead', 'cnt=0-1') }, R_, true); one(id, 'behind', EXCL[id], R_, false); one(id, 'noAtoms', { facts: fx({}) }, R_, false); }
    // 選ぶ・記録に固定（T1 と同じ形。外す形の行の事実で）
    for (const id of Object.keys(EXCL)) { const T = X.tpl.get(id); if (!T) { out.bad.push({ id, why: 'no tpl' }); continue; } out.ids++;
      const code = [...X.rules.keys()].find(k => X.rules.get(k).rule === T.rule), lb = {}; for (const k of T.slots) lb[k] = k === 'pitch' ? PT_N.st : k === 'zone' ? lvCourse(0, 'R') : 'X';
      const orig = prg2Fill(T.text, lb), r = { code, template: id, text: orig, phase: 'request' }, rc = () => ({ atoms: EXCL[id].atoms, slots: {}, facts: EXCL[id].facts, usedT: new Set(), usedM: new Set() });
      const o = prg2Reason(r, 'F46C:' + id, { has: () => false }, 'select', rc()); if (o.ok && o.variantId === id) out.bad.push({ id, why: 'selected although excluded' }); else out.sel++;
      const q = prg2Reason(r, 'F46C:' + id, { has: () => false }, 'record', rc()); if (q.variantId === id && q.text === orig) out.rec++; else out.bad.push({ id, why: 'record mode changed', got: q.variantId }); }
    return out; })()`);
  put('F46C_tpl_fb_d46', f46c.ptm && f46c.ids === 27 && f46c.n === 215 && f46c.keep + f46c.excl === f46c.n && !f46c.bad.length && f46c.sel === 27 && f46c.rec === 27, f46c);   // 27 文面（XPITCH-10 3・XBAT-09 2・SIDE-02 5・REACT-02 5・SPEED-04 5・SPEED-02 5・TAN-14・ABE-08）
  // F46D（D46 の追記 5。試験の道具。試験の前に書いた）：表示の層の PRG2_LAST_V・PRG2_LAST_ANY が、prg2_condepth.py が engine.js の 1035 の FinalFacts の式から作った表
  //   （PRG2_LAST_CONDS のうち v＝前の前の球・any＝打席の流れ h.repeat・h.cycle）と同じ。あわせて、v・any の条件を要件に持つ規則の前の球を言う新しい文面（R.）が、
  //   前の前の球が指定の球（pF2）の時と、この打席の前の行に指定の球がある（pFany。any の規則だけ）時に候補にならず（lastForced2 が数えられ、選ばれた文面が前の球を言う新しい文面でない）、
  //   どれも指定の球でない時は lastForced2 が数えられないことを見る。前の球（pv）はどの形でも指定でない（pF は今までの lastForced の形）
  const f46d = (() => { const cp = require('child_process'), conds = E('[...PRG2_LAST_CONDS].sort()');
    const r = cp.spawnSync('python3', ['-I', path.join(__dirname, 'prg2_condepth.py'), path.join(path.resolve(hd), 'engine.js'), ...conds], { encoding: 'utf8', timeout: 120000 });
    const tab = {}; for (const ln of String(r.stdout || '').split('\n')) { const a = ln.trim().split(/\s+/); if (a[0]) tab[a[0]] = a[1] || ''; }
    const gv = conds.filter(c => tab[c] === 'v').sort(), ga = conds.filter(c => tab[c] === 'any').sort(), unk = conds.filter(c => !['l', 'v', 'any'].includes(tab[c]));
    const ev = E('[...PRG2_LAST_V].sort()'), ea = E('[...PRG2_LAST_ANY].sort()');
    const beh = E(`(() => { const X = prg2Index(), out = { n: 0, ok: 0, bad: [], used: { v: [], any: [] } };
      const L = { pitch: 'カーブ', prevPitch: 'スライダー', finishPitch: 'フォーク', zone: lvCourse(0, 'R'), pitcher: '山田 太郎' }, RS = { count: '1ボール1ストライク', outs: '一死', runners: '一・三塁', inning: '7回表', agPitch: PT_N.sl, agZone: lvCourse(6, 'R') };
      const kindOf = R => R.rule[4].some(c => PRG2_LAST_ANY.has(c)) ? 'any' : R.rule[4].some(c => PRG2_LAST_V.has(c)) ? 'v' : null;
      const run = (code, R, v, f2, fany, mreq) => { const T = R.rule[6].map(tp => X.tpl.get(tp[0])).find(T => T.slots.every(k => L[k] != null)); if (!T) return null; const lab = {}; for (const k of T.slots) lab[k] = L[k];
        const orig = prg2Fill(T.text, lab), r = { code, template: T.id, text: orig, phase: 'request' }, olds = new Set(R.rule[6].map(tp => { const V = X.tpl.get(tp[0]), l2 = {}; for (const k of V.slots) l2[k] = L[k]; return prg2Fill(V.text, l2); }));
        const F = prg2Facts({ side: 'R', req: ['st', 7], ag: ['st', 7], before: [1, 1] }, { z: 9, t: 'st', k: 'strike', f: 0 }, { z: 9, t: 'sl', k: 'ball', f: f2 }, { relFirst: false, priorSame: null, pFany: fany });
        const s0 = PRG2_ST.lastForced2, s1 = PRG2_ST.lastForced, s3 = PRG2_ST.lastForcedOld, o = prg2Reason(r, 'F46D:' + code + ':' + v.id + ':' + f2 + fany, { has: t => olds.has(t) }, 'select', { atoms: new Set([...(mreq || []), ...(v.req || [])]), slots: RS, usedT: new Set(), usedM: new Set(), facts: F });
        return { d2: PRG2_ST.lastForced2 - s0, d1: PRG2_ST.lastForced - s1, d3: PRG2_ST.lastForcedOld - s3, got: o.variantId, ok: o.ok, hidden: !!o.hidden, isNew: X.newIds.has(o.variantId), hideOk: !o.hidden || (o.text === PRG2_HIDE_TEXT && o.orig === orig), pc: X.newIds.has(o.variantId) && X.prevClaim.has(o.variantId) }; };
      for (const [code, R] of X.rules) { const k = kindOf(R); if (!k || R.rule[4].includes('last') || out.used[k].length >= 3) continue;
        // D46 の追記 5（試験の道具の読みの直し。正式の試験の前）：R. の文面だけを探していたので、v・any の規則に前の球を言う R. の新しい文面が無い組み立て（O57zh4h の試し）では空振りした。
        //   表示の層の守り（lastForced2）は、同じ規則にむすんだ意味（S. など）の文面にもかかるので、むすんだ意味の文面も探す（意味の requires〔cStyle など〕を原子に足す）
        const pool = (X.newR.get('R.' + code) || []).map(v => ({ v, mreq: [] })).concat(...(X.anchor.get(code) || []).map(M => M.vars.map(v => ({ v, mreq: M.req || [] }))));
        const hit = pool.find(p => X.prevClaim.has(p.v.id) && p.v.slots.every(s => L[s] != null)); if (!hit) continue; const v = hit.v;
        out.used[k].push(code + ' ' + v.id);
        const forms = [['none', 0, false, false], ['pF2', 1, false, true]].concat(k === 'any' ? [['pFany', 0, true, true]] : [['pFanyOnly', 0, true, false]]);
        for (const [nm, f2, fany, want] of forms) { out.n++; const g = run(code, R, v, f2, fany, hit.mreq); if (!g) { out.bad.push({ code, nm, why: 'no template' }); continue; }
          // D46 の追記 6（試験の道具。試験の前に書いた）：want の形では、条件で選ぶ守りで既存の文面が全部外れ（d3＞0）、出る文は新しい文面（前の球を言わない物）か断りの文（hidden・記録の文は orig に残る）。
          //   want でない形（none・v の規則の pFanyOnly）は d3＝0 で、断りの文にならない
          const good = want ? (g.d2 > 0 && !g.pc && g.d1 === 0 && g.d3 > 0 && (g.ok ? g.isNew && !g.hidden : g.hidden) && g.hideOk) : (g.d2 === 0 && g.d1 === 0 && g.d3 === 0 && !g.hidden && g.ok);
          if (g.hidden) out.hid = (out.hid || 0) + 1; if (good) out.ok++; else out.bad.push({ code, v: v.id, nm, g }); } }
      return out; })()`);
    return { exit: r.status, stderr: String(r.stderr || '').slice(0, 300), unk, gv, ga, ev, ea, vEq: JSON.stringify(gv) === JSON.stringify(ev), aEq: JSON.stringify(ga) === JSON.stringify(ea), beh }; })();
  put('F46D_last_depth_d46', f46d.exit === 0 && !f46d.unk.length && f46d.vEq && f46d.aEq && f46d.gv.length === 13 && f46d.ga.length === 4 && f46d.beh.used.v.length > 0 && f46d.beh.used.any.length > 0 && f46d.beh.n > 0 && f46d.beh.ok === f46d.beh.n && !f46d.beh.bad.length, f46d);
  // H1（D46 の追記 6。審査 2 回目の重 1。試験の道具。試験の前に書いた）：候補が全部外れた行の断りの文。選ぶ形では記録の文の代わりに PRG2_HIDE_TEXT を出し（hidden。orig は記録の文のまま）、
  //   短文・標準・詳細のどれでも記録の文を出さない（詳細は規則と文面の ID だけ）。記録に固定（record）は記録の文のまま。断りの文は主張の語（照らしの mask）・前の球の語・中央の名前をふくまない。
  //   記録の文が文面で読めない行（slots）も、記録の文面が PRG2_SKIP_TPL なら断りの文、そうでなく旗も守りも当たらない規則は前のとおり記録の文（slots。G3 で別に数える）
  const h1 = E(`(() => { const X = prg2Index(), out = { n: 0, ok: 0, bad: [] }, H = PRG2_HIDE_TEXT;
    const chk = (k, c, e) => { out.n++; if (c) out.ok++; else out.bad.push({ k, ...(e || {}) }); };
    const L = { pitch: 'カーブ', prevPitch: 'スライダー', finishPitch: 'フォーク', zone: lvCourse(0, 'R'), pitcher: '山田 太郎' }, RS = { count: '1ボール1ストライク', outs: '一死', runners: '走者なし', inning: '5回表', agPitch: PT_N.st, agZone: lvCourse(7, 'R') };
    chk('mask0', prg2ClaimMask(X, H) === 0); chk('noPrevWords', !PRG2_PREV_WORDS.test(H)); chk('noCenter', !PRG2_CENTER_RE.test(H)); chk('noSlot', !/\\{\\w+\\}/.test(H));
    // (a) skip の形：前の球を読む条件 last の規則で前の球が指定の球（G1 の (h) と同じ行）
    { const code = 'seq_same_pitch_new_height', R = X.rules.get(code), T = R.rule[6].map(tp => X.tpl.get(tp[0])).find(T => T.slots.every(k => L[k] != null)), lab = {}; for (const k of T.slots) lab[k] = L[k];
      const orig = prg2Fill(T.text, lab), r = { code, template: T.id, text: orig, phase: R.rule[3] === 'agreement' ? 'agreement' : 'request' };
      const F = prg2Facts({ side: 'R', req: ['st', 7], ag: ['st', 7], before: [1, 1] }, { z: 9, t: 'st', k: 'swing', f: 1 }), rc = () => ({ atoms: new Set(['prevResult=swing', 'prevHigh', 'prevType=st', 'reqLow', 'cnt=1-1']), slots: RS, usedT: new Set(), usedM: new Set(), facts: F });
      const h0 = PRG2_ST.hide, lfo0 = PRG2_ST.lastForcedOld, lf0 = PRG2_ST.lastForced, o = prg2Reason(r, 'H1a', { has: () => false }, 'select', rc()), dLFO = PRG2_ST.lastForcedOld - lfo0, dLF = PRG2_ST.lastForced - lf0, q = prg2Reason(r, 'H1a', { has: () => false }, 'record', rc());
      chk('a.hidden', o.hidden === true && o.ok === false && o.why === 'skip', { why: o.why, ok: o.ok }); chk('a.text', o.text === H); chk('a.orig', o.orig === orig); chk('a.count', PRG2_ST.hide - h0 === 1, { d: PRG2_ST.hide - h0 });
      chk('a.short', prg2Show(o, 'short') === H); chk('a.standard', prg2Show(o, 'standard') === H);
      const dt = prg2Show(o, 'detail'); chk('a.detail', dt.startsWith(H) && dt.includes('R.' + code + '／' + T.id + '／') && !dt.includes(orig) && !dt.includes('記録の文'), { dt });
      chk('a.record', !q.hidden && q.text === orig && q.variantId === T.id, { qt: q.text, qv: q.variantId }); chk('a.recordShow', prg2Show(q, 'detail').indexOf(H) < 0);
      // D46 の追記 7（審査 3 回目の軽 4・中 3。試験の道具。試験の前に書いた）：断りの文の原因の印 hc（skip）と、一球の頁（alog）に渡す写し（prg2AlogOut）
      // 追記 7 の試し（try_h_gate7）の単体で直した期待（道具の読みの直し。本番の試験の前）：(a) は why 'skip' の道で、既存の文面は条件で選ぶ守り（guard）、新しい文面は前の球を言う新しい文面の除外（last）で外れるので、印は 'guard+last'（初めに 'skip' と書いたのは道の名と印の取りちがえ）
      chk('a.hc', o.hc === 'guard+last', { hc: o.hc });
      // D46 の追記 8（審査 4 回目の軽 2。試験の前）：(a) で既存の文面 3 本が守りで外れ（lastForcedOld＋3）、前の球を言う新しい文面 2 本が last で外れた（lastForced＋2）こと
      chk('a.cnt', dLFO === 3 && dLF === 2, { dLFO, dLF }); const ya = prg2AlogOut([o])[0]; out.alog = { a: { text: ya.text, orig: ya.orig, ok: ya.ok, hidden: !!ya.hidden }, qSame: prg2AlogOut([q])[0] === q, oKeep: o.orig === orig && o.ok === false && ya !== o }; }
    // (b) slots の形：記録の文面が PRG2_SKIP_TPL（HID-02）で、記録の文が文面で読めない行
    { const id = 'HID-02', T = X.tpl.get(id), code = T ? [...X.rules.keys()].find(k => X.rules.get(k).rule === T.rule) : null;
      if (!T || !code) chk('b.tpl', false, { id }); else { const R = X.rules.get(code), r = { code, template: id, text: '文面で読めない記録の文。', phase: R.rule[3] === 'agreement' ? 'agreement' : 'request' };
        const o = prg2Reason(r, 'H1b', { has: () => false }, 'select', { atoms: new Set(), slots: RS, usedT: new Set(), usedM: new Set(), facts: null }), q = prg2Reason(r, 'H1b', { has: () => false }, 'record', { atoms: new Set(), slots: RS, usedT: new Set(), usedM: new Set(), facts: null });
        chk('b.hidden', o.hidden === true && o.why === 'slots' && o.text === H && o.orig === r.text, { why: o.why }); chk('b.hc', o.hc === 'skip', { hc: o.hc }); chk('b.record', !q.hidden && q.text === r.text && q.why === 'slots', { why: q.why }); } }
    // (c) slots の形で、記録の文面が外す物でなく、規則が前の球を読まず、旗も無い時は記録の文のまま（前のとおり）
    { let done = 0; for (const [code, R] of X.rules) { if (done) break; if (R.rule[4].some(c => PRG2_LAST_CONDS.has(c))) continue;
        const tp = R.rule[6].find(tp => !PRG2_SKIP_TPL.has(tp[0]) && !PRG2_TPL_FB[tp[0]]); if (!tp) continue; done = 1;
        const r = { code, template: tp[0], text: '文面で読めない記録の文。', phase: R.rule[3] === 'agreement' ? 'agreement' : 'request' }, o = prg2Reason(r, 'H1c', { has: () => false }, 'select', { atoms: new Set(), slots: RS, usedT: new Set(), usedM: new Set(), facts: null });
        chk('c.slotsKeep', !o.hidden && o.why === 'slots' && o.text === r.text, { code, why: o.why, hidden: !!o.hidden }); }
      chk('c.found', done === 1); }
    // D46 の追記 8（審査 4 回目の軽 2。試験の道具。試験の前に書いた）：印ごとの形。値は試しのヘッドレス（try_h_gate7）で確かめた（$S/work/d46a8/probe_h1.js・probe_claim2.js）
    { const E0 = () => ({ atoms: new Set(), slots: RS, usedT: new Set(), usedM: new Set(), facts: null }), ruleOf = id => [...X.rules.keys()].find(k => X.rules.get(k).rule[6].some(tp => tp[0] === id));
      const one = (id, rc, recText) => { const code = ruleOf(id), R = code && X.rules.get(code), T = X.tpl.get(id); if (!R || !T) return null; const lab = {}; for (const k of T.slots) lab[k] = L[k];
        const r = { code, template: id, text: recText || prg2Fill(T.text, lab), phase: R.rule[3] === 'agreement' ? 'agreement' : 'request' }, s0 = { ...PRG2_ST }, o = prg2Reason(r, 'H1' + id, { has: () => false }, 'select', rc);
        return { code, hidden: !!o.hidden, why: o.why, hc: o.hc, text: o.text, orig: o.orig, rec: r.text, dCl: PRG2_ST.claimSkip - s0.claimSkip, dFb: PRG2_ST.tplFb - s0.tplFb, dH: PRG2_ST.hide - s0.hide }; };
      // (d) why 'skip'・印 'skip'：記録の文面が全部 PRG2_SKIP_TPL（XPITCH-09。新しい文面の無い規則）
      { const d = one('XPITCH-09-1', E0()); chk('d.skip', !!d && d.hidden && d.why === 'skip' && d.hc === 'skip' && d.text === H && d.orig === d.rec && d.dH === 1, d); }
      // (e) 印 'flag'：COMMAND-02 の旗 miss2（照らせない時は外す。facts が無い）
      { const e = one('COMMAND-02-1', E0()); chk('e.flag', !!e && e.hidden && e.why === 'skip' && e.hc === 'flag' && e.dFb === 5 && e.dH === 1, e); }
      // (f) 印 'claim'：ABE-01（主張「追い込んでから」でない語のビット 128）が 2 ストライクの行で主張の照らしに落ち、新しい文面は要件の原子が無くて候補にならない
      { const x = { id: 'H1f', side: 'R', req: ['st', 7], ag: ['st', 7], before: [0, 2], mask: 0, outs: 1, inn: 5, diff: 1, bt: 0, n: 3, reject: 0, source: 'C', style: [1, 0, 0] };
        const f = one('ABE-01', { atoms: new Set(), slots: { ...RS, count: '0ボール2ストライク' }, usedT: new Set(), usedM: new Set(), facts: prg2Facts(x, { z: 9, t: 'st', k: 'ball', f: 0 }, null, {}) });
        chk('f.claim', !!f && f.hidden && f.why === 'skip' && f.hc === 'claim' && f.dCl >= 1 && f.dH === 1, f); }
      // (g) slots の道・印 'guard'：記録の文が文面で読めず、規則が前の球を読み（条件 last）、前の球が指定の球
      { const T5 = X.rules.get('seq_same_pitch_new_height').rule[6][0][0], Fg = prg2Facts({ side: 'R', req: ['st', 7], ag: ['st', 7], before: [1, 1] }, { z: 9, t: 'st', k: 'swing', f: 1 });
        const g = one(T5, { atoms: new Set(['prevResult=swing', 'prevHigh', 'prevType=st', 'reqLow', 'cnt=1-1']), slots: RS, usedT: new Set(), usedM: new Set(), facts: Fg }, '文面で読めない記録の文。');
        chk('g.slotsGuard', !!g && g.hidden && g.why === 'slots' && g.hc === 'guard' && g.orig === '文面で読めない記録の文。' && g.dH === 1, g); } }
    return out; })()`);
  // D46 の追記 7（審査 3 回目の中 3。試験の道具。試験の前に書いた）：一球の頁（alog）の注の式（PRG-0 D5。engine.js にそのまま 1 回あること）を、断りの文の行の写しに当てると
  //   記録の文も「（記録の文のまま）」も出ない。ほかの行（記録に固定）は同じ物を返し、prg2Reason の結果（orig は記録の文）は変えない
  { const ALOG_OLD = "${y.text !== y.orig ? `・記録の文：${y.orig}` : ''}${y.ok ? '' : '（記録の文のまま）'}", eng = fs.readFileSync(path.join(path.resolve(hd), 'engine.js'), 'utf8');
    const note = y => (y.text !== y.orig ? `・記録の文：${y.orig}` : '') + (y.ok ? '' : '（記録の文のまま）'), ck = (k, c, x) => { h1.n++; if (c) h1.ok++; else h1.bad.push({ k, ...(x || {}) }); };
    const nOld = eng.split(ALOG_OLD).length - 1, al = h1.alog || {}, ya = al.a || {}; ck('alog.expr', nOld === 1, { nOld });
    ck('alog.hidNote', ya.hidden === true && note(ya) === '' && ya.text === ya.orig && ya.ok === true, { note: ya.text != null ? note(ya) : null }); ck('alog.keep', al.qSame === true && al.oKeep === true, { qSame: al.qSame, oKeep: al.oKeep }); }
  put('H1_hide_text_d46', h1.n === 27 && h1.ok === h1.n && !h1.bad.length, h1);   // D46 の追記 8：22→27（a.cnt・d〜g）
  // H2（D46 の追記 6。審査 2 回目の中 4。試験の道具。試験の前に書いた）：条件で選ぶ守り。前の球を読む条件（PRG2_LAST_CONDS）を要件に持つ全部の規則で、条件が読む深さ
  //   （l＝前の行 pF・v＝前の前の行 pF2・any＝この打席の前の行 pFany。表の PRG2_LAST_V・PRG2_LAST_ANY）に指定の球がある時だけ、既存の文面を全部外す（lastForcedOld が外せる既存の文面の数だけ数えられる）。
  //   外れた時に選ばれる文は既存の文面でない（新しい文面か断りの文）。深さに指定の球が無い形は lastForcedOld 0。行の事実が無い時（facts null）も外す。前の球を読まない規則は数えない
  const h2 = E(`(() => { const X = prg2Index(), out = { rules: 0, l: 0, v: 0, any: 0, n: 0, ok: 0, hid: 0, newSel: 0, noTpl: 0, other: 0, bad: [] };
    const L = { pitch: 'カーブ', prevPitch: 'スライダー', finishPitch: 'フォーク', zone: lvCourse(0, 'R'), pitcher: '山田 太郎' }, RS = { count: '1ボール1ストライク', outs: '一死', runners: '一・三塁', inning: '7回表', agPitch: PT_N.sl, agZone: lvCourse(6, 'R') };
    const forms = [['none', 0, 0, false, false], ['pF', 1, 0, false, true], ['pF2', 0, 1, false, null], ['pFany', 0, 0, true, null], ['noFacts', 0, 0, false, true]];
    for (const [code, R] of X.rules) { const dep = R.rule[4].some(c => PRG2_LAST_CONDS.has(c)), ph = R.rule[3] === 'agreement' ? 'agreement' : 'request';
      const T = R.rule[6].map(tp => X.tpl.get(tp[0])).find(T => T.slots.every(k => L[k] != null)); if (!T) { if (dep) out.noTpl++; continue; }
      const lab0 = {}; for (const k of T.slots) lab0[k] = L[k]; const orig = prg2Fill(T.text, lab0), lab = prg2Capture(T, orig); if (!lab) { out.bad.push({ code, why: 'capture' }); continue; }
      const nOld = R.rule[6].filter(tp => { const V = X.tpl.get(tp[0]); return V.slots.every(k => lab[k] != null) && !PRG2_SKIP_TPL.has(V.id); }).length, olds = new Set(R.rule[6].map(tp => tp[0]));
      const k = !dep ? null : R.rule[4].some(c => PRG2_LAST_ANY.has(c)) ? 'any' : R.rule[4].some(c => PRG2_LAST_V.has(c)) ? 'v' : 'l';
      if (!dep) { if (out.other >= 40) continue; out.other++; } else { out.rules++; out[k]++; }
      const r = { code, template: T.id, text: orig, phase: ph };
      for (const [nm, f1, f2, fany, w0] of forms) { if (!dep && nm !== 'pF') continue;
        const want = !dep ? false : w0 !== null ? w0 : nm === 'pF2' ? (k === 'v' || k === 'any') : k === 'any';
        const F = nm === 'noFacts' ? null : prg2Facts({ side: 'R', req: ['st', 7], ag: ['sl', 6], before: [1, 1] }, { z: 9, t: 'st', k: 'strike', f: f1 }, { z: 3, t: 'sl', k: 'ball', f: f2 }, { relFirst: false, priorSame: null, pFany: fany });
        const s3 = PRG2_ST.lastForcedOld, o = prg2Reason(r, 'H2:' + code + ':' + nm, { has: () => false }, 'select', { atoms: new Set(), slots: RS, usedT: new Set(), usedM: new Set(), facts: F }), d3 = PRG2_ST.lastForcedOld - s3;
        out.n++; const oldSel = !o.hidden && olds.has(o.variantId) && o.ok;
        const good = want ? (d3 === nOld && !oldSel && (o.hidden ? o.text === PRG2_HIDE_TEXT && o.orig === orig : o.ok)) : d3 === 0;
        if (want && o.hidden) out.hid++; if (want && !o.hidden && o.ok) out.newSel++;
        if (good) out.ok++; else if (out.bad.length < 20) out.bad.push({ code, k, nm, want, d3, nOld, hidden: !!o.hidden, ok: o.ok, why: o.why, got: o.variantId }); } }
    return out; })()`);
  put('H2_cond_guard_d46', h2.rules > 0 && h2.l > 0 && h2.v > 0 && h2.any > 0 && h2.other > 0 && h2.n > 0 && h2.ok === h2.n && !h2.bad.length, h2);
  // G3（D44）：記録の文にもどる形の掃き出し（prg2_g3.js と同じ G3_SRC）。合格は P5 の線にかかる数 0
  //   D46：版 D46（(p6)〜(p12)・前の球が指定の球・前の前の球・relFirst・priorSame・XBAT-09 の 1 球目と 2 球目以降）。足した形がどれも 1 回以上呼ばれたことも見る
  const g3 = E(require('./prg2_g3.js').G3_SRC);
  //   D46 の追記 8（審査 4 回目の軽 2・軽 3。試験の前。厳しくする向き）：断りの文の印 hc の照らし（hcBad 0）と、印の無い断りの文（hideBy の鍵が「:?」か「:」で終わる物）が無いこと
  // D46 の追記 11（試験の前・厳しくする向き）：G3 の cStyle の掃き（審査 7 回目の軽 5）が動いたこと（add11・styleCalls>0・styleRules）も合格の決まりに入れ、数を記録に書く
  put('G3_fallback_sweep', g3.toolSub === 'D46' && g3.add6 === 1 && g3.add11 === 1 && g3.styleCalls > 0 && !!g3.styleRules && Object.keys(g3.styleRules).length > 0 && g3.add12 === 1 && !!g3.ancHit && Object.keys(g3.ancHit).some(k => !k.endsWith(':1')) && !!g3.ancClaimHit && Object.keys(g3.ancClaimHit).some(k => !k.endsWith(':1')) && g3.rules > 0 && g3.calls > 10000 && g3.bad === 0 && g3.recShown === 0 && !!g3.d46 && Object.values(g3.d46).every(v => v > 0) && g3.hcBad === 0 && !!g3.hideBy && Object.keys(g3.hideBy).length > 0 && Object.keys(g3.hideBy).every(k => !/:\??$/.test(k)), { toolSub: g3.toolSub, add6: g3.add6, add11: g3.add11, styleRules: g3.styleRules, styleCalls: g3.styleCalls, add12: g3.add12, ancHit: g3.ancHit, ancClaimHit: g3.ancClaimHit, rules: g3.rules, calls: g3.calls, skip: g3.skip, slots: g3.slots, hide: g3.hide, recShown: g3.recShown, hideBy: g3.hideBy, hcBad: g3.hcBad, hcEx: (g3.hcEx || []).slice(0, 6), hideRules: (g3.hideRules || []).slice(0, 12), bad: g3.bad, badForced: g3.badForced, selBad: g3.selBad, selEx: (g3.selEx || []).slice(0, 8), d46: g3.d46, lastUnverified: g3.lastUnverified, goalOut: g3.goalOut, condOut: g3.condOut, forcedOnly: g3.forcedOnly, notCovered: g3.notCovered, badRules: g3.badRules, ex: g3.ex.slice(0, 12), ms: g3.ms });
  const all = Object.entries(res).filter(([, v]) => v);
  fs.writeFileSync(outF, JSON.stringify({ hd: path.basename(hd), res, pass: all.filter(([, v]) => v.pass).length, fail: all.filter(([, v]) => !v.pass).map(([k]) => k) }, null, 1));
  console.log('PRG2_UNIT', all.filter(([, v]) => v.pass).length + '/' + all.length, 'FAIL', all.filter(([, v]) => !v.pass).map(([k]) => k).join(',') || 'none');
  process.exit(0);
})().catch(e => { fs.writeSync(2, 'ERR ' + (e && e.stack || e) + '\n'); process.exit(1); });   // D46 の追記 10（審査 6 回目の軽 8）：ヘッドレスの quiet が console.error を差しかえるので、止まった理由は fd 2 に書く（季節の道具と同じ）
