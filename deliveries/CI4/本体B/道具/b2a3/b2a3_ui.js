// CI4 本体B-2a-3 T11 の道具（計画 deliveries/CI4/本体B/CI4_BODY_B2a3_PLAN.md §2 T11・§1.3・§1.4）。B-2a-2 の b2a2_ui.js を写して、次を足した（ほかは同じ）：
//  ・menu：縦 412・390・360・320 の4つの幅で回す。設定の窓を一番下までスクロールしたところで、キャンバスに描いた文字（fillText）を 0.8 秒記録し、足した行の説明（sc.pick の項目の sub）を
//    描いた行の並び（続けて描いた行をつなぐと説明と同じになる所）を探す。どの行も2文字以上なら合格（確かめ T11a-orphan[幅]。strict を選ぶ前とあと）。説明が省略（…）されていたら不合格。
//  ・panel：分析の欄で、計画 §1.3 の (a)「1035 が動かない設定…では 0」・(b)「同じ試合がもう一度始まったときの数」・(c)「3ボールになった打席の四球（申告敬遠を除く全部の球）」の文が欄の中にあり、
//    その文の要素を画面のまん中にして写真を撮る（t11d_word_<幅>_<a|b|c>。確かめ T11d-wording）。
// CI4 本体B-2a-2 T11 の道具（計画 deliveries/CI4/本体B/CI4_BODY_B2a2_PLAN.md §2 T11・§1.2 の軽の指摘4）。B-2a の b2a_ui.js を写して3つを足した（ほかは同じ）：
//  ・menu：「プレーの設定」の窓をマウスのホイールで一番下までスクロールした写真（t11a_opt_bottom_<幅>・strict を選んだあとの t11a_opt_after_bottom_<幅>）。窓の領域（PT.regions）の
//    スクロールの値 PT.scroll が最大（reg.max）に届いたことを確かめる（確かめ T11a-bottom[幅]）。B-2a の写真は窓の上の部分だけで、足した行（「もどる」の前）が写っていなかった。
//  ・hash：3日のあとの CI4G_API.read（strict）で、次の球の計画の終わりの球・分岐の候補が中央 0（数えた数が 0 より大きい）を確かめる（T11b-plan）。
//  ・panel：分析の欄を、欄の上から下まで画面の高さの 0.6 ずつスクロールして、画面の写真を何枚も撮る（t11d_full_<幅>_<番号>）。最後の写真で欄の下の端が画面の中に入ったことを確かめる（T11d-full）。
//    B-2a の写真は欄の要素の写真で、画面より長い部分が黒く写っていた。
// CI4 本体B-2a T11（ブラウザ）の道具の下書き（計画 deliveries/CI4/本体B/CI4_BODY_B2a_PLAN.md §4 の T11・§6）。ゲームのコードは変えない。書いた時刻はファイルの保存の時刻を見ること。
// node b2a_ui.js <B-2a の html> <B-2a の headlessDir> <状態.json（ブラウザの形）> <outDir> <out.json> [--parts menu,hash,live,panel] [--days 3] [--livems 600000]
//  menu（T11(a)）：「プレーの設定」（gOptMenu）を開く。「もどる」の前に「CI4（捕手の新しい評価）のモード」があり、選ぶとモードの窓（legacy・shadow・strict）が出て、
//        strict を選ぶとモードが strict になり、設定の画面がもう一度出て項目の右に strict と出る。縦 390・320 で写真。sc.pick を包んで題名・項目を記録する（A-2 の ci4_a2ui.js と同じ）。
//  hash（T11(b)）：strict の状態（入力の状態の写しに npb.ci4Mode='strict'）で3日。state_hash.js と同じやり方（ページより前に種を入れなおせる Math.random、1日ごとに 'day'+d の種、
//        G.soloNextDay、成績・順位・選手の能力のハッシュ）を、描く（250ms 待つ）・描かないの2回。ヘッドレスでも同じ式（headless-env.js の makeRng はブラウザの試験と同じ xorshift・FNV の種）で
//        同じ状態を読み、1日ごとに同じ種を入れて G.soloNextDay を呼び、同じハッシュ・同じ乱数の数になるかを見る。3日のあとの CI4G_API.read（strict）の自動の中央の数も見る。
//        参考（INFO）：土台の版（--base-html・--base-hd を渡したとき）の legacy でも同じ比べ方をして、ブラウザとヘッドレスの一致が前からのものかを書く。
//  live（T11(c)）：strict の状態で、監督の試合を生中継（kmLiveRound → 試合前の作戦ボード「試合開始」）。自分の守りの打席ごとに A（配球サインの区画 4 のボタンを本物の座標でクリック）と
//        C（サインなし。前の打席の 4 が残っていれば同じボタンをもう一度押して消す）をまわし、守りは lvStep(V,'pitch')（1球ずつ）、攻めは lvStep(V,'pa') で進める。
//        leadCommit を外から包んで（読むだけ）自分の守りの1球ごとの要求・合意・実投球の区画を数え、CI4G_API.read（strict）の手動・自動の数と並べる。
//  panel（T11(d)）：AI戦略 → 配球分析 → AI の記録 → 欄「CI4：中央の要求の禁止（strict）の集計（読むだけ）」（details[data-ci4="vgd"]）を開き、表があることと、表の自動の判断の数が
//        CI4G_API.read の値と同じことを見る。縦 390・320 で写真（欄だけ）。live のあとのページで見る（集計に球がある）。
// 合格の数（試験の前に決めた。計画 §6）：live の自動の球 20 球以上・中央のサインの球 5 球以上。足りなければ UNVERIFIED。
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { chromium } = (() => { for (const t of ['playwright', process.env.DOTNPB_PLAYWRIGHT, '/opt/node-tools/node_modules/playwright'].filter(Boolean)) { try { return require(t); } catch (e) { } } console.error('playwright が見つからない'); process.exit(2); })();
const a = process.argv.slice(2), [html, hd, saveF, outDir, outF] = a, opt = (k, d) => { const i = a.indexOf('--' + k); return i > 4 ? a[i + 1] : d; };
const PARTS = opt('parts', 'menu,hash,live,panel').split(','), DAYS = Number(opt('days', 3)), LIVEMS = Number(opt('livems', 600000)), BASEHTML = opt('base-html', null), BASEHD = opt('base-hd', null);
fs.mkdirSync(outDir, { recursive: true });
const R = { html: path.basename(html), hd: path.basename(path.resolve(hd)), shots: [], checks: [], data: {} };
const put = () => fs.writeFileSync(outF, JSON.stringify(R, null, 1));
const C = (id, d, ok, v) => { const st = ok === null ? 'INFO' : ok === 'UNV' ? 'UNVERIFIED' : ok ? 'PASS' : 'FAIL'; R.checks.push({ id, d, st, v }); console.log(st, id, JSON.stringify(v).slice(0, 900)); put(); };
const base = (o => o.state || o)(JSON.parse(fs.readFileSync(saveF, 'utf8')));
const withMode = m => { const o = JSON.parse(JSON.stringify(base)); if (m === 'legacy') delete o.npb.ci4Mode; else o.npb.ci4Mode = m; return JSON.stringify(o); };
const ITEM = 'CI4（捕手の新しい評価）のモード', OPT = 'プレーの設定';
const WORDS = [['a', '1035 が動かない設定（投打対戦なし・捕手の対抗策が旧）では 0'], ['b', '同じ試合がもう一度始まったときの数'], ['c', '3ボールになった打席の四球（申告敬遠を除く全部の球）']];
const fnv = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h || 1; };
const W = (p, ms) => p.waitForTimeout(ms);
// ---- ページを開く（A-2 の ci4_a2ui.js の open と同じ：ホストの start で状態を読む）
async function open(b, vp, stJ) {
  const p = await (await b.newContext({ viewport: vp, deviceScaleFactor: 2 })).newPage(); const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + (e.stack || e.message).slice(0, 300)));
  await p.addInitScript(() => { window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { }; });
  await p.goto('file://' + path.resolve(html), { waitUntil: 'load', timeout: 180000 }); await W(p, 1500);
  await p.evaluate(async j => { const pr = window.__solo.start(JSON.parse(j), false); pr.catch(e => console.error('[test] start', e)); const G0 = window.__game, t0 = performance.now(); while (!(G0.stack && G0.stack.length) && performance.now() - t0 < 30000) await new Promise(r => setTimeout(r, 50)); if (!(G0.stack && G0.stack.length)) throw new Error('[test] start：30秒で画面が積まれない'); }, stJ);
  await W(p, 2500); await clearModals(p); return { p, errs };
}
const modal = p => p.evaluate(() => { const sc = window.__game.ui(), m = sc && sc.modal; return m ? { kind: m.kind, title: m.title || '', items: (m.items || []).map(x => x && (x.label || x.t || String(x))).slice(0, 16) } : null; });
async function clearModals(p) { for (let i = 0; i < 16; i++) { const m = await modal(p); if (!m) { await W(p, 600); if (!(await modal(p))) break; continue; } await p.evaluate(() => { const sc = window.__game.ui(), m = sc.modal; sc.modal = null; try { m.res(0); } catch (e) { } }); await W(p, 500); } }
const waitModal = async (p, title, n) => { for (let i = 0; i < (n || 25); i++) { const m = await modal(p); if (m && m.title === title) return m; await W(p, 400); } return null; };
const answer = (p, k) => p.evaluate(k => { const sc = window.__game.ui(), m = sc.modal; if (!m) return false; sc.modal = null; try { m.res(k); } catch (e) { } return true; }, k);
const openOpt = p => p.evaluate(() => { const ev = window.__tmEval, G = window.__game, sc = G.ui(); window.__b2pick = []; const prev = sc.pick;
  sc.pick = function (title, items, o) { window.__b2pick.push({ title, items: (items || []).map(x => [x.label, x.right == null ? null : String(x.right), x.sub == null ? null : String(x.sub)]), note: o && o.note }); return prev.apply(this, arguments); };
  window.__b2opt = ev('gOptMenu')(sc, ev('CUR_N')); window.__b2opt.then(() => { sc.pick = prev; window.__b2optDone = 1; }, e => { sc.pick = prev; window.__b2optErr = String(e && e.message || e); }); return true; });
