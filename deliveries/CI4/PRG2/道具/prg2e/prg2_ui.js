// CI4 PRG2 PRG-2：prg1_ui.js の写し（prg1_ui.js は変えない。計画 §10 D22）。足した所：P9-live-before-after の数に、型の家族 S.・状況の家族 O. を選んだ行の数を足し、
//   P9-live-style（S. の文を選んだ球だけで、投げる前の文〔zzci4a の写し CI4_PRE の style〕と投げたあとの文が同じ。S. の球が 0 なら未確認）を足した。出力の印 PRG2_ を PRG2_ にした。
//  D44（PRG-2.3・O57zh4e の前。計画 §10 D44 の本文と追記）：P2-display-onoff は、A・B（と C）とも測る lvStep の直前に window.__reseed('step'＋手の番号) を呼ぶ（画面の描画が引いた数を次の手に持ちこさない）。
//     合否の線（行・試合のハッシュ・進めた数・stepRand が A と B で同じ、prg2LiveWhy の乱数 0、3 日の sim の乱数の数・ハッシュ・セーブが同じ）は変えない。
//     前の数え方（まき直さない）も同じ回で A0（入り）・B0（切り）として測り、P2-display-onoff-old(INFO) に残す（合否には使わない）。
//  D44 の追記 2（O57zh4e の試験の前。O57zh4d の P15 の指摘 5。厳しくする向きだけ）：P2-display-rand-caller を足した。A・B の生中継の全部の Math.random の呼び出しのスタックを見て、
//     prg2* の関数がある呼び出しが 0 を合格とする（まき直しは 1 球の処理の中の数をそろえるが、画面の層が引いた数を隠しうるので、呼んだ場所で確かめる）。
// --- 以下は prg1_ui.js の説明 ---
// CI4 PRG2 PRG-1：prg0_ui.js（版2・計画 §10 D12 の直しの入った物）を写した。変えた所：P9-live-before-after に、新しい文面・新しい意味を選んだ行の数・投げる前の写しが無かった数（liveNoFacts）・
//   例外の数・選ばない文面に戻った数を出し、新しい文面を選んだ行が 0 のときは合格にしない（計画 §10 D13 の追記・D16）。出力の印 PRG0_ を PRG2_ にした。書いた時刻はファイルの保存の時刻を見ること。
//   D43 の試験のあとの直し（O57zh4d の列 C の 1 回目〔ui_1回目.json〕で P11-cmd-alog3 が FAIL。1 回目の結果は残す）：詳細ログは「次の球」を押すたびに戻る先を 1 つ積む
//     （tm_O37_10_alog.js の go）。1 試合ぶん見たあと「戻る」を 2 回だけ押していたので試合の一覧まで戻れず、2 試合目の一覧が 0 件だった（道具の誤り）。
//     戻るは、球の一覧（button.aiui-lrow）・試合の一覧（.aiui-grow）が出るまで押す（40 回まで。押した数を steps に書く）。照らしの決まりは変えない。
//   D43 の直しの 2 回目（2 回目〔ui_2回目.json〕も FAIL：2・3 試合目の頁 0）：試験に使うセーブには、ほかの所（ヘッドレス）で遊んだ日程 34 の試合の記録が
//     S.ai1035.recent に 2 つ入っていて、日を進める数が 0 のまま 3 試合になっていた。その 2 試合の詳細ログの中身はこのブラウザの保存領域に無いので
//     （alogViewGame の「見つかりません」）、頁が 0 だった（道具の誤り）。日を進める前の記録の鍵（生中継の試合を除く）を覚え、このブラウザで遊んだ
//     試合（その鍵に無いもの）が 3 つになるまで日を進める。試合を押したあと球の一覧が出るのを 300ms×10 回まで待ち、出なければ画面の注記を steps に書く。照らしの決まりは変えない。
//   D42（計画 §10 D40・D42。PRG-2.2 の正式の試験の前）：P11-cmd-alog3 を足した。生中継の試合と今までの確かめのあと、ブラウザでヘッドレスの _stepGame と同じ処理
//     （kmPending・kmPlayOne・G.soloNextDay）で日を進めて自分の試合の記録を 3 つにし、詳細ログの試合の一覧の上から 3 試合で、理由のある一球の頁を 2 つずつ開いて（縦 390）、
//     ヘッドレスの命令 getPitchReasons（同じ 3 試合の記録を S.ai1035.recent に入れる）の行と照らす。前の P11-cmd-alog（生中継の試合・1 球の頁・390 と 320）はそのまま。
//   版2（計画 §10 D18・PRG-0 の P15 指摘6）：P11-cmd-alog を足した（ヘッドレスの命令 getPitchReasons の入口を通した全文と、詳細ログの一球の頁の文を照らす）。
// CI4 PRG2 PRG-0：ブラウザの試験（計画 §6 の P2〔表示の入り切り〕・P9〔投げる前と投げたあと・再描画〕・P11〔ブラウザとヘッドレス〕・P13〔写真・1文字だけの行〕、§10 D1・D3・D5）。
// node prg0_ui.js <html> <headlessDir> <状態.json（ブラウザの形）> <outDir> <out.json> [--livems 900000]
//  ・3回の生中継（同じ状態・strict・同じ種の Math.random・同じ進め方：自分の守りは1球ずつ lvStep 'pitch'、攻めは 'pa'。球跡タブを開いたまま）：
//    A＝新しい文（既定）、B＝window.__PRG2_OFF（今までの文）、C＝A と同じで途中で写真を撮る（縦 412・390・360・320 × 短文・標準・詳細）。
//    A と B で、試合の記録（S.ai1035.recent のその試合の行の JSON）・状態のハッシュ・Math.random を引いた数が同じ（P2 の表示の入り切り）。A と C も同じ（写真で変わらない。参考）。
//  ・A で、球跡タブが呼んだ prg2LiveWhy を外から包んで（読むだけ）記録：投げる前（d＝V.leadCall）と投げたあと（t＝記録の行）。毎フレームの同じ球の答えが同じか（P9 の再描画）。
//    試合のあと、その試合の記録から作った文（prg2GameText。詳細ログの頁・ヘッドレスと同じ作り方）と、投げる前の文を全部の球で比べる（P9）。投げたあとの球跡タブの文（打席の最後の球）も比べる。
//    その試合の記録を <outDir>/live_game.json に書き、ヘッドレス（<headlessDir>）の prg2GameText と同じかを比べる（P11）。
//  ・C の写真の時に、球跡タブの理由の文を描いたドット文字の行（K.text）を記録し、1文字だけの行・省略（…）・はみ出しが無いかを見る（P13）。
//  ・A の試合のあと、AI戦略 →「配球記録」→ 詳細ログ → その試合 → 打席 → 一球 の頁を開き、理由の文が PRG2 の文で、切りかえのボタンがあり、押すと記録の文にもどる（D5）。縦 390・320 の写真。
//  版2（正式の試験の前の試しの回で見つけた道具の誤りを直した。合格の線は計画 §6 のまま。保存の時刻を見ること）：
//   ・D5：詳細ログの試合の一覧は button でなく div.aiui-grow（role=button）で、新しい試合が先頭（alogViewGames の reverse）。先頭を押す。
//   ・P13（版2の2回目の試し）：写真の球を「いまの投げる前の判断に PRG2 の理由がある球」にした（版2は守りの20球目のあとの最初の球で撮り、その球が「判断根拠の記録なし」だったため前の球の文を探していた）。
//     表示の量を変えたあと、フックの記録がその表示の量で作りなおされるまで待ち（lastTier）、そのあと描いた行だけを見る（2回目の試しで、描きなおしを待たずに読んで古い表示の量の文と比べていた）。
//     文はその球（V.leadCall.audit.id）のフックの記録から取る。見つからないときは描いた行の頭 120 行を sample に書く。--only c は道具を調べる回だけに使う。
//   ・P13：球跡タブの文字はドット文字（dotPanel の K.text）で fillText を通らない。第2段.2c の ci4f_c2shotF.js と同じ包み方で K.text の行を記録して確かめる。
//     表示の量を変えたあとの文（フックの last）で比べ、パネルの幅のはみ出しも見る。写真は上と、理由の行まで巻いた所（_s）の2枚。
//   ・P2：Math.random の総数は画面のフレームの数で変わる（試しの回：写真を撮った回は試合が同じで +11万7千回）。生中継の試合は試合の種の乱数で進む。
//     そこで「乱数の状態」は、1球の処理（lvStep の同期の部分）の中で引いた数と、3日（計画 §6 P2 の「3日」。state_hash と同じ進め方）の1日の処理の中で引いた数で比べ、
//     PRG2 の道（prg2LiveWhy）の中で引いた数が 0 であることを足した。総数は参考に書く。3日はセーブの文字も比べる（実時間で決まる欄 SAVEPATHS_OK だけ除く）。
//  書いた時刻はファイルの保存の時刻を見ること。
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { chromium } = (() => { for (const t of ['playwright', '/opt/node-tools/node_modules/playwright'].filter(Boolean)) { try { return require(t); } catch (e) { } } console.error('playwright が見つからない'); process.exit(2); })();
const a = process.argv.slice(2), [html, hd, saveF, outDir, outF] = a, opt = (k, d) => { const i = a.indexOf('--' + k); return i > 4 ? a[i + 1] : d; };
const LIVEMS = Number(opt('livems', 900000)), ONLY = opt('only', '');   // --only c：写真の回（C）だけ（道具を調べるとき。判定は書かない）
fs.mkdirSync(outDir, { recursive: true });
const R = { html: path.basename(html), hd: path.basename(path.resolve(hd)), shots: [], checks: [], data: {} };
const put = () => fs.writeFileSync(outF, JSON.stringify(R, null, 1));
const C = (id, d, ok, v) => { const st = ok === null ? 'INFO' : ok === 'UNV' ? 'UNVERIFIED' : ok ? 'PASS' : 'FAIL'; R.checks.push({ id, d, st, v }); console.log(st, id, JSON.stringify(v).slice(0, 700)); put(); };
const base = (o => o.state || o)(JSON.parse(fs.readFileSync(saveF, 'utf8'))); base.npb.ci4Mode = 'strict'; const stJ = JSON.stringify(base);
const W = (p, ms) => p.waitForTimeout(ms), HOF = w => w === 320 ? 568 : w === 412 ? 915 : 844, sha = s => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16);
const HASHSRC = 'const N = G.state.npb, S = N.S; return JSON.stringify([S.st, S.bs, S.ps, S.done, Object.values(N.L.players).map(p => [p.n, p.con, p.pow, p.ctl, p.team, p.inj, p.tr])]);';
const shot = async (p, name) => { const f = path.join(outDir, name + '.png'); await p.screenshot({ path: f }); R.shots.push(path.basename(f)); return path.basename(f); };
const HOOK = `(() => { if (window.__pl) return; window.__pl = new Map(); window.__plCalls = 0; window.__plDiff = 0; window.__plRand = 0; const f = prg2LiveWhy;
  prg2LiveWhy = function (L, V, d, t) { const c0 = window.__rcnt; const o = f.apply(this, arguments); window.__plRand += window.__rcnt - c0;
    try { window.__plCalls++; if (o && o !== L && o.prg2) { const ph = d ? 'b' : 'a', id = d && d.audit ? d.audit.id : t ? t.id : null, k = ph + '|' + id;
      const v = JSON.stringify(o.why.filter(w => w.prg2).map(w => [w.phase, w.prg2.meaningId, w.prg2.variantId, w.prg2.text, w.text]).sort()); const e = window.__pl.get(k);
      const tr = V && V.N ? V.N.ai1035Text || null : null; if (!e) window.__pl.set(k, { ph, id, v, last: v, n: 1, tier: tr, lastTier: tr }); else { e.n++; e.last = v; e.lastTier = tr; if (e.v !== v && JSON.parse(e.v).map(x => x.slice(0, 4)).join() !== JSON.parse(v).map(x => x.slice(0, 4)).join()) window.__plDiff++; } } } catch (e) { }
    return o; }; })()`;
