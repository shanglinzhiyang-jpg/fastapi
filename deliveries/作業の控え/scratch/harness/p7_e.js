// 物理 P7（E1〜E4・D1 のブラウザ）：物理エンジン（試験版）の画面を、実際のブラウザ（縦 412×915・dpr 2）で確かめる
// node p7_e.js <html> <headlessDir> <workDir> <out.json>
// E1：メニューのタイル「物理エンジン」をタップ → モードを選ぶ（確認の窓：試験版・版・既知の差・セーブに入る）→ セーブのモード・版・extras が、
//     そのセーブを読んだヘッドレスの getPhysicsStatus と同じ。やめるを選ぶと変わらない。legacy にもどすとセーブの項目が消える。メニューを開くだけでは状態は変わらない
// E2：physics-v1 の自分の試合（試合采配・1打席ずつ）：球跡タブのパネルの値が、その打席の物理の記録（試験が別に探したもの）と同じ。記録のない打席は「記録なし」。
//     表示 ON・OFF で、同じセーブ・同じ種から最後まで進めた結果（セーブの中身・物理の記録・揮発の記録）が同じ
// E3：物理の分析の画面の表の値が window.__bp7ui.fielding() と同じ。打者・球場は試験が記録から数えなおした値とも同じ
// D1：ブラウザの1日の処理の途中（捕球と送球のあと 'fielded'）で失敗させると、進める前と1文字も変わらない
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), crypto = require('crypto');
const [file, hdir, wdir, outF, pqA] = process.argv.slice(2), PQ = fs.readFileSync(path.resolve(pqA || path.join(__dirname, '../out/r76/pq_state.json')), 'utf8'); // 試合のあるセーブ（シーズンの途中・126日目・legacy）。E2・E3・D1-B はこれに physics-v1 を設定して使う（新しいゲームの1日目には試合がない）
fs.mkdirSync(wdir, { recursive: true });
const R = []; const T = (id, d, ok, v) => { const s = ok === true ? 'PASS' : ok === false ? 'FAIL' : ok; R.push({ id, d, st: s, v }); console.log(`${s} ${id} ${d} ${JSON.stringify(v === undefined ? null : v).slice(0, 1500)}`); fs.writeFileSync(outF, JSON.stringify({ R }, null, 1)); };
const hash = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 16);
const POSJ = { P: '投手', C: '捕手', '1B': '一塁手', '2B': '二塁手', '3B': '三塁手', SS: '遊撃手', LF: '左翼手', CF: '中堅手', RF: '右翼手' };
const CODEJ = { '1B': '単打', '1B内': '内野安打', '2B': '二塁打', '2B規': '二塁打（エンタイトル）', '3B': '三塁打', HR: '本塁打', GO: 'ゴロでアウト', FO: 'フライでアウト', LO: 'ライナーでアウト', FC: '野手選択', ROE: '失策で出塁', FOUL: 'ファウル' };
const TYPEJ = { GB: 'ゴロ', LD: 'ライナー', FB: 'フライ', PU: '内野フライ' };
const BASEJ = ['本塁', '一塁', '二塁', '三塁', '本塁'];
const dirT = ph => !Number.isFinite(ph) ? '記録なし' : Math.abs(ph) < 0.5 ? 'センター方向 0°' : `${ph > 0 ? '一塁側' : '三塁側'} ${Math.abs(ph).toFixed(1)}°`;
// 記録から、画面に出るはずの値（単位つき）を試験の側で作る
const expectOf = r => { const g = r.gen || {}, ph = r.phys || {}, pl = r.play || {}, fx = pl.fx || null;
  return [Number.isFinite(g.vKmh) ? `${g.vKmh.toFixed(1)} km/h` : '記録なし', Number.isFinite(g.th) ? `${g.th.toFixed(1)}°（${TYPEJ[g.type] || g.type || '?'}）` : '記録なし', dirT(g.ph),
    Number.isFinite(ph.hang) ? `${ph.hang.toFixed(2)} 秒` : '記録なし', pl.prim ? (POSJ[pl.prim] || pl.prim) : 'なし（野手がふれない打球）',
    fx && Array.isArray(fx.th) ? (fx.th.length ? fx.th.map(t => `${POSJ[t[0]] || t[0]}→${BASEJ[t[1]] || '?'}`).join('、') : 'なし') : '記録なし（この版より前の記録）', pl.code ? `${CODEJ[pl.code] || pl.code}（${pl.code}）` : '記録なし']; };
