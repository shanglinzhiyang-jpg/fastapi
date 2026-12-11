/* ==== 国際試合の作り込み（納品127）— 画面 / tm_O53_99_zzzi3ui.js ==== */
// ---------------------------------------------------------------------------------------------
// 新しい大会の処理（tm_O53_99_zzzi2eng.js）の記録を見る画面と、代表監督・代表の編成の操作。
//  ・大会の結果：概要（大会のロゴ・侍ジャパン・結果・監督・日本の試合）／順位（全ステージ）／表彰／名簿／歴代
//  ・試合の詳細：スコアボード（回ごと）・勝敗投手・本塁打（回）・日本と相手の打撃と投球。
//    試合の見出し（逆転・サヨナラ・完封など）は、記録した回ごとの得点と成績だけから作る（理由は作らない）
//  ・チームマネジメントセンターの「国際大会」：代表監督（打診・候補・歴代）／代表の編成（名簿・打順・守備・先発の順・抑え）／
//    大会と日程／強化試合／これまでの記録（元の画面をそのまま）／設定（新しい処理・これまでの処理）
//  ・選手モードの記録（侍ジャパンの戦績）：プレミア12 の見出しを直し、タップで大会の画面を開く
//  画面の処理は乱数を使わない。セーブに書くのは、利用者の操作（引き受ける・断る・編成・設定）を大会の処理の関数に渡すときだけ。
// ---------------------------------------------------------------------------------------------
const I3UI = (() => {
  const X = () => (typeof INTL2 !== 'undefined' ? INTL2 : null);
  const KN = k => k === 'wbc' ? 'WBC' : k === 'p12' ? 'プレミア12' : k === 'oly' ? '五輪' : k === 'kyoka' ? '強化試合' : String(k || '');
  const LOGO = k => k === 'wbc' ? 'WBC' : k === 'oly' ? 'OLY' : k === 'p12' ? 'P12' : k === 'kyoka' ? 'KYOKA' : 'SJ';
  const PLATE = k => k === 'p12' || k === 'kyoka';
  const tname = t => t && typeof TEAM !== 'undefined' && TEAM[t] ? TEAM[t].short : '';
  const code = c => (typeof intlCode === 'function' ? intlCode(c) : String(c || '').slice(0, 3));
  const sn = s => { s = String(s == null ? '' : s); if (s.includes(' ')) return s.split(' ')[0]; if (s.includes('・')) return s.slice(s.lastIndexOf('・') + 1); return s; };
  // 同じ表の中で略した名前が重なるときは、元の名前のまま
  const shortAll = names => { const cnt = {}; names.forEach(n => { const k = sn(n); cnt[k] = (cnt[k] || 0) + 1; }); return names.map(n => cnt[sn(n)] > 1 ? String(n) : sn(n)); };
  const at = (r, i) => num(r && r[i]);
  const ttl = e => { const I = X(); if (e.kind === 'kyoka') return `${e.y}年 侍ジャパン強化試合 対${e.opp || ''}`; try { return I.fullTitle(e.y, e.kind, e.city); } catch (er) { return `${e.y}年 ${KN(e.kind)}`; } };
  // 選手の名前：日本＝名簿の番号、相手＝通し番号（表示のときに作りなおす）か名前
  const jn = (e, ri) => { const r = (e.ro || [])[ri]; return r ? r[1] : '？'; };
  const onm = (e, d, v) => { const I = X(); if (typeof v === 'number' && I) return I.oppName(d.o, e.y, v); return String(v == null ? '？' : v); };
  const sideName = (e, d, sv) => !sv ? '？' : sv[0] === 0 ? jn(e, sv[1]) : onm(e, d, sv[1]);
  const mgrText = m => { if (!m) return '－'; const t = m.t ? `（${tname(m.t)}）` : m.note ? `（${m.note}）` : ''; return `${m.user ? 'あなた' : m.n}${m.user ? `（${m.n}・${tname(m.t)}）` : t}`; };
  const howText = h => h === 'record' ? '監督の成績で選ばれた' : h === 'hist' ? '史実の代表監督' : h === 'fallback' ? '成績の基準を満たす監督がいないため、成績が最もよい監督' : '';
  let SEQ = 0;
  const entry = (title, page, sub) => ({ title, page, sub: sub || '', teamSel: false, st: { tab: 0, tid: null }, key: `i3|${title}|${++SEQ}`, cache: {} });
  function open(sc, title, page, sub) {
    const m = sc && sc.modal;
    if (m && m.kind === 'rich' && Array.isArray(m.stack)) { m.stack.push(entry(title, page, sub)); return null; }
    return sc.rich(title, page, { sub: sub || '' });
  }
  // 操作（選択肢）：いまの画面を一度しまって選択肢を出し、終わったら戻して表示を作りなおす
  function act(sc, fn) {
    setTimeout(async () => {
      const keep = sc.modal; sc.modal = null;
      try { await fn(); } catch (er) { console.error('[intl3] act', er); }
      finally { if (keep) { for (const E of keep.stack || []) E.cache = {}; if (!sc.modal) { keep.t0 = sc.t; sc.modal = keep; } } }
    }, 0);
  }

  // ---- 部品：大会の見出し ----
  RB.i3Hero = function (c, b, x, y, w) {
    const e = b.e, md = INTL_MEDAL[e.result], col = md ? md[0] : e.kind === 'kyoka' ? '#9fd0ff' : /4位|ベスト|敗退|5位|位（/.test(e.result || '') ? '#9fb4d8' : NU.acc;
    const tl = wrap(c, ttl(e), w - 28, 15, true).filter(Boolean).slice(0, 2), G = e.games || [], wn = G.filter(g => g.win).length;
    const h = 92 + tl.length * 20 + 40 + 22 + 20 + 18;
    ptPanel(c, x, y, w, h, { r: 18, fill: lgrad(c, x, y, x + w, y + h, [[0, hexA(col, 0.20)], [0.55, 'rgba(14,20,38,0.96)'], [1, 'rgba(8,12,24,0.98)']]), edge: hexA(col, 0.5) });
    // 大会のロゴ（左）と侍ジャパン（右）
    const key = LOGO(e.kind), lw = Math.min(124, w * 0.42);
    if (PLATE(e.kind)) uRR(c, x + 12, y + 12, lw, 64, 12, 'rgba(255,255,255,0.94)');
    let ok = false; try { ok = drawKeyLogo(c, key, x + 12, y + 12, lw, 64, false, PLATE(e.kind) ? 7 : 2); } catch (er) { }
    if (!ok) tx(c, KN(e.kind), x + 14, y + 34, { size: 18, bold: true, color: '#ffffff' });
    try { drawKeyLogo(c, 'SJ', x + w - 76, y + 14, 64, 48, false); } catch (er) { }
    let yy = y + 88;
    tl.forEach((l, i) => tx(c, l, x + 14, yy + i * 20, { size: 15, bold: true, color: '#ffffff' })); yy += tl.length * 20 + 6;
    tx(c, '日本代表の結果', x + 14, yy, { size: 11, color: NU.t2 }); yy += 14;
    tx(c, fit(c, e.result || '－', w - 28 - (md ? 56 : 0), 28, true), x + 14, yy, { size: 28, bold: true, color: col });
    if (md) intlMedal(c, x + w - 34, yy + 20, 16, md[0]);
    yy += 40;
    const champ = e.champTeam && e.champTeam !== '日本' ? `　優勝 ${e.champTeam}` : '';
    tx(c, fit(c, `${G.length}試合 ${wn}勝${G.length - wn}敗${champ}`, w - 28, 13, true), x + 14, yy, { size: 13, bold: true, color: '#ffffff' }); yy += 22;
    tx(c, fit(c, `代表監督　${mgrText(e.mgr)}`, w - 28, 12), x + 14, yy, { size: 12, color: e.mgr && e.mgr.user ? NU.acc : NU.t1 }); yy += 20;
    const pills = [KN(e.kind), e.sel ? 'あなたも出場' : '', e.mvp ? '大会MVP' : '', e.kind === 'kyoka' ? '強化試合' : 'プロ野球選手で編成'].filter((v, i, a) => v && a.indexOf(v) === i);
    let px = x + 14; for (const p of pills) { const pw = Math.ceil(tw(c, p, 10, true)) + 14; if (px + pw > x + w - 10) break; uRR(c, px, yy - 2, pw, 18, 9, 'rgba(255,255,255,0.08)', 'rgba(255,255,255,0.16)'); tx(c, p, px + pw / 2, yy, { size: 10, bold: true, color: '#dfe6f6', align: 'center' }); px += pw + 6; }
    return h;
  };
  // ---- 部品：日本の試合の一覧（タップで試合の詳細） ----
  RB.i3Games = function (c, b, x, y, w) {
    const G = b.items; if (!G.length) return RB.empty(c, { text: b.empty || '試合の記録がない' }, x, y, w);
    let yy = y;
    G.forEach(g => {
      const h = g.sub ? 74 : 58, col = g.win ? NU.good : NU.bad, fin = /^決勝/.test(g.lab) || g.lab === '決勝';
      ptPanel(c, x, yy, w, h, { r: 12, acc: col, fill: fin ? 'rgba(80,62,14,0.35)' : null });
      const lw = Math.min(96, w * 0.3);
      wrap(c, g.lab, lw - 10, 11, true).filter(Boolean).slice(0, 2).forEach((l, i) => tx(c, l, x + 14, yy + 8 + i * 14, { size: 11, bold: true, color: fin ? NU.gold : NU.t2 }));
      uRR(c, x + 14, yy + 38 - (g.sub ? 0 : 2), 36, 16, 8, hexA(col, 0.2)); tx(c, g.win ? '勝ち' : '負け', x + 32, yy + 39 - (g.sub ? 0 : 2), { size: 10, bold: true, color: col, align: 'center' });
      const cx = x + lw + (w - lw - 24) / 2;
      tx(c, 'JPN', cx - 40, yy + 10, { size: 11, bold: true, color: '#ffffff', align: 'right' }); tx(c, code(g.opp), cx + 40, yy + 10, { size: 11, bold: true, color: '#dfe6f6', align: 'left' });
      tx(c, String(g.hs), cx - 12, yy + 20, { size: 24, bold: true, color: g.win ? '#ffffff' : NU.t2, align: 'right', num: true }); tx(c, '-', cx, yy + 24, { size: 16, bold: true, color: NU.t3, align: 'center' }); tx(c, String(g.as), cx + 12, yy + 20, { size: 24, bold: true, color: g.win ? NU.t2 : '#ffffff', align: 'left', num: true });
      tx(c, fit(c, `${g.opp}${g.tb ? '　タイブレーク' : ''}${g.inn > 9 ? `　延長${g.inn}回` : ''}`, w - lw - 30, 10), x + w - 22, yy + 40, { size: 10, color: NU.t3, align: 'right' });
      if (g.sub) tx(c, fit(c, g.sub, w - 40, 11), x + 14, yy + 56, { size: 11, color: NU.t1 });
      if (g.on) { ptChev(c, x + w - 4, yy + h / 2, NU.t3); ptHit(x, yy, w, h, g.on); }
      yy += h + 8;
    });
    return yy - y - 8;
  };
  // ---- 部品：スコアボード（回ごとの得点） ----
  RB.i3Line = function (c, b, x, y, w) {
    const R = b.rows, n = Math.max(9, ...R.map(r => r.ls.length)), tw0 = 48, rw = 28, cw = (w - tw0 - rw * 3 - 8) / n, fs = cw < 15 ? 10 : 12, h = 22 + R.length * 28 + 8;
    ptPanel(c, x, y, w, h, { r: 12, fill: 'rgba(6,12,10,0.85)', edge: 'rgba(255,255,255,0.12)' });
    const ix = i => x + tw0 + cw * i + cw / 2, rx = k => x + w - 8 - rw * (2 - k) - rw / 2;
    for (let i = 0; i < n; i++) tx(c, String(i + 1), ix(i), y + 6, { size: 10, color: NU.t3, align: 'center', num: true });
    ['R', 'H', 'E'].forEach((s, k) => tx(c, s, rx(k), y + 6, { size: 10, bold: true, color: NU.t3, align: 'center' }));
    fr(c, x + 8, y + 21, w - 16, 1, 'rgba(255,255,255,0.10)');
    R.forEach((r, ri) => {
      const ty = y + 24 + ri * 28;
      if (r.jp) uRR(c, x + 4, ty + 1, w - 8, 26, 7, NU.accSoft);
      tx(c, r.code, x + 10, ty + 6, { size: 13, bold: true, color: r.jp ? '#ffffff' : '#dfe6f6' });
      for (let i = 0; i < n; i++) { const v = r.ls[i]; const s = v == null ? '' : v === 'x' ? 'X' : String(v); tx(c, s, ix(i), ty + 6, { size: fs, bold: num(v) > 0, color: num(v) > 0 ? '#ffffff' : NU.t2, align: 'center', num: true }); }
      fr(c, x + w - 8 - rw * 3 - 2, ty + 2, 1, 22, 'rgba(255,255,255,0.10)');
      [r.r, r.h, r.e].forEach((v, k) => tx(c, String(v), rx(k), ty + 5, { size: k === 0 ? 15 : 13, bold: k === 0, color: k === 0 ? (r.win ? NU.acc : '#ffffff') : NU.t1, align: 'center', num: true }));
    });
    return h;
  };

  // ---- 試合の見出し：回ごとの得点と成績だけから ----
  function headline(e, d, g) {
    const out = [], home = d.home, jl = d.ls[0] || [], ol = d.ls[1] || [], A = home ? ol : jl, H = home ? jl : ol, win = !!(g && g.win);
    let a = 0, h = 0, def = 0, lead = 0;
    const jp = () => home ? h - a : a - h;
    for (let i = 0; i < Math.max(A.length, H.length); i++) { a += num(A[i]); def = Math.max(def, -jp()); lead = Math.max(lead, jp()); if (H[i] !== 'x') { h += num(H[i]); def = Math.max(def, -jp()); lead = Math.max(lead, jp()); } }
    if (g && g.tb) out.push(`延長${d.inn}回まで同点。タイブレークは結果だけを決めた（その回の打席の記録はない）`);
    else if (d.inn > 9) out.push(`延長${d.inn}回`);
    if (win && def > 0) out.push(`最大${def}点差からの逆転勝ち`);
    if (!win && lead > 0) out.push(`${lead}点のリードを守れず逆転負け`);
    { const L = H.length - 1, last = H[L]; if (L >= 8 && last !== 'x' && num(last) > 0) { const hb = h - num(last); if (h > a && hb <= a && !(g && g.tb)) out.push(home ? 'サヨナラ勝ち' : 'サヨナラ負け'); } }
    if (win && num(d.r[1]) === 0) out.push(d.jp && d.jp.length === 1 ? `${jn(e, d.jp[0][0])}の完封` : '継投で完封');
    if (!win && num(d.r[0]) === 0) out.push('完封負け');
    if (num(d.h[1]) === 0 && num(d.r[1]) === 0 && d.ob) out.push(d.jp && d.jp.length === 1 ? `${jn(e, d.jp[0][0])}のノーヒットノーラン` : '継投でノーヒットノーラン');
    return out;
  }
  // 日本の試合の一覧の1行（勝敗投手・本塁打）
  function gameSub(e, d) {
    if (!d) return '';
    const s = []; if (d.w) s.push(`勝 ${sn(sideName(e, d, d.w))}`); if (d.l) s.push(`負 ${sn(sideName(e, d, d.l))}`); if (d.s) s.push(`S ${sn(sideName(e, d, d.s))}`);
    const jh = (d.hr || []).filter(r => r[0] === 0); if (jh.length) s.push(`本 ${jh.slice(0, 3).map(r => sn(jn(e, r[1]))).join('・')}${jh.length > 3 ? ' ほか' : ''}`);
    return s.join('　');
  }
  function gameItems(sc, e) {
    const G = e.games || [], D = e.gd || [];
    return G.map((g, i) => ({ lab: g.lab, win: g.win, tb: g.tb, hs: g.hs, as: g.as, opp: g.opp, inn: D[i] ? num(D[i].inn) : 9, sub: gameSub(e, D[i]), on: D[i] ? () => { tt.sfx('ok'); open(sc, `${g.lab}　日本 ${g.hs}-${g.as} ${g.opp}`, () => gamePage(e, i), `${e.y}年 ${KN(e.kind)}`); } : null }));
  }

  // ---- 試合の詳細 ----
  function gamePage(e, i) {
    const d = (e.gd || [])[i], g = (e.games || [])[i] || {}; if (!d) return { blocks: [{ t: 'empty', text: 'この試合の記録はない' }] };
    const jRow = { code: 'JPN', jp: 1, ls: d.ls[0] || [], r: at(d.r, 0), h: at(d.h, 0), e: at(d.e, 0), win: !!g.win }, oRow = { code: code(g.opp || d.o), ls: d.ls[1] || [], r: at(d.r, 1), h: at(d.h, 1), e: at(d.e, 1), win: !g.win };
    const bl = [{ t: 'i3Line', rows: d.home ? [oRow, jRow] : [jRow, oRow] }];
    const hl = headline(e, d, g); if (hl.length) bl.push({ t: 'pills', items: hl.map(s => ({ s, col: /勝|完封$|ノーヒット/.test(s) && !/負/.test(s) ? NU.good : /負/.test(s) ? NU.bad : NU.info })) });
    const hrTxt = (d.hr || []).map(r => `${sn(r[0] === 0 ? jn(e, r[1]) : onm(e, d, r[1]))}${r[0] === 0 ? '' : `（${code(g.opp || d.o)}）`} ${r[2]}回${num(r[3]) >= 4 ? '満塁本塁打' : num(r[3]) > 1 ? `${r[3]}ラン` : 'ソロ'}`).join('、');
    bl.push({ t: 'kv', items: [['勝利投手', d.w ? sideName(e, d, d.w) : 'なし'], ['敗戦投手', d.l ? sideName(e, d, d.l) : 'なし', g.tb ? 'タイブレークで決着した試合は、勝ち負けの投手がつかないことがある' : ''], ['セーブ', d.s ? sideName(e, d, d.s) : 'なし'], ['本塁打', hrTxt || 'なし'], ['試合のMVP', d.mvp ? sideName(e, d, d.mvp) : '－', d.mvp ? d.mvp[2] : '']].map(r => r[2] ? r : r.slice(0, 2)) });
    if (d.light || !d.jb) { bl.push({ t: 'note', text: '打撃・投球の詳しい記録は、新しい10大会（強化試合は8回）だけ残す。この試合はスコアと勝敗投手・本塁打だけ。' }); return { blocks: bl }; }
    const bHead = ['', '選手', '守', '打数', '安', '本', '点', '四死', '振'], bCols = [0.42, 1.9, 0.55, 0.62, 0.52, 0.52, 0.52, 0.62, 0.52], bAl = ['c', 'l', 'c', 'r', 'r', 'r', 'r', 'r', 'r'];
    const jbN = shortAll(d.jb.map(r => jn(e, r[0])));
    bl.push({ t: 'sec', title: '日本の打撃', sub: `${at(d.h, 0)}安打 ${at(d.r, 0)}得点` }, { t: 'table', head: bHead, cols: bCols, align: bAl, rh: 32, logo: false, rows: d.jb.map((r, k) => ({ c: [r[2] === '代' || at(r, 1) >= 9 ? '' : String(at(r, 1) + 1), jbN[k], r[2] || '', at(r, 3), { s: String(at(r, 4)), col: at(r, 4) ? '#ffffff' : NU.t2 }, { s: String(at(r, 7)), col: at(r, 7) ? NU.acc : NU.t2 }, at(r, 8), at(r, 9), at(r, 10)], dim: r[2] === '代' })) });
    const pHead = ['投手', '回', '安', '失', '責', '四死', '振', '球数', ''], pCols = [1.9, 0.75, 0.5, 0.5, 0.5, 0.6, 0.5, 0.65, 0.45], pAl = ['l', 'r', 'r', 'r', 'r', 'r', 'r', 'r', 'c'];
    const decS = v => v === 'W' ? { s: '勝', col: NU.good } : v === 'L' ? { s: '負', col: NU.bad } : v === 'S' ? { s: 'S', col: NU.acc } : v === 'H' ? { s: 'H', col: NU.info } : '';
    const pRow = (r, name) => ({ c: [name, fmtIP(at(r, 1)), at(r, 2), at(r, 3), at(r, 4), at(r, 5), at(r, 6), at(r, 8), decS(r[9])] });
    const jpN = shortAll(d.jp.map(r => jn(e, r[0])));
    bl.push({ t: 'sec', title: '日本の投手' }, { t: 'table', head: pHead, cols: pCols, align: pAl, rh: 32, logo: false, rows: d.jp.map((r, k) => pRow(r, jpN[k])) });
    const obN = shortAll(d.ob.map(r => onm(e, d, r[0])));
    bl.push({ t: 'sec', title: `${g.opp || d.o}の打撃`, sub: `${at(d.h, 1)}安打 ${at(d.r, 1)}得点` }, { t: 'table', head: ['', '選手', '守', '打数', '安', '本', '点', '四死', '振'], cols: bCols, align: bAl, rh: 32, logo: false, rows: d.ob.map((r, k) => ({ c: [r[2] === '代' || at(r, 1) >= 9 ? '' : String(at(r, 1) + 1), obN[k], r[2] || '', at(r, 3), at(r, 4), { s: String(at(r, 5)), col: at(r, 5) ? NU.acc : NU.t2 }, at(r, 6), at(r, 7), at(r, 8)], dim: r[2] === '代' })) });
    const opN = shortAll(d.op.map(r => onm(e, d, r[0])));
    bl.push({ t: 'sec', title: `${g.opp || d.o}の投手` }, { t: 'table', head: pHead, cols: pCols, align: pAl, rh: 32, logo: false, rows: d.op.map((r, k) => pRow(r, opN[k])) });
    bl.push({ t: 'note', text: '相手国の選手はゲームが作った架空の選手（実在の選手ではない）。大会の成績は公式戦・通算には入らない。' });
    return { blocks: bl };
  }

  // ---- 大会のページ（タブ） ----
  function stageBlocks(sc, e) {
    const bl = [];
    for (const s of e.stages || []) {
      const sub = s.type === 'rr' ? (s.carry ? `同じ組の対戦（${s.carry}試合）をふくむ` : '総当たり') : s.type === 'de' ? 'ダブルイリミネーション' : '一発勝負';
      bl.push({ t: 'sec', title: s.lab, sub });
      if (s.type === 'rr' && s.st) bl.push({ t: 'table', head: ['', 'チーム', '勝', '敗', '得', '失'], cols: [0.4, 2.2, 0.55, 0.55, 0.6, 0.6], align: ['c', 'l', 'r', 'r', 'r', 'r'], rh: 32, logo: false, rows: s.st.map((r, i) => ({ c: [String(i + 1), `${r[0]}（${code(r[0])}）`, at(r, 1), at(r, 2), at(r, 3), at(r, 4)], hl: r[0] === '日本' })) });
      if (s.type === 'de' && s.ord) bl.push({ t: 'pills', items: s.ord.map((t, i) => ({ s: `${i + 1}位 ${t}`, col: t === '日本' ? NU.acc : i < 2 ? NU.good : NU.t3 })) });
      const rows = (s.g || []).map(r => { const jIdx = num(r[6]); const isJ = r[0] === '日本' || r[1] === '日本'; const win = r[5] ? r[0] : r[1];
        const cc = [{ s: r[0], b: win === r[0] }, { s: `${r[2]}-${r[3]}${r[4] ? '※' : ''}`, b: true }, { s: r[1], b: win === r[1] }]; if (s.type === 'de') cc.unshift(typeof r[7] === 'number' ? (X().DE_L || [])[r[7]] || '' : r[7] ? String(r[7]) : '');
        return { c: cc, hl: isJ, on: isJ && jIdx >= 0 && (e.gd || [])[jIdx] ? () => { tt.sfx('ok'); const g = e.games[jIdx]; open(sc, `${g.lab}　日本 ${g.hs}-${g.as} ${g.opp}`, () => gamePage(e, jIdx), `${e.y}年 ${KN(e.kind)}`); } : null }; });
      if (rows.length) bl.push(s.type === 'de' ? { t: 'table', head: ['試合', 'ホーム', 'スコア', 'ビジター'], cols: [1.1, 1.3, 0.8, 1.3], align: ['l', 'l', 'c', 'l'], rh: 30, logo: false, rows } : { t: 'table', head: ['ホーム', 'スコア', 'ビジター'], cols: [1.5, 0.8, 1.5], align: ['l', 'c', 'l'], rh: 30, logo: false, rows });
    }
    if ((e.stages || []).some(s => (s.g || []).some(r => r[4]))) bl.push({ t: 'note', text: '※ 延長12回まで同点の試合。タイブレークは結果だけを決めた。' });
    if (e.fmt) bl.push({ t: 'note', text: `大会の方式：${e.fmt}` });
    if (!bl.length) bl.push({ t: 'empty', text: '順位の記録がない' });
    return bl;
  }
  function awardBlocks(e) {
    const A = e.aw; if (!A) return [{ t: 'empty', text: '表彰の記録がない' }];
    const bl = [];
    if (A.mvp) bl.push({ t: 'sec', title: '大会MVP' }, { t: 'cards', items: [{ title: A.mvp.me ? `${A.mvp.n}（あなた）` : A.mvp.n, sub: `${A.mvp.c}　${A.mvp.txt}`, acc: NU.gold, titleCol: NU.gold, hl: A.mvp.c === '日本' }] });
    if (A.bn && A.bn.length) bl.push({ t: 'sec', title: 'ベストナイン', sub: '大会の成績から' }, { t: 'table', head: ['守備', '選手', '国', '成績'], cols: [0.6, 1.6, 1.0, 1.9], align: ['c', 'l', 'l', 'r'], rh: 32, logo: false, rows: A.bn.map(r => ({ c: [r[0], r[1], r[2], { s: r[3], size: 11 }], hl: r[2] === '日本' })) });
    const LB = [['avg', '打率'], ['hr', '本塁打'], ['rbi', '打点'], ['era', '防御率'], ['k', '奪三振']];
    for (const [k, lab] of LB) { const L = (A.L || {})[k] || []; if (!L.length) continue; bl.push({ t: 'sec', title: `${lab}の上位` }, { t: 'table', head: ['', '選手', '国', lab], cols: [0.35, 1.8, 1.1, 0.8], align: ['c', 'l', 'l', 'r'], rh: 30, logo: false, rows: L.map((r, i) => ({ c: [String(i + 1), r[0], r[1], r[2]], hl: r[1] === '日本' })) }); }
    bl.push({ t: 'note', text: '打率は大会の最多打席の半分（6打席より少なければ6打席）以上、防御率は5回以上が対象。' });
    return bl;
  }
  function rosterBlocks(e) {
    const ro = e.ro || [], bl = [];
    const bt = (e.jt || []).slice().sort((a, b) => at(b, 2) - at(a, 2)), pt = (e.jpt || []).slice().sort((a, b) => at(b, 3) - at(a, 3));
    const avg = r => at(r, 3) ? fmtAvg(at(r, 4) / at(r, 3)) : '－', era = r => at(r, 3) ? fmtERA(at(r, 6) * 27 / at(r, 3)) : '－';
    if (bt.length) bl.push({ t: 'sec', title: '野手', sub: `${bt.length}人` }, { t: 'table', head: ['選手', '所属', '試', '打率', '安', '本', '点'], cols: [1.7, 0.75, 0.45, 0.8, 0.5, 0.5, 0.5], align: ['l', 'l', 'r', 'r', 'r', 'r', 'r'], rh: 32, logo: false, rows: bt.map(r => { const o = ro[r[0]] || []; return { c: [o[1] || '？', o[0] === 'ME' ? 'あなた' : tname(o[2]) || o[2] || '', at(r, 1), avg(r), at(r, 4), { s: String(at(r, 7)), col: at(r, 7) ? NU.acc : NU.t2 }, at(r, 8)], hl: o[0] === 'ME' }; }) });
    if (pt.length) bl.push({ t: 'sec', title: '投手', sub: `${pt.length}人` }, { t: 'table', head: ['投手', '所属', '登', '回', '防御率', '勝敗S'], cols: [1.7, 0.75, 0.45, 0.8, 0.8, 0.8], align: ['l', 'l', 'r', 'r', 'r', 'r'], rh: 32, logo: false, rows: pt.map(r => { const o = ro[r[0]] || []; return { c: [o[1] || '？', o[0] === 'ME' ? 'あなた' : tname(o[2]) || o[2] || '', at(r, 1), fmtIP(at(r, 3)), era(r), `${at(r, 10)}-${at(r, 11)}-${at(r, 12)}`], hl: o[0] === 'ME' }; }) });
    const unused = ro.filter((o, i) => !(e.jt || []).some(r => r[0] === i) && !(e.jpt || []).some(r => r[0] === i));
    if (unused.length) bl.push({ t: 'note', text: `出場なし：${unused.map(o => o[1]).join('、')}` });
    if (e.fixes) bl.push({ t: 'note', text: `代表監督が選んだ名簿のうち${e.fixes}人は、故障などで出られずほかの選手で補った。` });
    if (!bl.length) bl.push({ t: 'empty', text: '名簿の記録がない' });
    return bl;
  }
  function histBlocks(sc, N, e) {
    const IH = (N.IH || []).slice().reverse();
    return [{ t: 'sec', title: '日本代表の大会', sub: `${IH.length}大会` }, { t: 'table', head: ['年', '大会', '結果', '監督'], cols: [0.55, 0.9, 1.4, 1.3], align: ['l', 'l', 'l', 'l'], rh: 32, logo: false, rows: IH.slice(0, 30).map(r => ({ c: [String(r.y), KN(r.kind), { s: r.result || '', col: INTL_MEDAL[r.result] ? INTL_MEDAL[r.result][0] : NU.t1 }, r.mgr ? (r.mgr.user ? 'あなた' : sn(r.mgr.n)) : '－'], hl: r === e, on: r !== e ? () => { tt.sfx('ok'); openEvent(sc, N, r); } : null })) },
      { t: 'note', text: '監督が「－」の大会は、これまでの処理で行った大会（監督の記録がない）。' }];
  }
  function eventPage(sc, N, e) {
    const tabs = [];
    const ov = [{ t: 'i3Hero', e }];
    if (e.sel && e.sum) ov.push({ t: 'sec', title: 'あなたの成績' }, { t: 'note', text: `${e.sum}${e.mvp ? '　大会MVPに選ばれた！' : ''}` });
    ov.push({ t: 'sec', title: '日本の試合', sub: 'タップで試合の詳細' }, { t: 'i3Games', items: gameItems(sc, e) });
    if (e.aw && e.aw.mvp) ov.push({ t: 'sec', title: '大会MVP' }, { t: 'cards', items: [{ title: e.aw.mvp.n, sub: `${e.aw.mvp.c}　${e.aw.mvp.txt}`, acc: NU.gold, titleCol: NU.gold }] });
    if (e.mgr && e.mgr.how) ov.push({ t: 'note', text: `代表監督の選ばれ方：${howText(e.mgr.how)}${e.mgr.note ? `（${e.mgr.note}）` : ''}` });
    tabs.push({ label: '概要', blocks: ov });
    if (e.kind !== 'kyoka') { tabs.push({ label: '順位', blocks: stageBlocks(sc, e) }); tabs.push({ label: '表彰', blocks: awardBlocks(e) }); }
    tabs.push({ label: '名簿', blocks: rosterBlocks(e) });
    if (e.kind !== 'kyoka') tabs.push({ label: '歴代', blocks: histBlocks(sc, N, e) });
    return { tabs };
  }
  function openEvent(sc, N, e) {
    if (!e) return null;
    if (!e.v2) { // これまでの処理の大会は、元の画面の部品で
      return open(sc, typeof intlTitle === 'function' ? intlTitle(e) : `${e.y}年 ${KN(e.kind)}`, () => ({ blocks: intlBlocks(N, e) }));
    }
    return open(sc, ttl(e), () => eventPage(sc, N, e), e.kind === 'kyoka' ? `${e.result}` : '');
  }

  // ---- 国際大会（チームマネジメントセンター） ----
  const evTitle = ev => ev.kind === 'kyoka' ? `${ev.y}年 強化試合 対${ev.opp}（${ev.n}試合）` : (() => { try { return X().fullTitle(ev.y, ev.kind); } catch (er) { return `${ev.y}年 ${KN(ev.kind)}`; } })();
  const when = md => { const m = Math.floor(md / 10) + 1, k = md % 10; return `${m}月${k < 4 ? '上旬' : k < 7 ? '中旬' : '下旬'}`; };
  function mainNext(N) { const I = X(); return (I.nextEvents(N) || []).find(ev => ev.kind !== 'kyoka') || null; }
  function mgrTab(sc, N) {
    const I = X(), ev = mainNext(N), bl = [];
    if (!ev) return [{ t: 'empty', text: '4年先まで代表の大会はない' }];
    const M = I.curMgr(N, ev.y, ev.kind), K = intlStore(N), y = num(N.S && N.S.y);
    const myS = kmOn(N) ? I.userSeasons(N, ev.y) : [], mySc = I.scoreOf(myS);
    bl.push({ t: 'kv', items: [['次の大会', evTitle(ev), `${ev.y}年${when(ev.md)}`], ['代表監督', M ? mgrText(M) : 'まだ決まっていない', M ? howText(M.how) : `大会のおよそ1か月あまり前（${when(Math.max(0, ev.md - 12))}）に決まる`, M && M.user ? NU.acc : null],
      ...(kmOn(N) ? [['あなたの成績の点数', `${mySc}点`, `${myS.length}シーズン。代表監督の候補になる条件は2シーズン以上・4点以上`, myS.length >= 2 && mySc >= 4 ? NU.good : NU.t1]] : [])] });
    if (M && M.user && M.st === 'offer') {
      bl.push({ t: 'sec', title: '代表監督の打診' }, { t: 'note', text: '受けると、代表の名簿・打順・守備・先発の順・抑えを選べる（試合はその通りに行う）。答えないまま大会になったら、受けたものとして進む。' },
        { t: 'cards', items: [{ title: '引き受ける', sub: 'あなたが日本代表を率いる', acc: NU.good, titleCol: NU.good, on: () => act(sc, async () => { const r = I.accept(N, `${ev.y}:${ev.kind}`, true); await sc.info('代表監督', [r.ok ? `${evTitle(ev)}の日本代表監督を引き受けた。` : r.why]); }) },
          { title: '断る', sub: 'ほかの監督が選ばれる', acc: NU.bad, on: () => act(sc, async () => { const j = await sc.pick('打診を断る？', [{ label: '断る' }, { label: 'やめる' }]); if (j !== 0) return; const r = I.accept(N, `${ev.y}:${ev.kind}`, false); await sc.info('代表監督', [r.ok ? `打診を断った。代わりに ${r.mg.n}${r.mg.t ? `（${tname(r.mg.t)}）` : ''} が代表監督になる。` : r.why]); }) }] });
    } else if (M && M.user && (M.st === 'accepted' || M.st === 'auto')) bl.push({ t: 'note', text: '「代表の編成」のタブで、名簿・打順・守備・先発の順・抑えを選べる。' });
    if (M && M.decl) bl.push({ t: 'note', text: 'あなたが打診を断ったため、次の候補が選ばれた。' });
    const cand = M ? M.cand : (I.candidates(N, ev.y) || []).map(c => [c.n, c.t, c.user, c.seas, c.sc, c.el ? 1 : 0]).sort((a, b) => b[4] - a[4]).slice(0, 6);
    bl.push({ t: 'sec', title: '代表監督の候補', sub: '成績の点数の上位' }, { t: 'table', head: ['監督', '球団', '季', '点', ''], cols: [1.5, 0.8, 0.45, 0.6, 0.7], align: ['l', 'l', 'r', 'r', 'c'], rh: 32, logo: false, rows: (cand || []).map(r => ({ c: [r[2] ? `${r[0]}（あなた）` : r[0], tname(r[1]), at(r, 3), String(r[4]), r[5] ? { s: '条件を満たす', col: NU.good, size: 10 } : { s: '－', col: NU.t3 }], hl: !!r[2] })), empty: '候補がいない' });
    bl.push({ t: 'note', text: '成績の点数：直近3シーズン（新しい順に重み 1・0.7・0.5）の（勝率−.500）×20＋リーグ優勝3点＋日本一2点＋1位1点（3位以内0.5点）。CPU球団の監督は、このセーブで記録した在任中のシーズンだけ。前の大会の監督は結果で加点・減点。条件を満たす監督がいなければ、史実の代表監督（いなければ成績が最もよい監督）になる。' });
    const H = (K.mgH || []).slice().reverse();
    bl.push({ t: 'sec', title: '歴代の代表監督', sub: H.length ? `${H.length}件` : '' }, { t: 'table', head: ['年', '大会', '監督', '結果'], cols: [0.55, 0.8, 1.4, 1.5], align: ['l', 'l', 'l', 'l'], rh: 32, logo: false, rows: H.slice(0, 30).map(h => ({ c: [String(h.y), KN(h.kind), h.user ? `${h.n}（あなた）` : h.n, h.res || ''], hl: !!h.user })), empty: 'まだない（新しい処理で行った大会から記録する）' });
    return bl;
  }
  // 代表の編成：名簿・打順・守備・先発の順・抑え
  const POSN = { C: '捕', '1B': '一', '2B': '二', '3B': '三', SS: '遊', OF: '外', DH: '指' };
  function selTab(sc, N) {
    const I = X(), ev = mainNext(N); if (!ev) return [{ t: 'empty', text: '4年先まで代表の大会はない' }];
    const key = `${ev.y}:${ev.kind}`, M = I.curMgr(N, ev.y, ev.kind), mine = !!(M && M.user && kmOn(N) && ['offer', 'accepted', 'auto'].includes(M.st));
    let s = null; try { s = I.selFor(N, key) || I.aiSelFor(N, key); } catch (er) { return [{ t: 'empty', text: '名簿を作れなかった' }]; }
    const P = id => N.L.players[id], nm = id => (P(id) || {}).n || '？', tm = id => tname((P(id) || {}).team);
    const bl = [{ t: 'kv', items: [['大会', evTitle(ev)], ['編成', mine ? (I.selFor(N, key) ? 'あなたの選んだ名簿' : 'AIの案（変更できる）') : 'AIの案（見るだけ）', mine ? '' : '代表監督になると選べる']] }];
    const upd = async v => { const r = I.setSel(N, key, v); if (!r.ok) await sc.info('代表の編成', [r.why]); };
    const ord = s.ord || [];
    bl.push({ t: 'sec', title: '打順と守備', sub: mine ? 'タップで変更' : '' }, { t: 'table', head: ['', '選手', '守', '所属', '能力'], cols: [0.4, 1.8, 0.5, 0.8, 0.6], align: ['c', 'l', 'c', 'l', 'r'], rh: 32, logo: false,
      rows: ord.map(([id, pos], i) => ({ c: [String(i + 1), nm(id), POSN[pos] || pos, tm(id), String(Math.round(ovrOf(P(id) || {})))], on: mine ? () => act(sc, async () => {
        const j = await sc.pick(`${i + 1}番 ${nm(id)}`, [{ label: '打順を入れかえる' }, { label: '控えの選手と入れかえる（守備を引きつぐ）' }, { label: '守備位置を入れかえる' }]); if (j < 0) return;
        const o2 = ord.map(x => x.slice());
        if (j === 0 || j === 2) { const others = o2.map((x, k) => k).filter(k => k !== i); const t = await sc.pick(j === 0 ? '打順を入れかえる相手' : '守備を入れかえる相手', others.map(k => ({ label: `${k + 1}番 ${nm(o2[k][0])}`, right: POSN[o2[k][1]] || o2[k][1] }))); if (t < 0) return; const k = others[t];
          if (j === 0) { const tmp = o2[i]; o2[i] = o2[k]; o2[k] = tmp; } else { const tp = o2[i][1]; o2[i][1] = o2[k][1]; o2[k][1] = tp; } }
        else { const bench = s.bats.filter(b => !o2.some(x => x[0] === b)); if (!bench.length) return; const t = await sc.pick('入れる控えの選手', bench.map(b => ({ label: nm(b), right: `${(P(b) || {}).pos || ''}　${tm(b)}` }))); if (t < 0) return; o2[i] = [bench[t], o2[i][1]]; }
        await upd({ ord: o2 }); }) : null })) });
    const role = { bats: '野手', sps: '先発', rps: '救援' }, lim = { bats: 15, sps: 5, rps: 8 };
    for (const k of ['bats', 'sps', 'rps']) {
      bl.push({ t: 'sec', title: `${role[k]}（${lim[k]}人）`, sub: mine ? 'タップで入れかえ' : '' }, { t: 'table', head: ['選手', '所属', k === 'bats' ? '守' : '役', '能力'], cols: [1.8, 0.9, 0.5, 0.6], align: ['l', 'l', 'c', 'r'], rh: 30, logo: false,
        rows: (s[k] || []).map((id, i) => { const p = P(id) || {}; return { c: [nm(id), tm(id), k === 'bats' ? (POSN[p.pos] || p.pos || '') : (p.role || ''), String(Math.round(k === 'bats' ? ovrOf(p) : k === 'sps' ? spvOf(p) : rpvOf(p)))], on: mine ? () => act(sc, async () => {
          const used = new Set([...s.bats, ...s.sps, ...s.rps]), isP = k !== 'bats';
          const pool = Object.values(N.L.players).filter(q => q && q.team && TEAM[q.team] && !q.fr && !q.syn && !(num(q.inj) > 0) && !used.has(q.id) && (isP ? q.pos === 'P' : q.pos !== 'P'))
            .map(q => [q, k === 'bats' ? ovrOf(q) : k === 'sps' ? spvOf(q) : rpvOf(q)]).sort((a, b) => b[1] - a[1]).slice(0, 40);
          const t = await sc.pick(`${nm(id)} と入れかえる選手`, pool.map(([q, v]) => ({ label: q.n, right: `${isP ? (q.role || '') : (POSN[q.pos] || q.pos)}　${tname(q.team)}　${Math.round(v)}` }))); if (t < 0) return;
          const nid = pool[t][0].id, v = { [k]: s[k].map(x => x === id ? nid : x) };
          if (k === 'bats') v.ord = ord.map(([oid, pos]) => [oid === id ? nid : oid, pos]);
          if (k === 'sps') v.rot = (s.rot || []).map(x => x === id ? nid : x);
          if (k === 'rps' && s.cl === id) v.cl = nid;
          await upd(v); }) : null }; }) });
    }
    const rot = s.rot || [];
    bl.push({ t: 'sec', title: '先発の順', sub: '試合ごとに順に先発' }, { t: 'table', head: ['', '投手', '所属'], cols: [0.4, 2.0, 1.0], align: ['c', 'l', 'l'], rh: 30, logo: false, rows: rot.map((id, i) => ({ c: [String(i + 1), nm(id), tm(id)], on: mine ? () => act(sc, async () => { const others = rot.map((x, k) => k).filter(k => k !== i); const t = await sc.pick(`${i + 1}番目 ${nm(id)} と入れかえる`, others.map(k => ({ label: `${k + 1}番目 ${nm(rot[k])}` }))); if (t < 0) return; const r2 = rot.slice(), k = others[t]; [r2[i], r2[k]] = [r2[k], r2[i]]; await upd({ rot: r2 }); }) : null })) });
    bl.push({ t: 'sec', title: '抑え' }, { t: 'table', head: ['', '投手', '所属'], cols: [0.4, 2.0, 1.0], align: ['c', 'l', 'l'], rh: 30, logo: false, rows: [{ c: ['抑', s.cl ? nm(s.cl) : '－', s.cl ? tm(s.cl) : ''], on: mine ? () => act(sc, async () => { const t = await sc.pick('抑えにする投手', s.rps.map(id => ({ label: nm(id), right: tm(id) }))); if (t < 0) return; await upd({ cl: s.rps[t] }); }) : null }] });
    if (mine && I.selFor(N, key)) bl.push({ t: 'cards', items: [{ title: 'AIの案に戻す', sub: '名簿・打順・先発の順・抑えをAIの案にする', acc: NU.t3, on: () => act(sc, async () => { const j = await sc.pick('AIの案に戻す？', [{ label: '戻す' }, { label: 'やめる' }]); if (j !== 0) return; await upd(I.aiSelFor(N, key)); }) }] });
    const kOly = ev.kind === 'oly' && typeof INTL_OLY_SEASON !== 'undefined' && INTL_OLY_SEASON[ev.y];
    bl.push({ t: 'note', text: `大会の日に、故障・外国人・いない選手は外し、AIの案の選手で補う（${kOly ? `シーズン中の五輪は1球団${kOly}人まで。` : ''}補った人数は大会の記録に残る）。強化試合も、次の大会の名簿で行う。` });
    return bl;
  }
  function schedTab(sc, N) {
    const I = X(), L = I.nextEvents(N) || [], bl = [];
    bl.push({ t: 'sec', title: 'これからの大会と試合' }, { t: 'cards', empty: '4年先まで予定はない', items: L.slice(0, 16).map(ev => { const M = ev.kind !== 'kyoka' ? I.curMgr(N, ev.y, ev.kind) : null; return { title: evTitle(ev), sub: `${ev.y}年${when(ev.md)}${M ? `　監督 ${mgrText(M)}` : ''}${ev.own ? '　ゲーム独自の日程' : ''}`, acc: ev.kind === 'kyoka' ? NU.info : NU.acc }; }) });
    const IH = (N.IH || []).slice().reverse();
    bl.push({ t: 'sec', title: 'これまでの大会', sub: 'タップで大会の記録' }, { t: 'cards', empty: 'まだない', items: IH.slice(0, 20).map(e => ({ title: e.v2 ? ttl(e) : (typeof intlTitle === 'function' ? intlTitle(e) : `${e.y}年`), sub: `${e.y}年　${e.result}${e.mgr ? `　監督 ${e.mgr.user ? 'あなた' : e.mgr.n}` : ''}`, right: INTL_MEDAL[e.result] ? INTL_MEDAL[e.result][1] : '', rightCol: INTL_MEDAL[e.result] ? INTL_MEDAL[e.result][0] : NU.t2, on: () => { tt.sfx('ok'); openEvent(sc, N, e); } })) });
    bl.push({ t: 'note', text: '大会の方式（組・試合数・決勝の形）は、史実の大会はその年の方式に合わせ、組の相手は史実の国。これからの大会はゲーム独自。相手国の選手は架空。' });
    return bl;
  }
  function kyokaTab(sc, N) {
    const KX = (intlStore(N).kx || []).slice().reverse();
    return [{ t: 'sec', title: '侍ジャパン強化試合', sub: KX.length ? `${KX.length}回` : '' }, { t: 'cards', empty: 'まだない（2012年11月のキューバ戦から）', items: KX.map(e => ({ title: `${e.y}年 対${e.opp}`, sub: `${e.result}　${(e.games || []).map(g => `${g.win ? '○' : '●'}${g.hs}-${g.as}`).join(' ')}${e.mgr ? `　監督 ${e.mgr.user ? 'あなた' : e.mgr.n}` : ''}${e.own ? '　ゲーム独自' : ''}`, acc: NU.info, on: () => { tt.sfx('ok'); openEvent(sc, N, e); } })) },
      { t: 'note', text: '強化試合は、その年か次の年の大会の代表監督が率いる（名簿も次の大会の名簿）。成績は公式戦・通算には入らない。2026年までは史実の日程と相手、その後はゲーム独自。' }];
  }
  function setTab(sc, N) {
    const I = X(), on = I.on(N);
    return [{ t: 'kv', items: [['国際大会の処理', on ? '新しい処理' : 'これまでの処理', on ? '詳しい大会・代表監督・試合の記録・強化試合' : '納品126までと同じ大会の処理', on ? NU.acc : NU.t1]] },
      { t: 'cards', items: [{ title: '新しい処理', sub: '大会の方式・全チームの順位・表彰・試合ごとの記録・代表監督・強化試合', hl: on, acc: NU.acc, on: () => act(sc, async () => { I.setOn(N, true); await sc.info('国際大会の処理', ['新しい処理にした。これからの大会から変わる。']); }) },
        { title: 'これまでの処理', sub: '納品126までと同じ（代表監督・強化試合なし）', hl: !on, acc: NU.t3, on: () => act(sc, async () => { I.setOn(N, false); await sc.info('国際大会の処理', ['これまでの処理にした。これからの大会から変わる。', 'これまでの記録はそのまま残る。']); }) }] },
      { t: 'note', text: '1992・1996・2000年の五輪（アマチュア・混成の代表）は、どちらの設定でもこれまでの処理で行う。' }];
  }
  function hubPage(sc, N) {
    const I = X(), tabs = [];
    if (I && I.on(N)) {
      tabs.push({ label: '代表監督', blocks: mgrTab(sc, N) });
      tabs.push({ label: '代表の編成', blocks: selTab(sc, N) });
      tabs.push({ label: '大会と日程', blocks: schedTab(sc, N) });
      tabs.push({ label: '強化試合', blocks: kyokaTab(sc, N) });
    }
    let old = null; try { old = intlPage(N); } catch (er) { old = { blocks: [{ t: 'empty', text: '表示できませんでした' }] }; }
    tabs.push({ label: 'これまでの記録', blocks: old.blocks });
    if (I) tabs.push({ label: '設定', blocks: setTab(sc, N) });
    return { tabs };
  }

  // ---- つなぐ ----
  // 大会の後の画面：新しい処理の大会は新しい画面で
  { const _is = intlShow; intlShow = function (sc, N, sp) {
    try { const IH = N.IH || [], e = IH.slice().reverse().find(r => r.y === sp.y && (!sp.kind || r.kind === sp.kind)); if (e && e.v2 && X()) return sc.rich(ttl(e), () => eventPage(sc, N, e)); } catch (er) { console.error('[intl3] show', er); }
    return _is.apply(this, arguments); }; }
  // チームマネジメントセンターの「国際大会」
  { const _hi = tmHubItems; tmHubItems = function (sc, g, N) { const L = _hi.apply(this, arguments); try { const it = L.find(x => x.lab === '国際大会'); if (it && X()) { it.sub = '代表監督・WBC・五輪・プレミア12・強化試合'; it.page = () => hubPage(sc, N); } } catch (er) { console.error('[intl3] hub', er); } return L; }; }
  // 選手モードの記録（侍ジャパンの戦績）：見出しを大会ごとに・タップで大会の画面
  { const _lv = ptLeadV2; ptLeadV2 = function (c, sc, N, x, y, w) {
    const _rb = rbDraw;
    rbDraw = function (c2, sc2, m, bl) {
      if (Array.isArray(bl) && !bl._i3) { bl._i3 = 1; try { const i = bl.findIndex(b => b && b.t === 'sec' && b.title === '侍ジャパンの戦績'); if (i >= 0 && bl[i + 1] && bl[i + 1].t === 'cards') { const IH = (N.IH || []).slice().reverse().slice(0, 20);
        bl[i + 1].items.forEach((it, k) => { const e = IH[k]; if (!e) return; it.title = e.v2 ? ttl(e).replace(/^第(\d+)回 ワールド・ベースボール・クラシック$/, '第$1回 WBC') : e.kind === 'p12' ? `${e.y}年 プレミア12` : it.title; it.on = () => { tt.sfx('ok'); openEvent(sc, N, e); }; });
        const KX = (intlStore(N).kx || []).filter(e => e.sel).slice().reverse(); if (KX.length) bl.splice(i + 2, 0, { t: 'sec', title: '侍ジャパン強化試合（出場）' }, { t: 'cards', items: KX.slice(0, 10).map(e => ({ title: `${e.y}年 対${e.opp}`, sub: e.result, on: () => { tt.sfx('ok'); openEvent(sc, N, e); } })) }); } } catch (er) { console.error('[intl3] lead', er); } }
      return _rb.apply(this, arguments); };
    try { return _lv.apply(this, arguments); } finally { rbDraw = _rb; } }; }

  return { eventPage, gamePage, hubPage, openEvent, headline, mgrTab, selTab, schedTab, kyokaTab, setTab };
})();