const picks = p => p.evaluate(() => JSON.parse(JSON.stringify(window.__b2pick || [])));
const modeOf = p => p.evaluate(() => { const N = window.__game.state.npb; return N.ci4Mode === undefined ? '(無し)' : N.ci4Mode; });
// 設定の窓（キャンバスの窓）を、窓の上でマウスのホイールを回して一番下までスクロールし、写真を撮る（ゲームの ptWheel が PT.scroll[領域] を reg.max まで動かす）
const regOf = p => p.evaluate(() => { const PT = window.__tmEval('PT'), x = PT.W / 2, y = PT.H * 0.55, r = PT.regions.slice().reverse().find(r => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h); return r ? { key: r.key, max: r.max, scroll: Number(PT.scroll[r.key]) || 0 } : null; });
async function toBottom(p, w, name) {
  const h = HOF(w); await p.mouse.move(w / 2, h * 0.55); let r = await regOf(p);
  for (let i = 0; i < 12 && r && r.scroll < r.max - 0.5; i++) { await p.mouse.wheel(0, 1200); await W(p, 250); r = await regOf(p); }
  await W(p, 400); r = await regOf(p); const file = await shot(p, name);
  return { reg: r, atMax: !!(r && r.scroll >= r.max - 0.5), file };
}
const HOF = w => w === 320 ? 568 : w === 412 ? 915 : 844;
// キャンバスに描いた文字を ms のあいだ記録し、説明 sub を作る続けて描いた行の並びを探す（同じ並びが毎フレーム出るので、最初に見つかった所）
async function orphanOf(p, sub, ms) {
  if (!sub) return { ok: false, why: '足した行の説明（sub）を読めない' };
  const L = await p.evaluate(async ms => { const P = CanvasRenderingContext2D.prototype, f0 = P.fillText, rec = [];
    P.fillText = function (t) { try { rec.push(String(t)); } catch (e) { } return f0.apply(this, arguments); };
    await new Promise(r => setTimeout(r, ms)); P.fillText = f0; return rec.slice(0, 20000); }, ms || 800);
  const norm = x => String(x).replace(/\s+/g, '');
  const S = norm(sub);
  for (let i = 0; i < L.length; i++) {
    const t0 = norm(L[i]); if (!t0 || !S.startsWith(t0)) continue;
    let acc = '', run = [];
    for (let j = i; j < L.length && j < i + 12; j++) { const t = norm(L[j]); if (!t) continue; if (!S.startsWith(acc + t)) break; acc += t; run.push(L[j]); if (acc === S) return { ok: run.every(x => norm(x).length >= 2), lines: run, n: run.length, recorded: L.length }; }
    if (run.length && /…$/.test(norm(L[i + run.length] || ''))) return { ok: false, why: '説明が省略（…）された', lines: run.concat([L[i + run.length]]), recorded: L.length };
  }
  const tr = L.filter(x => /…$/.test(x) && S.startsWith(norm(x).replace(/…$/, '').slice(0, 4))).slice(0, 3);
  return { ok: false, why: tr.length ? '説明が省略（…）された' : '説明の行の並びを描いた文字の中に見つけられない', trunc: tr, recorded: L.length };
}
const shot = async (p, name, el) => { const f = path.join(outDir, name + '.png'); if (el) { const h = await p.$(el); if (h) await h.screenshot({ path: f }); else return null; } else await p.screenshot({ path: f }); R.shots.push(path.basename(f)); return path.basename(f); };