// det：画面のフレーム（requestAnimationFrame）を止め、時計を決まった値にする（lib.js の boot の det と同じ）。__TM_DET_RESET で乱数・時計・回数をはじめにもどす。
// ブラウザでは試合と画面が同じ Math.random を使うので、フレームの数が回ごとに違うと試合の結果も変わる。表示 ON・OFF の比べ（E2-4）は det にして、
// 試験が同じ回数だけ画面を描く（__p7frame）ことで、ちがいを「パネルを描くかどうか」だけにする
const INIT_SEED = a => { const [s, det] = Array.isArray(a) ? a : [a, false]; window.__TM_SEED = s; let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } let x = h || 1, t = 0; window.__mrN = 0; Math.random = () => { window.__mrN++; x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
  window.__TM_DET_RESET = () => { x = h || 1; t = 0; window.__mrN = 0; };
  if (det) { window.__TM_DET = 1; window.requestAnimationFrame = () => 0; const t0 = 1795000000000; performance.now = () => (t += 0.01); const RD = Date; class FD extends RD { constructor(...q) { if (q.length) super(...q); else super(t0 + Math.floor(t)); } static now() { return t0 + Math.floor(t); } } window.Date = FD; }
  // ホストの frame() と同じ：k 回 G.update() のあと、いちばん上の不透明なシーンから描く（縦画面はシーンの draw の中の ptFrame が PT のキャンバスに描く）
  window.__p7frame = k => { const G = window.__game; if (!window.__p7hc) window.__p7hc = document.createElement('canvas').getContext('2d'); const hc = window.__p7hc;
    for (let i = 0; i < k; i++) { try { if (G.stack.length) G.update(); } catch (e) { console.error('[test] update', e); } }
    const S = G.stack; if (!S.length) return; let i = S.length - 1; while (i > 0 && !S[i].opaque) i--;
    for (let j = Math.max(0, i); j < S.length; j++) { hc.save(); hc.setTransform(2, 0, 0, 2, 0, 0); try { S[j].draw(hc, G); } catch (e) { console.error('[test] draw', e); } hc.restore(); } }; };
// 物理の記録の印（BP2.mark）には、処理にかかった時間（ms と agg.play.ms：performance.now の差）が入る。時間は回ごとに変わる計測値で試合の結果ではないので、
// 回どうしをくらべるときは除く（前の段階の比べと同じ「時間の欄は除く」）。除く前の印（bpmAll）と時間の値（ms）も記録して出す
const CAP = `(function(){ const G = window.__game, st = G.state; svBefore(st); const j = JSON.stringify(st); svAfter(st); const m = BP2.mark(), all = JSON.stringify(m), ms = { top: m.ms, play: null };
  const c = JSON.parse(all); if (c && !c.empty) { delete c.ms; if (c.agg) { const a = JSON.parse(c.agg); if (a && a.play) { ms.play = a.play.ms; delete a.play.ms; } c.agg = JSON.stringify(a); } }
  return { h: j, vol: JSON.stringify(hmVolatile(), (k, v) => v instanceof Map ? [...v] : v), bpm: JSON.stringify(c), bpmAll: all, ms }; })()`;
