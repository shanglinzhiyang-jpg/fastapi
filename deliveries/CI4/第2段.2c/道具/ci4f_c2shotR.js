// 時刻について：このファイルのコメントの時刻は、はじめ手で書いていて実際より先の時刻になっていたので、2026-12-07 07:59 に、調べの記録（out/ci4/m/c2probe*）とファイルの保存の時刻から直した（「ごろ」はその前後の記録から決めたもの）。
// （CI4 第2段.2c-1 の写し：work/ci4f/hook2.py が、塗った四角（水色・黄色・灰色・白）・文字の揃えと色・球数の値を足した）
// （CI4 第1段.3 の写し：work/ci4d/txthook.py が、写真の前に描いた文字を *_txt.json に書き出す行を足した）
// CI4 第1段.1（2026-12-07 07:25 ごろ）：場面 D の写真のための版。ci4_c2shot2.js の写しに、守備のときに試合采配の「継投」の指示（lvPickPitcher → 投手を選ぶ画面）で
//   投手主導の救援（環境変数 C2_RELIEF に名前、カンマ区切り）を選ぶ手順だけを足した。利用者が「継投」を押して投手を選ぶのと同じ道で、セーブの値は書きかえない。合否なし（写真と記録だけ）。
//   C2_RINN（既定 3）回以降で、こちらが守っていて守備がおまかせでない最初の球の前に1回だけ選ぶ。選べなかったとき（名前が無い・使えない）はそのまま書く。
//   without のときも同じ状態・同じ手順で選ぶ（手本の json の relief.at と同じ球の番号で選ぶ）。
//   07:49 ごろ足した：「リクエストする？」（際どい判定のビデオ判定）が出ると試合が止まるので、「しない」（lvReviewDo(V, false)）を選んで進める。選んだ回数は reviewsDeclined に書く。
// CI4 第1段 U-1・U-2 の写真 版2（2026-12-07 05:24）：球跡タブの「配球の段」（C2）を、要求・最初のサイン・合意が分かれる場面でも写す。合否なし（写真と、画面が読んだ元のデータの表だけ）。
// 版1（ci4_c2shot.js）の場面は、要求・最初のサイン・合意が全部同じ球だったので、写真では「要求と最初のサインの取りちがえ」が見分けられなかった。
//   また版1の「描いた文字」は、パネルを絵として覚えておく作り（dotPanel）のせいで、配球の段の文字を拾えていなかった（写真には出ている）。
// この道具：canvas_qa と同じ入口で試合を始め（kmLiveRound → 作戦ボード → 開始 → lvStep(V,'inn') を2回）、球跡タブを開いたまま lvStep(V,'pitch') で1球ずつ進める。
//   次の場面を、それぞれ最初に出たときに写す（ゲームの処理は変えない。読むだけ）：
//    A＝こちらが守っていて次の球の判断がある（版1と同じ）
//    B＝次の球の判断で、捕手の要求（1035 の第1候補）と最初のサインがちがう、または首振りがある、または最初のサインが捕手でない
//    C＝次の球の判断が無く、直前の球の記録（final1035）から段を描く場面（実投球の行が出る）
//    D＝（06:25 足した。U-2 の見なおし 指摘2）捕手の要求と最初のサインの値がちがう、または最初のサインが捕手でない（B は首振りだけでも選ばれ、3場面とも要求＝最初のサイン＝合意で取りちがえを見分けられなかった）。
//      次の球の判断（lead）なら監査の要求と initial、直前の球（hist）なら final1035 の要求と記録のサイン（call）を比べる。
//   with モード（CI4 あり）で場面の球の番号を決め、without モード（CI4 なし）は同じ番号で写す（同じ乱数なので同じ試合になるはず。場面の判断の値も記録して確かめる）。
//   写真は上から 350 ずつ下へ5枚。各場面に、画面が読んだ元のデータ（V.leadCall・監査の記録・直前の球の final1035）と、ci4LeadRows が作った段（CI4 ありだけ）を記録する。
// node ci4_c2shot2.js <html> <state.json> <outDir> <名前> [with|without=with] [手本の json（without のとき）] [390x844,320x640] [dpr=2] [球の上限=240]
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const [html, stF, outDir, name, roleA, refF, vpA, dprA, maxA] = process.argv.slice(2);
const ROLE = roleA || 'with', VPS = (vpA || '390x844,320x640').split(',').map(s => { const [w, h] = s.split('x').map(Number); return { w, h }; });
const DPR = +(dprA || 2), MAXP = +(maxA || 240); fs.mkdirSync(outDir, { recursive: true });
const SCN = (process.env.C2_SCENES || 'A,B,C,D').split(',');
const RELIEF = (process.env.C2_RELIEF || '').split(',').filter(Boolean), RINN = +(process.env.C2_RINN || 3);   // 07:40 足した（継投で選ぶ投手の名前と、選び始める回）   // 写す場面（06:25 D を足した）
const REF = ROLE === 'without' ? JSON.parse(fs.readFileSync(refF, 'utf8')) : null;
const R = { html: path.basename(html), name, role: ROLE, maxPitch: MAXP, runs: [] }; const outF = path.join(outDir, name + '.json'); const put = () => fs.writeFileSync(outF, JSON.stringify(R, null, 1));
function INIT() {
  let rx = 1; window.__cqaReseed = s => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } rx = h || 1; };
  window.__cqaReseed('cqa61');
  Math.random = function () { rx ^= rx << 13; rx >>>= 0; rx ^= rx >>> 17; rx ^= rx << 5; rx >>>= 0; return rx / 4294967296; };
  window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { };
}
// ページの中で、いまの球跡タブの段の元のデータを読む（ゲームのスコープで評価。書きこまない）
const PROBE = `(function(){
  const V = window.__lv; if (!V) return null;
  const e = V.cur, seq = V.seq && V.pi ? V.seq.slice(0, V.pi) : V.last && V.last.seq ? V.last.seq : [], last = seq[seq.length - 1];
  const bt = e ? V.ctx.P(e.bid) : V.last ? V.ctx.P(V.last.bid) : null, pit = V.ctx.P((e || V.last || {}).pid) || {};
  const hand = bt ? leadSide(bt, pit) : 'R';
  const own = (!e || e.side === 'pit') && (V.seq && V.pi ? e && e.side === 'pit' : V.last && !V.last.mine);
  const d = e && e.side === 'pit' ? V.leadCall : null, histShown = !d && own && last && last.call;
  const dec = p => { if (!p) return null; const t = Array.isArray(p) ? p[0] : p.t, z = Array.isArray(p) ? p[1] : p.z; return { t, z, text: (PT_N[t] || t) + '・' + lvCourse(z, hand) }; };
  const out = { side: e && e.side, pi: V.pi || 0, done: !!V.done, autoPit: !!(V.auto && V.auto.pit), hand, batter: bt && bt.n, pitcher: pit.n, path: d ? 'lead' : histShown ? 'hist' : 'none' };
  // 2026-12-07 05:53 足した：段の元が直前の打席（V.last）のとき、その球を受けた打者・投げた投手と、その左右で換算した値（O57zc5 の画面の式）。上の hand（いまの打者の左右、前の式）も残す
  const fromLast = !!(!d && !(V.seq && V.pi) && V.last && V.last.seq), pb = fromLast ? V.ctx.P(V.last.bid) : bt, pp = fromLast ? (V.ctx.P(V.last.pid) || {}) : pit, pitchHand = pb ? leadSide(pb, pp) : 'R';
  const decP = p => { if (!p) return null; const t = Array.isArray(p) ? p[0] : p.t, z = Array.isArray(p) ? p[1] : p.z; return { t, z, text: (PT_N[t] || t) + '・' + lvCourse(z, pitchHand) }; };
  out.pitchOf = { fromLast, batter: pb && pb.n, pitcher: pp.n, hand: pitchHand };
  if (d) {
    const a = d.audit || null;
    let aud = null; try { aud = (typeof CI4_AUD !== 'undefined' && a) ? CI4_AUD.get(a) || null : null; } catch (x) { aud = null; }
    out.lead = { initial: dec(d.initial), agreed: dec(d.agreed), pitcherTop: dec(d.pitcherTop), rejects: d.rejects, source: d.source, reason: d.reason, style: d.style, stage: d.stage, refusal: d.refusal || null,
      candidates: (d.candidates || []).slice(0, 8).map(c => dec(c)),
      audit: a ? { requested: a.requested, initial: a.initial, pitcher: a.pitcher, agreed: a.agreed, reason: (a.reason || []).map(r => ({ text: r.text, phase: r.phase || null, candidate: r.candidate })), agreement: (a.agreement || []).map(r => ({ text: r.text, candidate: r.candidate })) } : null,
      auditPz: aud ? { req: dec(aud.req), first: dec(aud.first), pitcher: dec(aud.pitcher), agreed: dec(aud.agreed) } : null };
  }
  if (histShown) { const t = last.final1035 || null;
    out.hist = { call: dec(last.call), agreed: dec(last.agreed), rejects: last.rejects, source: last.source, reason: last.reason, refusal: last.refusal || null,
      final1035: t ? { req: dec(t.req), ag: dec(t.ag), prop: dec(t.prop), actual: Array.isArray(t.actual) ? Object.assign(dec(t.actual), { kmh: t.actual[2] || null }) : null, reject: t.reject, lead: t.lead || null, source: t.source || null, exception: t.exception || null, why: t.why || null,
        reason: (Array.isArray(t.reason) ? t.reason : []).map(r => ({ text: r.text, phase: r.phase || null, ca: r.ca ? dec(r.ca) : null })) } : null };
  }
  try { if (typeof ci4LeadRows === 'function' && (d || histShown)) { const L = ci4LeadRows(d, d ? null : (last && last.final1035) || null, last, hand); out.rows = L && { rows: L.rows, why: L.why, hasAudit: L.hasAudit, refusal: L.refusal }; } } catch (x) { out.rowsErr = String(x).slice(0, 200); }
  if (histShown) { const t2 = last.final1035 || null; out.histP = { call: decP(last.call), agreed: decP(last.agreed), final1035: t2 ? { req: decP(t2.req), ag: decP(t2.ag), prop: decP(t2.prop), actual: Array.isArray(t2.actual) ? decP(t2.actual) : null } : null }; }
  try { if (typeof ci4LeadRows === 'function' && (d || histShown)) { const L = ci4LeadRows(d, d ? null : (last && last.final1035) || null, last, pitchHand); out.rowsPitch = L && { rows: L.rows }; } } catch (x) { out.rowsPitchErr = String(x).slice(0, 200); }
  try { const ce = V.cur || null, le = V.lastE || null, wh = ce || le || {}; out.pcInfo = { curPc: ce ? ce.pc : null, cntN: V.cnt ? V.cnt.n : null, vsTabPc: ce && V.cnt ? ce.pc + V.cnt.n : null, rowFpc: wh.F ? wh.F.pc : null, rowFrom: ce ? 'cur' : le ? 'lastE' : null, curPid: ce ? ce.pid : null, lastPid: le ? le.pid : null }; } catch (x) { out.pcInfoErr = String(x).slice(0, 200); }
  return out;
})()`;
const sceneOf = s => {
  if (!s || s.done) return [];
  const r = [];
  if (s.path === 'lead' && s.side === 'pit' && s.pi >= 1) r.push('A');
  if (s.path === 'lead' && s.lead) { const L = s.lead, q = L.auditPz && L.auditPz.req, f = L.initial;
    if ((q && f && (q.t !== f.t || q.z !== f.z)) || (L.rejects | 0) > 0 || (L.source && L.source !== 'C')) r.push('B'); }
  if (s.path === 'hist') r.push('C');
  { const df = (a, b) => !!(a && b && (a.t !== b.t || a.z !== b.z));
    if (s.path === 'lead' && s.lead && (df(s.lead.auditPz && s.lead.auditPz.req, s.lead.initial) || (s.lead.source && s.lead.source !== 'C'))) r.push('D');
    if (s.path === 'hist' && s.hist && s.hist.final1035 && (df(s.hist.final1035.req, s.hist.call) || ((s.hist.final1035.lead || s.hist.final1035.source || s.hist.source) && (s.hist.final1035.lead || s.hist.final1035.source || s.hist.source) !== 'C'))) r.push('D'); }
  return r;
};
(async () => {
  const b = await chromium.launch({ args: ['--js-flags=--max-old-space-size=6144'] });
  const stJ = fs.readFileSync(stF, 'utf8');
  for (const vp of VPS) {
    const run = { vp: `${vp.w}x${vp.h}`, scenes: {}, errs: [], steps: 0 }; R.runs.push(run);
    const ctx = await b.newContext({ viewport: { width: vp.w, height: vp.h }, deviceScaleFactor: DPR }); const p = await ctx.newPage(); p.setDefaultTimeout(120000);
    p.on('pageerror', e => run.errs.push('pageerror: ' + (e.stack || e.message).slice(0, 300)));
    p.on('console', m => { if (m.type() === 'error') run.errs.push('console: ' + m.text().slice(0, 200)); });
    await p.addInitScript(INIT); await p.goto('file://' + path.resolve(html), { waitUntil: 'load', timeout: 300000 }); await p.waitForTimeout(2500);
    const W = ms => p.waitForTimeout(ms || 600);
    await p.evaluate(j => { for (const id of ['title', 'newgame']) { const e = document.getElementById(id); if (e) e.classList.add('hide'); } try { window.__TitleFX.stop(); } catch (e) { } window.__cqaReseed('load'); const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, stJ); await W(3000);
    await p.evaluate(() => { const G = window.__game; while (G.stack.length > 1 && G.stack.at(-1).constructor.name !== 'NpbScene') G.stack.pop(); const sc = G.stack.at(-1); if (sc.modal && sc.endModal) { try { sc.endModal(-1); } catch (e) { } } sc.modal = null; if (sc.queue) sc.queue.length = 0; sc.busy = 0; G.morningNotes = []; const k = window.__tmEval('TABS').findIndex(t => t.id === 'home'); sc.setTab(k); });
    // 07:51 ごろ足した：「球界シナリオ」を選ぶ画面は、セーブを開いたあと少し遅れて出ることがある。試合采配を始めたあとに出ると、作戦ボードが出ず試合が始まらない。
    //   そこで試合采配を始める前に約7秒待ち、その画面が出たら「なし」を選ぶ（シナリオの出来事を足さない）。
    const modalInfo0 = () => p.evaluate(() => { const m = window.__game.stack.at(-1).modal; if (!m) return null; return { title: String(m.title || ''), items: (m.items || []).map(i => i && (i.label || i)).slice(0, 12) }; });
    for (let k = 0; k < 6; k++) { await W(1200); const m = await modalInfo0(); if (m && /球界シナリオ/.test(m.title)) { const idx = m.items.findIndex(t => String(t) === 'なし'); await p.evaluate(i => window.__game.stack.at(-1).endModal(i), idx >= 0 ? idx : -1); run.scenario = { title: m.title, chose: idx >= 0 ? 'なし' : 'cancel' }; } }
    await p.evaluate(() => { const ev = window.__tmEval, G = window.__game, sc = G.stack.at(-1), N = G.state.npb; window.__lvP = ev('kmLiveRound')(sc, G, N); }); await W(2500);
    const modalInfo = () => p.evaluate(() => { const m = window.__game.stack.at(-1).modal; if (!m) return null; return { title: String(m.title || ''), items: (m.items || []).map(i => i && (i.label || i)).slice(0, 12) }; });
    // 07:48 ごろ直した：試合の前に「球界シナリオ」を選ぶ画面が出るセーブがある（2004年巨人）。前は1つ目を選んですぐ先へ進み、作戦ボードを待たなかったので、試合が始まらないまま（V.pre が真のまま）だった。
    //   シナリオの画面では「なし」を選び（シナリオの出来事を足さない）、試合が始まる（V.pre が偽になる）まで画面を処理する。始まらなければ run.error に書く。
    let stall = 0;
    for (let k = 0; k < 20; k++) { const lv = await p.evaluate(() => !!window.__lv); const m = await modalInfo(); (run.startModals = run.startModals || []).push({ k, lv, title: m ? m.title : null });
      if (!m) { const pre = await p.evaluate(() => window.__lv ? !!window.__lv.pre : true); if (lv && !pre) break;
        // 07:54 足した：シナリオの画面が試合采配の画面より先に出て、試合采配の作戦ボードが出ないまま止まったときは、試合采配をもう一度開く（利用者が開きなおすのと同じ）。1回だけ。
        stall = (stall || 0) + 1; if (run.scenarioLate && stall >= 3 && !run.reopened) { await p.evaluate(() => { const ev = window.__tmEval, G = window.__game, sc = G.stack.at(-1), N = G.state.npb; window.__lvP = ev('kmLiveRound')(sc, G, N); }); run.reopened = run.startModals.length; stall = 0; await W(2500); continue; }
        await W(1500); continue; }
      stall = 0;
      if (m.title === '試合前の作戦ボード') { const idx = Math.max(0, m.items.findIndex(t => /試合開始/.test(String(t)))); await p.evaluate(i => window.__game.stack.at(-1).endModal(i), idx); }
      else if (/球界シナリオ/.test(m.title)) { run.scenarioLate = m.title; const idx = m.items.findIndex(t => String(t) === 'なし'); await p.evaluate(i => window.__game.stack.at(-1).endModal(i), idx >= 0 ? idx : -1); }
      else await p.evaluate(() => window.__game.stack.at(-1).endModal(0)); await W(1500); }
    if (!(await p.evaluate(() => !!window.__lv && !window.__lv.pre))) { run.error = 'live did not start (V.pre)'; put(); await ctx.close(); continue; }
    for (let k = 0; k < 2; k++) { await p.evaluate(() => { const V = window.__lv, sc = window.__game.stack.at(-1); if (sc.modal) { try { sc.endModal(-1); } catch (e) { } } if (V && !V.done) window.__tmEval('lvStep')(V, 'inn'); }); await W(2200); }
    await p.evaluate(() => { const V = window.__lv; if (V) V.tab = 'trk'; }); await W(1200);
    const want = REF ? (REF.runs.find(r => r.vp === run.vp) || REF.runs[0]).scenes : null;
    const shoot = async (sc, s) => {
      const shots = [];
      try { const T = await p.evaluate(async () => { window.__tmEval("(()=>{ if (globalThis.__txtHook) return; globalThis.__txtHook = 1; const _k = dotKit, _p = dotPanel; let cur = null; dotPanel = function (c, V, slot) { const o = cur; cur = slot; try { return _p.apply(this, arguments); } finally { cur = o; } }; dotKit = function (W, H, dry) { const K = _k.apply(this, arguments); if (!dry && cur) { const L = []; (globalThis.__dotTxt = globalThis.__dotTxt || {})[cur] = { W, L }; const t = K.text; K.text = function (s, x, y, col, o) { const z = (o && o.size) || 16; let w = null; try { w = K.tw(String(s), z); } catch (e) { } L.push([String(s), x, y, z, w, (o && o.align) || '', String(col)]); return t.apply(this, arguments); }; const RC = globalThis.__dotTxt[cur].R = [], r0 = K.rect, WANT = { '#a5eeee': 1, '#f5c956': 1, '#8c97b8': 1, '#ffffff': 1 }; K.rect = function (x, y, w, h, col) { const cc = String(col).toLowerCase(); if (WANT[cc]) RC.push([x, y, w, h, cc]); return r0.apply(this, arguments); }; } return K; }; })()"); const V = window.__lv; window.__dotTxt = {}; if (V) V.__dot = {}; await new Promise(r => setTimeout(r, 900)); return window.__dotTxt.trk || null; });
        fs.writeFileSync(path.join(outDir, `${name}_${sc}_${vp.w}x${vp.h}_txt.json`), JSON.stringify(T)); } catch (e) { fs.writeFileSync(path.join(outDir, `${name}_${sc}_${vp.w}x${vp.h}_txt.json`), JSON.stringify({ error: String(e).slice(0, 300) })); }
      await p.mouse.move(vp.w / 2, Math.round(vp.h * 0.72)); await p.mouse.wheel(0, -6000); await W(900);
      for (let k = 0; k < 5; k++) { if (k) { await p.mouse.wheel(0, 350); await W(900); }
        const f = `${name}_${sc}_${vp.w}x${vp.h}_${k}.png`; await p.screenshot({ path: path.join(outDir, f) }); shots.push(f); }
      await p.mouse.wheel(0, -6000); await W(700);
      run.scenes[sc] = { step: run.steps, probe: s, shots }; put();
    };
    for (let k = 0; k <= MAXP; k++) {
      if (RELIEF.length && !run.relief && (!REF || ((REF.runs.find(r => r.vp === run.vp) || REF.runs[0]).relief || {}).at === run.steps)) {
        const st = await p.evaluate(() => { const V = window.__lv; if (!V || V.done || !V.cur) return null; const pp = V.ctx.P(V.cur.pid) || {}; return { side: V.cur.side, auto: !!(V.auto && V.auto.pit), inn: V.inn, bottom: !!V.bottom, pitcher: pp.n || null }; });
        if (st && st.side === 'pit' && !st.auto && (REF || st.inn >= RINN)) {
          await p.evaluate(() => { const sc = window.__game.stack.at(-1); if (sc.modal) { try { sc.endModal(-1); } catch (e) { } } window.__tmEval('lvPickPitcher')(window.__lv, false); }); await W(1200);
          const m = await modalInfo(); const idx = m ? m.items.findIndex(t => RELIEF.some(nm => String(t).includes(nm))) : -1;
          if (m) { await p.evaluate(i => window.__game.stack.at(-1).endModal(i), idx); await W(900); }
          const after = await p.evaluate(() => { const V = window.__lv; return { cmdPit: V.cmd.pit || null, name: V.cmd.pit ? (V.ctx.P(V.cmd.pit) || {}).n || null : null }; });
          run.relief = { at: run.steps, state: st, modal: m, idx, label: idx >= 0 ? m.items[idx] : null, after }; put();
        }
      }
      const s = await p.evaluate(src => { const sc = window.__game.stack.at(-1); if (sc.modal) { try { sc.endModal(-1); } catch (e) { } } return window.__tmEval(src); }, PROBE);
      if (!s || s.done) { run.end = s ? 'done' : 'no live'; break; }
      if (REF) { for (const sc of Object.keys(want || {})) if (!run.scenes[sc] && want[sc].step === run.steps) await shoot(sc, s); }
      else for (const sc of sceneOf(s)) if (SCN.includes(sc) && !run.scenes[sc]) await shoot(sc, s);
      if (REF ? Object.keys(want || {}).every(sc => run.scenes[sc]) : SCN.every(sc => run.scenes[sc])) break;
      await p.evaluate(() => { const V = window.__lv; if (V && V.review) { window.__tmEval('lvReviewDo')(V, false); window.__c2rev = (window.__c2rev || 0) + 1; return; } if (V && !V.done) window.__tmEval('lvStep')(V, 'pitch'); }); await W(450); run.steps++;
    }
    run.reviewsDeclined = await p.evaluate(() => window.__c2rev || 0).catch(() => null);
    put(); await ctx.close();
    console.log(name, run.vp, JSON.stringify({ relief: run.relief ? { at: run.relief.at, label: run.relief.label, after: run.relief.after } : null, steps: run.steps, scenes: Object.fromEntries(Object.entries(run.scenes).map(([k, v]) => [k, v.step])), errs: run.errs.length, end: run.end || null }));
  }
  await b.close(); put(); console.log('DONE ' + name); process.exit(0);
})().catch(e => { console.error('ERR', e.stack); R.err = String(e.stack); put(); process.exit(1); });