// ================= menu：T11(a) =================
async function partMenu() {
  const out = {};
  for (const w of [412, 390, 360, 320]) {
    const b = await chromium.launch(); const { p, errs } = await open(b, { width: w, height: HOF(w) }, withMode('legacy'));
    const m0 = await modeOf(p); await openOpt(p); const s1 = await waitModal(p, OPT); await W(p, 400); const f1 = await shot(p, `t11a_opt_${w}`);
    const b1 = await toBottom(p, w, `t11a_opt_bottom_${w}`);
    const pk1 = await picks(p), o1 = pk1.filter(x => x.title === OPT).pop() || { items: [] }, L1 = o1.items.map(x => x[0]);
    const SUB = (o1.items.find(x => x[0] === ITEM) || [])[2] || null, or1 = await orphanOf(p, SUB, 800); let or3 = null;
    const at = L1.indexOf(ITEM), last = L1[L1.length - 1] || '';
    let s2 = null, f2 = null, s3 = null, f3 = null, m1 = null, o3 = null, done = null;
    if (at >= 0) {
      await answer(p, at); s2 = await waitModal(p, ITEM); await W(p, 400); f2 = await shot(p, `t11a_mode_${w}`);
      const pk2 = await picks(p), mp = pk2.filter(x => x.title === ITEM).pop() || { items: [] }; const k = mp.items.findIndex(x => x[0] === 'strict');
      out['modeItems_' + w] = mp.items;
      if (k >= 0) { await answer(p, k); s3 = await waitModal(p, OPT); await W(p, 400); f3 = await shot(p, `t11a_opt_after_${w}`); out['bottomAfter_' + w] = await toBottom(p, w, `t11a_opt_after_bottom_${w}`); or3 = await orphanOf(p, SUB, 800); m1 = await modeOf(p); const pk3 = await picks(p); o3 = pk3.filter(x => x.title === OPT).pop() || null; }
      if (o3) { await answer(p, o3.items.length - 1); for (let i = 0; i < 20 && !(await p.evaluate(() => window.__b2optDone || window.__b2optErr)); i++) await W(p, 300); done = await p.evaluate(() => ({ done: !!window.__b2optDone, err: window.__b2optErr || null })); }
    }
    const it3 = o3 ? o3.items.find(x => x[0] === ITEM) : null;
    out[w] = { m0, items: o1.items, at, last, mode: m1, item3: it3, done, errs: errs.slice(0, 3), files: [f1, f2, f3] };
    const b3 = out['bottomAfter_' + w] || null; out['bottom_' + w] = b1;
    C(`T11a-bottom[${w}]`, `「${OPT}」の窓を一番下までスクロールした写真（strict を選ぶ前とあと。窓のスクロールが最大に届いた）（縦 ${w}）`, !!(b1 && b1.atMax && b1.file && b3 && b3.atMax && b3.file), { before: b1, after: b3 });
    out['orphan_' + w] = { sub: SUB, before: or1, after: or3 };
    C(`T11a-orphan[${w}]`, `「${OPT}」の窓の足した行の説明に1文字だけの行が無い（省略も無い。strict を選ぶ前とあと。縦 ${w}）`, !!(or1 && or1.ok && or3 && or3.ok), { sub: SUB, before: or1, after: or3 });
    C(`T11a-item[${w}]`, `「${OPT}」の項目の「もどる」の前に「${ITEM}」がある（縦 ${w}、写真）`, !!s1 && at >= 0 && at === L1.length - 2 && /もどる/.test(last), { at, n: L1.length, last, items: o1.items, file: f1 });
    C(`T11a-strict[${w}]`, `項目を選ぶとモードの窓（legacy・shadow・strict）が出て、strict を選ぶと ci4Mode が strict になり、「${OPT}」がもう一度出て項目の右が strict、「もどる」で閉じる（誤り 0）`,
      !!s2 && JSON.stringify((out['modeItems_' + w] || []).map(x => x[0])) === JSON.stringify(['legacy', 'shadow', 'strict']) && m0 === '(無し)' && m1 === 'strict' && !!s3 && !!it3 && it3[1] === 'strict' && !!(done && done.done) && !errs.length,
      { m0, m1, modeItems: out['modeItems_' + w], item3: it3, done, errs: errs.slice(0, 3), files: [f2, f3] });
    await b.close();
  }
  R.data.menu = out;
}