let browser = null;
async function page(seed, hitOn, det) {
  const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage(); p.setDefaultTimeout(180000); const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + (e.stack || e.message).slice(0, 600)));
  p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 400)); });
  await p.addInitScript(INIT_SEED, [seed, !!det]);
  await p.addInitScript(on => { window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { }; try { if (on != null) localStorage.setItem('dotnpb_dsgn_p7hit', on ? '1' : '0'); } catch (e) { } }, hitOn);
  await p.goto('file://' + path.resolve(file), { waitUntil: 'load', timeout: 300000 }); await p.waitForTimeout(1500);
  const W = ms => p.waitForTimeout(ms || 600);
  const ev = src => p.evaluate(s => { const r = window.__tmEval(s); return r === undefined ? null : JSON.parse(JSON.stringify(r)); }, src);
  const modal = () => p.evaluate(() => { const sc = window.__game.ui(), m = sc && sc.modal; return m ? { kind: m.kind, title: String(m.title || ''), items: (m.items || []).map(i => ({ label: String(i && i.label || ''), right: i && i.right != null ? String(i.right) : '', sub: i && i.sub ? String(i.sub) : '' })), note: String(m.note || ''), lines: (m.lines || []).map(String), kmp: m.kmp ? m.kmp.key : null } : null; });
  const waitModal = async (re, ms = 8000) => { for (let t = 0; t < ms; t += 200) { const m = await modal(); if (m && re.test(m.title)) return m; await W(200); } return await modal(); };
  // キャンバスの押せる所（PT.hits）を、ページの座標にして押す（画面のタップと同じ）
  const hits = pred => p.evaluate(src => { const PT = window.__tmEval('PT'), f = new Function('h', 'PT', 'return ' + src), rc = PT.el.getBoundingClientRect(), sx = rc.width / PT.W;
    return (PT.hits || []).filter(h => f(h, PT)).sort((a, b) => a.y - b.y || a.x - b.x).map(h => ({ x: h.x, y: h.y, w: h.w, h: h.h, px: rc.left + (h.x + h.w / 2) * sx, py: rc.top + (h.y + h.h / 2) * sx })); }, pred);
  const tap = async h => { await p.mouse.click(h.px, h.py); await W(700); };
  const tapItem = async i => { const L = await hits('h.always && h.x === 12 && h.w >= PT.W - 90'); if (!L[i]) return false; await tap(L[i]); return true; };
  const closeInfo = async () => { const m0 = await modal(); await p.mouse.click(206, 864); await W(800); const m1 = await modal(); if (m1 && m0 && m1.kind === m0.kind && m1.title === m0.title) { await p.evaluate(() => window.__game.ui().endModal(0)); await W(500); } };
  const shot = async name => { await p.screenshot({ path: path.join(wdir, name + '.png') }); };
  return { ctx, p, errs, W, ev, modal, waitModal, hits, tap, tapItem, closeInfo, shot };
}
async function newGame(P) {
  await P.p.evaluate(() => { for (const id of ['title', 'newgame']) { const e = document.getElementById(id); if (e) e.classList.add('hide'); } try { window.__TitleFX.stop(); } catch (e) { }
    const st = { v: 1, solo: 1, name: '検証 監督', day: 1, clock: { min: 420 }, money: 1000000, fame: 0, fans: 0, stamina: 100, maxStamina: 100, life: { stress: 15, hunger: 70 }, profile: { familyName: '検証', givenName: '監督', age: 45, gender: 'm' }, look: { hair: 'short', hairColor: 'black', skin: 'fair' }, flags: {}, route: 'mgr', evInit: 'off', mode: 'mgr', realRoster: true, mgrTeam: 'G' };
    const G = window.__game; G.state = st; G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); return true; });
  await P.W(4000); await closeAll(P);
}
async function loadState(P, txt) {
  await P.p.evaluate(j => { for (const id of ['title', 'newgame']) { const e = document.getElementById(id); if (e) e.classList.add('hide'); } try { window.__TitleFX.stop(); } catch (e) { } const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, txt);
  await P.W(3000); await closeAll(P);
}
async function closeAll(P) { for (let i = 0; i < 16; i++) { const m = await P.modal(); if (!m) { await P.W(700); if (!(await P.modal())) break; continue; } await P.p.evaluate(() => { const sc = window.__game.ui(), m = sc.modal; sc.modal = null; try { m.res(m.kind === 'pick' ? 0 : 0); } catch (e) { } }); await P.W(600); } }
const browserSave = P => P.p.evaluate(() => { const st = window.__game.state; window.__tmEval('svBefore')(st); const j = JSON.stringify(st); window.__tmEval('svAfter')(st); return j; });
function hlStatus(txt, tag) { const f = path.join(wdir, tag + '.json'); fs.writeFileSync(f, txt); const { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js'); const H = new DotHeadless({ seed: 1, quiet: true }); const r = H.loadSave(f); const s = H.getPhysicsStatus(); return { load: r.ok, warnings: r.warnings, mode: s.mode, saveVer: s.saveVer, extras: s.extras, modeOk: s.modeOk, model: s.model }; }

(async () => {
  browser = await chromium.launch({ args: ['--js-flags=--max-old-space-size=6144'] });
  let physTxt = null;
  const MODE = process.env.P7_MODE || 'physics-v1', SUB = MODE === 'physics-v1' ? '' : 'S'; // P7_MODE=shadow：試合の画面（E2・E3）だけを shadow で回す（E1・D1-B は physics-v1 の回で確かめる）
  const TT = (id, d, ok, v) => T(SUB ? id + SUB : id, SUB ? `【${MODE}】` + d : d, ok, v);
  // ================= E1 =================
  if (!SUB) try {
    const P = await page(5, null); await newGame(P);
    const m0 = await P.p.evaluate(() => { const N = window.__game.state.npb; return { mode: window.__bp2.modeOf(N).mode, inSave: 'bpMode' in N, ui: !!(window.__bp7ui && window.__bp7ui.menu), ver: window.__bp7ui && window.__bp7ui.ver }; });
    const h0 = hash(await browserSave(P)), mr0 = await P.p.evaluate(() => window.__mrN);
    await P.p.evaluate(() => window.__tmEval('soloMenu')(window.__game.ui())); await P.W(1500); await P.shot('e1_menu_412');
    const tiles = await P.hits('h.h === 76'), mm = await P.modal();
    const wc = {}; for (const t of tiles) wc[t.w] = (wc[t.w] || 0) + 1; const gw = Number(Object.keys(wc).sort((a, b) => wc[b] - wc[a])[0]), grid = tiles.filter(t => t.w === gw); // 格子のタイル（いちばん多い幅）だけを、上から・左からの順に。最後が「遊び方」、その前が「物理エンジン」
    let ok = grid.length >= 8 && mm && mm.kmp === 'menu'; if (ok) await P.tap(grid[grid.length - 2]);
    const m1 = await P.waitModal(/物理エンジン（試験版）/); await P.shot('e1_physmenu_412');
    const h1 = hash(await browserSave(P)), mr1 = await P.p.evaluate(() => window.__mrN);
    T('P7-E1-1', '新しいゲームは legacy（セーブにモードの項目なし）。メニューに「物理エンジン」のタイル（遊び方の前）があり、タップすると「物理エンジン（試験版）」の選択が開き、legacy に ✓。メニューと選択を開くだけでは、セーブの中身は変わらず、画面は Math.random を引かない',
      m0.mode === 'legacy' && !m0.inSave && m0.ui && ok && !!m1 && m1.title === '物理エンジン（試験版）' && m1.items.length === 8 && m1.items[0].right === '✓' && m1.items[2].right === '' && h0 === h1 && mr0 === mr1 && /いま：legacy/.test(m1.note),
      { m0, tiles: tiles.length, grid: grid.length, menu: mm && mm.kmp, title: m1 && m1.title, items: m1 && m1.items.map(i => i.label + (i.right ? '[' + i.right + ']' : '')), note: m1 && m1.note, sameSave: h0 === h1, mathRandom: [mr0, mr1] });
    // shadow を選んで「やめる」：変わらない
    await P.tapItem(1); let ci = await P.waitModal(/shadow を選ぶ前に/); await P.closeInfo(); let cp = await P.waitModal(/shadow にしますか/); await P.tapItem(1); const mBack = await P.waitModal(/物理エンジン（試験版）/);
    const afterCancel = await P.p.evaluate(() => { const N = window.__game.state.npb; return { mode: window.__bp2.modeOf(N).mode, inSave: 'bpMode' in N }; });
    T('P7-E1-2', 'shadow を選ぶと確認の窓（試験版・版・既知の差）→「shadow にしますか」で「やめる」を選ぶと、モードは legacy のまま（セーブに項目なし）で、選択にもどる',
      !!ci && ci.title === 'shadow を選ぶ前に' && !!cp && cp.title === 'shadow にしますか' && afterCancel.mode === 'legacy' && !afterCancel.inSave && !!mBack && mBack.title === '物理エンジン（試験版）', { info: ci && ci.title, confirm: cp && cp.items.map(i => i.label), afterCancel });
    // physics-v1 を選ぶ（確認の窓の中身）
    await P.tapItem(2); ci = await P.waitModal(/physics-v1 を選ぶ前に/); await P.shot('e1_confirm_412');
    const known = await P.ev('BP7_KNOWN.map(k => ({ h: k.h, src: k.src }))'), ver = await P.ev('BP4_VER.model'), joined = (ci && ci.lines || []).join('');
    const kOk = known.every(k => joined.includes(k.h) && joined.includes(k.src));
    await P.closeInfo(); cp = await P.waitModal(/physics-v1 にしますか/); await P.tapItem(0); const m2 = await P.waitModal(/物理エンジン（試験版）/); await P.shot('e1_physmenu_v1_412');
    const s2 = await P.p.evaluate(() => { const N = window.__game.state.npb; return { mode: window.__bp2.modeOf(N).mode, bpMode: N.bpMode, bpModeVer: N.bpModeVer, extras: N.bpExtras || null }; });
    T('P7-E1-3', 'physics-v1 を選ぶと、確認の窓に「試験版」・版（bp-1.1）・セーブに入ること・既知の差（BP7_KNOWN の全項目の見出しと出典）が出る。「physics-v1 にする」でセーブのモードが physics-v1・bp-1.1 になり、選択の ✓ と「いま：」が physics-v1 になる',
      !!ci && /これは試験版です/.test(joined) && joined.includes(ver) && ver === 'bp-1.1' && /セーブに入り/.test(joined) && kOk && known.length >= 6 && s2.mode === 'physics-v1' && s2.bpMode === 'physics-v1' && s2.bpModeVer === 'bp-1.1' && !!m2 && m2.items[2].right === '✓' && /いま：physics-v1（bp-1.1）/.test(m2.note),
      { ver, known: known.length, knownOk: kOk, lines: (ci && ci.lines || []).slice(0, 6), s2, note: m2 && m2.note });
    // 追加プレー（bunt・doubleoff）
    await P.tapItem(3); const mx = await P.waitModal(/追加プレー（physics-v1）/); await P.tapItem(3); const m3 = await P.waitModal(/物理エンジン（試験版）/);
    const s3 = await P.p.evaluate(() => { const N = window.__game.state.npb; return { mode: window.__bp2.modeOf(N).mode, bpModeVer: N.bpModeVer, extras: N.bpExtras || null }; });
    const t3 = await browserSave(P), hs3 = hlStatus(t3, 'e1_v1x');
    T('P7-E1-4', '追加プレーで「bunt・doubleoff」を選ぶと、セーブの extras が bunt・doubleoff になる。そのブラウザのセーブをヘッドレスで読むと、getPhysicsStatus のモード・版・extras が画面で選んだものと同じ（modeOk）',
      !!mx && s3.mode === 'physics-v1' && JSON.stringify((s3.extras || []).slice().sort()) === '["bunt","doubleoff"]' && hs3.load && hs3.mode === 'physics-v1' && hs3.saveVer === 'bp-1.1' && JSON.stringify((hs3.extras || []).slice().sort()) === '["bunt","doubleoff"]' && hs3.modeOk !== false && !!m3 && m3.items[3].right === 'bunt・doubleoff',
      { picker: mx && mx.items.map(i => i.label), s3, headless: hs3, right: m3 && m3.items[3].right });
    // legacy にもどす → 項目が消える → ヘッドレスも legacy
    await P.tapItem(0); ci = await P.waitModal(/legacy を選ぶ前に/); const legLines = (ci && ci.lines || []).join(''); await P.closeInfo(); cp = await P.waitModal(/legacy にしますか/); await P.tapItem(0); await P.waitModal(/物理エンジン（試験版）/);
    const s4 = await P.p.evaluate(() => { const N = window.__game.state.npb; return { mode: window.__bp2.modeOf(N).mode, inSave: 'bpMode' in N, ver: 'bpModeVer' in N, extras: 'bpExtras' in N }; });
    const hs4 = hlStatus(await browserSave(P), 'e1_leg');
    T('P7-E1-5', 'legacy を選びなおすと（確認の窓には既知の差を出さない）、セーブからモード・版・extras の項目が消え、ヘッドレスで読んでも legacy',
      !!ci && !/既知の差/.test(legLines) && s4.mode === 'legacy' && !s4.inSave && !s4.ver && !s4.extras && hs4.mode === 'legacy', { s4, headless: hs4 });
    // E2 用：physics-v1（追加プレーなし）にして、もどる
    await P.tapItem(2); await P.waitModal(/physics-v1 を選ぶ前に/); await P.closeInfo(); await P.waitModal(/physics-v1 にしますか/); await P.tapItem(0); await P.waitModal(/物理エンジン（試験版）/);
    // 表示の ON・OFF の項目（端末だけ）
    const hb = hash(await browserSave(P)); await P.tapItem(6); await P.waitModal(/物理エンジン（試験版）/); const lsv = await P.p.evaluate(() => { try { return localStorage.getItem('dotnpb_dsgn_p7hit'); } catch (e) { return 'ERR'; } }), ha = hash(await browserSave(P));
    await P.tapItem(6); await P.waitModal(/物理エンジン（試験版）/); const lsv2 = await P.p.evaluate(() => localStorage.getItem('dotnpb_dsgn_p7hit'));
    T('P7-E1-6', '「試合の画面の打球の値」の ON・OFF は端末だけ（localStorage の dotnpb_dsgn_p7hit）で、セーブの中身は変わらない', lsv === '0' && lsv2 === '1' && hb === ha, { after1: lsv, after2: lsv2, saveSame: hb === ha });
    await P.tapItem(7); await P.W(800); const mEnd = await P.modal();
    physTxt = await browserSave(P); const hs5 = hlStatus(physTxt, 'e1_v1');
    T('P7-E1-7', '「もどる」で閉じる。physics-v1（追加プレーなし）のセーブをヘッドレスで読むと physics-v1・bp-1.1・extras なし。ここまでページのエラーなし', !mEnd && hs5.mode === 'physics-v1' && hs5.saveVer === 'bp-1.1' && (hs5.extras || []).length === 0 && P.errs.length === 0, { modalLeft: mEnd, headless: hs5, errs: P.errs.slice(0, 4) });
    await P.ctx.close();
  } catch (e) { T('P7-E1-ERR', '試験の途中で止まった', false, String(e && e.stack || e).slice(0, 800)); }
  if (!SUB) try {
    // ---- D1（ブラウザ）：捕球と送球のあと（fielded）で失敗 → 進める前と同じ。試合のあるセーブ（PQ）に physics-v1 を設定して（設定の関数は画面の選択と同じ BP2.setMode） ----
    const P = await page(5, null); await loadState(P, PQ); await P.p.evaluate(() => { window.__bp2.setMode(window.__game.state.npb, 'physics-v1'); });
    const d1 = await P.ev(`(function(){ const G = window.__game, st = G.state, N = st.npb; const cap = () => { svBefore(st); const j = JSON.stringify(st); svAfter(st); return { j, vol: JSON.stringify(hmVolatile(), (k, v) => v instanceof Map ? [...v] : v), bpm: JSON.stringify(BP2.mark()) }; };
      let tries = 0, pre, out, l0, d0; for (; tries < 5; tries++) { st.day = num(st.day) + 1; pre = cap(); l0 = N.lastDay; d0 = N.S ? N.S.done : null; BP4.inject('fielded'); out = advance(G); if (BP4_S.inject === null && BP4TXF.n > 0) break; BP4.inject(null); }
      const post = cap(); st.day = num(st.day) - 1; return { tries, same: pre.j === post.j, volSame: pre.vol === post.vol, bpmSame: pre.bpm === post.bpm, nSame: st.npb === N, lastDay: [l0, N.lastDay], done: [d0, N.S ? N.S.done : null], notes: out ? (out.notes || []).map(t => String(t).slice(0, 120)) : null, info: (() => { const I = window.__bp4tx.info(), x = I.log && I.log.length ? I.log[I.log.length - 1] : null; return { n: I.n, last: x ? JSON.parse(JSON.stringify(x)) : null }; })(), cause: (() => { const I = window.__bp4tx.info(); return I.log && I.log.length ? I.log[I.log.length - 1].cause : null; })() }; })()`);
    T('P7-D1-B', 'ブラウザの1日の処理（advance）の途中、捕球と送球のあと（fielded）で物理の失敗を起こすと（障害注入）、ゲームの状態・揮発の記録・物理の記録が進める前と1文字も変わらず、その日は終わらない。「物理エンジンのエラー」のおしらせ（BP3_COMMIT）',
      d1 && d1.same && d1.volSame && d1.bpmSame && d1.nSame && d1.lastDay[0] === d1.lastDay[1] && d1.done[0] === d1.done[1] && d1.notes && d1.notes.some(t => /物理エンジンのエラー/.test(t)) && d1.cause === 'BP3_COMMIT', d1);
    await P.ctx.close();
  } catch (e) { T('P7-D1-ERR', '試験の途中で止まった', false, String(e && e.stack || e).slice(0, 800)); }
  // ================= E2：試合の画面 =================
  // 写真のために球跡タブの下（P7 のパネル）まで動かす：外側（lv:main）と球跡タブの中身の枠（lv4:trk）を、1回描いたあとでそれぞれの一番下（max）に合わせ、もう1回描く。
  // どの回も同じ所で同じ2回だけ描く（前の版は lv:main だけを動かしていて、写真にパネルが写っていなかった）
  const TOEND = () => { const PT = window.__tmEval('PT'); PT.scroll['lv:main'] = 3000; PT.scroll['lv4:trk'] = 3000; window.__p7frame(0); for (const k of ['lv:main', 'lv4:trk']) { const r = (PT._regs || []).find(r => r.key === k); if (r) { PT.scroll[k] = r.max; PT.vel[k] = 0; } } window.__p7frame(0); };
  const liveRun = async (hitOn, collect) => {
    const P = await page(7, hitOn, true); await loadState(P, PQ); await P.p.evaluate(m => { window.__bp2.setMode(window.__game.state.npb, m); window.__TM_DET_RESET(); }, MODE);
    await P.p.evaluate(() => { const ev = window.__tmEval, G = window.__game, sc = G.ui(), N = G.state.npb; window.__lv = null; window.__lvP = ev('kmLiveRound')(sc, G, N); });
    await P.W(2500);
    for (let k = 0; k < 10; k++) { await P.p.evaluate(() => window.__p7frame(2)); const lv = await P.p.evaluate(() => !!(window.__lv && !window.__lv.pre)); const m = await P.modal(); if (!m) { if (lv) break; await P.W(1200); continue; }
      if (m.title === '試合前の作戦ボード') { const idx = Math.max(0, m.items.findIndex(t => /試合開始/.test(t.label))); await P.p.evaluate(i => window.__game.ui().endModal(i), idx); } else await P.p.evaluate(() => window.__game.ui().endModal(0)); await P.W(1200); }
    const started = await P.p.evaluate(() => !!window.__lv);
    if (!started) { await P.ctx.close(); return { err: 'live did not start' }; }
    await P.p.evaluate(() => { const ev = window.__tmEval, V = window.__lv; try { ev('lvSet')(V.N).mode = 'manual'; } catch (e) { } V.autoPlay = false; V.tab = 'trk';
      if (!window.__p7txOn) { window.__p7txOn = 1; window.__tmEval('(function(){ const f = tx; tx = function (c, s) { if (window.__p7tx) window.__p7tx.push(String(s)); return f.apply(this, arguments); }; return 1; })()'); } });
    const rows = []; let pa = 0, shotDone = 0;
    for (; pa < 400; pa++) {
      const r = await P.p.evaluate(async (collect) => { const ev = window.__tmEval, V = window.__lv; if (!V || V.done) return { done: true };
        const n0 = BP2_S_n(); function BP2_S_n() { return window.__tmEval('BP2_S').n; }
        const sc = window.__game.ui(); if (sc.modal) { try { sc.endModal(sc.modal.kind === 'pick' ? 0 : 0); } catch (e) { } }
        await ev('lvStep')(V, 'pa'); if (!V.last) return { skip: true };
        const L = window.__tmEval('BP2_S').log, n1 = BP2_S_n(), e = V.last, half = e.bottom ? '裏' : '表';
        // 試験の側で探す：この打席のあいだに足された記録（i が n0 以上）のうち、同じ打者・投手・回・表裏で、ファウルでない最後のもの
        let mine = null, fouls = 0; for (const x of L) if (x && x.i >= n0 && x.bat === String(e.bid) && x.pit === String(e.pid) && x.inn === e.inn && x.half === half) { if (x.play && x.play.code === 'FOUL') fouls++; else mine = x; }
        const got = window.__bp7ui.recOf(V);
        V.tab = 'trk'; window.__p7tx = collect ? [] : null; window.__p7frame(2); const texts = collect ? window.__p7tx.slice() : null; window.__p7tx = null; // どの回も同じ回数だけ描く（集めるかどうかだけがちがう）
        return { c: e.c, code: e.code, who: e.who, inn: e.inn, bottom: e.bottom, added: n1 - n0, fouls, mine: mine ? JSON.parse(JSON.stringify(mine)) : null, got: got ? { i: got.rec ? got.rec.i : null, why: got.why } : null, texts, done: !!V.done };
      }, collect);
      if (r.done && !r.c) break; if (r.skip) continue;
      rows.push(r);
      if (!shotDone && r.mine && r.mine.play && r.mine.play.fx && r.mine.play.fx.th && r.mine.play.fx.th.length) { await P.p.evaluate(TOEND); if (collect || !hitOn) await P.shot(hitOn ? 'e2_live_trk_on_412' : 'e2_live_trk_off_412'); await P.p.evaluate(() => { const PT = window.__tmEval('PT'); PT.scroll['lv:main'] = 0; PT.scroll['lv4:trk'] = 0; }); shotDone = 1; } // 写真のための描画も、どの回も同じ所で同じ回数
      if (r.done) break;
    }
    if (!shotDone) { await P.p.evaluate(TOEND); if (collect || !hitOn) await P.shot(hitOn ? 'e2_live_trk_on_412' : 'e2_live_trk_off_412'); }
    // 試合が終わるまで待つ（kmLiveRound の終わり：ほかの試合・日の終わりの処理）
    for (let k = 0; k < 60; k++) { const d = await P.p.evaluate(() => { window.__p7frame(2); const V = window.__lv; const sc = window.__game.ui(); if (sc && sc.modal) { try { sc.endModal(0); } catch (e) { } } return !V || V.done; }); if (d) break; await P.W(500); }
    await P.p.evaluate(async () => { try { await Promise.race([window.__lvP, new Promise(r => setTimeout(r, 20000))]); } catch (e) { } });
    await P.W(1500); for (let k = 0; k < 10; k++) { await P.p.evaluate(() => window.__p7frame(2)); const m = await P.modal(); if (!m) break; await P.p.evaluate(() => window.__game.ui().endModal(0)); await P.W(500); }
    const cap = await P.ev(CAP), mr = await P.p.evaluate(() => window.__mrN);
    const out = { rows, pa: rows.length, final: { state: hash(cap.h), vol: hash(cap.vol), bpm: hash(cap.bpm), bpmAll: hash(cap.bpmAll), ms: cap.ms }, mathRandom: mr, errs: P.errs.slice(0, 5) };
    if (collect === 'ana') out.ana = await analysis(P);
    await P.ctx.close(); return out;
  };
  async function analysis(P) {
    // E3：物理の分析の画面（4つのタブ）
    await P.p.evaluate(() => { const sc = window.__game.ui(); window.__p7anaP = window.__bp7ui.analysis(sc, window.__game.state.npb); }); await P.W(800); await P.p.evaluate(() => window.__p7frame(1));
    const res = { tabs: [] };
    const F = await P.p.evaluate(() => JSON.parse(JSON.stringify(window.__bp7ui.fielding())));
    // 試験の側で、記録から打者と球場を数えなおす
    res.recount = await P.p.evaluate(() => { const L = window.__tmEval('BP2_S').log, HIT = { '1B': 1, '1B内': 1, '2B': 1, '2B規': 1, '3B': 1 }, B = {}, K = {};
      for (const r of L) { if (!r || r.kind !== 'R' || !r.play || !r.play.ok || !r.play.fx || !r.play.fx.cr || r.play.code === 'FOUL') continue; const g = r.gen || {}, hr = r.play.code === 'HR' ? 1 : 0;
        if (r.bat) { const b = B[r.bat] || (B[r.bat] = { n: 0, h: 0, hr: 0, v: 0, vn: 0 }); b.n++; b.h += (HIT[r.play.code] || hr) ? 1 : 0; b.hr += hr; if (Number.isFinite(g.vKmh)) { b.v += g.vKmh; b.vn++; } }
        const pk = r.park && r.park.name ? r.park.name : '（球場の名前の記録なし）', k = K[pk] || (K[pk] = { n: 0, hr: 0, fly: 0 }); k.n++; k.hr += hr; if (g.type === 'FB' || g.type === 'LD') k.fly++; }
      return { B, K }; });
    const recBat = F.batters.every(b => { const x = res.recount.B[b.id]; return x && x.n === b.n && x.h === b.hits && x.hr === b.HR && (b.vAvg == null ? x.vn === 0 : Math.abs(x.v / x.vn - b.vAvg) < 0.051); }) && Object.keys(res.recount.B).length === F.battersTotal;
    const recPark = F.parks.every(k => { const x = res.recount.K[k.name]; return x && x.n === k.n && x.hr === k.HR && x.fly === k.fly; }) && Object.keys(res.recount.K).length === F.parks.length;
    res.recBat = recBat; res.recPark = recPark; res.F = { n: F.n, mode: F.mode, batters: F.batters.length, battersTotal: F.battersTotal, parks: F.parks.length };
    const expRows = k => k === 0 ? ['P', 'C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF'].map(p => { const q = F.byPos[p]; return [POSJ[p], String(q.chances), String(q.PO), String(q.A), String(q.E), q.reactAvg == null ? '記録なし' : q.reactAvg.toFixed(2)]; })
      : k === 1 ? Object.keys(F.groundByDir).map(Number).sort((a, b) => a - b).slice(0, 4).map(d => [d < 0 ? `三塁側 ${-(d + 15)}〜${-d}°` : `一塁側 ${d}〜${d + 15}°`, String(F.groundByDir[String(d)].n)]) /* 画面の区間の名前（側の名前と 0〜45°）。値は getFieldingPhysics と同じものを比べる */
      : k === 2 ? F.batters.slice(0, 6).map(b => [b.name || b.id, String(b.n), b.vAvg == null ? '記録なし' : b.vAvg.toFixed(1), b.thAvg == null ? '記録なし' : b.thAvg.toFixed(1), String(b.hits), String(b.HR)])
      : F.parks.slice(0, 4).map(p => [p.name, String(p.n), String(p.HR), String(p.fly), p.carryAvg == null ? '記録なし' : p.carryAvg.toFixed(1)]);
    for (let k = 0; k < 4; k++) {
      await P.p.evaluate(k => { const m = window.__game.ui().modal; if (m && m.kmp) m.kmp.st.tab = k; }, k); await P.W(500);
      const texts = await P.p.evaluate(() => { window.__p7frame(0); window.__p7tx = []; window.__p7frame(0); const t = window.__p7tx.slice(); window.__p7tx = null; return t; }); // 1回目でタブの切りかえを反映し、2回目の描画の文字を集める
      const rowsE = expRows(k), miss = [];
      for (const cells of rowsE) { let found = false; for (let i = 0; i < texts.length && !found; i++) if (texts[i] === cells[0] || texts[i].startsWith(cells[0].slice(0, 4))) { let j = i + 1, ok = true; for (const cell of cells.slice(1)) { while (j < texts.length && texts[j] !== cell && j < i + 12) j++; if (texts[j] !== cell) { ok = false; break; } j++; } if (ok) found = true; } if (!found) miss.push(cells.join('|')); }
      await P.shot(`e3_ana_tab${k}_412`);
      res.tabs.push({ k, rows: rowsE.length, miss, nTexts: texts.length });
    }
    await P.p.evaluate(() => { const sc = window.__game.ui(); if (sc.modal) sc.endModal(-1); });
    return res;
  }
  try {
    
    const A = await liveRun(true, 'ana');
    if (A.err) throw new Error(A.err);
    const withRec = A.rows.filter(r => r.mine), noRec = A.rows.filter(r => !r.mine);
    const linkOk = A.rows.every(r => r.got && (r.mine ? r.got.i === r.mine.i : r.got.i == null));
    const textBad = []; for (const r of A.rows) { if (!r.texts) continue; if (r.mine) { const ex = expectOf(r.mine); const miss = ex.filter(s => !r.texts.includes(s)); if (miss.length) textBad.push({ who: r.who, code: r.code, miss, sample: r.texts.filter(t => /km|°|秒|→|（/.test(t)).slice(0, 12) }); } else if (!r.texts.includes('記録なし')) textBad.push({ who: r.who, code: r.code, miss: ['記録なし'] }); }
    TT('P7-E2-1', 'physics-v1 の自分の試合を1打席ずつ最後まで：どの打席も、パネルが結びつけた記録が、試験が別に探した「その打席のあいだに足された・同じ打者・投手・回・表裏の・ファウルでない最後の記録」と同じ（無い打席は無い）',
      A.rows.length > 40 && withRec.length > 10 && noRec.length > 5 && linkOk, { pa: A.rows.length, withRec: withRec.length, noRec: noRec.length, bad: A.rows.filter(r => !(r.got && (r.mine ? r.got.i === r.mine.i : r.got.i == null))).slice(0, 5).map(r => ({ who: r.who, code: r.code, mine: r.mine && r.mine.i, got: r.got })) });
    TT('P7-E2-2', '球跡タブのパネルに描いた文字に、記録の値（速さ km/h・角度 °とゴロなど・方向・滞空 秒・処理した野手・送球先・物理の判定）がそのまま入っている。記録のない打席（三振・四死球など）は「記録なし」',
      textBad.length === 0 && A.rows.every(r => r.texts && r.texts.length > 0), { checked: A.rows.length, bad: textBad.slice(0, 6), example: withRec[0] ? { code: withRec[0].code, expect: expectOf(withRec[0].mine) } : null });
    const noRecWhy = noRec.slice(0, 6).map(r => ({ code: r.code, why: r.got && r.got.why }));
    TT('P7-E2-3', '記録のない打席の理由：三振・四死球などの打席は「インプレーの打球で終わらなかった打席（ファウル n 球の記録だけ…）」か「インプレーの打球でない打席…」', noRec.every(r => r.got && /インプレーの打球/.test(r.got.why || '')), { examples: noRecWhy });
    const B = await liveRun(false, null), C = await liveRun(true, null);
    TT('P7-E2-4', '表示 ON・OFF：同じセーブ・同じ種から自分の試合を最後まで進めた結果（セーブの中身・揮発の記録・物理の記録）が、表示 ON・OFF・ON で同じ（物理の記録の印のうち、処理にかかった時間の欄〈ms〉は計測値なので除く。除く前の値も出す）。Math.random を引いた回数も同じ（画面がゲームの乱数を使わない）。どの回も det（フレームを止め・時計を決め）で、試験が同じ回数だけ描く',
      !B.err && !C.err && A.final.state === B.final.state && A.final.state === C.final.state && A.final.vol === B.final.vol && A.final.bpm === B.final.bpm && A.final.bpm === C.final.bpm && A.mathRandom === B.mathRandom && A.mathRandom === C.mathRandom && A.pa === B.pa,
      { on: A.final, off: B.final, on2: C.final, pa: [A.pa, B.pa, C.pa], mathRandom: [A.mathRandom, B.mathRandom, C.mathRandom], errs: [A.errs, B.errs, C.errs] });
    const ana = A.ana;
    TT('P7-E3-1', '物理の分析の画面（守備・ゴロの方向・打者・球場）：表に描いた値が window.__bp7ui.fielding() と同じ（守備は9人の全部の列、ゴロの方向・打者・球場は上の行）。打者・球場の数は、試験が記録から数えなおした値と同じ',
      !!ana && ana.F.n > 0 && ana.recBat && ana.recPark && ana.tabs.length === 4 && ana.tabs.every(t => t.miss.length === 0), ana);
    TT('P7-E-ERR', 'E2・E3 のあいだ、ページのエラーなし', [A, B, C].every(x => (x.errs || []).length === 0), { errs: [A.errs, B.errs, C.errs] });
  } catch (e) { TT('P7-E2-ERR', '試験の途中で止まった', false, String(e && e.stack || e).slice(0, 800)); }
  await browser.close();
  const pass = R.filter(r => r.st === 'PASS').length, fail = R.filter(r => r.st === 'FAIL').length;
  fs.writeFileSync(outF, JSON.stringify({ R, pass, fail }, null, 1)); console.log(`SUMMARY ${pass}/${pass + fail} PASS`); process.exit(0);
})();
