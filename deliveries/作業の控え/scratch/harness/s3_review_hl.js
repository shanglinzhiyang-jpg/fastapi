// 修正版 S3 版2：独立した審査の指摘の試験（ヘッドレス）。計画 7.4 の G-1・G-2・G-5（ヘッドレス）・G-6（ヘッドレス）
// node s3_review_hl.js <hdAfter headless144> <hdBefore headless143> <workDir> <out.json> <mode> [seed=41]
// 直す前の版（hdBefore）でも同じことをして、ふるまいを記録する（INFO。直す前に不具合があったことの確認）。
const fs = require('fs'), path = require('path');
const [hA, hB, wdir, outF, MODE, seedA] = process.argv.slice(2), SEED = +(seedA || 41);
const { items, diffKeys, sameItems, h, normMark } = require('./s3_lib.js');
const DA = require(path.resolve(hA) + '/headless-api.js').DotHeadless, DB = require(path.resolve(hB) + '/headless-api.js').DotHeadless;
fs.rmSync(wdir, { recursive: true, force: true }); fs.mkdirSync(wdir, { recursive: true });
const R = []; const rec = (id, d, ok, v) => { const st = ok === null ? 'INFO' : ok ? 'PASS' : 'FAIL'; R.push({ id, d, st, v }); fs.writeSync(1, `${st} ${id} ${d} ${JSON.stringify(v).slice(0, 700)}\n`); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
const phys = H => { try { H._act(); const B = H.ev('BP2'); return h(normMark(B.mark())); } catch (e) { return 'ERR ' + e.message; } };
const k68 = H => { try { H._act(); return H.ev('JSON.stringify(K68_BUF.map(x => [x.kind, x.tid, x.pid, x.pri, x.r, x.sc]))'); } catch (e) { return 'ERR ' + e.message; } };
const fin = H => { const j = JSON.parse(H.saveText()); if (j.state.npb) delete j.state.npb.ilSave; return { it: items(j.state), rng: j.meta.rng, clock: j.meta.clock, phys: phys(H), k68: k68(H), st: j.state }; };
const eqFin = (a, b) => { const d = sameItems(a.it, b.it); if (a.rng !== b.rng) d.push('乱数'); if (a.clock !== b.clock) d.push('時計'); if (a.phys !== b.phys) d.push('物理の記録（状態の外）'); if (a.k68 !== b.k68) d.push('記事の候補 K68_BUF'); return d; };
const em = r => ({ ok: r.ok, code: r.error && r.error.code, msg: String((r.error && r.error.message) || '').slice(0, 220), stateUnchanged: r.stateUnchanged });
// 注入（試験だけ）：エンジンの関数を「元を呼んでから n 回目に1回だけ投げる」関数にする
const inject = (H, fn, n) => { H._act(); H.w.__injF = 0;
  H.ev('(() => { const o = ' + fn + '; let c = 0; ' + fn + ' = function () { const r = o.apply(this, arguments); if (++c === ' + n + ') { ' + fn + ' = o; window.__injF = 1; throw new Error("S3 試験のエラー（' + fn + ' のあと）"); } return r; }; window.__injU = () => { ' + fn + ' = o; }; })()');
  return () => { H._act(); try { H.w.__injU && H.w.__injU(); } catch (e) { } return H.w.__injF; }; };
const load = async (D, f) => { const H = new D({ seed: SEED, quiet: true }); const r = await H.run({ command: 'loadSave', args: { path: f } }); if (!r.ok) throw new Error('loadSave ' + JSON.stringify(r).slice(0, 300)); return H; };
const playLive = async H => { const a = await H.run({ command: 'liveStart', args: { notify: 'start' } }); if (!a.ok) return { a }; const pend = H._live ? H._live.pend : null; if (a.done) return { a, pend }; const b = await H.run({ command: 'liveCommand', args: { command: { auto: 'both' } } }); return { a, b, pend }; };
(async () => {
  const base = path.join(wdir, 'base.json');
  { const H = new DA({ seed: SEED, quiet: true }); let r = await H.run({ command: 'newSeason', args: { team: 'G' } }); if (MODE !== 'legacy') r = await H.run({ command: 'setPhysicsMode', args: { mode: MODE } }); r = await H.run({ command: 'advanceGames', args: { n: 2 } }); r = await H.run({ command: 'exportSave', args: { path: base } }); if (!r.ok) throw new Error('base'); }
  // ---- G-1：試合采配の最後の1日のエラー ----
  // 版2（試験の直し）：base の日は自分の試合のあとにもう1節残っていて（pend 2）、試合のあとの1日の処理（_liveEnd の _day）が動かず、注入が届かなかった。
  //   自分の試合がその日の最後の節（pend 1）になる所まで、直した版の試合采配（自動）で進めて、その状態を G-1 の始まりにする（8 試合まで）。
  let g1base = base, g1find = [];
  for (let t = 0; t < 8; t++) { const H = await load(DA, g1base); const a = await H.run({ command: 'liveStart', args: { notify: 'start' } }); const pd = H._live ? H._live.pend : null; g1find.push({ t, ok: a.ok, done: !!a.done, pend: pd });
    if (a.ok && !a.done && pd === 1) break; if (a.ok && !a.done) await H.run({ command: 'liveCommand', args: { command: { auto: 'both' } } }); else if (!a.ok) break;
    const f = path.join(wdir, 'g1_' + t + '.json'); const x = await H.run({ command: 'exportSave', args: { path: f } }); if (!x.ok) break; g1base = f; }
  rec(`G-1[${MODE}] 始まりの状態`, '自分の試合がその日の最後の節（pend 1）になる所を探した', null, { find: g1find, base: path.basename(g1base) });
  { const base = g1base; const C = await load(DA, base); const c = await playLive(C); const c1 = fin(C);
    rec(`G-1[${MODE}] 対照`, 'エラーなしで試合采配（liveStart notify:start → liveCommand auto:both）', c.a.ok && c.b && c.b.ok && c.b.done ? null : false, { pend: c.pend, a: em(c.a), b: c.b && em(c.b), done: c.b && c.b.done });
    for (const [nm, D] of [['直した版', DA], ['直す前の版', DB]]) {
      const H = await load(D, base); const s0 = fin(H); const a = await H.run({ command: 'liveStart', args: { notify: 'start' } }); const pend = H._live ? H._live.pend : null;
      if (!a.ok || a.done) { rec(`G-1[${MODE}] ${nm}`, 'liveStart が判断の場面で止まらなかった（試験できない）', false, em(a)); continue; }
      const undo = inject(H, 'farmSim', 1); const b = await H.run({ command: 'liveCommand', args: { command: { auto: 'both' } } }); const fired = undo();
      const act = H.liveStatus().active, s1 = fin(H), d = eqFin(s0, s1);
      if (nm === '直した版') {
        let resume = null; if (!act) { const r2 = await playLive(H); const s2 = fin(H); resume = r2.b && r2.b.ok && r2.b.done ? eqFin(s2, c1) : ['やりなおしが失敗：' + JSON.stringify(em(r2.b || r2.a))]; }
        const pass = pend === 1 && fired === 1 && b.ok === false && b.error && b.error.code === 'LIVE_FAILED' && /試合のあとの/.test(b.error.message) && !act && d.length === 0 && resume && resume.length === 0;
        rec(`G-1[${MODE}] ${nm}`, 'その日の最後の試合のあとの1日の処理（二軍の試合 farmSim）でエラー → LIVE_FAILED・試合采配が残らない・liveStart の前と一致・やりなおすと対照と同じ', pass, { pend, fired, b: em(b), liveActive: act, diffItems: d, diffKeys: d.length ? diffKeys(s0.st, s1.st).slice(0, 12) : [], resumeDiff: resume });
      } else rec(`G-1[${MODE}] ${nm}`, '直す前のふるまい（記録）', null, { pend, fired, b: em(b), liveActive: act, diffItems: d });
    }
  }
  // ---- G-2：liveStart の前進（_liveReady の kmPlayOne）のエラー・無効なモード ----
  { const H0 = await load(DA, base); H0._act(); const G = H0.G; let found = null;
    for (let i = 0; i < 160 && !found; i++) { const N = H0._N(), p = +H0.ev('kmPending')(G, N), m = !!H0.ev('S_hasMyGame')(N); if (p >= 2 && !m) { found = { i, day: G.state.day, done: N.S.done, pend: p }; break; } if (p >= 2) H0.ev('kmPlayOne')({ queue: [], say() { } }, G, N); else H0._day(); G.morningNotes = []; }
    if (!found) rec(`G-2[${MODE}]`, '「その日に2節以上残っていて、自分の試合が無い」朝が見つからない（試験できない）', null, {});
    else { const g2 = path.join(wdir, 'g2.json'); const ex = await H0.run({ command: 'exportSave', args: { path: g2 } }); if (!ex.ok) throw new Error('g2 export');
      const g2x = path.join(wdir, 'g2x.json'); { const o = JSON.parse(fs.readFileSync(g2, 'utf8')); (o.state || o).npb.bpMode = 'physics-v9'; fs.writeFileSync(g2x, JSON.stringify(o)); }
      for (const [nm, D] of [['直した版', DA], ['直す前の版', DB]]) {
        { const H = await load(D, g2); const s0 = fin(H); const undo = inject(H, 'playRoundR', 1); const a = await H.run({ command: 'liveStart', args: { notify: 'start' } }); const fired = undo(); const s1 = fin(H), d = eqFin(s0, s1);
          const pass = fired === 1 && a.ok === false && /\[mgr\] one/.test(String(a.error && a.error.message)) && d.length === 0 && !H.liveStatus().active;
          rec(`G-2a[${MODE}] ${nm}`, `前進の「次の試合へ」（kmPlayOne）の中でエラー（[mgr] one）→ NO_GAME でなく理由のあるエラー・liveStart の前と一致（${JSON.stringify(found)}）`, nm === '直した版' ? pass : null, { fired, a: em(a), diffItems: d }); }
        { const H = await load(D, g2x); const s0 = fin(H); const a = await H.run({ command: 'liveStart', args: { notify: 'start' } }); const s1 = fin(H), d = eqFin(s0, s1);
          const pass = a.ok === false && a.error && a.error.code !== 'NO_GAME' && /物理|検査/.test(String(a.error.message)) && d.length === 0;
          rec(`G-2b[${MODE}] ${nm}`, '無効なモード（physics-v9）で前進が要る liveStart → NO_GAME でなく、始める前の検査の理由のあるエラー・liveStart の前と一致', nm === '直した版' ? pass : null, { a: em(a), diffItems: d }); }
      }
    }
  }
  // ---- G-5（ヘッドレス）：記事の候補をためたあとのエラー ----
  { const CMD = { command: 'advanceGames', args: { n: 6 } };
    const C = await load(DA, base); await C.run(CMD); const c1 = fin(C);
    for (const [nm, D] of [['直した版', DA], ['直す前の版', DB]]) {
      const H = await load(D, base); const s0 = fin(H); H._act(); H.w.__injF = 0;
      H.ev('(() => { const oc = k68Cand, op = playGame; let armed = 0; k68Cand = function () { const r = oc.apply(this, arguments); armed = 1; return r; }; playGame = function () { if (armed === 1 && K68_BUF.length > 0) { armed = 2; k68Cand = oc; playGame = op; window.__injF = 1; throw new Error("S3 試験のエラー（記事の候補のあと）"); } return op.apply(this, arguments); }; window.__injU = () => { k68Cand = oc; playGame = op; }; })()');
      const r = await H.run(CMD); H._act(); try { H.w.__injU(); } catch (e) { } const fired = H.w.__injF; const s1 = fin(H), d = eqFin(s0, s1);
      if (!fired) { rec(`G-5h[${MODE}] ${nm}`, '6試合の中で記事の候補がたまったあとの試合が無かった（注入が届かない）', null, { ok: r.ok }); continue; }
      let resume = null; if (r.ok === false) { const r2 = await H.run(CMD); const s2 = fin(H); resume = r2.ok ? eqFin(s2, c1) : ['やりなおしが ok:false']; }
      const pass = r.ok === false && d.length === 0 && resume && resume.length === 0;
      rec(`G-5h[${MODE}] ${nm}`, '記事の候補（K68_BUF）がたまった節の途中でエラー → 明示のエラー・K68_BUF を含めて命令の前と一致・やりなおすと対照と同じ', nm === '直した版' ? pass : null, { r: em(r), k68Before: s0.k68.slice(0, 120), k68After: s1.k68.slice(0, 120), diffItems: d, resumeDiff: resume });
    }
  }
  // ---- G-6（ヘッドレス）：「次の試合へ」（kmPlayOne）の中の evDispatch が投げる（のみこまれていた所） ----
  { const CMD = { command: 'advanceGames', args: { n: 1 } };
    for (const [nm, D] of [['直した版', DA], ['直す前の版', DB]]) {
      // 版2（試験の直し）：evDispatch は見出し（【…】）のある知らせがある日だけ規則を見る。1回では届かなかったので、届くまで（40回まで）くりかえす
      const H = await load(D, base); let s0 = null, r = null, fired = 0, tries = 0;
      for (tries = 0; tries < 40 && !fired; tries++) { s0 = fin(H); H._act(); H.w.__injF = 0;
        H.ev('(() => { const ok = kmPlayOne; let inK = 0; kmPlayOne = function () { inK++; try { return ok.apply(this, arguments); } finally { inK--; } }; const rule = [/./, () => { if (inK > 0 && !window.__injF) { window.__injF = 1; throw new Error("S3 試験のエラー（kmPlayOne の中の evDispatch）"); } return null; }]; EV_RULES.unshift(rule); window.__injU = () => { kmPlayOne = ok; const i = EV_RULES.indexOf(rule); if (i >= 0) EV_RULES.splice(i, 1); }; })()');
        r = await H.run(CMD); H._act(); try { H.w.__injU(); } catch (e) { } fired = H.w.__injF; if (!fired && !r.ok) break; }
      const s1 = fin(H), d = eqFin(s0, s1);
      let evd = null; try { evd = H.ev('DAYTX.evd'); } catch (e) { evd = 'n/a'; }
      if (!fired) { rec(`G-6h[${MODE}] ${nm}`, 'kmPlayOne の中で evDispatch が見出しのある知らせを配らなかった（40回まで。注入が届かない。監督モードで N.me が無いと evDispatch はすぐ返す）', null, { ok: r.ok, err: em(r), tries, me: !!(H._N() && H._N().me) }); continue; }
      const pass = r.ok === false && /ev dispatch/.test(String(r.error && r.error.message)) && d.length === 0;
      rec(`G-6h[${MODE}] ${nm}`, 'kmPlayOne の中の evDispatch が投げる → 明示のエラー（[npb] ev dispatch）・命令の前と一致', nm === '直した版' ? pass : null, { r: em(r), evd, tries, diffItems: d });
    }
  }
  const f = R.filter(x => x.st === 'FAIL').length, p = R.filter(x => x.st === 'PASS').length; console.log(`SUMMARY pass ${p} fail ${f} info ${R.length - p - f}`); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