// ================= hash：T11(b) =================
async function bootHash(file) {
  const b = await chromium.launch({ args: ['--js-flags=--max-old-space-size=6144'] }); const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(); const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + (e.stack || e.message).slice(0, 600))); p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 400)); });
  await p.addInitScript(() => { let x = 1; window.__rcnt = 0; window.__reseed = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } x = h || 1; }; window.__reseed('boot61');
    Math.random = () => { window.__rcnt++; x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { }; });
  await p.goto('file://' + path.resolve(file), { waitUntil: 'load', timeout: 180000 }); await W(p, 1200); return { b, p, errs };
}
const HASHSRC = 'const N = G.state.npb, S = N.S; return JSON.stringify([S.st, S.bs, S.ps, S.done, Object.values(N.L.players).map(p => [p.n, p.con, p.pow, p.ctl, p.team, p.inj, p.tr])]);';
async function browserHash(file, stJ, days, draw) {
  const B = await bootHash(file);
  await B.p.evaluate(j => { window.__reseed('load'); const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, stJ); await W(B.p, 800);
  const out = [], sim = [], ui = [];
  for (let d = 0; d < days; d++) {
    sim.push(await B.p.evaluate(d => { const G = window.__game, N = G.state.npb; if (N && N.mgr && N.mgr.hold) N.mgr.hold = 0; window.__reseed('day' + d); const c0 = window.__rcnt; G.soloNextDay(); G.morningNotes = []; return window.__rcnt - c0; }, d));
    if (draw) { const c0 = await B.p.evaluate(() => window.__rcnt); await W(B.p, 250); ui.push(await B.p.evaluate(c0 => window.__rcnt - c0, c0)); }
    out.push(await B.p.evaluate(src => new Function('G', src)(window.__game), HASHSRC));
  }
  const g = await B.p.evaluate(() => { try { const A = window.__tmEval('typeof CI4G_API === "undefined" ? null : CI4G_API'); return A ? JSON.parse(JSON.stringify(A.read({ mode: 'strict' }))) : null; } catch (e) { return { err: String(e) }; } });
  const mode = await B.p.evaluate(() => { const N = window.__game.state.npb; return N.ci4Mode === undefined ? '(無し)' : N.ci4Mode; });
  await B.b.close();
  return { hash: crypto.createHash('sha256').update(out.join('|')).digest('hex').slice(0, 16), sim, ui, guard: g, mode, errors: B.errs.slice(0, 5) };
}
async function headlessHash(hdir, stJ, days) {
  const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js'); const H = new DotHeadless({ seed: 61, quiet: true }); const G = H.G;
  let cnt = 0; H._act(); H.w.__rng.tr = () => { cnt++; };
  H.w.__rng.setState(fnv('load')); G.state = JSON.parse(stJ); G.stack = []; G.morningNotes = []; H.API.openNPB(G);
  const out = [], sim = [];
  for (let d = 0; d < days; d++) { const N = G.state.npb; if (N && N.mgr && N.mgr.hold) N.mgr.hold = 0; H._act(); H.w.__rng.setState(fnv('day' + d)); const c0 = cnt; G.soloNextDay(); G.morningNotes = []; sim.push(cnt - c0); out.push(new Function('G', HASHSRC)(G)); }
  H.w.__rng.tr = null;
  let g = null; try { g = H.ev('typeof CI4G_API === "undefined" ? null : CI4G_API.read({ mode: "strict" })'); g = g && JSON.parse(JSON.stringify(g)); } catch (e) { g = { err: String(e) }; }
  return { hash: crypto.createHash('sha256').update(out.join('|')).digest('hex').slice(0, 16), sim, guard: g, errors: (H.errors || []).slice(0, 5) };
}
async function partHash() {
  const stJ = withMode('strict'); const d1 = await browserHash(html, stJ, DAYS, 1), d0 = await browserHash(html, stJ, DAYS, 0), hl = await headlessHash(hd, stJ, DAYS);
  R.data.hash = { d1, d0, hl };
  C('T11b-draw', `strict で ${DAYS} 日、描く・描かないで状態のハッシュ・試合の乱数の数が同じ、誤り 0、モードが strict のまま`, d1.hash === d0.hash && JSON.stringify(d1.sim) === JSON.stringify(d0.sim) && !d1.errors.length && !d0.errors.length && d1.mode === 'strict' && d0.mode === 'strict',
    { hash: [d1.hash, d0.hash], sim: [d1.sim, d0.sim], ui: d1.ui, errs: [d1.errors, d0.errors], mode: [d1.mode, d0.mode] });
  C('T11b-headless', `同じ状態・同じ種の入れ方のヘッドレス（${R.hd}）と、ハッシュ・試合の乱数の数が同じ`, hl.hash === d0.hash && JSON.stringify(hl.sim) === JSON.stringify(d0.sim), { browser: [d0.hash, d0.sim], headless: [hl.hash, hl.sim], hlErr: hl.errors });
  const A = x => x && x.auto ? x.auto : null, a1 = A(d1.guard), a0 = A(d0.guard), ah = A(hl.guard);
  C('T11b-guard', `${DAYS} 日のあとの CI4G_API.read（strict）：自動の判断が 1 以上、自動の要求・合意が中央 0（描く・描かない・ヘッドレス）`, [a1, a0, ah].every(x => x && x.n > 0 && x.reqCenter === 0 && x.agrCenter === 0),
    { d1: a1 && { n: a1.n, req: a1.reqCenter, agr: a1.agrCenter, act: a1.actCenter }, d0: a0 && { n: a0.n, req: a0.reqCenter, agr: a0.agrCenter }, hl: ah && { n: ah.n, req: ah.reqCenter, agr: ah.agrCenter } });
  const pl = x => x && { n: x.planN, end: x.planEndCenter, rteN: x.planRouteN, rte: x.planRouteCenter };
  C('T11b-plan', `${DAYS} 日のあとの CI4G_API.read（strict）：次の球の計画の終わりの球・分岐の候補が中央 0（数えた数が 0 より大きい）（描く・描かない・ヘッドレス）`,
    [a1, a0, ah].every(x => x && x.planN > 0 && x.planEndCenter === 0 && x.planRouteN > 0 && x.planRouteCenter === 0), { d1: pl(a1), d0: pl(a0), hl: pl(ah) });
  if (BASEHTML && BASEHD) { const lj = withMode('legacy'); const b0 = await browserHash(BASEHTML, lj, DAYS, 0), bh = await headlessHash(BASEHD, lj, DAYS); R.data.hashBase = { b0, bh };
    C('T11b-base(INFO)', '参考：土台の版の legacy でも、ブラウザとヘッドレスのハッシュ・乱数の数が同じか（同じ比べ方。前からの一致かを見る）', null, { browser: [b0.hash, b0.sim], headless: [bh.hash, bh.sim], same: b0.hash === bh.hash }); }
}

// ================= live：T11(c)・panel：T11(d) =================
const HOOK = `(() => { if (window.__b2aL) return; window.__b2aL = []; const _lc = leadCommit; leadCommit = function (st, q, d, ret, policy) { const out = _lc.apply(this, arguments);
  try { const N = st && st.ctx && st.ctx.N, my = N && N.mgr && N.mgr.team; if (my && st.F && st.F.T && st.F.T.id === my) { const P = policy || {};
    window.__b2aL.push({ sign: P.sign == null ? null : P.sign, plan: P.plan || null, ibb: !!(q && q.ibb) || !!(d && d.reason === 'ibb'), po: !!P.pitchout, mb: !!P.manualBall,
      ini: d && d.initial ? d.initial.z : null, agr: d && d.agreed ? d.agreed.z : null, act: q ? q.z : null }); } } catch (e) { } return out; }; })()`;
// 区画 z の配球サインのボタンを、画面の座標でクリックする（V.tab='trk' にして格子を描かせ、V.__ztrk の格子の位置から当たり判定 PT.hits を探す）
const clickZone = async (p, z) => {
  await p.evaluate(() => { const V = window.__lv; if (V) V.tab = 'trk'; }); await W(p, 400);
  const h = await p.evaluate(z => { const PT = window.__tmEval('PT'), V = window.__lv, T = V && V.__ztrk; if (!T) return { err: '格子が描かれていない（V.__ztrk が無い）' };
    const rc = PT.el.getBoundingClientRect(), sx = rc.width / PT.W, cx = T.zx + (z % 3) * T.zw / 3 + T.zw / 6, cy = T.zy + Math.floor(z / 3) * T.zh / 3 + T.zh / 6, oy = Number(PT.oy) || 0;
    const cand = (PT.hits || []).filter(q => Math.abs(q.w - T.zw / 3) < 0.6 && Math.abs(q.h - T.zh / 3) < 0.6), inside = (q, y) => cx >= q.x && cx <= q.x + q.w && y >= q.y && y <= q.y + q.h;
    const k = cand.find(q => inside(q, cy)) || cand.find(q => inside(q, cy - oy)); if (!k) return { err: '区画の当たり判定が見つからない', n: cand.length };
    return { px: rc.left + (k.x + k.w / 2) * sx, py: rc.top + (k.y + k.h / 2) * sx, vh: innerHeight, sign0: V.cmd.sign }; }, z);
  if (h.err) return h; if (!(h.py > 0 && h.py < h.vh)) return Object.assign(h, { err: 'ボタンが画面の外' });
  await p.mouse.click(h.px, h.py); await W(p, 250); h.sign1 = await p.evaluate(() => window.__lv.cmd.sign); return h;
};
async function partLive(b) {
  const { p, errs } = await open(b, { width: 390, height: 844 }, withMode('strict'));
  await p.evaluate(src => window.__tmEval(src), HOOK);
  await p.evaluate(() => { const ev = window.__tmEval, G = window.__game, sc = G.stack.at(-1), N = G.state.npb; window.__b2aIds = new WeakMap(); window.__b2aSeq = 0; window.__lvP = ev('kmLiveRound')(sc, G, N); });
  await W(p, 2500);
  for (let k = 0; k < 10; k++) { const lv = await p.evaluate(() => !!window.__lv); const m = await modal(p); if (!m) { if (lv) break; await W(p, 1500); continue; }
    if (m.title === '試合前の作戦ボード') { const idx = Math.max(0, m.items.findIndex(t => /試合開始/.test(String(t)))); await p.evaluate(i => window.__game.stack.at(-1).endModal(i), idx); } else await p.evaluate(() => window.__game.stack.at(-1).endModal(0)); await W(p, 1500); }
  const started = await p.evaluate(() => !!window.__lv); const L = { started, pa: { A: 0, C: 0 }, clicks: [], steps: 0, modals: [], done: false, ms: 0 };
  const t0 = Date.now(); let lastId = null, phase = 0;
  while (started && Date.now() - t0 < LIVEMS) {
    const s = await p.evaluate(() => { const V = window.__lv, sc = window.__game.stack.at(-1); if (!V) return { gone: 1 }; let id = null; if (V.cur) { id = window.__b2aIds.get(V.cur); if (!id) { id = ++window.__b2aSeq; window.__b2aIds.set(V.cur, id); } }
      return { done: !!V.done, modal: sc.modal ? { kind: sc.modal.kind || '', title: String(sc.modal.title || '') } : null, side: V.cur ? V.cur.side : null, sw: !!V.sw, id, busy: !!V.busyPick, sign: V.cmd ? V.cmd.sign : null, n: window.__b2aL.length }; });
    if (s.gone || s.done) { L.done = !!s.done; break; }
    if (s.modal) { L.modals.push(s.modal.title); await p.evaluate(() => { const sc = window.__game.stack.at(-1); try { sc.endModal(0); } catch (e) { sc.modal = null; } }); await W(p, 400); continue; }
    if (s.busy) { await W(p, 300); continue; }
    if (s.side === 'pit' && !s.sw && s.id !== lastId) {
      lastId = s.id; const ph = phase++ % 2 === 0 ? 'A' : 'C'; L.pa[ph]++;
      if (ph === 'A' && s.sign !== 4) L.clicks.push(Object.assign({ want: 4 }, await clickZone(p, 4)));
      if (ph === 'C' && s.sign != null) L.clicks.push(Object.assign({ want: null }, await clickZone(p, s.sign)));
    }
    await p.evaluate(side => { const V = window.__lv; const pr = window.__tmEval('lvStep')(V, side === 'pit' ? 'pitch' : 'pa'); if (pr && pr.catch) pr.catch(() => { }); }, s.side); L.steps++;
    await W(p, s.side === 'pit' ? 350 : 500);
    const n = await p.evaluate(() => window.__b2aL.length), rows = n ? await p.evaluate(() => window.__b2aL.map(r => r.sign === 4 && !r.ibb && !r.mb ? 'S' : r.sign == null && !r.plan && !r.ibb && !r.po && !r.mb ? 'A' : 'X').join('')) : '';
    if ((rows.match(/S/g) || []).length >= 12 && (rows.match(/A/g) || []).length >= 40) break;   // 十分な数になったら止める（時間の節約）
  }
  L.ms = Date.now() - t0;
  const rows = await p.evaluate(() => JSON.parse(JSON.stringify(window.__b2aL || [])));
  const g = await p.evaluate(() => JSON.parse(JSON.stringify(window.__tmEval('CI4G_API').read({ mode: 'strict' }))));
  await p.evaluate(() => { const V = window.__lv; if (V) V.tab = 'trk'; }); await W(p, 500); const f = await shot(p, 't11c_live_390');
  const sc = rows.filter(r => r.sign === 4 && !r.ibb && !r.mb), au = rows.filter(r => r.sign == null && !r.plan && !r.ibb && !r.po && !r.mb), okClicks = L.clicks.filter(c => !c.err && c.sign1 === c.want).length;
  R.data.live = Object.assign(L, { rows: rows.length, signN: sc.length, autoN: au.length, okClicks, badClicks: L.clicks.filter(c => c.err || c.sign1 !== c.want).slice(0, 5), guardManual: g.manual, guardAuto: g.auto && { n: g.auto.n, req: g.auto.reqCenter, agr: g.auto.agrCenter, act: g.auto.actCenter }, errs: errs.slice(0, 5), file: f });
  const enough = sc.length >= 5 && au.length >= 20;
  C('T11c-auto', '生中継（1球ごと）で、自分の守りのおまかせの球（サイン・作戦・敬遠・ウエスト・手で決めた1球なし）の要求・合意に中央が無い（20 球以上）', !started ? 'UNV' : au.length < 20 ? 'UNV' : au.every(r => r.ini !== 4 && r.agr !== 4),
    { autoN: au.length, center: au.filter(r => r.ini === 4 || r.agr === 4).length, steps: L.steps, ms: L.ms, done: L.done });
  C('T11c-sign', '配球サインの区画 4 のボタンを画面でクリックすると V.cmd.sign が 4 になり、その球は要求・合意とも中央（5 球以上）。クリックはすべて効いた', !started ? 'UNV' : sc.length < 5 ? 'UNV' : sc.every(r => r.ini === 4 && r.agr === 4) && okClicks === L.clicks.length && L.clicks.length > 0,
    { signN: sc.length, notCenter: sc.filter(r => r.ini !== 4 || r.agr !== 4).length, clicks: L.clicks.length, okClicks, bad: R.data.live.badClicks });
  C('T11c-manual', '中央のサインの球は手動（manual.signN）に数え、自動の数に入らない：manual.signN と manual.signAgrCenter が、自分の守りのサインの球の数と同じ。集計の自動の要求・合意の中央 0', !started || !enough ? 'UNV' : g.manual && g.manual.signN === sc.length && g.manual.signAgrCenter === sc.filter(r => r.agr === 4).length && g.auto.reqCenter === 0 && g.auto.agrCenter === 0,
    { signN: sc.length, manual: g.manual && { signN: g.manual.signN, signAgrCenter: g.manual.signAgrCenter }, auto: R.data.live.guardAuto });
  if (PARTS.includes('panel')) await partPanel(p, g);
  return p;
}
// 分析の欄の全部を写す：欄をふくむスクロールの入れ物を探し、欄の上の端から画面の高さの 0.6 ずつスクロールして画面の写真を撮る。最後に欄の下の端が入れ物の見える所に入ったかを見る
async function fullShots(p, w) {
  const top = await p.evaluate(() => { const d = document.querySelector('#npb-ai-strategy details[data-ci4="vgd"]'); if (!d) return null; let s = d.parentElement;
    while (s && !(/(auto|scroll)/.test(getComputedStyle(s).overflowY) && s.scrollHeight > s.clientHeight + 1)) s = s.parentElement;
    const S = window.__b2sc = s || document.scrollingElement, rs = s ? S.getBoundingClientRect() : { top: 0 }, rd = d.getBoundingClientRect();
    return { top: S.scrollTop + rd.top - rs.top, h: rd.height, ch: S.clientHeight, doc: !s }; });
  if (!top) return { ok: false, why: '欄が無い' };
  const files = []; let y = top.top, cov = null, last = -1;
  for (let i = 0; i < 16; i++) {
    const st = await p.evaluate(y => { const S = window.__b2sc, d = document.querySelector('#npb-ai-strategy details[data-ci4="vgd"]'); S.scrollTop = y; const rs = S === document.scrollingElement ? { top: 0, bottom: innerHeight } : S.getBoundingClientRect(), rd = d.getBoundingClientRect();
      return { at: S.scrollTop, covered: rd.bottom <= Math.min(rs.bottom, innerHeight) + 1 }; }, y);
    await W(p, 250); files.push(await shot(p, `t11d_full_${w}_${String(i + 1).padStart(2, '0')}`)); cov = st;
    if (st.covered || st.at === last) break; last = st.at; y = st.at + Math.floor(top.ch * 0.6);
  }
  return { ok: !!(cov && cov.covered), files, top, last: cov };
}
async function partPanel(p, g) {
  const out = {};
  for (const w of [390, 320]) {
    await p.setViewportSize({ width: w, height: 844 });
    await p.evaluate(() => { const sc = window.__game.stack.at(-1); if (sc.modal) { try { sc.endModal(-1); } catch (e) { sc.modal = null; } } });
    await p.evaluate(async () => { const d0 = document.querySelector('#npb-ai-strategy'); if (d0) d0.remove(); const ev = window.__tmEval, G = window.__game, sc = G.stack[G.stack.length - 1]; ev('finalCenter')(sc, ev('CUR_N')); await new Promise(r => setTimeout(r, 600)); });
    const card = await p.evaluate(() => { const d = document.querySelector('#npb-ai-strategy'); if (!d) return false; const bb = [...d.querySelectorAll('.aicards button')].find(x => (x.querySelector('strong') || {}).textContent === '配球分析'); if (bb) bb.click(); return !!bb; }); await W(p, 400);
    const src = await p.evaluate(async () => { const bs = [...document.querySelectorAll('#npb-ai-strategy main>.zpl-src button')]; const bb = bs.find(x => x.dataset.v === 'ai'); if (bb) bb.click(); await new Promise(r => setTimeout(r, 300)); return !!bb; });
    const sec = await p.evaluate(async () => { const d = document.querySelector('#npb-ai-strategy details[data-ci4="vgd"]'); if (!d) return { found: false }; if (!d.open) d.querySelector('summary').click(); await new Promise(r => setTimeout(r, 500)); d.scrollIntoView({ block: 'start' });
      const tb = [...d.querySelectorAll('table')].map(t => [...t.querySelectorAll('tr')].map(tr => [...tr.children].map(c => c.textContent.trim()))); return { found: true, open: d.open, tables: tb.length, rows: tb.map(t => t.length), first: tb[0] ? tb[0].slice(0, 4) : null }; });
    await W(p, 300); const f = await shot(p, `t11d_panel_${w}`, '#npb-ai-strategy details[data-ci4="vgd"]');
    const words = {};
    for (const [k, key] of WORDS) {
      const r = await p.evaluate(key => { const d = document.querySelector('#npb-ai-strategy details[data-ci4="vgd"]'); if (!d) return { found: false };
        const els = [...d.querySelectorAll('tr,li,dd,dt,p,div,td,th,span')].filter(e => e.textContent.includes(key)); if (!els.length) return { found: false };
        const e = els.reduce((m, x) => x.textContent.length < m.textContent.length ? x : m); e.scrollIntoView({ block: 'center' }); const rb = e.getBoundingClientRect();
        return { found: true, tag: e.tagName, text: e.textContent.trim().slice(0, 300), inView: rb.top >= 0 && rb.bottom <= innerHeight && rb.height > 0 }; }, key);
      await W(p, 300); if (r.found) r.file = await shot(p, `t11d_word_${w}_${k}`); words[k] = r;
    }
    out[w] = { card, src, sec, file: f, full: await fullShots(p, w), words };
  }
  R.data.panel = out;
  const n = g && g.auto ? g.auto.n : null, cell = s => { const r = (s.first || []).find(x => x[0] === '自動の配球の判断'); return r ? Number(String(r[1]).replace(/[^0-9]/g, '')) : null; };
  C('T11d-wording', '分析の欄に、計画 §1.3 の直した文 (a)「1035 が動かない設定…では 0」・(b)「同じ試合がもう一度始まったときの数」・(c)「3ボールになった打席の四球（申告敬遠を除く全部の球）」があり、その文を画面のまん中にした写真がある（縦 390・320）',
    [390, 320].every(w => out[w].words && WORDS.every(([k]) => out[w].words[k] && out[w].words[k].found && out[w].words[k].inView && out[w].words[k].file)), { s390: out[390].words, s320: out[320].words });
  C('T11d-full', '分析の欄の上から下までを、画面の高さの 0.6 ずつスクロールした写真で全部写した（最後の写真で欄の下の端が画面の中。縦 390・320）',
    [390, 320].every(w => out[w].full && out[w].full.ok && out[w].full.files.length >= 1), { s390: out[390].full, s320: out[320].full });
  C('T11d-panel', '分析タブの欄「CI4：中央の要求の禁止（strict）の集計（読むだけ）」が開き、表が 2 つ以上あり、自動の配球の判断の数が CI4G_API.read と同じ（縦 390・320、写真）',
    [390, 320].every(w => out[w].sec.found && out[w].sec.open && out[w].sec.tables >= 2 && out[w].file && cell(out[w].sec) === n), { n, s390: out[390].sec, s320: out[320].sec, files: [out[390].file, out[320].file] });
}

(async () => {
  if (PARTS.includes('menu')) await partMenu();
  if (PARTS.includes('hash')) await partHash();
  if (PARTS.includes('live') || PARTS.includes('panel')) { const b = await chromium.launch({ args: ['--js-flags=--max-old-space-size=6144'] }); await partLive(b); await b.close(); }
  const cnt = {}; for (const c of R.checks) cnt[c.st] = (cnt[c.st] || 0) + 1; R.summary = cnt; put(); console.log('SUMMARY ' + JSON.stringify(cnt)); process.exit(0);
})().catch(e => { console.error('ERR', e && e.stack || e); R.err = String(e && e.stack || e); put(); process.exit(1); });