const DOTHOOK = "(()=>{ if (globalThis.__txtHook) return; globalThis.__txtHook = 1; const _k = dotKit, _p = dotPanel; let cur = null; dotPanel = function (c, V, slot) { const o = cur; cur = slot; try { return _p.apply(this, arguments); } finally { cur = o; } }; dotKit = function (W, H, dry) { const K = _k.apply(this, arguments); if (!dry && cur) { const L = []; (globalThis.__dotTxt = globalThis.__dotTxt || {})[cur] = { W, H, L }; const t = K.text; K.text = function (s, x, y, col, o) { const z = (o && o.size) || 16; let w = null; try { w = K.tw(String(s), z); } catch (e) { } L.push([String(s), x, y, z, w, (o && o.align) || '']); return t.apply(this, arguments); }; } return K; }; })()";
async function boot(b, vp, initOff) {
  const p = await (await b.newContext({ viewport: vp, deviceScaleFactor: 2 })).newPage(); const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + (e.stack || e.message).slice(0, 300))); p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 300)); });
  await p.addInitScript(off => { let x = 1; window.__rcnt = 0; window.__reseed = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } x = h || 1; }; window.__reseed('boot');
    window.__rcall = { on: false, total: 0, prg2Any: 0, direct: {}, prg2Ex: [] };   // D44 の追記 2：呼んだ場所の数え（A・B だけ入れる）
    Math.random = () => { window.__rcnt++; const RC = window.__rcall; if (RC.on) { const lim = Error.stackTraceLimit; Error.stackTraceLimit = 60; const st = String(new Error().stack || ''); Error.stackTraceLimit = lim;
      const SL = st.split('\n'); RC.total++; const m = /^\s*at\s+([^\s(]+)/.exec(SL[2] || ''); const k = m ? m[1] : '(anon)'; RC.direct[k] = (RC.direct[k] || 0) + 1;
      if (SL.some(l => /^\s*at\s+(?:[\w$]+\.)*(?:prg2|hlPrg2)[\w$]*[\s(]/.test(l))) { RC.prg2Any++; if (RC.prg2Ex.length < 5) RC.prg2Ex.push(SL.slice(2, 10).map(q => q.trim()).join(' | ')); } }
      x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { }; if (off) window.__PRG2_OFF = true;
    try { localStorage.removeItem('dotnpb_prg2'); } catch (e) { } }, !!initOff);
  await p.goto('file://' + path.resolve(html), { waitUntil: 'load', timeout: 180000 }); await W(p, 1200);
  await p.evaluate(j => { window.__reseed('load'); const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, stJ); await W(p, 1500);
  for (let i = 0; i < 16; i++) { const m = await p.evaluate(() => { const sc = window.__game.ui(); return !!(sc && sc.modal); }); if (!m) break; await p.evaluate(() => { const sc = window.__game.ui(), m = sc.modal; sc.modal = null; try { m.res(0); } catch (e) { } }); await W(p, 400); }
  return { p, errs };
}
// 写真の時：球跡タブ（dotPanel 'trk'）の K.text の行を記録して、理由の文（段の頭「要求：」「合意：」つき）が続いた行をつなぐと文になるか、1文字だけの行・省略（…）・幅のはみ出しが無いかを見る
// （球跡タブの文字はドット文字で、fillText を通らない。試しの回で fillText の記録では見つからなかった）
async function linesOf(p, texts) {
  await p.evaluate(src => window.__tmEval(src), DOTHOOK);
  // 記録を空にしてから、球跡タブを描きなおすまで待つ（最低 600 ミリ秒・最大 8 秒）。表示の量が変わってから描いた行だけを見る
  const T = await p.evaluate(async () => { window.__dotTxt = {}; const V = window.__lv; if (V) V.__dot = {}; const t0 = performance.now(); for (;;) { await new Promise(r => setTimeout(r, 150)); const x = window.__dotTxt.trk; if (x && performance.now() - t0 >= 600) return x; if (performance.now() - t0 > 8000) return x || null; } });
  if (!T) return { recorded: 0, W: null, out: texts.map(([ph, t]) => ({ text: t, found: false, why: 'trk の記録なし' })) };
  const norm = x => String(x).replace(/\s+/g, ''), L = T.L, out = [];
  for (const [ph, t] of texts) {
    const S = norm((ph === 'agreement' ? '合意：' : '要求：') + t); let found = null;
    for (let i = 0; i < L.length && !found; i++) { let acc = '', run = [];
      for (let j = i; j < L.length && j < i + 20; j++) { const n = norm(L[j][0]); if (!n) continue; const cand = acc + n; if (!S.startsWith(cand)) break; acc = cand; run.push(L[j]); if (acc === S) { found = run; break; } } }
    out.push({ text: t, ph, found: !!found, lines: found ? found.map(r => r[0]) : null, one: found ? found.filter(r => norm(r[0]).length < 2).length : null,
      trunc: found ? found.filter(r => /…$/.test(r[0])).length : null, over: found ? found.filter(r => !r[5] && r[4] != null && r[1] + r[4] > T.W + 1).map(r => [r[0], r[1], r[4], T.W]) : null });
  }
  const miss = out.some(o => !o.found);
  return { recorded: L.length, W: T.W, out, sample: miss ? L.map(r => [String(r[0]).slice(0, 48), r[1], r[2], r[3]]).slice(0, 120) : undefined };
}
async function liveRun(b, label, off, doShots, rs = true) {   // D44：rs は測る lvStep の直前の種のまき直し（既定で入り。A0・B0 は前の数え方で切り）
  const { p, errs } = await boot(b, { width: 390, height: 844 }, off);
  if (!off) await p.evaluate(src => window.__tmEval(src), HOOK);
  if (label === 'A' || label === 'B') await p.evaluate(() => { window.__rcall.on = true; });   // D44 の追記 2：A・B は Math.random を呼んだ場所を数える（スタックに prg2* の関数がある呼び出し＝PRG2 の道で引いた数）
  await p.evaluate(() => { window.__reseed('live'); const ev = window.__tmEval, G = window.__game, sc = G.stack.at(-1), N = G.state.npb; window.__lvP = ev('kmLiveRound')(sc, G, N); });
  await W(p, 2500);
  for (let k = 0; k < 10; k++) { const lv = await p.evaluate(() => !!window.__lv); const m = await p.evaluate(() => { const sc = window.__game.stack.at(-1); return sc.modal ? { t: String(sc.modal.title || ''), items: (sc.modal.items || []).map(x => String(x && (x.label || x.t || x))) } : null; });
    if (!m) { if (lv) break; await W(p, 1500); continue; }
    const idx = m.t === '試合前の作戦ボード' ? Math.max(0, m.items.findIndex(t => /試合開始/.test(t))) : 0; await p.evaluate(i => window.__game.stack.at(-1).endModal(i), idx); await W(p, 1500); }
  const started = await p.evaluate(() => !!window.__lv); const L = { label, started, steps: 0, pit: 0, done: false, ms: 0, modals: 0, shots: null };
  const t0 = Date.now(); let shotDone = !doShots;
  while (started && Date.now() - t0 < LIVEMS) {
    const s = await p.evaluate(() => { const V = window.__lv, sc = window.__game.stack.at(-1); if (!V) return { gone: 1 }; const lcId = V.leadCall && V.leadCall.audit ? V.leadCall.audit.id : null; return { done: !!V.done, modal: !!sc.modal, side: V.cur ? V.cur.side : null, busy: !!V.busyPick, lc: !!V.leadCall, tab: V.tab, lcId, lcHas: lcId != null && !!(window.__pl && window.__pl.has('b|' + lcId)) }; });
    if (s.gone || s.done) { L.done = !!s.done; break; }
    if (s.modal) { L.modals++; await p.evaluate(() => { const sc = window.__game.stack.at(-1); try { sc.endModal(0); } catch (e) { sc.modal = null; } }); await W(p, 400); continue; }
    if (s.busy) { await W(p, 300); continue; }
    if (s.tab !== 'trk') await p.evaluate(() => { window.__lv.tab = 'trk'; });
    if (!shotDone && s.side === 'pit' && s.lc && s.lcHas && L.pit >= 20) { shotDone = true; L.shots = await shotsAt(p, s.lcId); }
    await p.evaluate(([side, n, rs]) => { const V = window.__lv; if (rs) window.__reseed('step' + n); const c0 = window.__rcnt; const pr = window.__tmEval('lvStep')(V, side === 'pit' ? 'pitch' : 'pa'); window.__stepRand = (window.__stepRand || 0) + window.__rcnt - c0; if (pr && pr.catch) pr.catch(() => { }); }, [s.side, L.steps, rs]); L.steps++; if (s.side === 'pit') L.pit++;
    await W(p, s.side === 'pit' ? 380 : 500);
  }
  L.ms = Date.now() - t0;
  const fin = await p.evaluate(src => { const G = window.__game, N = G.state.npb, rec = (N.S.ai1035 && N.S.ai1035.recent) || [], g = rec[rec.length - 1] || null;
    return { key: g && g.key, rowsJ: g ? JSON.stringify(g.rows) : null, game: g ? JSON.parse(JSON.stringify({ key: g.key, rows: g.rows, flags: g.flags, tuning: g.tuning })) : null, my: N.mgr && N.mgr.team,
      hash: new Function('G', src)(G), rcnt: window.__rcnt, stepRand: window.__stepRand || 0, plRand: window.__plRand == null ? null : window.__plRand,
      rcall: window.__rcall.on ? { total: window.__rcall.total, prg2Any: window.__rcall.prg2Any, prg2Ex: window.__rcall.prg2Ex, top: Object.entries(window.__rcall.direct).sort((a, b) => b[1] - a[1]).slice(0, 15) } : null }; }, HASHSRC);
  let pl = null; if (!off) pl = await p.evaluate(() => ({ rows: [...window.__pl.values()], calls: window.__plCalls, diff: window.__plDiff }));
  return { p, errs, L, fin, pl };
}
const SAVEPATHS_OK = [/^npb\.ai1035Arc\.id$/, /^npb\.ai1035Arc\.g\.\d+\.at$/];   // 実時間で決まる欄（alogIdx の id・保存の時刻）。試験の前に決めた
const jdiff = (a, b, pth, out) => { if (out.length >= 30) return out; if (a === b) return out; if (typeof a !== typeof b || a === null || b === null || typeof a !== 'object') { out.push(pth); return out; }
  if (Array.isArray(a) !== Array.isArray(b)) { out.push(pth); return out; } const ks = new Set([...Object.keys(a), ...Object.keys(b)]); for (const k of ks) jdiff(a[k], b[k], pth ? pth + '.' + k : k, out); return out; };
async function days3(b, off) {
  const { p, errs } = await boot(b, { width: 390, height: 844 }, off); const sim = [], ui = [];
  for (let d = 0; d < 3; d++) {
    sim.push(await p.evaluate(d => { const G = window.__game, N = G.state.npb; if (N && N.mgr && N.mgr.hold) N.mgr.hold = 0; window.__reseed('day' + d); const c0 = window.__rcnt; G.soloNextDay(); G.morningNotes = []; return window.__rcnt - c0; }, d));
    const c0 = await p.evaluate(() => window.__rcnt); await W(p, 250); ui.push(await p.evaluate(c0 => window.__rcnt - c0, c0));
  }
  // 直し（計画 §10 D12）：セーブの文字を取る前に、試合の記録の保存領域への書きこみ（ai1035Arc.g の st が「保存中」）が終わるのを待つ（最大 15 秒）
  const idb = await p.evaluate(async () => { const t0 = performance.now(); const pend = () => { const a = window.__game.state.npb && window.__game.state.npb.ai1035Arc, g = a && a.g; return g ? Object.keys(g).filter(k => g[k] && g[k].st === 'saving') : []; };
    const first = pend(); while (pend().length && performance.now() - t0 < 15000) await new Promise(res => setTimeout(res, 100)); return { first, left: pend(), ms: Math.round(performance.now() - t0) }; });
  const r = await p.evaluate(src => { const G = window.__game, N = G.state.npb, h0 = new Function('G', src)(G); let tx = 0;
    try { for (const g of (N.S.ai1035 && N.S.ai1035.recent) || []) tx += window.__tmEval('prg2GameText')(g, 'select').length; } catch (e) { tx = -1; }
    return { h0, h1: new Function('G', src)(G), save: JSON.stringify(G.state), tx }; }, HASHSRC);
  await p.context().close(); return { sim, ui, hash: r.h0, hashAfterText: r.h1, save: r.save, tx: r.tx, idbWait: idb, errs: errs.slice(0, 3) };
}
async function shotsAt(p, lcId) {
  const out = { lcId, files: [], lines: {}, tier0: await p.evaluate(() => window.__game.state.npb.ai1035Text === undefined ? '(無し)' : window.__game.state.npb.ai1035Text) };
  for (const w of [412, 390, 360, 320]) {
    await p.setViewportSize({ width: w, height: HOF(w) }); await W(p, 500);
    for (const tier of ['short', 'standard', 'detail']) {
      await p.evaluate(t => { window.__game.state.npb.ai1035Text = t; }, tier); await W(p, 300);
      // フックの記録が新しい表示の量で作りなおされるまで待つ（最大 8 秒）
      const tw = await p.evaluate(async ([id, t]) => { const t0 = performance.now(); for (;;) { const e = window.__pl.get('b|' + id); if (e && e.lastTier === t) return { ok: true, ms: Math.round(performance.now() - t0), texts: JSON.parse(e.last).map(x => [x[0], x[4]]) }; if (performance.now() - t0 > 8000) return { ok: false, ms: 8000, texts: e ? JSON.parse(e.last).map(x => [x[0], x[4]]) : [] }; await new Promise(r => setTimeout(r, 100)); } }, [lcId, tier]);
      const texts = tw.texts;
      out.lines[`${w}_${tier}`] = await linesOf(p, texts); out.lines[`${w}_${tier}`].tierWait = { ok: tw.ok, ms: tw.ms };
      out.files.push(await shot(p, `p13_trk_${w}_${tier}`));
      await p.mouse.move(Math.round(w / 2), Math.round(HOF(w) * 0.72)); await p.mouse.wheel(0, 900); await W(p, 700);
      out.files.push(await shot(p, `p13_trk_${w}_${tier}_s`)); await p.mouse.wheel(0, -6000); await W(p, 500);
    }
  }
  await p.evaluate(t => { const N = window.__game.state.npb; if (t === '(無し)') delete N.ai1035Text; else N.ai1035Text = t; }, out.tier0);
  await p.setViewportSize({ width: 390, height: 844 }); await W(p, 400);
  return out;
}
// 詳細ログの一球の頁（AI戦略 → 配球記録 → 詳細ログ → 試合 → 打席 → 一球）
// D42：詳細ログの試合の一覧の上から nG 試合で、理由のある一球の頁を nP 個ずつ集める（縦 390）
async function alogMulti(p, nG, nP) {
  await p.setViewportSize({ width: 390, height: HOF(390) }); await W(p, 300);
  return await p.evaluate(async ([nG, nP]) => { const sleep = ms => new Promise(r => setTimeout(r, ms)), steps = [];
    const d0 = document.querySelector('#npb-ai-strategy'); if (d0) d0.remove(); const ev = window.__tmEval, G = window.__game, sc = G.stack[G.stack.length - 1]; ev('finalCenter')(sc, ev('CUR_N')); await sleep(700);
    const d = document.querySelector('#npb-ai-strategy'); if (!d) return { err: 'AI戦略の窓が無い', steps };
    const el = [...d.querySelectorAll('.aicards button, button')].find(x => /配球記録/.test(x.textContent)); if (el) { el.click(); await sleep(500); }
    for (let i = 0; i < 10 && !d.querySelector('#alog-panel'); i++) await sleep(300);
    const ap = d.querySelector('#alog-panel'); if (!ap) return { err: '詳細ログの欄が無い', steps };
    const ob = [...ap.querySelectorAll('button')].find(x => /詳細ログを開く/.test(x.textContent)); if (!ob) return { err: '開くボタンが無い', steps }; ob.click(); await sleep(700);
    const games = [];
    for (let gi = 0; gi < nG; gi++) { const gb = [...d.querySelectorAll('main .aiui-grow')]; steps.push(['games', gi, gb.length]); if (!gb[gi]) break;
      const name = gb[gi].textContent.slice(0, 60); gb[gi].click(); await sleep(900); const pages = [];
      let nw = 0; for (; nw < 10 && !d.querySelector('main button.aiui-lrow'); nw++) await sleep(300); steps.push(['pitchList', gi, d.querySelectorAll('main button.aiui-lrow').length, nw, d.querySelector('main button.aiui-lrow') ? '' : [...d.querySelectorAll('main .aiui-note')].map(x => x.textContent.slice(0, 60)).join('|')]);
      for (let bi = 0; bi < 30 && pages.length < nP; bi++) { const pb = [...d.querySelectorAll('main button.aiui-lrow')]; if (!pb[bi]) break; pb[bi].click(); await sleep(500);
        for (let i = 0; i < 12 && pages.length < nP; i++) { const L = [...d.querySelectorAll('main .hrv-line')].map(x => x.textContent).filter(t => /^(要求|合意)：/.test(t)); if (L.length) pages.push(L);
          const nx = [...d.querySelectorAll('main button')].find(x => /次の球/.test(x.textContent)); if (!nx || nx.disabled) break; nx.click(); await sleep(350); }
        let nb = 0; for (; nb < 40 && !d.querySelector('main button.aiui-lrow'); nb++) { const back = d.querySelector('header>button'); if (!back) break; back.click(); await sleep(350); } steps.push(['backToPitches', gi, nb]); }
      games.push({ name, pages }); let nb2 = 0; for (; nb2 < 40 && !d.querySelector('main .aiui-grow'); nb2++) { const back2 = d.querySelector('header>button'); if (!back2) break; back2.click(); await sleep(400); } steps.push(['backToGames', gi, nb2]); }
    return { games, steps }; }, [nG, nP]);
}
async function alogPage(p, key) {
  const out = {};
  for (const w of [390, 320]) {
    await p.setViewportSize({ width: w, height: HOF(w) }); await W(p, 300);
    const nav = await p.evaluate(async key => { const sleep = ms => new Promise(r => setTimeout(r, ms)), steps = [];
      const d0 = document.querySelector('#npb-ai-strategy'); if (d0) d0.remove(); const ev = window.__tmEval, G = window.__game, sc = G.stack[G.stack.length - 1]; ev('finalCenter')(sc, ev('CUR_N')); await sleep(700);
      const d = document.querySelector('#npb-ai-strategy'); if (!d) return { err: 'AI戦略の窓が無い', steps };
      const clickText = async (sel, re) => { const el = [...d.querySelectorAll(sel)].find(x => re.test(x.textContent)); if (el) { el.click(); await sleep(500); } return !!el; };
      steps.push(['card', await clickText('.aicards button, button', /配球記録/)]);
      for (let i = 0; i < 10 && !d.querySelector('#alog-panel'); i++) await sleep(300);
      const ap = d.querySelector('#alog-panel'); steps.push(['panel', !!ap]); if (!ap) return { err: '詳細ログの欄が無い', steps, h1: (d.querySelector('h1') || {}).textContent };
      const ob = [...ap.querySelectorAll('button')].find(x => /詳細ログを開く/.test(x.textContent)); if (!ob) return { err: '開くボタンが無い', steps }; ob.click(); await sleep(700);
      // 試合の一覧から、生中継の試合（最後の試合）を押す
      const gb = [...d.querySelectorAll('main .aiui-grow')]; steps.push(['games', gb.length]); const g = gb[0]; /* 一覧は新しい試合が先頭（alogViewGames の reverse）。生中継の試合＝先頭 */ if (!g) return { err: '試合のボタンが無い', steps, note: [...d.querySelectorAll('main .aiui-note')].map(x => x.textContent) }; steps.push(['game0', g.textContent.slice(0, 60)]);
      g.click(); await sleep(900);
      const pb = [...d.querySelectorAll('main button.aiui-lrow')]; steps.push(['pas', pb.length]); if (!pb.length) return { err: '打席のボタンが無い', steps, h1: (d.querySelector('h1') || {}).textContent };
      // 理由のある一球を探す（打席を順に、一球の頁の「次の球」で進める）
      for (const b of pb.slice(0, 12)) { b.click(); await sleep(500);
        for (let i = 0; i < 12; i++) { const lines = [...d.querySelectorAll('main .hrv-line')].map(x => x.textContent); if (lines.some(t => /^(要求|合意)：/.test(t))) { return { steps, h1: (d.querySelector('h1') || {}).textContent, lines, notes: [...d.querySelectorAll('main .aiui-note')].map(x => x.textContent).filter(t => /文面|理由コード/.test(t)), btn: [...d.querySelectorAll('main button')].map(x => x.textContent).filter(t => /今までの文|新しい文/.test(t)) }; }
          const nx = [...d.querySelectorAll('main button')].find(x => /次の球/.test(x.textContent)); if (!nx || nx.disabled) break; nx.click(); await sleep(350); }
        const back = d.querySelector('header>button'); if (back) { back.click(); await sleep(500); } }
      return { err: '理由のある一球が見つからない', steps }; }, key);
    out[w] = nav; if (!nav.err) out[w].file = await shot(p, `p13_alog_${w}`);
    if (!nav.err && nav.btn && nav.btn.length) {   // 切りかえのボタンを押す → 記録の文
      const sw = await p.evaluate(async () => { const d = document.querySelector('#npb-ai-strategy'), b = [...d.querySelectorAll('main button')].find(x => /今までの文/.test(x.textContent)); if (!b) return null; b.click(); await new Promise(r => setTimeout(r, 600));
        const lines = [...d.querySelectorAll('main .hrv-line')].map(x => x.textContent), btn = [...d.querySelectorAll('main button')].map(x => x.textContent).filter(t => /今までの文|新しい文/.test(t)); let pref = null; try { pref = localStorage.getItem('dotnpb_prg2'); } catch (e) { }
        const b2 = [...d.querySelectorAll('main button')].find(x => /新しい文/.test(x.textContent)); if (b2) { b2.click(); await new Promise(r => setTimeout(r, 600)); } let pref2 = null; try { pref2 = localStorage.getItem('dotnpb_prg2'); } catch (e) { } return { lines, btn, pref, pref2 }; });
      out[w].switched = sw; if (sw) out[w].fileOld = await shot(p, `p13_alog_${w}_old`);
    }
  }
  return out;
}
(async () => {
  const b = await chromium.launch({ args: ['--js-flags=--max-old-space-size=6144'] });
  if (ONLY === 'c') { R.only = 'c（調べ用。正式の回では使わない）'; const Cr = await liveRun(b, 'C', false, true); await Cr.p.context().close(); R.data.shots = Cr.L.shots; put(); await b.close(); console.log('ONLY_C_DONE'); process.exit(0); }
  const A = await liveRun(b, 'A', false, false);
  // 試合の記録から作った文（投げたあと）と、投げる前の文を比べる（P9）
  const after = A.fin.game ? await A.p.evaluate(g => window.__tmEval('prg2GameText')(g, 'select'), A.fin.game) : [];
  const amap = new Map(after.map(([id, rs]) => [id, rs]));
  const own = A.fin.game ? A.fin.game.rows.filter(x => x && x.team === A.fin.my && x.reason && x.reason.length) : [];
  const bRows = (A.pl ? A.pl.rows : []).filter(e => e.ph === 'b'), aRows = (A.pl ? A.pl.rows : []).filter(e => e.ph === 'a');
  const sig = rs => JSON.stringify(rs.map(x => [x[0], x[1], x[2]]).sort()), sigP = v => JSON.stringify(JSON.parse(v).map(x => [x[1], x[2], x[3]]).sort());
  // PRG-1（計画 §10 D13 の追記）：新しい文面・新しい意味を選んだ行の数と、投げる前の写しが無かった数（liveNoFacts）を出す。新しい文面を選んだ行 0 は確かめになっていないので合格にしない
  const NEWIDS = new Set(await A.p.evaluate(() => [...window.__tmEval('prg2Index')().newIds]));
  const ST = await A.p.evaluate(() => JSON.parse(JSON.stringify(window.__tmEval('PRG2_ST'))));
  let bad = [], cover = 0, newRows = 0, newMRows = 0, sRows = 0, oRows = 0, sBad = 0; for (const x of own) { const e = bRows.find(r => r.id === x.id); if (!e) continue; cover++; const w = amap.get(String(x.id)); if (!w || sigP(e.v) !== sig(w)) bad.push({ id: x.id, before: JSON.parse(e.v).map(y => y.slice(1, 4)), after: w });
    if (w && w.some(y => NEWIDS.has(y[1]))) newRows++; if (w && w.some(y => !String(y[0]).startsWith('R.'))) newMRows++;
    if (w && w.some(y => String(y[0]).startsWith('S.'))) { sRows++; if (sigP(e.v) !== sig(w)) sBad++; } if (w && w.some(y => String(y[0]).startsWith('O.'))) oRows++; }
  let badA = []; for (const e of aRows) { const w = amap.get(String(e.id)); if (!w || sigP(e.v) !== sig(w)) badA.push({ id: e.id }); }
  R.data.live = { A: A.L, ownRows: own.length, before: bRows.length, afterTab: aRows.length, cover, plCalls: A.pl && A.pl.calls, plDiff: A.pl && A.pl.diff, errs: A.errs.slice(0, 5), badN: bad.length, bad: bad.slice(0, 5), badAfterTab: badA.slice(0, 5) };
  C('P9-live-before-after', '生中継の球跡タブの投げる前の文（V.leadCall から作った文）が、試合の記録から作った文（投げたあと。詳細ログの頁・ヘッドレスと同じ作り方）と、自分の守りの理由のある全部の球で意味 ID・文面 ID・文が同じ',
    !A.L.started || !A.L.done ? 'UNV' : own.length >= 50 && cover === own.length && bad.length === 0 && newRows > 0, { ownRows: own.length, cover, bad: bad.length, ex: bad.slice(0, 3), done: A.L.done, steps: A.L.steps, newVariantRows: newRows, newMeaningRows: newMRows, styleRows: sRows, situationRows: oRows, liveNoFacts: ST.liveNoFacts, live: ST.live, exception: ST.exception, fbSkip: ST.fbSkip });
  C('P9-live-style', '型の家族 S. の文を選んだ球（主の型の原子 cStyle を使う）で、投げる前の文と投げたあとの文が同じ（S. の球が無ければ未確認）', !A.L.started || !A.L.done || !sRows ? 'UNV' : sBad === 0, { styleRows: sRows, bad: sBad });
  C('P9-live-after-tab', '球跡タブの投げたあとの文（打席の最後の球などで出る）も、記録から作った文と同じ', !A.L.done ? 'UNV' : aRows.length > 0 && badA.length === 0, { afterTab: aRows.length, bad: badA.length });
  C('P9-redraw', '毎フレーム作りなおす同じ球の文（意味 ID・文面 ID・文）が、何回作っても同じ', A.pl && A.pl.calls > 100 ? A.pl.diff === 0 : 'UNV', { calls: A.pl && A.pl.calls, diff: A.pl && A.pl.diff });
  // P11：その試合の記録をヘッドレスで作って比べる
  fs.writeFileSync(path.join(outDir, 'live_game.json'), JSON.stringify(A.fin.game));
  let hlSame = null; try { const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js'); const H = new DotHeadless({ seed: 1, quiet: true }); H.w.__G = A.fin.game; const t = H.ev('prg2GameText(window.__G, "select")'); hlSame = { same: JSON.stringify(t) === JSON.stringify(after), n: t.length }; } catch (e) { hlSame = { err: String(e && e.message || e) }; }
  R.data.p11 = hlSame;
  C('P11-browser-headless', '同じ試合の記録から、ブラウザのモジュールとヘッドレス（' + R.hd + '）が同じ意味 ID・文面 ID・文を返す（全部の行）', !!(hlSame && hlSame.same && hlSame.n > 100), hlSame);
  // D5：詳細ログの一球の頁
  const al = await alogPage(A.p, A.fin.key); R.data.alog = al;
  const alOk = w => { const x = al[w]; if (!x || x.err) return false; const lines = x.lines.filter(t => /^(要求|合意)：/.test(t)); return lines.length > 0 && x.btn.some(t => /今までの文/.test(t)) && x.notes.some(t => /文面 /.test(t)) && x.switched && x.switched.pref === '1035' && x.switched.btn.some(t => /新しい文/.test(t)) && x.switched.pref2 === 'new'; };
  C('D5-alog-page', '詳細ログの一球の頁：理由の文が出て、詳しい注に文面 ID・辞書の版があり、切りかえのボタンで今までの文（端末の設定 1035）と新しい文にもどせる（縦 390・320、写真）', alOk(390) && alOk(320), { s390: al[390], s320: al[320] });
  // P11-cmd-alog（計画 §10 D18・PRG-0 の P15 指摘6）：ヘッドレスの命令 getPitchReasons の入口（S.ai1035.recent から取る・game・limit・JSON の写し）を通した全文が、
  //   ブラウザの詳細ログの一球の頁に出た文（要求／合意の行。頁は記録の全文を出す）と同じ。同じ試合の記録を、ヘッドレスの新しいシーズンの S.ai1035.recent に入れて命令を呼ぶ。
  let p11c = null; try { const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js'); const H2 = new DotHeadless({ seed: 1, quiet: true });
    const ns = await H2.run({ command: 'newSeason', args: { team: 'G' } }); if (!ns || ns.ok === false) throw new Error('newSeason ' + JSON.stringify(ns && ns.error));
    const N2 = H2._N(); N2.S = N2.S || {}; N2.S.ai1035 = N2.S.ai1035 || {}; N2.S.ai1035.recent = [JSON.parse(JSON.stringify(A.fin.game))];
    const r = await H2.run({ command: 'getPitchReasons', args: { game: A.fin.game.key, limit: 5000 } }); if (!r || r.ok === false) throw new Error('getPitchReasons ' + JSON.stringify(r && r.error));
    const rows = (r.games && r.games[0] && r.games[0].rows) || [], cmp = {};
    for (const w of [390, 320]) { const x = al[w]; if (!x || x.err) { cmp[w] = { err: (x && x.err) || '頁なし' }; continue; }
      const L = x.lines.filter(t => /^(要求|合意)：/.test(t)), hit = rows.find(rw => rw.reasons.length === L.length && rw.reasons.every((y, j) => L[j] === (y.phase === 'agreement' ? '合意' : '要求') + '：' + y.full));
      cmp[w] = { lines: L.length, hit: hit ? hit.id : null, sample: L.slice(0, 2).map(t => t.slice(0, 60)) }; }
    p11c = { cmdRows: rows.length, games: (r.games || []).length, cmp, src: r.source && r.source.slice(0, 30) }; } catch (e) { p11c = { err: String(e && e.message || e) }; }
  R.data.p11cmd = p11c;
  // D42：P11-cmd-alog3（3 試合・各 2 球の頁）。ここまでの確かめ（P9・P11・D5・P11-cmd-alog）の後で日を進める（前の確かめの値は進める前に取ってある）
  let p11m = null; try {
    const ext = await A.p.evaluate(async liveKey => { const G = window.__game, N = G.state.npb, ev = window.__tmEval, sleep = ms => new Promise(r => setTimeout(r, ms)); let steps = 0;
      const rec0 = () => (N.S.ai1035 && N.S.ai1035.recent) || [], k0 = new Set(rec0().map(g => g.key).filter(k => k !== liveKey)), rec = () => rec0().filter(g => !k0.has(g.key));
      while (rec().length < 3 && steps < 60) { steps++; let pend = 0; try { pend = Number(ev('kmPending')(G, N)) || 0; } catch (e) { pend = 0; }
        let free = false; if (pend === 1) { try { free = !!ev('dhMyFreeDue')(N, N.S); } catch (e) { free = false; } }
        try { if (pend >= 2 || free) { const sc = { queue: [], say() { } }; ev('kmPlayOne')(sc, G, N); } else G.soloNextDay(); } catch (e) { return { err: String(e && e.message || e), steps }; }
        G.morningNotes = []; const sc = G.stack.at(-1); if (sc && sc.modal) { try { sc.endModal(0); } catch (e) { sc.modal = null; } } await sleep(50); }
      return { steps, n: rec().length, k0: [...k0], games: rec().slice(-3).map(g => JSON.parse(JSON.stringify(g))) }; }, A.fin.game && A.fin.game.key);
    if (ext.err || ext.n < 3) throw new Error('日を進めて記録を 3 試合にできない：' + JSON.stringify({ err: ext.err, steps: ext.steps, n: ext.n }));
    const am = await alogMulti(A.p, 3, 2); if (am.err) throw new Error('詳細ログ：' + am.err);
    const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js'); const H3 = new DotHeadless({ seed: 1, quiet: true });
    const ns = await H3.run({ command: 'newSeason', args: { team: 'G' } }); if (!ns || ns.ok === false) throw new Error('newSeason ' + JSON.stringify(ns && ns.error));
    const N3 = H3._N(); N3.S = N3.S || {}; N3.S.ai1035 = N3.S.ai1035 || {}; N3.S.ai1035.recent = ext.games; let rows = [];
    for (const g of ext.games) { const r = await H3.run({ command: 'getPitchReasons', args: { game: g.key, limit: 5000 } }); if (!r || r.ok === false) throw new Error('getPitchReasons ' + JSON.stringify(r && r.error)); rows = rows.concat(((r.games && r.games[0] && r.games[0].rows) || []).map(x => ({ key: g.key, ...x }))); }
    const per = am.games.map(G0 => ({ name: G0.name, pages: G0.pages.length, hits: G0.pages.map(L => { const h = rows.find(rw => rw.reasons.length === L.length && rw.reasons.every((y, j) => L[j] === (y.phase === 'agreement' ? '合意' : '要求') + '：' + y.full)); return h ? h.key + '#' + h.id : null; }) }));
    p11m = { daySteps: ext.steps, k0: ext.k0, keys: ext.games.map(g => g.key), cmdRows: rows.length, per, alogSteps: am.steps };
  } catch (e) { p11m = { err: String(e && e.message || e) }; }
  R.data.p11cmd3 = p11m;
  C('P11-cmd-alog3', 'D42：ブラウザで日を進めて自分の試合の記録を 3 つにし、詳細ログの試合の一覧の上から 3 試合で理由のある一球の頁を 2 つずつ開いた要求・合意の行が、ヘッドレスの命令 getPitchReasons（同じ 3 試合の記録）の行と同じ（縦 390）',
    !!(p11m && !p11m.err && p11m.per && p11m.per.length === 3 && p11m.per.every(g => g.pages === 2 && g.hits.every(Boolean)) && new Set(p11m.per.flatMap(g => g.hits.map(h => h.split('#')[0]))).size === 3), p11m);
  C('P11-cmd-alog', 'ヘッドレスの命令 getPitchReasons（' + R.hd + '。S.ai1035.recent に同じ試合の記録を入れて呼ぶ）の全文が、ブラウザの詳細ログの一球の頁に出た要求・合意の行と同じ（縦 390・320）',
    !!(p11c && !p11c.err && p11c.cmdRows > 100 && [390, 320].every(w => p11c.cmp[w] && p11c.cmp[w].lines > 0 && p11c.cmp[w].hit != null)), p11c);
  await A.p.context().close();
  // B：今までの文（__PRG2_OFF）。同じ試合になるか（P2 の表示の入り切り）
  const B = await liveRun(b, 'B', true, false); await B.p.context().close();
  R.data.onoff = { A: { key: A.fin.key, rows: sha(A.fin.rowsJ), hash: sha(A.fin.hash), rcnt: A.fin.rcnt, steps: A.L.steps }, B: { key: B.fin.key, rows: sha(B.fin.rowsJ), hash: sha(B.fin.hash), rcnt: B.fin.rcnt, steps: B.L.steps, errs: B.errs.slice(0, 3) } };
  R.data.onoff.A.stepRand = A.fin.stepRand; R.data.onoff.A.plRand = A.fin.plRand; R.data.onoff.B.stepRand = B.fin.stepRand;
  // D44：前の数え方（種をまき直さない stepRand）を同じ回で測って参考に残す（合否には使わない）。A0＝表示の入り、B0＝切り
  const A0 = await liveRun(b, 'A0', false, false, false); await A0.p.context().close(); const B0 = await liveRun(b, 'B0', true, false, false); await B0.p.context().close();
  R.data.onoff.reseed = '測る lvStep の直前に window.__reseed(\'step\'＋手の番号)（A・B・C）';
  R.data.onoff.old = { A0: { rows: sha(A0.fin.rowsJ), hash: sha(A0.fin.hash), steps: A0.L.steps, done: A0.L.done, stepRand: A0.fin.stepRand, rcnt: A0.fin.rcnt }, B0: { rows: sha(B0.fin.rowsJ), hash: sha(B0.fin.hash), steps: B0.L.steps, done: B0.L.done, stepRand: B0.fin.stepRand, rcnt: B0.fin.rcnt },
    sameStepRand: A0.fin.stepRand === B0.fin.stepRand, sameRows: A0.fin.rowsJ === B0.fin.rowsJ && A0.fin.hash === B0.fin.hash, rowsSameAsA: A0.fin.rowsJ === A.fin.rowsJ };
  const DA = await days3(b, false), DB = await days3(b, true), sd = jdiff(JSON.parse(DA.save), JSON.parse(DB.save), '', []), sdBad = sd.filter(x => !SAVEPATHS_OK.some(re => re.test(x)));
  R.data.onoff.days3 = { A: { sim: DA.sim, ui: DA.ui, hash: sha(DA.hash), hashAfterText: sha(DA.hashAfterText), save: sha(DA.save), tx: DA.tx, idbWait: DA.idbWait, errs: DA.errs }, B: { sim: DB.sim, ui: DB.ui, hash: sha(DB.hash), save: sha(DB.save), idbWait: DB.idbWait, errs: DB.errs }, saveDiff: sd, saveDiffBad: sdBad };
  const liveOk = A.fin.rowsJ === B.fin.rowsJ && A.fin.hash === B.fin.hash && A.L.steps === B.L.steps && A.fin.stepRand === B.fin.stepRand && A.fin.plRand === 0;
  const daysOk = DA.hash === DB.hash && DA.hash === DA.hashAfterText && JSON.stringify(DA.sim) === JSON.stringify(DB.sim) && sdBad.length === 0 && DA.tx > 0;
  C('P2-display-onoff', '新しい文の表示の入り（A）と切り（B：__PRG2_OFF）で、(1) 同じ生中継の試合の記録・状態のハッシュ・進めた数・1球の処理の中で引いた乱数の数が同じ、PRG2 の道（prg2LiveWhy）の中で引いた乱数 0、(2) 3日（state_hash と同じ進め方）の状態のハッシュ・1日の処理の中で引いた乱数の数・セーブの文字（実時間の欄 SAVEPATHS_OK だけ除く）が同じ。Math.random の総数は画面のフレームの数で変わるので参考',
    A.L.done && B.L.done ? liveOk && daysOk : 'UNV', R.data.onoff);
  // D44 の追記 2（O57zh4d の P15 の指摘 5。試験の前に足した厳しくする基準）：Math.random を呼んだ場所。スタックに prg2* の関数（zzci4r の関数と、試験の包み prg2LiveWhy）がある呼び出しが A・B とも 0
  R.data.onoff.caller = { A: A.fin.rcall, B: B.fin.rcall };
  C('P2-display-rand-caller', 'A（入り）と B（切り）の生中継の全部の Math.random の呼び出しのスタックを見て、prg2* の関数（理由の生成 2.0 の道）がある呼び出しが 0。呼んだ関数の上位 15 も残す（まき直しで隠れる画面の層の引き方を見るため）',
    A.L.done && B.L.done && A.fin.rcall && B.fin.rcall ? A.fin.rcall.total > 0 && A.fin.rcall.prg2Any === 0 && B.fin.rcall.prg2Any === 0 : 'UNV', R.data.onoff.caller);
  // C：写真（A と同じ進め方で、途中の守りの球で撮る）
  const Cr = await liveRun(b, 'C', false, true); await Cr.p.context().close();
  R.data.shots = Cr.L.shots; R.data.onoff.C = { rows: sha(Cr.fin.rowsJ), hash: sha(Cr.fin.hash), rcnt: Cr.fin.rcnt, steps: Cr.L.steps };
  C('P2-display-onoff-old(INFO)', '参考（D44）：前の数え方（種をまき直さない）の A0（入り）と B0（切り）の 1球の処理の中で引いた乱数の数・試合の記録・状態のハッシュ。合否には使わない', null, R.data.onoff.old);
  C('P2-shots-same(INFO)', '参考：写真を撮った回（C）も、試合の記録・状態のハッシュが A と同じ', null, { same: Cr.fin.rowsJ === A.fin.rowsJ && Cr.fin.hash === A.fin.hash, rcntA: A.fin.rcnt, rcntC: Cr.fin.rcnt });
  const LN = Cr.L.shots ? Object.entries(Cr.L.shots.lines) : [];
  const lnBad = LN.filter(([, v]) => !v.out.length || !(v.tierWait && v.tierWait.ok) || v.out.some(o => !o.found || o.one || o.trunc || (o.over && o.over.length)));
  C('P13-trk-lines', '球跡タブの理由の文（縦 412・390・360・320 × 短文・標準・詳細。ドット文字の行）：段の頭つきで描いた行をつなぐと文になり、1文字だけの行・省略（…）・パネルの幅のはみ出しが無い', Cr.L.shots ? LN.length === 12 && lnBad.length === 0 : 'UNV',
    { n: LN.length, bad: lnBad.map(([k, v]) => ({ k, out: v.out.map(o => ({ found: o.found, one: o.one, trunc: o.trunc, over: o.over, lines: o.lines, text: o.text.slice(0, 40) })) })).slice(0, 6), files: Cr.L.shots && Cr.L.shots.files });
  await b.close();
  const cnt = {}; for (const c of R.checks) cnt[c.st] = (cnt[c.st] || 0) + 1; R.summary = cnt; put(); console.log('SUMMARY ' + JSON.stringify(cnt)); process.exit(0);
})().catch(e => { console.error('ERR', e && e.stack || e); R.err = String(e && e.stack || e); put(); process.exit(1); });
