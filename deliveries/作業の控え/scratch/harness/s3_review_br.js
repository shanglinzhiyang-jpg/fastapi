// 修正版 S3 版2：独立した審査の指摘の試験（ブラウザ）。計画 7.4 の G-3・G-4・G-5（ブラウザ）・G-6（ブラウザ）・G-7・G-8・G-9
// node s3_review_br.js <html直す前 O57y> <html直した版 O57z> <シーズン中の監督の状態.json> <開幕を待つ日の状態.json> <out.json> [modes=legacy,shadow,physics-v1]
// ・ブラウザの乱数は s3_browser.js と同じ種のある Math.random（試験だけ）。比べる中身も同じ（bp4TxSnap の JSON を s3_lib の項目に分けたハッシュ＋一時記憶＋物理の記録）。
// ・直す前の版でも同じことをして、ふるまいを記録する（INFO）。
// 版4（2026-12-06 測り方の直し。合否の基準は変えない。報告に書く。s3_browser.js 版4 と同じ）
//   M1：比べる写しと一覧（arc）は、1035 の詳しい記録の一覧の IndexedDB への保存が終わるのを待ってから取る（最大8秒）。待っても終わらない一覧は差に数える。
//   M2：壁の時計から作る名前（ai1035Arc.id・g[].k2 の先頭・tm.run.startSave/at）を比べない（s3_lib の dropMs）。
//   M3：セーブを開く前に毎回ページを読みなおす（新しいページで1回ずつ測るのと同じ）。
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
// M5（2026-12-06 17:05）：開く前にタイトルの花火（window.__TitleFX）を止める。本物の流れ（新しく始める・続きから）はタイトルを出るとき FX('stop') を呼ぶが、
//   試験はタイトルを通らず openNPB を直接呼ぶので、花火が裏で動きつづけ、Math.random（試験では数える乱数）を引いていた（s3_idle：3モードとも 3 秒で 1300〜2300 回）。
const { items, sameItems, h, normMark, diffKeys, deepPaths, dropMsKeys } = require('./s3_lib.js');
const hb = s => h(normMark(s ? JSON.parse(s) : null));
const [htmlA, htmlB, physF, holdF, outF, modesA] = process.argv.slice(2);
const MODES = (modesA || 'legacy,shadow,physics-v1').split(',');
const R = { before: path.basename(htmlA), after: path.basename(htmlB), checks: [] };
const put = () => fs.writeFileSync(outF, JSON.stringify(R, null, 1));
const C = (id, d, ok, v) => { const st = ok === null ? 'INFO' : ok ? 'PASS' : 'FAIL'; R.checks.push({ id, d, st, v }); console.log(st, id, d, JSON.stringify(v).slice(0, 700)); put(); };
async function boot(file) {
  const b = await chromium.launch({ args: ['--js-flags=--max-old-space-size=6144'] });
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(); const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + (e.stack || e.message).slice(0, 300)));
  p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 240)); });
  await p.addInitScript(() => {
    let x = 1; window.__rcnt = 0;
    window.__reseed = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } x = h || 1; };
    window.__rget = () => x; window.__reseed('boot61');
    Math.random = () => { window.__rcnt++; x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
    window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { };
  });
  await p.goto('file://' + path.resolve(file), { waitUntil: 'load', timeout: 180000 }); await p.waitForTimeout(1200);
  await p.evaluate(PAGE); return { b, p, errs };
}
const PAGE = `
window.__g = {
  ev: s => window.__tmEval(s),
  open(j, keepHold) { try { if (window.__TitleFX) window.__TitleFX.stop(); } catch (e) { } window.__reseed('load'); const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); const N = G.state.npb; if (!keepHold && N && N.mgr && N.mgr.hold) N.mgr.hold = 0; },
  async settle(ms) { const t0 = Date.now(), lim = ms || 8000; const busy = () => { const G = window.__game, A = G && G.state && G.state.npb && G.state.npb.ai1035Arc, now = Date.now(); return A && Array.isArray(A.g) ? A.g.filter(e => e && e.st === 'saving' && now - (+e.at || 0) < 10000 + lim).length : 0; };
    while (busy() && Date.now() - t0 < lim) await new Promise(r => setTimeout(r, 50)); return { left: busy(), waited: Date.now() - t0 }; },
  async snap() { const w = await window.__g.settle(); const G = window.__game, s = window.__tmEval('bp4TxSnap')(G); const bpm = s.bpm ? JSON.parse(JSON.stringify(s.bpm, (k, v) => k === 'ms' ? undefined : v)) : null; let k68 = null; try { k68 = JSON.stringify(window.__tmEval('K68_BUF').map(x => [x.kind, x.tid, x.pid, x.pri, x.r, x.sc])); } catch (e) { k68 = 'err'; }
    return { json: s.json, vol: JSON.stringify(s.vol, (k, v) => (k === 'K68_BUF' || k === 'KMB') ? undefined : v), bpm: JSON.stringify(bpm), k68, day: G.state.day, left: w.left, waited: w.waited }; },
  info() { try { return window.__daytx ? window.__daytx.info() : null; } catch (e) { return 'err ' + e.message; } },
  cnt() { const i = window.__g.info(); return i && typeof i === 'object' ? { n: i.n, stop: i.stop, press: i.press, stale: i.stale, evd: i.evd } : null; },
  st() { const G = window.__game, N = G.state.npb, S = N.S; let pend = null, my = null; try { pend = window.__tmEval('kmPending')(G, N); my = window.__tmEval('S_hasMyGame')(N); } catch (e) { }
    return { day: G.state.day, lastDay: N.lastDay, done: S ? S.done : null, hold: N.mgr && N.mgr.hold, openFix: N.mgr && N.mgr.openFix ? 1 : 0, built: !!(N.mgr && N.mgr.custom && N.mgr.custom.built), pend, my, me: !!N.me }; },
  cal() { const G = window.__game, d = window.__tmEval('dateOf')(G, G.state.day); return Date.UTC(d.year, d.month - 1, d.dom) / 864e5; },
  rep() { const N = window.__game.state.npb, r = N.mgr && N.mgr.rep; return r ? { week: r.week || 0, line: r.line, games: (r.games || []).map(e => [e.o, e.s && e.s[0], e.s && e.s[1], e.k || '', e.d || e.day || null]) } : null; },
  async arc() { await window.__g.settle(); const A = window.__game.state.npb.ai1035Arc; return A && Array.isArray(A.g) ? A.g.map(e => [e.k, e.st]) : null; },
  mkSc() { const n0 = (window.__g.info() || {}).n; const sc = { queue: [], picks: 0, picksAfter: 0, said: null, say(t) { sc.said = t; }, toast() { }, info: async () => { }, endModal() { }, pick: async () => { sc.picks++; const i = window.__g.info(); if (i && i.n > n0) sc.picksAfter++; return 0; } }; return sc; },
  async press(seed, days, auto) { const G = window.__game, N = G.state.npb, sc = window.__g.mkSc(); if (seed) window.__reseed(seed); let thrown = null;
    try { await window.__tmEval('soloNext')(sc, G, N, days, auto); } catch (e) { thrown = String(e && e.message || e).slice(0, 200); }
    return { thrown, said: sc.said, picks: sc.picks, picksAfter: sc.picksAfter, queue: sc.queue.map(q => ({ title: q.title, text: (q.text || []).join(' / ').slice(0, 300) })) }; },
  day(seed) { const G = window.__game; if (seed) window.__reseed(seed); let thrown = null; try { G.soloNextDay(); } catch (e) { thrown = String(e && e.message || e).slice(0, 200); } G.morningNotes = []; return { thrown }; },
  inject(fn, n) { window.__g.fired = 0;
    if (fn.indexOf('HOOK:') === 0) { const H = window.__solo.HOOKS, i = fn.slice(5) === 'last' ? H.length - 1 : +fn.slice(5), o = H[i]; let c = 0;
      H[i] = function () { const r = o.apply(this, arguments); if (++c === n) { H[i] = o; window.__g.fired = 1; throw new Error('S3 試験のエラー（毎日の処理 HOOKS[' + i + '] のあと）'); } return r; }; window.__g.undo = () => { H[i] = o; }; return; }
    window.__tmEval('(() => { const o = ' + fn + '; let c = 0; ' + fn + ' = function () { const r = o.apply(this, arguments); if (++c === ' + n + ') { ' + fn + ' = o; window.__g.fired = 1; throw new Error("S3 試験のエラー（' + fn + ' のあと）"); } return r; }; window.__g.undo = () => { ' + fn + ' = o; }; })()'); },
  injK68() { window.__g.fired = 0; window.__tmEval('(() => { const oc = k68Cand, op = playGame; let armed = 0; k68Cand = function () { const r = oc.apply(this, arguments); armed = 1; return r; }; playGame = function () { if (armed === 1 && K68_BUF.length > 0) { armed = 2; k68Cand = oc; playGame = op; window.__g.fired = 1; throw new Error("S3 試験のエラー（記事の候補のあと）"); } return op.apply(this, arguments); }; window.__g.undo = () => { k68Cand = oc; playGame = op; }; })()'); },
  injEvd() { window.__g.fired = 0; window.__tmEval('(() => { const ok = kmPlayOne; let inK = 0; kmPlayOne = function () { inK++; try { return ok.apply(this, arguments); } finally { inK--; } }; const rule = [/./, () => { if (inK > 0 && !window.__g.fired) { window.__g.fired = 1; throw new Error("S3 試験のエラー（kmPlayOne の中の evDispatch）"); } return null; }]; EV_RULES.unshift(rule); window.__g.undo = () => { kmPlayOne = ok; const i = EV_RULES.indexOf(rule); if (i >= 0) EV_RULES.splice(i, 1); }; })()'); },
  injEnd() { const f = window.__g.fired; try { window.__g.undo && window.__g.undo(); } catch (e) { } window.__g.undo = null; return f; },
  async toPend(want) { const G = window.__game; for (let i = 0; i < 12; i++) { const N = G.state.npb, p = window.__tmEval('kmPending')(G, N); if (want === 'one' ? p < 2 : p >= 2) return { i, p }; if (p >= 2) window.__tmEval('kmPlayOne')(window.__g.mkSc(), G, N); else { G.soloNextDay(); G.morningNotes = []; } } return null; },
};`;
const variant = (j, f) => { const o = JSON.parse(j); const N = (o.state || o).npb; f(N); return JSON.stringify(o.state || o); };
const IT = j => items(JSON.parse(j), { dropMs: true });
const cmp = (a, b) => { const A = { it: IT(a.json), vol: h(a.vol), bpm: hb(a.bpm) }, B = { it: IT(b.json), vol: h(b.vol), bpm: hb(b.bpm) }; const d = sameItems(A.it, B.it); if (A.vol !== B.vol) d.push('エンジンの一時記憶'); if (A.bpm !== B.bpm) d.push('物理の記録（状態の外）'); if (a.k68 !== b.k68) d.push('記事の候補 K68_BUF'); if (a.left || b.left) d.push('1035の記録の保存が終わらない'); return d; };
const dk = (a, b) => { try { return diffKeys(JSON.parse(a.json), JSON.parse(b.json)).slice(0, 12); } catch (e) { return ['?']; } };
const E = (B, f, a) => B.p.evaluate(f, a);
// M3：開く前にページを読みなおす
const RL = { n: 0, ms: 0 };
const OPEN = async (B, j, keep) => { const t0 = Date.now(); await B.p.reload({ waitUntil: 'load', timeout: 180000 }); await B.p.waitForTimeout(1200); await B.p.evaluate(PAGE); RL.n++; RL.ms += Date.now() - t0; R.reload = RL; await B.p.evaluate(x => window.__g.open(x[0], x[1]), [j, !!keep]); };
(async () => {
  const physJ = fs.readFileSync(physF, 'utf8'), holdJ = fs.readFileSync(holdF, 'utf8');
  const ver = await (async () => { const B = await boot(htmlB); const v = await B.p.evaluate(() => ({ bp2: window.__tmEval('BP2_VER').model, bp4: window.__tmEval('BP4_VER').model, daytx: window.__tmEval('DAYTX_VER') })); await B.b.close(); return v; })();
  R.ver = ver; console.log('ver', JSON.stringify(ver));
  const mk = (j, M) => variant(j, N => { delete N.bpExtras; if (M === 'legacy') { delete N.bpMode; delete N.bpModeVer; } else { N.bpMode = M; N.bpModeVer = M === 'physics-v1' ? ver.bp4 : ver.bp2; } });   // 版3（2026-12-06 16:00）：physics-v1 の版は BP4_VER（ゲームの setMode と同じ）。版2は BP2_VER を入れていて、physics-v1 の回が始める前の検査で止まっていた
  for (const M of MODES) {
    const ST = mk(physJ, M), HS = mk(holdJ, M);
    for (const [VN, html] of [['直した版', htmlB], ['直す前の版', htmlA]]) {
      const fixed = VN === '直した版', B = await boot(html), e0 = B.errs.length; const tag = `[${M}] ${VN}`;
      // ---- G-3・G-9：監督の1週間で2日目・3日目にエラー → まとめ（N.mgr.rep）は終わった日の試合だけ ----
      // 版2（試験の直し）：ホストの1日（soloNextDay）はカレンダーで3日ぶん。1週間で押すとホストの1日は2回だけなので、「3回目」のエラーは1週間では起きない
      //   （前の版の試験は 3 回目に入れて、一度も投げずに終わった）。ホストの1日の何回目かで入れ、対照は「エラーの回で進んだカレンダーの日数」を1回で押す。
      for (const [fn, n, days] of [['HOOK:last', 2, 7], ['HOOK:last', 3, 30], ['processDay', 2, 7]]) {
        await OPEN(B, ST); const cal0 = await E(B, () => window.__g.cal()), rep0 = await E(B, () => window.__g.rep()); const c0 = await E(B, () => window.__g.cnt()); await E(B, x => window.__g.inject(x[0], x[1]), [fn, n]);
        const r = await E(B, d => window.__g.press('g3', d, true), days); const fired = await E(B, () => window.__g.injEnd()); await B.p.waitForTimeout(600); const c1 = await E(B, () => window.__g.cnt()), repE = await E(B, () => window.__g.rep()), arcE = await E(B, () => window.__g.arc()); const pDays = Math.round((await E(B, () => window.__g.cal())) - cal0);
        let ctl = { queue: [] }, repC = rep0, arcC = null; await OPEN(B, ST);
        if (pDays > 0) { ctl = await E(B, d => window.__g.press('g3', d, true), pDays); await B.p.waitForTimeout(600); repC = await E(B, () => window.__g.rep()); }
        arcC = await E(B, () => window.__g.arc());
        const same = JSON.stringify(repE) === JSON.stringify(repC), rb = c1 && c0 ? c1.n - c0.n : null;
        const sumE = (r.queue.find(q => /の試合$/.test(q.title)) || {}).text || null, sumC = (ctl.queue.find(q => /の試合$/.test(q.title)) || {}).text || null;
        C(`G-3${tag} ${fn}#${n}／${days}日`, `監督の${days === 7 ? '1週間' : '1か月'}で、ホストの1日の ${n} 回目の${fn === 'processDay' ? '1日の処理（processDay）' : '毎日の処理（最後の HOOKS）'}でエラー → まとめ（N.mgr.rep）とまとめの窓が、終わった日の分だけ（エラーの回と同じカレンダーの日数で止めた対照と同じ）`, fixed ? (fired === 1 && rb >= 1 && same && sumE === sumC) : null, { fired, pDays, rollbacks: rb, repErr: repE && { n: repE.games.length, line: repE.line }, repCtl: repC && { n: repC.games.length, line: repC.line }, same, sumSame: sumE === sumC, sumErr: sumE && sumE.slice(0, 160), said: r.said });
        if (fn === 'HOOK:last' && n === 2) C(`G-9${tag}`, '1035 の詳しい記録の一覧の保存の状態（ai1035Arc.g[].st）が、取り消しのあとも対照と同じ', fixed ? JSON.stringify(arcE) === JSON.stringify(arcC) : null, { nErr: arcE && arcE.length, nCtl: arcC && arcC.length, stErr: arcE && [...new Set(arcE.map(x => x[1]))], stCtl: arcC && [...new Set(arcC.map(x => x[1]))], firstDiff: arcE && arcC ? arcE.findIndex((x, i) => JSON.stringify(x) !== JSON.stringify(arcC[i])) : null });
      }
      // ---- G-7：取り消したときの文（1週間の3日目・1日） ----
      { await OPEN(B, ST); const cal0 = await E(B, () => window.__g.cal()); await E(B, x => window.__g.inject(x[0], x[1]), ['processDay', 2]); const r = await E(B, () => window.__g.press('g7', 7, true)); const fired = await E(B, () => window.__g.injEnd()); const cal1 = await E(B, () => window.__g.cal()); const p = Math.round(cal1 - cal0);
        C(`G-7${tag} 1週間`, '1週間の途中（ホストの1日の2回目＝カレンダーの4〜6日目）のエラーのあとの画面の文：進んだ日数（カレンダーの差）と取り消し', fixed ? fired === 1 && new RegExp('^' + p + '日すすんで、処理のエラーで止めた').test(String(r.said)) : null, { fired, calDiff: p, said: r.said });
        await OPEN(B, ST); const tp = await E(B, () => window.__g.toPend('one')); await E(B, x => window.__g.inject(x[0], x[1]), ['HOOK:last', 1]); const r1 = await E(B, () => window.__g.press('g7b', 1, false)); const f1 = await E(B, () => window.__g.injEnd());
        C(`G-7${tag} 1日`, '1日（ホストの1日を通る朝）のエラーのあとの画面の文：「朝になった」でなく取り消しの文（日付は進めていない）', fixed ? f1 === 1 && /^処理のエラーで止めた.*日付は進めていない/.test(String(r1.said)) : null, { toPend: tp, fired: f1, said: r1.said });
      }
      // ---- G-4：開幕を待つ日 ----
      { await OPEN(B, HS, true); const st0 = await E(B, () => window.__g.st());
        if (!st0.hold) C(`G-4${tag}`, '開幕を待つ日のセーブなのに hold が無い（試験できない）', false, st0);
        else {
          // 対照：エラーなしで押す
          await OPEN(B, HS, true); const ctl = await E(B, () => window.__g.press('g4', 1, false)); const sC = await E(B, () => window.__g.snap()), stC = await E(B, () => window.__g.st());
          C(`G-4${tag} 対照`, '開幕を待つ日に「次の日へ」（エラーなし）', null, { st0, after: stC, picks: ctl.picks, said: ctl.said });
          for (const [fn, n, what] of [['processDay', 1, '開幕の日の朝の処理（advance の中の1日の処理 [npb] day）'], ['deliverMorning', 1, '開幕の日の朝のおしらせ（deliverMorning [npb] morning）'], ['playRoundR', 1, '監督の1試合（[mgr] one）']]) {
            await OPEN(B, HS, true); const s0 = await E(B, () => window.__g.snap()), c0 = await E(B, () => window.__g.cnt());
            await E(B, x => window.__g.inject(x[0], x[1]), [fn, n]); const r = await E(B, () => window.__g.press('g4', 1, false)); const fired = await E(B, () => window.__g.injEnd());
            const s1 = await E(B, () => window.__g.snap()), st1 = await E(B, () => window.__g.st()), c1 = await E(B, () => window.__g.cnt()), d = cmp(s0, s1);
            if (!fired) { C(`G-4${tag} ${fn}`, `${what}：この操作の中で呼ばれなかった（注入が届かない）`, null, { st1, picks: r.picks }); continue; }
            let resume = null; if (fixed && !d.length) { const r2 = await E(B, () => window.__g.press('g4', 1, false)); const s2 = await E(B, () => window.__g.snap()); resume = cmp(s2, sC); }
            const pass = d.length === 0 && r.picksAfter === 0 && resume && resume.length === 0;
            C(`G-4${tag} ${fn}`, `${what}でエラー → 押す前の状態と一致（hold・openFix を含む）・取り消しのあと開幕監査・試合前の確認の窓が出ない・エラーを外して押すと対照と同じ`, fixed ? pass : null, { st1, picks: r.picks, picksAfter: r.picksAfter, diffItems: d, diffKeys: d.length ? dk(s0, s1) : [], resumeDiff: resume, cnt: { before: c0, after: c1 }, said: r.said, q: r.queue.slice(0, 2) });
          }
        }
      }
      // ---- G-5（ブラウザ）：記事の候補がたまった節の途中のエラー ----
      { await OPEN(B, ST); const ctl = await E(B, () => window.__g.day('g5')); const sC = await E(B, () => window.__g.snap());
        let fired = 0, tries = 0, s0 = null, s1 = null, rb = null;
        for (tries = 0; tries < 6 && !fired; tries++) { await OPEN(B, ST); for (let k = 0; k < tries; k++) await E(B, s => window.__g.day(s), 'g5pre' + k);
          s0 = await E(B, () => window.__g.snap()); const c0 = await E(B, () => window.__g.cnt()); await E(B, () => window.__g.injK68()); await E(B, () => window.__g.day('g5')); fired = await E(B, () => window.__g.injEnd()); s1 = await E(B, () => window.__g.snap()); const c1 = await E(B, () => window.__g.cnt()); rb = c1 && c0 ? c1.n - c0.n : null; }
        if (!fired) C(`G-5b${tag}`, '6日のうちに記事の候補がたまったあとの試合が無かった（注入が届かない）', null, {});
        else { const d = cmp(s0, s1); let resume = null; if (fixed && tries === 1 && !d.length) { await E(B, () => window.__g.day('g5')); const s2 = await E(B, () => window.__g.snap()); resume = cmp(s2, sC); }
          C(`G-5b${tag}`, '記事の候補（K68_BUF）がたまった節の途中でエラー（1日の処理 [npb] day）→ K68_BUF を含めて始める前と一致・やりなおすと対照と同じ（1日目で起きたとき）', fixed ? rb >= 1 && d.length === 0 && (tries > 1 || (resume && resume.length === 0)) : null, { tries, rollbacks: rb, k68Before: String(s0.k68).slice(0, 100), k68After: String(s1.k68).slice(0, 100), diffItems: d, resumeDiff: resume }); }
      }
      // ---- G-6（ブラウザ）：kmPlayOne の中の evDispatch ----
      // 版2（試験の直し）：evDispatch は見出し（【…】）のある知らせがある日だけ規則を見る。1回だけでは届かなかったので、届くまで（40回まで）「次の試合へ」をくりかえす
      { await OPEN(B, ST); let tp = null, s0 = null, c0 = null, me = null, r = null, fired = 0, tries = 0;
        for (tries = 0; tries < 40 && !fired; tries++) { tp = await E(B, () => window.__g.toPend('two')); if (!tp) break;
          s0 = await E(B, () => window.__g.snap()); c0 = await E(B, () => window.__g.cnt()); me = (await E(B, () => window.__g.st())).me; await E(B, () => window.__g.injEvd());
          r = await E(B, () => { const G = window.__game, sc = window.__g.mkSc(); let ok = null; try { ok = window.__tmEval('kmPlayOne')(sc, G, G.state.npb); } catch (e) { ok = 'throw ' + e.message; } return { ok, said: sc.said }; });
          fired = await E(B, () => window.__g.injEnd()); }
        if (!tp && !fired) C(`G-6b${tag}`, '2節以上残っている朝が見つからない（試験できない）', null, { tries });
        else { const s1 = await E(B, () => window.__g.snap()), c1 = await E(B, () => window.__g.cnt()), d = cmp(s0, s1);
          if (!fired) C(`G-6b${tag}`, 'kmPlayOne の中で evDispatch が見出しのある知らせを配らなかった（40回まで。注入が届かない）', null, { me, r, tries });
          else C(`G-6b${tag}`, 'kmPlayOne の中の evDispatch が投げる（前はのみこまれていた）→ 取り消し・始める前と一致', fixed ? d.length === 0 && c1.n - c0.n >= 1 && c1.evd - c0.evd >= 1 : null, { me, r, tries, cnt: { before: c0, after: c1 }, diffItems: d }); }
      }
      // ---- G-8：閉じ忘れの取り消しのあとに、1週間でエラー ----
      { await OPEN(B, ST); const s0 = await E(B, () => window.__g.snap()), c0 = await E(B, () => window.__g.cnt());
        await E(B, () => { window.__tmEval('BP4TXF').cur = { where: '試験の閉じ忘れ', fail: null, daytx: true, end() { } }; });
        await E(B, x => window.__g.inject(x[0], x[1]), ['HOOK:last', 1]); const r = await E(B, () => window.__g.press('g8', 7, true)); const fired = await E(B, () => window.__g.injEnd());
        const s1 = await E(B, () => window.__g.snap()), c1 = await E(B, () => window.__g.cnt()), d = cmp(s0, s1), curLeft = await E(B, () => !!window.__tmEval('BP4TXF').cur);
        if (curLeft) await E(B, () => { window.__tmEval('BP4TXF').cur = null; });
        C(`G-8${tag}`, '閉じ忘れの取り消し（BP4TXF.cur）が残ったまま1週間 → 1日目のエラーで取り消しが働く（始める前と一致）・stale の記録', fixed ? fired === 1 && d.length === 0 && c1.stale - c0.stale === 1 && !curLeft : null, { fired, diffItems: d, cnt: { before: c0, after: c1 }, curLeft, said: r.said });
      }
      const errs = B.errs.slice(e0).filter(x => !/S3 試験のエラー|\[(npb\] day|npb\] ev dispatch|npb\] morning|km\] daily|cpu\] front|cpu\] foreign|farm\] sim|host\] hook|solo\] auto|mgr\] one|live\] round|live\] sim|daytx\])/.test(x));
      C(`G-0${tag} ページのエラー`, '試験で起こしたエラー以外のページのエラー', null, { n: errs.length, first: errs.slice(0, 4) });
      await B.b.close();
    }
  }
  const f = R.checks.filter(x => x.st === 'FAIL').length, p = R.checks.filter(x => x.st === 'PASS').length; console.log(`SUMMARY pass ${p} fail ${f} info ${R.checks.length - p - f}`); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
