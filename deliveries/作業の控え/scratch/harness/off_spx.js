// スポンサー特別賞（66）・オリジナル賞（6）（O43）
// node off_spx.js <O42 headlessDir> <O43 headlessDir> <O43 html> <workDir> <out.json> [shotDir]
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const [h42, h43, html43, wdir, outF, shot] = process.argv.slice(2);
fs.rmSync(wdir, { recursive: true, force: true }); fs.mkdirSync(wdir, { recursive: true });
const R = {}; const rec = (id, ok, ev) => { R[id] = { status: ok ? 'PASS' : 'FAIL', evidence: ev }; console.log(id, ok ? 'PASS' : 'FAIL', JSON.stringify(ev).slice(0, 1200)); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
const hash = o => crypto.createHash('sha256').update(JSON.stringify(o)).digest('hex').slice(0, 16);
const res = H => { const N = H._N(), S = N.S; return hash([S.st, S.bs, S.ps, (S.log || []).map(e => [e.r, e.k, e.s, e.ls, e.w, e.l, e.sv]), N.hrp && N.hrp.y, S.apa, S.cres, S.lnu, N.trk, N.fanv]); };
(async () => {
  const A = require(path.resolve(h42) + '/headless-api.js'), Bm = require(path.resolve(h43) + '/headless-api.js');
  // ---- 1. 試合の結果は変わらない（O42 と O43 で同じ） ----
  const X = new A.DotHeadless({ seed: 7 }), Y = new Bm.DotHeadless({ seed: 7 });
  X.newSeason({ team: 'T', year: 2004 }); Y.newSeason({ team: 'T', year: 2004 });
  for (let i = 0; i < 20; i++) { X._day(); Y._day(); }
  rec('SPX-SAME', res(X) === res(Y), { note: '同じ種・同じ新しいシーズンで20日。試合の結果と、これまでの記録がすべて O42 と同じ（表彰の記録を足しても試合は変わらない）', o42: res(X), o43: res(Y) });
  // ---- 2. 1シーズン → 年間表彰 ----
  const errs = []; const ce = console.error; console.error = (...a) => { const t = a.map(String).join(' '); if (/\[(spx|awx)\]/.test(t)) errs.push(t.slice(0, 300)); };
  Y.finishSeason(); Y.finishPostseason(); console.error = ce;
  const N = Y._N(), Hs = (N.H || []).filter(h => h && h.spx), A1 = Hs[Hs.length - 1], D = A1 && A1.spx, defs = Y.ev('SPX_DEF'), CUT = Y.ev("typeof SPX_CUT !== 'undefined' ? SPX_CUT : []"), NDEF = 72 - CUT.length;
  const sts = {}; if (D) for (const d of defs) for (const r of Object.values(D.a[d.no] || {})) sts[r.st] = (sts[r.st] || 0) + 1;
  rec('SPX-DONE', !!D && defs.length === NDEF && defs.every(d => D.a[d.no]) && CUT.every(no => !D.a[no]) && errs.length === 0 && (sts.ok || 0) + (sts.prov || 0) >= 40, { note: `1シーズンを最後まで進めて年間表彰をすると、${NDEF}賞すべての結果が表彰の記録（N.H の spx）に残る${CUT.length ? `（記録がなく選べない${CUT.length}賞は外した：${CUT.join('・')}）` : ''}。エラーなし`, year: D && D.y, awards: defs.length, cut: CUT, statuses: sts, errors: errs.slice(0, 3) });
  if (Y.ev('SPX_LATER').length === 0) { /* O44 から：準備中の賞がない。保留の賞は、足りない記録と理由を出す。簡易版・模擬投票の賞は注記がある */
    const holds = [], later = [], simOk = [], notes = [];
    for (const d of defs) for (const [k, r] of Object.entries(D.a[d.no] || {})) { if (r.st === 'later') later.push(d.no); if (r.st === 'hold') holds.push([d.no, k, !!(r.missing && r.missing.length), !!r.note]); if (r.st === 'sim') simOk.push([d.no, k, !!r.note]); if (r.note) notes.push(d.no); }
    const hNos = [...new Set(holds.map(h => h[0]))].sort((a, b) => a - b);
    rec('SPX-ALL', later.length === 0 && holds.every(h => h[2]) && holds.every(h => h[3] || ![11, 36, 39, 43, 44, 47, 49, 59, 61, 62, 63, 64].includes(h[0])) && simOk.every(x => x[2]) && [8, 65].every(no => Object.values(D.a[no]).every(r => r.st === 'sim' || r.st === 'hold' || r.st === 'none')), { note: '準備中の賞はない。記録がなく選べない賞は「保留」で、足りない記録と理由を出す。ファン投票（08）とプレー投票（65）は模擬投票と表示する', statuses: sts, holdAwards: hNos, sim: simOk.map(x => x[0]), withNote: [...new Set(notes)].length });
  }
  // ---- 3. 受賞者は資格を満たしている（年間の打撃・投手の賞を確かめる） ----
  const S = N.S, Gn = Number(S.N) || 143, sc = b => Math.ceil(b * Gn / 143), qPA = Math.floor(Gn * 3.1), qOut = Gn * 3, Bi = Y.ev('B'), Pi = Y.ev('Pp');
  const bv = (id, k) => Number(((S.bs || {})[id] || [])[Bi[k]]) || 0, pv = (id, k) => Number(((S.ps || {})[id] || [])[Pi[k]]) || 0;
  const rules = { 12: id => bv(id, 'PA') >= 0.7 * qPA, 23: id => bv(id, 'PA') >= 0.7 * qPA, 70: id => bv(id, 'PA') >= qPA, 72: id => bv(id, 'PA') >= qPA, 71: id => bv(id, 'PA') >= sc(300), 21: id => bv(id, 'PA') >= sc(200), 31: id => pv(id, 'OUT') >= sc(105), 32: id => pv(id, 'GS') >= sc(20) || pv(id, 'OUT') >= 0.8 * qOut, 33: id => pv(id, 'G') - pv(id, 'GS') >= sc(30), 67: id => pv(id, 'W') + pv(id, 'L') >= 10 };
  const chk = []; for (const [no, f] of Object.entries(rules)) for (const lg of ['C', 'P']) { const r = D.a[no] && D.a[no][lg]; if (!r || !r.top || !r.top[0]) continue; for (const t of r.top) for (const id of t.ids) chk.push([no, lg, id, f(id)]); }
  rec('SPX-ELIG', chk.length >= 20 && chk.every(x => x[3]), { note: '年間の賞の上位3人は、どれも資格（規定打席・投球回・登板などを予定試合数で換算）を満たす。1打席だけの打率1.000のような選手は入らない', checked: chk.length, bad: chk.filter(x => !x[3]).slice(0, 5) });
  // ---- 4. 点数の計算（配点×百分位÷取れた配点）と順位 ----
  const bad = []; let nChk = 0; for (const d of defs) for (const [k, r] of Object.entries(D.a[d.no] || {})) { if (!r.top || !r.top.length) continue;
    for (let i = 1; i < r.top.length; i++) if (r.top[i].score > r.top[i - 1].score) bad.push([d.no, k, 'order']);
    for (const t of r.top) { const ps = t.parts.filter(p => p[2] != null), w = ps.reduce((s, p) => s + p[1], 0), sc2 = w ? ps.reduce((s, p) => s + p[1] * p[2], 0) / w : 0; nChk++; if (Math.abs(sc2 - t.score) > 0.2) bad.push([d.no, k, t.score, +sc2.toFixed(2)]); if (t.parts.some(p => p[2] != null && (p[2] < 0 || p[2] > 100))) bad.push([d.no, k, 'pct']); }
    const wsum = d.w.reduce((s, x) => s + x[1], 0); if (wsum !== 100) bad.push([d.no, 'weights', wsum]); }
  rec('SPX-SCORE', nChk > 100 && bad.length === 0, { note: '点数＝Σ（配点×百分位点）÷取れた配点（百分位は0〜100）。上位3件は点の高い順。どの賞も配点の合計は100', checked: nChk, bad: bad.slice(0, 5) });
  // ---- 5. 該当なし・保留・暫定（必須テスト：候補がいなければ該当なし、核心の記録がなければ保留） ----
  const pick = Y.ev('spxPick'), score = Y.ev('spxScore'), C0 = Y.ev('spxCtx')(N, S);
  const none = pick(C0, { pool: [], items: [] }), hold = score(['a', 'b'], [{ m: '核心', w: 60, f: () => null, core: true }, { m: '補助', w: 40, f: c => c === 'a' ? 1 : 2 }]);
  const prov = score(['a', 'b', 'c'], [{ m: '核心', w: 80, f: c => ({ a: 3, b: 2, c: 1 })[c], core: true }, { m: '補助', w: 20, f: () => null }]), low = score(['a', 'b'], [{ m: '核心', w: 60, f: c => 1, core: true }, { m: '補助', w: 40, f: () => null }]);
  const tie = score(['a', 'b'], [{ m: 'x', w: 100, f: () => 5, core: true }]);
  rec('SPX-RULES', none.st === 'none' && hold.st === 'hold' && prov.st === 'prov' && prov.got === 80 && prov.rows[0].c === 'a' && Math.abs(prov.rows[0].score - 100) < 1e-9 && low.st === 'hold' && tie.rows[0].score === tie.rows[1].score, { note: '候補がいない→該当なし（架空の候補は作らない）。核心の項目の記録がない→保留。補助の項目だけがなく取れた配点が70以上→取れた配点で計算しなおして暫定。取れた配点が70未満→保留。同じ値は中間順位（同点）', none: none.st, hold: hold.st, prov: [prov.st, prov.got, prov.rows[0].c, prov.rows[0].score], low: low.st, tie: tie.rows.map(r => r.score) });
  // ---- 6. オリジナル賞の答えを別に確かめる ----
  const lgOf = id => { const p = N.L.players[id], t = p && Y.ev('TEAM')[p.team]; return t ? t.lg : null; };
  const kado = lg => { const L = Object.keys(S.ps).filter(id => lgOf(id) === lg && pv(id, 'W') + pv(id, 'L') >= 10).map(id => [id, Math.abs(pv(id, 'W') - 10) + Math.abs(pv(id, 'L') - 10)]); if (!L.length) return null; const m = Math.min(...L.map(x => x[1])); return { best: m, ids: L.filter(x => x[1] === m).map(x => x[0]) }; };
  const ok67 = ['C', 'P'].every(lg => { const k = kado(lg), r = D.a[67][lg]; if (!k) return r.st === 'none'; const w = r.top[0].ids[0]; return k.ids.includes(w); });
  const top69 = Object.entries(D.a[69]).filter(([t, r]) => r.top && r.top[0]).map(([t, r]) => [t, N.L.players[r.top[0].ids[0]] && N.L.players[r.top[0].ids[0]].team]);
  const just = D.a[68], okJust = ['C', 'P'].every(lg => { const r = just[lg]; if (r.st === 'none') return true; const id = r.top[0].ids[0], txt = r.top[0].parts[0][3] || ''; return txt.split('・').filter(Boolean).every(s => { const m = s.match(/^(\d+)(本塁打|打点|安打|得点|盗塁|四球|勝|セーブ|ホールド|奪三振|登板)$/); if (!m) return true; const map = { 本塁打: ['b', 'HR'], 打点: ['b', 'RBI'], 安打: ['b', 'H'], 得点: ['b', 'R'], 盗塁: ['b', 'SB'], 四球: ['b', 'BB'], 勝: ['p', 'W'], セーブ: ['p', 'SV'], ホールド: ['p', 'HLD'], 奪三振: ['p', 'K'], 登板: ['p', 'G'] }[m[2]]; return (map[0] === 'b' ? bv(id, map[1]) : pv(id, map[1])) === Number(m[1]); }); });
  rec('SPX-ORIG', ok67 && top69.length === 12 && top69.every(([t, tt]) => t === tt) && okJust, { note: '門倉賞＝勝敗が10以上の投手のうち、10勝10敗との差（勝の差＋敗の差）がいちばん小さい投手。トップオブマスター賞は12球団すべてに、その球団の選手。ジャストマン賞の数字は、成績とちょうど同じ', kadokura: ['C', 'P'].map(lg => ({ lg, best: kado(lg), winner: D.a[67][lg].top && D.a[67][lg].top[0] && D.a[67][lg].top[0].nm })), top: top69.length, justman: ['C', 'P'].map(lg => just[lg].top && just[lg].top[0] && [just[lg].top[0].nm, just[lg].top[0].parts[0][3]]) });
  // ---- 7. 二重に選ばない・セーブから読み直しても同じ ----
  const h0 = (N.H || []).length, d0 = hash(D), again = await Y.run({ command: 'runAwards', args: {} });
  const sv = path.join(wdir, 'spx.json'); Y.exportSave(sv); const W = new Bm.DotHeadless({ seed: 7 }); W.loadSave(sv); const NW = W._N(), DW = (NW.H || []).filter(h => h && h.spx).pop().spx;
  const re = W.ev('spxSeason')(NW, NW.S, { t: {} }); const strip = x => { const o = JSON.parse(JSON.stringify(x)); delete o.at; for (const no of ['9']) delete o.a[no]; return o; }; /* 09 ミズノはフレーミング（能力値から出す値）を使うので、シーズン後に能力が変わると選びなおしで少し変わる（年間表彰の結果は固定） */
  rec('SPX-ONCE-SAVE', again.ok && (N.H || []).length === h0 && hash((N.H || []).filter(h => h && h.spx).pop().spx) === d0 && hash(DW) === d0 && hash(strip(re)) === hash(strip(D)), { note: '年間表彰をもう一度呼んでも、表彰の記録は増えず、結果も同じ（二重に選ばない）。セーブして読みこむと結果が残り、記録から選びなおしても同じ結果（能力値を使う09 ミズノ・ベストキャッチャー賞だけは比べない）', awardsRecords: [h0, (N.H || []).length], same: hash(DW) === d0, recompute: hash(strip(re)) === hash(strip(D)) });
  // ---- 8. ヘッドレス ----
  const g1 = await Y.run({ command: 'getSponsorAwards', args: {} }), g2 = await Y.run({ command: 'getAwards', args: {} });
  rec('SPX-HL', g1.ok && g1.awards.length === NDEF && g2.ok && (g2.seasons || []).some(s => s.spx && s.spx.a), { note: `getSponsorAwards（途中経過・${NDEF}賞）と getAwards（表彰の記録の spx）`, awards: g1.awards && g1.awards.length, inGetAwards: (g2.seasons || []).some(s => s.spx) });
  // ---- 9. 画面（ブラウザ） ----
  const bsave = path.join(wdir, 'browser.json'); Y.exportBrowserSave(bsave);
  const { boot } = require('./lib'); const B = await boot(html43, { seed: 57 }); await B.p.setViewportSize({ width: 390, height: 844 });
  const j = fs.readFileSync(bsave, 'utf8'); await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, j); await B.p.waitForTimeout(300);
  const ui = await B.p.evaluate(async () => { const ev = window.__tmEval, G = window.__game, sc = G.stack[G.stack.length - 1], N = ev('CUR_N'); ev('finalCenter')(sc, N); const W2 = () => new Promise(r => setTimeout(r, 500)); await W2(); const d = document.querySelector('#npb-ai-strategy'); const out = {};
    const b = d.querySelector('#apg-spx'); if (!b) return { card: false }; b.click(); await W2();
    const read = () => { const tbs = [...d.querySelectorAll('main table')]; return { title: d.querySelector('h1').textContent, awardRows: d.querySelectorAll('main .spx-row').length, firstRows: [...d.querySelectorAll('main .spx-row')].slice(0, 3).map(r => r.textContent.slice(0, 80)), tables: tbs.length, rows: tbs.map(t => t.querySelectorAll('tbody tr').length), first: tbs[0] ? [...tbs[0].querySelectorAll('tbody tr')].slice(0, 4).map(tr => [...tr.children].map(td => td.textContent)) : null, over: [...d.querySelectorAll('main .aiui-tbl')].filter(w => w.scrollWidth > w.clientWidth + 2).length, notes: [...d.querySelectorAll('main .aiui-note')].map(n => n.textContent.slice(0, 80)) }; };
    out.card = true; out.list = read();
    const tr = d.querySelectorAll('main .spx-row')[11]; if (tr) { tr.click(); await W2(); out.detail = read(); }
    return out; });
  rec('SPX-UI', ui.card && ui.list.awardRows === NDEF && !!ui.detail && ui.detail.tables >= 3 && ui.list.over === 0 && ui.detail.over === 0, { note: 'AI戦略に「スポンサー特別賞・オリジナル賞」のカード。全部の賞の一覧（セ・パの受賞者と点数・状態）。賞を押すと、趣旨・資格・配点と、リーグごとの上位3件・1位の内わけ', ...ui });
  if (shot && ui.card) { const h = await B.p.evaluate(() => document.querySelector('#npb-ai-strategy main').scrollHeight); await B.p.setViewportSize({ width: 390, height: Math.min(7000, h + 220) }); await B.p.waitForTimeout(300); await B.p.screenshot({ path: path.join(shot, 'spx_detail.png') });
    await B.p.evaluate(async () => { document.querySelector('#npb-ai-strategy header>button').click(); await new Promise(r => setTimeout(r, 400)); }); const h2 = await B.p.evaluate(() => document.querySelector('#npb-ai-strategy main').scrollHeight); await B.p.setViewportSize({ width: 390, height: Math.min(7000, h2 + 220) }); await B.p.waitForTimeout(300); await B.p.screenshot({ path: path.join(shot, 'spx_list.png') }); }
  rec('SPX-PAGE-ERR', B.errs.length === 0, B.errs.slice(0, 3));
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
