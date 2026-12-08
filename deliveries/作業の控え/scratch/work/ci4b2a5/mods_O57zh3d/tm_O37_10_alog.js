// =============================================================================================
//  配球の詳細ログを全試合残す  O37
//  ・これまで：捕手リードAI 1035 FINAL の一球ごとの記録（捕手の要求球・投手の提案球・合意球・実投球・結果・首振りの回数・配球理由・計画・
//    予測失点・勝利確率）は、自分のチームの直近3試合（各600球まで）だけ残り、それより前の試合は消えていた。シーズン全体は集計だけ
//  ・この版から：
//    1) 記録に足す（1035 FINAL のコードは変えず、一球の記録を作る処理 finalCommit のあとで足す）：サインを出したのは誰か（捕手／投手／手動）・
//       最後に決めたのは誰か・投手が首を振った理由（制球・球威・打者の読み・疲れ・気持ち・経験・決め球・組み立て・危険）・配球理由の
//       「比べた候補」と「選んだ候補」の球種とコース（これまでは中の番号だけで、あとから読めなかった）
//    2) 自分のチームの試合（公式戦・オープン戦・ポストシーズン）は、試合ごとに全部の記録を圧縮して、ブラウザの保存領域（IndexedDB の
//       dotnpb_log）に残す。セーブデータ本体は重くしない。どの試合を残したかの一覧（小さい）はセーブデータに入る（N.ai1035Arc）
//    3) 見る：AI戦略の「配球記録」に「詳細ログ（全試合）」→ 試合 → 打席 → 一球（要求・提案・合意・実投球・首振りの理由・配球理由・計画・
//       予測失点・勝利確率）。書き出し（1試合／シーズン、JSON ファイル）
//  ・保存できなかったとき（ブラウザが保存を許さないなど）は、その試合を「保存できなかった」と一覧に出す（隠さない）
// =============================================================================================
const ALOG_V = 1, ALOG_DB = 'dotnpb_log', ALOG_ST = 'g', ALOG_MEM = new Map();
const ALOG_WHY = { read: '打者に読まれていると判断（打者の読み）', control: 'その球の制球に不安', form: 'その球の球威・キレが悪い', fatigue: 'その球を投げる負担（疲れ）', mind: '気持ちが弱っている', experience: 'バッテリーの経験が浅い', best: '自分の決め球で勝負したい', plan: '投手自身の組み立てと違う', risk: '要求が危険（予測失点の上限をこえる）' };
const ALOG_SRC = { C: '捕手', P: '投手', M: '手動・作戦' };
/* 1) 一球の記録に足す */
{
  const _c = finalCommit; finalCommit = function (st, q, d, ret, policy, before) {
    const r = _c.apply(this, arguments);
    try { const t = q && q.final1035; if (t && !t.lead) { const T = (st && st.pitcher && st.pitcher.targets) || [], tz = id => (id != null && id >= 0 && T[id]) ? [T[id].t, T[id].z] : null;
      t.lead = d.source || ''; t.fsrc = d.finalSource || ''; t.why = d.refusal || '';
      for (const x of t.reason || []) { x.ca = tz(x.candidate); x.aa = tz(x.alternative); } } } catch (e) { }
    return r;
  };
}
/* 2) 試合が終わったら残す */
function alogIdx(N) { N.ai1035Arc = isObj(N.ai1035Arc) ? N.ai1035Arc : {}; const A = N.ai1035Arc; if (!A.id) A.id = 'L' + Date.now().toString(36) + ((hashStr(String(Math.random())) >>> 0) % 1e6).toString(36); A.g = Array.isArray(A.g) ? A.g : []; return A; }
function alogDb() { if (alogDb.p) return alogDb.p; alogDb.p = new Promise((res, rej) => { try { const r = indexedDB.open(ALOG_DB, 1); r.onupgradeneeded = () => { try { r.result.createObjectStore(ALOG_ST); } catch (e) { } }; r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); } catch (e) { rej(e); } }); alogDb.p.catch(() => { alogDb.p = null; }); return alogDb.p; }
async function alogPut(k, v) { const db = await alogDb(); return new Promise((res, rej) => { const tx = db.transaction(ALOG_ST, 'readwrite'); tx.objectStore(ALOG_ST).put(v, k); tx.oncomplete = () => res(true); tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error); }); }
async function alogGetRaw(k) { const db = await alogDb(); return new Promise((res, rej) => { const tx = db.transaction(ALOG_ST, 'readonly'), q = tx.objectStore(ALOG_ST).get(k); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }); }
async function alogDel(k) { const db = await alogDb(); return new Promise((res, rej) => { const tx = db.transaction(ALOG_ST, 'readwrite'); tx.objectStore(ALOG_ST).delete(k); tx.oncomplete = () => res(true); tx.onerror = () => rej(tx.error); }); }
const alogPack = s => (typeof window !== 'undefined' && window.DOT_LZ) ? 'lz1:' + window.DOT_LZ.pack(s) : s;
const alogUnpack = s => (typeof s === 'string' && s.slice(0, 4) === 'lz1:' && window.DOT_LZ) ? window.DOT_LZ.unpack(s.slice(4)) : s;
async function alogGet(N, e) { if (ALOG_MEM.has(e.k2)) return ALOG_MEM.get(e.k2); let v = null; try { v = await alogGetRaw(e.k2); } catch (er) { v = null; } if (!v) return null; try { const o = JSON.parse(alogUnpack(v.data)); ALOG_MEM.set(e.k2, o); if (ALOG_MEM.size > 6) ALOG_MEM.delete(ALOG_MEM.keys().next().value); return o; } catch (er) { return null; } }
const ALOG_Q = [];
function alogSave(N, meta, rows) {
  const A = alogIdx(N), k2 = A.id + '|' + meta.key, body = JSON.stringify({ v: ALOG_V, meta, rows }), data = alogPack(body);
  const e = { k: meta.key, k2, y: meta.y, kind: meta.kind, round: meta.round, day: meta.day, home: meta.home, away: meta.away, score: meta.score, n: rows.length, raw: body.length, size: data.length, st: 'saving', at: Date.now() };
  const i = A.g.findIndex(x => x.k === meta.key); if (i >= 0) A.g[i] = e; else A.g.push(e);
  ALOG_MEM.set(k2, { v: ALOG_V, meta, rows }); if (ALOG_MEM.size > 6) ALOG_MEM.delete(ALOG_MEM.keys().next().value);
  const p = alogPut(k2, { meta, data }).then(() => { e.st = 'ok'; }).catch(er => { e.st = 'fail'; e.err = String((er && er.name) || er); console.warn('[alog] put', er); });
  ALOG_Q.push(p); if (ALOG_Q.length > 20) ALOG_Q.shift(); return e;
}
{
  const _f = finalFinish; finalFinish = function (g, ctx, H, A, res) {
    const r = _f.apply(this, arguments);
    try {
      const v = g && g.final, N = ctx && ctx.N, S = ctx && ctx.S; if (!v || !N || !S || !v.records || !v.records.length) return r;
      const my = (N.mgr && N.mgr.team) || (N.me && N.me.team); if (!my || ![H.T.id, A.T.id].includes(my)) return r;
      const cur = typeof TM_CUR !== 'undefined' ? TM_CUR : null, kind = (cur && cur.kind) || ctx.kind || String(v.key || '').split('/')[1] || 'R';
      alogSave(N, { key: v.key, y: S.y, kind, round: ctx.sink ? ctx.sink.round : null, day: ctx.md, home: H.T.id, away: A.T.id, score: [res.hs, res.as], my, model: AI1035.engine, tuning: v.tuning, flags: v.flags, pitches: v.sample }, v.records);
    } catch (e) { console.error('[alog] finish', e); }
    return r;
  };
}
// ---- 3) 見る・書き出す（AI戦略の「配球記録」から） ----
const alogPt = (t, z, side) => t == null ? '—' : `${PT_N[t] || t}・${z == null ? '' : lvCourse(z, side || 'R')}`;
const alogPair = (a, side) => Array.isArray(a) ? alogPt(a[0], a[1], side) : '—';
const alogNm = (N, id) => { const p = N.L.players[id] || (id === 'ME' && N.me ? N.me.p : null); return p ? p.n : (id || '—'); };
const alogKind = k => ({ R: '公式戦', OP: 'オープン戦', CS: 'クライマックス', JS: '日本シリーズ', PO: 'プレーオフ' }[k] || k || '');
function alogDownload(name, obj) { try { const b = new Blob([JSON.stringify(obj, null, 1)], { type: 'application/json' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); return true; } catch (e) { return false; } }
function alogAttach(N) {
  const dlg = typeof document !== 'undefined' && document.querySelector('#npb-ai-strategy'); if (!dlg || dlg.dataset.alog) return; dlg.dataset.alog = '1';
  const pane = dlg.querySelector('main'), title = dlg.querySelector('h1'), back = dlg.querySelector('header>button'); if (!pane || !title) return;
  const St = { on: false, saved: null, title0: '', stack: [], cur: null };
  const addPanel = () => { if (St.on || title.textContent !== '配球記録' || pane.querySelector('#alog-panel')) return; const A = alogIdx(N), y = num(N.S && N.S.y), G = A.g.filter(e => e.y === y), all = A.g;
    const P = aiuiPanel(null, `詳細ログ（全試合・${y}年 ${G.length}試合）`, 'db'); P.id = 'alog-panel'; const foot = pane.querySelector('.aiui-foot'); if (foot) foot.before(P); else pane.append(P);
    aiuiE('p', 'aiui-note', P, `自分のチームの試合の一球ごとの記録（捕手の要求球・投手の提案球・合意球・実投球・首振りの理由・配球理由・計画・予測失点）を、試合ごとに全部残しています（この版から）。今季 ${G.reduce((s, e) => s + e.n, 0).toLocaleString()}球・全期間 ${all.length}試合・保存の大きさ 約${(all.reduce((s, e) => s + num(e.size), 0) / 1024 / 1024 * 2).toFixed(1)}MB${all.some(e => e.st === 'fail') ? `・保存できなかった試合 ${all.filter(e => e.st === 'fail').length}` : ''}。`);
    const b = aiuiE('button', 'aiui-btn wide', P); b.type = 'button'; b.innerHTML = aiuiSvg('list') + '<span>詳細ログを開く（試合 → 打席 → 一球）</span>'; b.onclick = () => open({ v: 'games', y }); };
  const draw = () => { pane.replaceChildren(); pane.scrollTop = 0; const s = St.cur; title.textContent = s.v === 'pitch' ? '一球の詳細ログ' : s.v === 'game' ? '試合の詳細ログ' : '詳細ログ'; Promise.resolve().then(() => (s.v === 'pitch' ? alogViewPitch : s.v === 'game' ? alogViewGame : alogViewGames)(N, pane, s, go)).catch(e => { console.error('[alog] view', e); aiuiE('p', null, pane, '表示できませんでした'); }); };
  const go = s => { St.stack.push(St.cur); St.cur = s; draw(); };
  const open = s => { St.on = true; St.saved = [...pane.childNodes]; St.title0 = title.textContent; St.stack = []; St.cur = s; draw(); };
  const close = () => { St.on = false; pane.replaceChildren(...St.saved); title.textContent = St.title0; St.saved = null; try { const art = dlg.querySelector('.aiui-art'); if (art && dlg.classList.contains('aiui')) { aiuiHeader(dlg, art, 'log', 'log'); dlg.dataset.page = 'log'; } } catch (e) { } };
  if (back) back.addEventListener('click', e => { if (!St.on) return; e.stopImmediatePropagation(); e.preventDefault(); if (St.stack.length) { St.cur = St.stack.pop(); draw(); } else close(); }, true);
  new MutationObserver(addPanel).observe(pane, { childList: true }); addPanel();
}
{ const _fc = finalCenter; finalCenter = function (sc, N) { const r = _fc.apply(this, arguments); try { if (N && N.S) alogAttach(N); } catch (e) { console.error('[alog] attach', e); } return r; }; }
{ const _pg = aiuiPage; aiuiPage = function (dlg) { const t = (dlg.querySelector('h1') || {}).textContent || ''; if (t === '詳細ログ' || t === '試合の詳細ログ' || t === '一球の詳細ログ') return 'alog'; return _pg.apply(this, arguments); }; }
AIUI_DESC.alog = '捕手の要求球・投手の提案球・合意球・実投球と、配球の理由を一球ずつ残した記録です。'; AIUI_ART.alog = { r: 'glove', ic: 'clip' }; AIUI_VIEW.alog = () => { };
/* 試合の一覧 */
function alogViewGames(N, pane, s, go) {
  const A = alogIdx(N); /* 「保存中」のまま残っている試合は、保存領域にあるか確かめる */ for (const e of A.g.filter(x => x.st === 'saving' && Date.now() - num(x.at) > 5000)) alogGetRaw(e.k2).then(v => { e.st = v ? 'ok' : 'fail'; if (!v) e.err = '見つからない'; }).catch(() => { });
  const y0 = num(N.S && N.S.y), ys = [...new Set(A.g.map(e => e.y))].sort((a, b) => b - a), y = num(s.y) || y0; const G = A.g.filter(e => e.y === y).slice().reverse();
  const bar = aiuiE('div', 'aifilters aiui-fbar', pane); { const lab = aiuiE('label', null, bar); lab.innerHTML = aiuiSvg('cal'); lab.append('年度'); const sel = aiuiE('select', null, lab); for (const yy of (ys.length ? ys : [y0])) { const o = aiuiE('option', null, sel, `${yy}年（${A.g.filter(e => e.y === yy).length}試合）`); o.value = String(yy); } sel.value = String(y); sel.onchange = () => go({ v: 'games', y: +sel.value }); }
  const T = aiuiE('div', 'aiui-tiles', pane); for (const [ic, k, v, u] of [['clip', '残した試合', G.length, '試合'], ['ball', '一球の記録', G.reduce((s2, e) => s2 + e.n, 0), '球'], ['db', '保存の大きさ', (G.reduce((s2, e) => s2 + num(e.size), 0) / 1024 / 1024 * 2).toFixed(2), 'MB']]) { const c = aiuiE('div', null, T); c.innerHTML = aiuiSvg(ic); const d = aiuiE('div', null, c); aiuiE('small', null, d, k); const b = aiuiE('b', null, d, typeof v === 'number' ? v.toLocaleString() : v); aiuiE('em', null, b, u); }
  const fail = G.filter(e => e.st === 'fail'); if (fail.length) aiuiE('p', 'aiui-note', pane, `ブラウザの保存領域に保存できなかった試合が${fail.length}試合あります（${fail[0].err || ''}）。この試合は、ゲームを閉じると見られなくなります。`);
  const list = aiuiE('div', 'aiui-glist', pane); const my = (N.mgr && N.mgr.team) || (N.me && N.me.team);
  for (const e of G) { const r = aiuiE('div', 'aiui-grow', list); r.tabIndex = 0; r.setAttribute('role', 'button'); const d = aiuiE('div', 'aiui-day', r); aiuiE('small', null, d, alogKind(e.kind) || '日程'); aiuiE('b', null, d, e.day != null ? String(e.day) : '—');
    const sn = t => TEAM[t] ? TEAM[t].short : t; aiuiE('span', 'aiui-gname', r, `${sn(e.away)}　${e.score ? e.score[1] : ''}－${e.score ? e.score[0] : ''}　${sn(e.home)}${e.st === 'fail' ? '（保存できなかった）' : e.st === 'saving' ? '（保存中）' : ''}`); const pc = aiuiE('span', 'aiui-pc', r); pc.innerHTML = aiuiSvg('ball') + `<b>${e.n}</b>球`; aiuiE('span', 'aiui-chev', r, '›');
    r.onclick = () => go({ v: 'game', e }); r.onkeydown = ev => { if (ev.key === 'Enter') r.onclick(); }; }
  if (!G.length) aiuiE('p', 'aiui-note', pane, 'この年の詳細ログはまだありません（この版で自分のチームの試合をすると残ります）。');
  const bt = aiuiE('div', 'aiui-btns', pane); const b = aiuiE('button', 'aiui-ibtn', bt); b.type = 'button'; b.innerHTML = aiuiSvg('save') + `<span>${y}年の詳細ログを書き出す（JSON）</span>`;
  const del = aiuiE('button', 'aiui-ibtn', bt); del.type = 'button'; del.innerHTML = aiuiSvg('db') + `<span>${y}年の詳細ログを消す</span>`; let armed = false;
  del.onclick = async () => { if (!armed) { armed = true; del.querySelector('span').textContent = `もう一度押すと${y}年の${G.length}試合を消します`; return; } del.disabled = true; for (const e of A.g.filter(x => x.y === y)) { try { await alogDel(e.k2); } catch (er) { } ALOG_MEM.delete(e.k2); } A.g = A.g.filter(x => x.y !== y); del.querySelector('span').textContent = '消した'; setTimeout(() => go({ v: 'games', y: num(N.S && N.S.y) }), 300); };
  b.onclick = async () => { b.disabled = true; const games = []; for (const e of A.g.filter(x => x.y === y)) { const o = await alogGet(N, e); if (o) games.push(o); } const ok = alogDownload(`dotnpb_配球詳細ログ_${y}.json`, { format: 'DOT-NPB 配球詳細ログ', v: ALOG_V, y, team: my, games }); b.disabled = false; b.querySelector('span').textContent = ok ? `書き出した（${games.length}試合）` : '書き出せなかった'; };
}
/* 1試合：打席の一覧 */
async function alogViewGame(N, pane, s, go) {
  const e = s.e, o = await alogGet(N, e); const sn = t => TEAM[t] ? TEAM[t].short : t;
  const top = aiuiE('div', 'aiui-ptop', pane); const m = aiuiE('div', null, top); aiuiE('strong', null, m, `${sn(e.away)} ${e.score ? e.score[1] : ''}－${e.score ? e.score[0] : ''} ${sn(e.home)}`); aiuiE('small', null, m, `${e.y}年・${alogKind(e.kind)}・日程${e.day}　${e.n}球の記録`);
  if (!o) { aiuiE('p', 'aiui-note', pane, e.st === 'fail' ? 'この試合はブラウザの保存領域に保存できなかったので、見られません。' : 'この試合の詳細ログが見つかりません（別のブラウザ・端末で遊んだ試合か、保存領域が消された可能性があります）。'); return; }
  const rows = o.rows, pas = [...new Set(rows.map(r => r.pa))];
  /* この試合のまとめ */
  { const P = aiuiPanel(pane, 'この試合のまとめ', 'chart', 'hrb-wrap'), n = rows.length, norm = rows.filter(r => !r.forced), shook = norm.filter(r => r.reject > 0), byP = norm.filter(r => r.lead === 'P'), same = norm.filter(r => r.req && r.ag && r.req[0] === r.ag[0] && r.req[1] === r.ag[1]), hit = norm.filter(r => r.ag && r.actual && r.ag[1] === r.actual[1]);
    const why = {}; for (const r of shook) if (r.why) why[r.why] = (why[r.why] || 0) + 1;
    aiuiTbl(P, ['項目', '内容'], [['一球の記録', `${n}球（通常 ${norm.length}・手動・作戦 ${n - norm.length}）`], ['捕手の要求球で合意（首振りのあとで戻ったものもふくむ）', aiuiF(same.length, norm.length) + `（${same.length}球）`], ['投手が首を振った', `${shook.length}球（${aiuiF(shook.length, norm.length)}）`], ['投手からサインを出した', `${byP.length}球`], ['合意した区画に投げた', aiuiF(hit.length, norm.length)], ['首を振った理由', Object.entries(why).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${ALOG_WHY[k] || k} ${v}`).join('・') || '—']]); }
  const P = aiuiPanel(pane, '打席（押すと一球ずつ）', 'list');
  for (const pa of pas) { const R = rows.filter(r => r.pa === pa), f = R[0], L = R[R.length - 1]; const b = aiuiE('button', 'aiui-lrow', P); b.type = 'button';
    b.textContent = `${f.inn}回${f.bt ? '裏' : '表'}　第${pa}打席　${alogNm(N, f.b)} 対 ${alogNm(N, f.p)}　${R.length}球　${L.result ? (BB8_C[L.result] || L.result) : ''}`; b.style.margin = '.3rem 0'; b.onclick = () => go({ v: 'pitch', e, o, pa, i: 0 }); }
  const bt = aiuiE('div', 'aiui-btns', pane); const b = aiuiE('button', 'aiui-ibtn', bt); b.type = 'button'; b.innerHTML = aiuiSvg('save') + '<span>この試合を書き出す（JSON）</span>'; b.onclick = () => { const ok = alogDownload(`dotnpb_配球詳細ログ_${e.y}_${String(e.k).replace(/[\/:]/g, '-')}.json`, o); b.querySelector('span').textContent = ok ? '書き出した' : '書き出せなかった'; };
}
/* 一球：要求・提案・合意・実投球・理由・計画 */
function alogViewPitch(N, pane, s, go) {
  const rows = s.o.rows.filter(r => r.pa === s.pa), i = Math.max(0, Math.min(rows.length - 1, s.i)), r = rows[i], side = r.side;
  const top = aiuiE('div', 'aiui-ptop', pane); const m = aiuiE('div', null, top); aiuiE('strong', null, m, `${alogNm(N, r.p)} 対 ${alogNm(N, r.b)}`); aiuiE('small', null, m, `${r.inn}回${r.bt ? '裏' : '表'}・${r.outs}アウト・走者${r.mask ? ['一塁', '二塁', '一二塁', '三塁', '一三塁', '二三塁', '満塁'][r.mask - 1] : 'なし'}・第${r.pa}打席 ${r.n}球目・カウント ${r.before.join('-')} → ${r.after.join('-')}・捕手 ${alogNm(N, r.c)}`);
  const nav = aiuiE('div', 'aiui-pager', pane); const pv = aiuiE('button', null, nav, '‹ 前の球'); pv.type = 'button'; pv.disabled = i === 0; pv.onclick = () => go({ ...s, i: i - 1 }); aiuiE('p', null, nav, `${i + 1}／${rows.length}球`); const nx = aiuiE('button', null, nav, '次の球 ›'); nx.type = 'button'; nx.disabled = i >= rows.length - 1; nx.onclick = () => go({ ...s, i: i + 1 });
  { const P = aiuiPanel(pane, 'サインの交換', 'hand', 'hrb-wrap');
    aiuiTbl(P, ['段階', '球種・コース', ''], [['捕手の要求', alogPair(r.req, side), r.lead === 'C' ? '捕手からサイン' : ''], ['投手の提案', r.prop ? alogPair(r.prop, side) : '—', r.lead === 'P' ? '投手からサイン' : ''], ['合意', alogPair(r.ag, side), r.fsrc ? `${ALOG_SRC[r.fsrc] || r.fsrc}が決めた` : ''], ['実投球', alogPair(r.actual, side) + (r.actual && r.actual[2] != null ? `・${r.actual[2]}km/h` : ''), r.ag && r.actual && r.ag[1] === r.actual[1] ? '合意した区画' : 'ずれた'], ['結果', HRP_K[r.k] || r.k || '—', r.result ? (BB8_C[r.result] || r.result) : '']], false);
    aiuiE('p', 'aiui-note', P, r.forced ? '手動・作戦の球（配球AIの判断ではない）。' : r.reject ? `投手が首を振った（${r.reject}回）：${ALOG_WHY[r.why] || r.why || '理由の記録なし（この版より前の記録）'}` : '首振りなし（最初のサインで合意）。');
    if (r.lead === undefined) aiuiE('p', 'aiui-note', P, 'この球は、サインを出した人・首を振った理由を足す前の記録です。'); }
  { const P = aiuiPanel(pane, '配球の理由（投球前の判断の根拠）', 'clip'); const R = r.reason || [];
    if (!R.length) aiuiE('p', 'aiui-note', P, r.forced ? '手動・作戦の球なので、配球AIの理由はありません。' : '理由の記録はありません。');
    /* CI4 PRG2 PRG-0 D5：理由の文を理由の生成 2.0 の文にする（prg2AlogRow。切っているときは null で今までと同じ）。詳しい注に文面 ID・辞書の版・記録の文を足す */
    const P2 = R.length && typeof prg2AlogRow === 'function' ? prg2AlogRow(N, s.o, r) : null;
    R.forEach((x, j) => { const y = P2 && P2[j] ? P2[j] : null, b = aiuiE('div', 'hrv-box', P); aiuiE('p', 'hrv-line', b, `${x.phase === 'agreement' ? '合意' : '要求'}：${y ? y.text : x.text}`); aiuiE('p', 'aiui-note', b, `選んだ候補 ${x.ca ? alogPt(x.ca[0], x.ca[1], side) : `#${x.candidate}`}・比べた候補 ${x.aa ? alogPt(x.aa[0], x.aa[1], side) : x.alternative >= 0 ? `#${x.alternative}` : 'なし'}・寄与 ${x.delta}・観測時点 ${x.at}球・理由コード ${x.code}・型 ${x.template}・分類 ${x.group}` + (y ? `・文面 ${y.variantId}・辞書 ${PRG2_DICT}${y.text !== y.orig ? `・記録の文：${y.orig}` : ''}${y.ok ? '' : '（記録の文のまま）'}` : '')); });
    if (R.length && typeof prg2AlogToggle === 'function') prg2AlogToggle(P, go, s); }
  if (r.plan) { const p = r.plan, P = aiuiPanel(pane, '打席の計画', 'target', 'hrb-wrap'), PH = { OBSERVE: '観測', SETUP: '布石', ATTACK: '攻め', FINISH: '決着', RECOVERY: '立て直し', REPLAN: '再計画' };
    aiuiTbl(P, ['項目', '内容'], [['意図', p.intent || '—'], ['条件', p.condition || '—'], ['修正の理由', p.reason || '—'], ['段階', PH[p.phase] || p.phase || '—'], ['計画の更新', `${num(p.revision)}回`], ['打席内の二球予測', p.value != null ? Number(p.value).toFixed(4) + '点' : '—']]);
    if (Array.isArray(p.routes)) aiuiTbl(P, ['次の結果', '次のカウント', '再比較した候補', '予測失点'], p.routes.map((a, k) => { const cond = ['ボール', 'ストライク', 'ファウル'][k]; return a ? [cond, `${a[0]}-${a[1]}`, alogPt(LEAD_TYPES[Math.floor(a[2] / 13)], a[2] % 13, side), Number(a[3]).toFixed(4) + '点'] : [cond, '打席終了', k === 0 ? '四球' : '三振', '—']; })); }
  { const P = aiuiPanel(pane, '予測と型', 'scale', 'hrb-wrap'), rk = r.risk; const nm = (L, i2) => (i2 != null && L[i2]) || '—';
    aiuiTbl(P, ['項目', '内容'], [['予測失点（最小・要求・合意・実投球の位置）', rk ? rk.slice(0, 4).map(v => Number(v).toFixed(4)).join(' ／ ') + ' 点' : '—'], ['この球の損失', rk && rk[4] != null ? Number(rk[4]).toFixed(4) + '点' : '—'], ['合意時の攻撃側の勝利確率', r.win != null ? (r.win * 100).toFixed(2) + '%' : '—'], ['捕手の型', r.style ? nm(finalRoleNames('c'), r.style[0]) : '—'], ['投手の型', r.style ? nm(DUEL_P, r.style[1]) : '—'], ['打者の型', r.style ? nm(DUEL_B, r.style[2]) : '—'], ['例外', r.exception || 'なし'], ['判断ID', r.id || '—'], ['モデル', `${r.version || ''}`]]); }
}
