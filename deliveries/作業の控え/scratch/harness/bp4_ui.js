// BASEBALL PHYSICS 1.0 — P3-2：ブラウザ版（O57i）で physics-v1 が動くか、物理の失敗のときに進める前の状態にもどるか（tm_O53_99_zzzftx）を、実際のブラウザで確かめる
// node bp4_ui.js <html> <out.json> <shot.png>
// ・縦画面（412×915、表示の倍率2）。ゲームの乱数は試験の種で決める（画面の描画は止めない）
// ・physics-v1 はブラウザの画面から選ぶ所がない（P7）ので、開発者用の入口（window.__bp2.setMode）で選ぶ
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const [file, outF, shot] = process.argv.slice(2);
const R = []; const T = (id, d, ok, v) => { const s = ok === true ? 'PASS' : ok === false ? 'FAIL' : ok; R.push({ id, d, st: s, v }); console.log(`${s} ${id} ${d} ${JSON.stringify(v === undefined ? null : v).slice(0, 900)}`); };
const STATS = `(function(){ const N = window.__game.state.npb, S = N.S;
  const t = { PA: 0, AB: 0, BB: 0, HBP: 0, SF: 0, SH: 0, H: 0, HR: 0, R: 0, RBI: 0, K: 0 }, p = { H: 0, HR: 0, BB: 0, HBP: 0, R: 0, K: 0, OUT: 0, BF: 0 };
  for (const a of Object.values(S.bs || {})) for (const k in t) t[k] += num(a[B[k]]);
  for (const a of Object.values(S.ps || {})) for (const k in p) p[k] += num(a[Pp[k]]);
  let rs = 0, ra = 0; for (const v of Object.values(S.st || {})) { rs += num(v[3]); ra += num(v[4]); }
  let po = 0, e = 0; for (const a of Object.values(S.fs || {})) { po += num(a[FDI.PO]); e += num(a[FDI.E]); }
  return { t, p, rs, ra, paChk: t.PA - (t.AB + t.BB + t.HBP + t.SF + t.SH), bfChk: p.BF - t.PA, e, poOut: +(po / Math.max(1, p.OUT)).toFixed(4), done: S.done }; })()`;
