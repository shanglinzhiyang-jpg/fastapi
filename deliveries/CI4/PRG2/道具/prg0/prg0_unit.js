// CI4 PRG2 PRG-0：単体の試験（U）と場面の試験（P4 の PRG-0 の分）・ヘッドレスの P9（投げる前と投げたあと）・切りかえ。計画 §6・§10 D2〜D8。
// node prg0_unit.js <headlessDir> <out.json>
//  ・材料：2004・種 601・strict で自分の球団の試合を2試合進めた S.ai1035.recent の実際の記録の行（読むだけ）。場面はその写しを変えて作る（記録・セーブは変えない）。
//  ・U1 FNV-1a の既知の答え。U2 すべての既存の文面（1,035）に代表の値を埋めて読みもどすと同じ値。U3 実際の記録の全部の理由で、読みもどした値で埋めなおすと記録の文と同じ。
//  ・U4 別の起動（新しい DotHeadless）で同じ試合の文が同じ。U5 メモの上限（試合の数 8）。
//  ・F1（CI-272）別の文面があるのに直前8行と同じ文 0。F2（CI-273）文面が1つの意味は同じ文を使いまわす（ほかの意味にすりかえない）。
//  ・F3 記録の文が文面に合わない → 記録の文のまま（why slots）。F4 辞書に無い文面 → 記録の文のまま（why dict）。F5（CI-234）辞書に無い球種名の文 → 記録の文のまま。
//  ・F6 読みもどせない差し込みの文面は選ばない（{prevPitch}・{finishPitch}）。F7 forced の球の主体は M。F8 exception の球に理由 0。
//  ・F9 投げる前（V.leadCall の写し＋その前までの記録の行）と投げたあと（記録の行）で、意味 ID・文面 ID・文が同じ（全部の行）。F10 600 球の上限で作らない。
//  ・F11 切りかえ：__PRG2_OFF・端末の設定 '1035' で今までの文（prg2LiveWhy が同じ物を返す・prg2AlogRow が null）。F12 表示の長さ（短文＝最初の文、詳細＝ID と記録の文）。
//  書いた時刻はファイルの保存の時刻を見ること。
const fs = require('fs'), path = require('path');
const [hd, outF] = process.argv.slice(2);
const run = async (H, command, args) => { const r = await H.run({ command, args: args || {} }); if (!r || r.ok === false) throw new Error(command + ' ' + JSON.stringify(r && (r.error || r.err))); return r; };
const res = {}, put = (k, pass, info) => { res[k] = { pass: !!pass, ...info }; console.log((pass ? 'PASS ' : 'FAIL ') + k, JSON.stringify(info).slice(0, 300)); };
(async () => {
  const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
  const H = new DotHeadless({ seed: 601, quiet: true });
  await run(H, 'newSeason', { team: 'G' }); await run(H, 'setCi4Mode', { mode: 'strict' }); await run(H, 'advanceExactGames', { n: 2 });
  const E = s => H.ev(s);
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
  const pickRule = f => R.find(f);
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
  put('F7_forced_actor_M', f7.length >= 1 && f7[0].reasons.length && f7[0].reasons.every(y => y.actor === 'M'), { actors: f7[0] && f7[0].reasons.map(y => y.actor) });
  put('F8_exception_no_reason', !f7.some(x => x.id === 'F7:1'), { rows: f7.map(x => x.id) });
  // F9：投げる前と投げたあと（全部の行）。生中継の試合の記録の参照（CI4_LIVE）を写しの ctx に置いて、prg2LiveWhy に投げる前の判断の形（d.audit）を渡す
  const f9 = E(`(() => { const g = window.__G0, rows = g.rows, ctx = {}; let n = 0, bad = [], skipped = 0; PRG2_MEMO.clear();
    const after = prg2Game({ key: g.key, rows }, 'select');
    for (let k = 0; k < rows.length; k++) { const x = rows[k]; if (!x || !x.reason || !x.reason.length) continue;
      const fin = { key: g.key + '#live', records: rows.slice(0, k) }; CI4_LIVE.set(ctx, fin);
      const req = x.reason.filter(r => r.phase !== 'agreement'), ag = x.reason.filter(r => r.phase === 'agreement');
      const L = { rows: [], why: x.reason.map(r => ({ phase: r.phase, text: r.text })) };
      const V = { ctx, my: x.team, N: { ai1035Text: 'standard' } }, d = { audit: { id: x.id, reason: req, agreement: ag } };
      const out = prg2LiveWhy(L, V, d, null); n++;
      const want = after.res.get(String(x.id)).out.map(o => o.text);
      // 生中継の順（要求の理由、そのあと合意の理由）にそろえて比べる
      const got = out.why.map(w => w.prg2 ? w.prg2.text : null), wantByPhase = [...req, ...ag].map(r => { const j = x.reason.indexOf(r); return want[j]; });
      if (JSON.stringify(got) !== JSON.stringify(wantByPhase) || out.why.some(w => !w.prg2 || w.prg2.variantId !== after.res.get(String(x.id)).out[x.reason.indexOf(x.reason.find(r => r.text === w.prg2.orig && r.phase === w.phase))].variantId)) bad.push({ id: x.id, got, want: wantByPhase }); }
    return { n, badN: bad.length, bad: bad.slice(0, 5) }; })()`);
  put('F9_before_equals_after_all_rows', f9.n > 100 && f9.badN === 0, f9);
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
  const f12 = E(`(() => { const o = prg2Game({ key: window.__G0.key, rows: window.__G0.rows }, 'select'); let n = 0, bad = 0; for (const R of o.res.values()) for (const y of R.out) { n++; const s = prg2Show(y, 'short'), d = prg2Show(y, 'detail'), t = prg2Show(y, 'standard');
    const i = y.text.indexOf('。'); if (t !== y.text || s !== (i >= 0 ? y.text.slice(0, i + 1) : y.text) || !d.startsWith(y.text) || !d.includes(y.meaningId) || !d.includes(y.variantId) || (y.text !== y.orig && !d.includes(y.orig))) bad++; } return { n, bad }; })()`);
  put('F12_tiers', f12.n > 0 && f12.bad === 0, f12);
  const all = Object.entries(res).filter(([, v]) => v);
  fs.writeFileSync(outF, JSON.stringify({ hd: path.basename(hd), res, pass: all.filter(([, v]) => v.pass).length, fail: all.filter(([, v]) => !v.pass).map(([k]) => k) }, null, 1));
  console.log('PRG0_UNIT', all.filter(([, v]) => v.pass).length + '/' + all.length, 'FAIL', all.filter(([, v]) => !v.pass).map(([k]) => k).join(',') || 'none');
  process.exit(0);
})().catch(e => { console.error('ERR', e && e.stack || e); process.exit(1); });