const statsOk = a => a.paChk === 0 && a.bfChk === 0 && a.t.H === a.p.H && a.t.HR === a.p.HR && a.t.BB === a.p.BB && a.t.HBP === a.p.HBP && a.t.K === a.p.K && a.t.R === a.p.R && a.t.R === a.rs && a.rs === a.ra && a.t.RBI <= a.t.R && a.poOut >= 0.995 && a.poOut <= 1.0005;
const CAP = `const cap = () => { const G = window.__game, st = G.state; svBefore(st); const j = JSON.stringify(st); svAfter(st); return { j, vol: JSON.stringify(hmVolatile(), (k, v) => v instanceof Map ? [...v] : v), bpm: JSON.stringify(BP2.mark()), mn: JSON.stringify(G.morningNotes || []) }; };`;
(async () => {
  const b = await chromium.launch({ args: ['--js-flags=--max-old-space-size=6144'] });
  const ctx = await b.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + (e.stack || e.message).slice(0, 600)));
  p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 400)); });
  await p.addInitScript(s => { window.__TM_SEED = s; let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } let x = h || 1; Math.random = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }, 5);
  await p.addInitScript(() => { window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { }; });
  await p.goto('file://' + path.resolve(file), { waitUntil: 'load', timeout: 180000 }); await p.waitForTimeout(1500);
  const ev = src => p.evaluate(s => { const r = window.__tmEval(s); return r === undefined ? null : JSON.parse(JSON.stringify(r)); }, src);
  const evA = src => p.evaluate(async s => { const r = await window.__tmEval(s); return r === undefined ? null : JSON.parse(JSON.stringify(r)); }, src);
  const injErr = () => errs.filter(x => /試験の障害注入/.test(x)).length, otherErr = () => errs.filter(x => !/試験の障害注入/.test(x));
  try {
    const has = await p.evaluate(() => ({ bp2: !!(window.__bp2 && window.__bp2.setMode), bp4: !!(window.__bp4 && window.__bp4.inject), tx: !!(window.__bp4tx && window.__bp4tx.info), headless: !!window.__HEADLESS }));
    T('BP4-UI1', 'ブラウザ版（縦画面）が起動し、物理の比較（__bp2）・単一コミット（__bp4）・トランザクション（__bp4tx）の入口がある。起動のエラーなし', has.bp2 && has.bp4 && has.tx && !has.headless && errs.length === 0, { ...has, errs: errs.slice(0, 3) });
    // 新しい監督のゲーム（巨人）
    await p.evaluate(() => { const st = { v: 1, solo: 1, name: '検証 監督', day: 1, clock: { min: 420 }, money: 1000000, fame: 0, fans: 0, stamina: 100, maxStamina: 100, life: { stress: 15, hunger: 70 }, profile: { familyName: '検証', givenName: '監督', age: 45, gender: 'm' }, look: { hair: 'short', hairColor: 'black', skin: 'fair' }, flags: {}, route: 'mgr', evInit: 'off', mode: 'mgr', realRoster: true, mgrTeam: 'G' };
      const G = window.__game; G.state = st; G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); return true; });
    await p.waitForTimeout(4000);
    const m0 = await p.evaluate(() => { const N = window.__game.state.npb; return { mode: window.__bp2.modeOf(N).mode, inSave: 'bpMode' in N, on: window.__bp4tx.info().on }; });
    T('BP4-UI2', '新しい監督のゲームは legacy（セーブにモードの項目なし）。トランザクションは働かない', m0.mode === 'legacy' && !m0.inSave && m0.on === false, m0);
    // physics-v1 を選んで3日
    const sm = await p.evaluate(() => window.__bp2.setMode(window.__game.state.npb, 'physics-v1'));
    const days = n => p.evaluate(n => { const G = window.__game; for (let i = 0; i < n; i++) { const N = G.state.npb; if (N && N.mgr && N.mgr.hold) N.mgr.hold = 0; G.soloNextDay(); G.morningNotes = []; } return G.state.day; }, n);
    await days(3);
    const s1 = await p.evaluate(() => { const s = window.__bp4.summary(); return { decided: s.decided, applied: s.applied, foul: s.foul, errors: s.errors, codes: s.codes, legacyRoute: s.legacyRoute && s.legacyRoute.n, on: window.__bp4tx.info().on, txN: window.__bp4tx.info().n }; });
    const st1 = await ev(STATS);
    T('BP4-UI3', 'ブラウザでも physics-v1 で3日進む：物理で決めた打球がある・失敗なし・トランザクションは働いている（失敗0）。成績の整合（打席＝打数＋四球＋死球＋犠飛＋犠打、打者と投手の安打・本塁打・四球・死球・三振・得点、チームの得点＝失点、刺殺÷アウト）', sm.ok && s1.decided > 0 && s1.applied > 0 && s1.errors === 0 && s1.on === true && s1.txN === 0 && statsOk(st1) && otherErr().length === 0,
      { set: sm.ok, ...s1, stats: { paChk: st1.paChk, bfChk: st1.bfChk, poOut: st1.poOut, PA: st1.t.PA, H: st1.t.H, HR: st1.t.HR, R: st1.t.R, E: st1.e, done: st1.done }, errs: otherErr().slice(0, 3) });
    // 1日の処理の途中の失敗（障害注入）：進める前と1文字も変わらない（ブラウザの経路そのもの：試験の印 force は使わない）
    const v4 = await ev(`(function(){ ${CAP} const G = window.__game, st = G.state, N = st.npb, force = BP4TXF.force; let tries = 0, pre, out, l0, d0;
      for (; tries < 5; tries++) { st.day = num(st.day) + 1; pre = cap(); l0 = N.lastDay; d0 = N.S.done; BP4.inject('commit'); out = advance(G); if (BP4_S.inject === null && BP4TXF.n > 0) break; BP4.inject(null); }
      const post = cap(), r = { force, tries, same: pre.j === post.j, volSame: pre.vol === post.vol, bpmSame: pre.bpm === post.bpm, mnSame: pre.mn === post.mn, nSame: st.npb === N, lastDay: [l0, N.lastDay], done: [d0, N.S.done], notes: out ? out.notes : null, info: window.__bp4tx.info() };
      return r; })()`);
    T('BP4-UI4', 'ブラウザの1日の処理（advance）の途中で物理の反映が失敗すると（障害注入）、ゲームの状態（セーブと同じ中身）・揮発の記録・物理の記録・朝のおしらせが進める前と1文字も変わらず、その日は終わっていない。「物理エンジンのエラー」のおしらせを返す。失敗の記録（__bp4tx.info）に残る（試験の印は使っていない）',
      v4.force === false && v4.same && v4.volSame && v4.bpmSame && v4.mnSame && v4.nSame && v4.lastDay[0] === v4.lastDay[1] && v4.done[0] === v4.done[1] && v4.notes && v4.notes.length === 1 && /物理エンジンのエラー/.test(v4.notes[0]) && v4.info.n === 1 && v4.info.log[0].cause === 'BP3_COMMIT',
      { ...v4, notes: (v4.notes || []).map(t => t.slice(0, 160)) });
    // 「次の日へ」（ホームの画面の操作と同じ soloNext）の途中の失敗：画面におしらせが出る・続きは進まない
    await p.evaluate(() => { const G = window.__game; G.state.day = G.state.day - 1; }); // 上の試験で進めた日付を戻す（日付だけ。NPB の日はまだ終わっていない）
    // はじめて開いたときの説明（おしらせの窓）が開いたままなので、「とじる」を押して閉じておく（おしらせの列は、窓が閉じているときに出る）
    const modal = () => p.evaluate(() => { const sc = window.__game.ui(), m = sc && sc.modal; return m ? { kind: m.kind, title: m.title || '', lines: (m.lines || []).slice(0, 8) } : null; });
    // （そのあとに出るシナリオの難易度などの選択も、いちばん上の選択肢で閉じる。窓の閉じ方は、画面の操作と同じく窓の答え res を返して窓を消す）
    const closed = [];
    for (let i = 0; i < 16; i++) { const m = await modal(); if (!m) { await p.waitForTimeout(700); if (!(await modal())) break; continue; } closed.push(m.kind + ':' + m.title);
      if (m.kind === 'info') await p.mouse.click(206, 864); else await p.evaluate(() => { const sc = window.__game.ui(), m = sc.modal; sc.modal = null; try { m.res(0); } catch (e) { } });
      await p.waitForTimeout(700); }
    const m0b = await modal();
    const v5 = await evA(`(async function(){ const G = window.__game, N = G.state.npb, sc = G.ui(); if (!sc) return { err: '画面がない' }; const q0 = sc.queue ? sc.queue.length : -1, d0 = N.S.done, l0 = N.lastDay, day0 = G.state.day, n0 = BP4TXF.n; BP4.inject('commit');
      await soloNext(sc, G, N, 7, false); return { q0, queue: (sc.queue || []).map(q => q.title), done: [d0, N.S.done], lastDay: [l0, N.lastDay], day: [day0, G.state.day], n: BP4TXF.n - n0, halt: BP4TXF.halt, depth: BP4TXF.depth, consumed: BP4_S.inject === null }; })()`);
    let shown = null; for (let i = 0; i < 20; i++) { await p.waitForTimeout(500); const m = await modal(); if (m && m.title === '物理エンジンのエラー') { shown = m; break; } }
    await p.waitForTimeout(600);
    if (shot) await p.screenshot({ path: shot });
    v5.before = m0b; v5.closed = closed; v5.shown = shown;
    T('BP4-UI5', 'ホームの「次の日へ」（1週間）と同じ処理の途中で物理の反映が失敗すると、その日でもどして止まり（節は進まない）、画面のおしらせの列に「物理エンジンのエラー」が入り、画面に窓で出る（エラーの内容・前の状態にもどしたこと）。止めた印は残らない（画面の写真を残す）',
      !v5.err && v5.consumed && v5.n === 1 && v5.queue.includes('物理エンジンのエラー') && v5.done[0] === v5.done[1] && v5.lastDay[0] === v5.lastDay[1] && v5.halt === false && v5.depth === 0
      && !v5.before && !!v5.shown && v5.shown.lines.some(l => /BP3_COMMIT/.test(l)) && v5.shown.lines.some(l => /前の状態にもどした/.test(l)), v5);
    // もう一度進めると、その日をやりなおして進む。legacy にもどす
    await p.evaluate(() => { const sc = window.__game.ui(); if (sc && sc.queue) sc.queue.length = 0; });
    await days(2);
    const st6 = await ev(STATS), s6 = await p.evaluate(() => ({ errors: window.__bp4.summary().errors, n: window.__bp4tx.info().n }));
    const back = await p.evaluate(() => { const r = window.__bp2.setMode(window.__game.state.npb, 'legacy'); return { ok: r.ok, inSave: 'bpMode' in window.__game.state.npb, on: window.__bp4tx.info().on }; });
    await days(1);
    T('BP4-UI6', 'もどしたあとに進めると、残っていた日をやりなおして進み、成績の整合は保たれる。legacy にもどすと、セーブのモードの項目が消え、トランザクションは働かない', st6.done > st1.done && statsOk(st6) && s6.n === 2 && back.ok && !back.inSave && back.on === false,
      { done: [st1.done, st6.done], stats: { paChk: st6.paChk, bfChk: st6.bfChk, poOut: st6.poOut }, ...s6, back });
    T('BP4-UI7', 'ここまでのあいだ、ページのエラーなし。コンソールのエラーは、障害注入で起こした物理の失敗のログ（[npb] day … 試験の障害注入）だけ', otherErr().length === 0 && injErr() >= 2, { injected: injErr(), other: otherErr().slice(0, 5) });
  } catch (e) { T('BP4-UI-ERR', '試験の途中で止まった', false, String(e && e.stack || e).slice(0, 600)); }
  await b.close();
  const pass = R.filter(r => r.st === 'PASS').length, fail = R.filter(r => r.st === 'FAIL').length;
  fs.writeFileSync(outF, JSON.stringify({ R, pass, fail }, null, 1)); console.log(`${pass}/${pass + fail} PASS`); process.exit(0);
})();
