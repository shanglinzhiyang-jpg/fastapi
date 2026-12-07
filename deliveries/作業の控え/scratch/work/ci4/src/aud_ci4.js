
// ============================ AI戦略：配球の監査（記録を読むだけ） ============================
// 置き場所：分析タブ。「公式戦の全試合」では中央・12カウント（N.plog）、「捕手リードAIの保存中の試合」では首振り・合意・達成と理由の監査・辞書（S.ai1035）。
// 開いたときだけ数える（details）。見た目の状態は CI4_UI（モジュールの変数。セーブに入れない）。順位は付けない（球数の多い順に並べるだけ）。形成中の行は印を付ける。
const CI4_UI = { open: {}, by: 'team', kind: 'C' };
const CI4_CSS = `#npb-ai-strategy .ci4-ci{display:block;font-size:.68rem;line-height:1.25;color:#9fb0d8;font-weight:600;white-space:nowrap}
#npb-ai-strategy .ci4-form{display:inline-block;padding:0 .35em;border-radius:6px;border:1px solid #8a6a1f;color:#ffd77a;font-size:.7rem;font-weight:800;white-space:nowrap}
#npb-ai-strategy .ci4-def{margin:.3rem 0 .2rem;padding-left:1.1rem;font-size:.74rem;color:#c9d6f5;line-height:1.45}
#npb-ai-strategy .ci4-def li{margin:.1rem 0}
#npb-ai-strategy .ci4-bad{color:#ff9a8a;font-weight:800}
#npb-ai-strategy .ci4-ok{color:#5cff8a;font-weight:800}
#npb-ai-strategy .ci4-ex{font-size:.74rem;color:#dfe8ff;margin:.15rem 0;padding:.25rem .4rem;border-left:3px solid #8a6a1f;background:#0e1a38;border-radius:4px}
#npb-ai-strategy .ci4-body .aiui-tbl{overflow-x:auto}
#npb-ai-strategy .ci4-body .aiui-tbl table{width:auto;min-width:100%}
#npb-ai-strategy .ci4-body .aiui-tbl th{white-space:normal;overflow-wrap:normal;word-break:normal;min-width:3.4em}
#npb-ai-strategy .ci4-body .aiui-tbl td{white-space:nowrap;overflow-wrap:normal;word-break:normal}
#npb-ai-strategy .ci4-body .aiui-tbl td:first-child,#npb-ai-strategy .ci4-body .aiui-tbl td.ci4-txt{white-space:normal;overflow-wrap:anywhere;min-width:4.6em;max-width:10em;text-align:left}
#npb-ai-strategy .ci4-body .aiui-tbl td:first-child{position:sticky;left:0;z-index:1;background:#101a33}
#npb-ai-strategy .ci4-body .aiui-tbl .ci4-ci{white-space:normal;overflow-wrap:normal;word-break:normal}
#npb-ai-strategy .ci4-body .aiui-tbl.ci4-wide1 td:first-child{min-width:7em}
#npb-ai-strategy .ci4-scroll{margin:.15rem 0;font-size:.7rem;color:#9fb0d8;text-align:right}`;
function ci4Css(root) { try { if (root && !root.querySelector('style[data-ci4]')) { const s = document.createElement('style'); s.dataset.ci4 = '1'; s.textContent = CI4_CSS; root.append(s); } } catch (e) { } }
const ci4Esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ci4P1 = v => (v * 100).toFixed(1) + '%';
// 率のセル：率・分子／分母・95%の幅（Wilson）
const ci4Cell = r => !r || !r.n ? '—<small class="ci4-ci">分母 0</small>' : `${ci4P1(r.rate)}<small class="ci4-ci">${r.k.toLocaleString()}/${r.n.toLocaleString()}・幅 ${ci4P1(r.ci[0])}〜${ci4P1(r.ci[1])}</small>`;
const ci4Form = (on, why) => on ? `<span class="ci4-form">形成中</span><small class="ci4-ci">${ci4Esc(why)}</small>` : '';
function ci4Defs(parent, list) { const ul = aiuiE('ul', 'ci4-def', parent); for (const [k, v] of list) { const li = aiuiE('li', null, ul); aiuiE('b', null, li, k + '：'); li.append(document.createTextNode(v)); } return ul; }
// 表の幅（U-2 の指摘4）：数字は折らない。長い文のセル（対応する項目など）と左の列だけ折り返す。幅に収まらない表には「横に動かせます」の1行（左の列は止まる）
function ci4TblFit(body) {
  try {
    for (const w of body.querySelectorAll('.aiui-tbl')) {
      for (const tr of w.querySelectorAll('tbody tr')) Array.from(tr.children).forEach((td, j) => { const f = td.firstChild; if (j && f && f.nodeType === 3 && f.nodeValue.length > 14) td.classList.add('ci4-txt'); });
      if (w.querySelector('td.ci4-txt')) w.classList.add('ci4-wide1');
      const p = w.previousElementSibling, has = p && p.classList.contains('ci4-scroll');
      if (!has && w.clientWidth > 0 && w.scrollWidth > w.clientWidth + 2) w.before(aiuiE('p', 'ci4-scroll', null, '表は横に動かせます（左の列は固定）→'));
    }
  } catch (e) { }
}
function ci4Lazy(parent, id, title, draw) {
  const det = aiuiE('details', 'zpl-det ci4-det', parent); det.dataset.ci4 = id; det.open = !!CI4_UI.open[id];
  aiuiE('summary', null, det, title); const body = aiuiE('div', 'ci4-body', det);
  const run = () => { body.replaceChildren(); try { draw(body, run); ci4TblFit(body); if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => ci4TblFit(body)); } catch (e) { console.error('[ci4] ' + id, e); aiuiE('p', 'aiui-note', body, '集計できませんでした（' + String(e && e.message || e) + '）。記録は変えていません。'); } };
  det.ontoggle = () => { CI4_UI.open[id] = det.open; if (det.open && !body.childElementCount) run(); };
  if (det.open) run(); return det;
}
const ci4Who = (N, kind, id) => { try { if (kind === 'T' || kind === 'team') return plogTm(id); if (kind === 'count') return `${String(id)[0]}ボール${String(id)[2]}ストライク`; if (kind === 'X') { const [c, p] = String(id).split('|'); return `${plogNm(N, c)}×${plogNm(N, p)}`; } return plogNm(N, id); } catch (e) { return String(id); } };

// ---- 「公式戦の全試合」：中央・12カウント（C3・C5）----
function ci4PlogSection(N, box) {
  const ys = typeof plogYears === 'function' ? plogYears(N) : []; if (!ys.length || !box) return;
  const y = ys.includes(PLOG_ST.y) ? PLOG_ST.y : ys[0], C = plogCols(N, y); if (!C) return;
  ci4Css(box.closest('#npb-ai-strategy') || box.parentNode);
  const f0 = PLOG_ST.f || {}, f = {}; for (const k of ['team', 'c', 'p']) if (f0[k]) f[k] = f0[k];
  const used = [f.team ? `守備球団 ${plogTm(f.team)}` : null, f.c ? `捕手 ${plogNm(N, f.c)}` : null, f.p ? `投手 ${plogNm(N, f.p)}` : null].filter(Boolean), other = Object.keys(f0).filter(k => !['team', 'c', 'p'].includes(k) && f0[k]);
  ci4Lazy(box, 'plog', '配球の監査：中央・12カウント（全試合の一球の記録・読むだけ）', body => {
    aiuiE('p', 'aiui-note', body, `${y}年の公式戦の全試合の一球の記録から数えています。上の絞り込みのうち「守備球団・捕手・投手」だけを使います（いま：${used.length ? used.join('・') : '条件なし'}${other.length ? `。ほかの${other.length}つの条件はここでは使いません` : ''}）。「要求」は捕手の要求（捕手リードAI 1035 の第1候補）です。申告敬遠の球は除きます。自分の球団の試合で監督が球種・コースを指定した球（手動・作戦）は、一球の記録では区別できないため、「要求」に混ざることがあります。物理エンジンのモード（legacy・shadow・physics-v1）は一球の記録に無いため、モード別には分けられません（モードを切りかえたシーズンでは、四球など結果を使う値が混ざります）。`);
    // C3 中央
    const P1 = aiuiPanel(body, '中央（真ん中の区画）の要求と実投球', 'target');
    const bar = aiuiE('div', 'aifilters aiui-fbar', P1);
    plogSel(bar, '分け方', [['team', '守備球団別'], ['c', '捕手別'], ['p', '投手別'], ['count', '投球前カウント別']], CI4_UI.by, v => { CI4_UI.by = v || 'team'; ci4PlogRedraw(box); });
    const R = ci4Center(C, f, CI4_UI.by), min = CI4_UI.by === 'count' ? CI4_MIN.count : CI4_MIN.pitch;
    const rowOf = (name, r) => [ci4Esc(name), r.n.toLocaleString(), ci4Cell(r.req), ci4Cell(r.actual), ci4Cell(r.offToCenter), ci4Cell(r.centerMissed), ci4Cell(r.threeBallWalk), ci4Form(r.forming, `要求 ${r.req.n}球＜${min}球`)];
    const shown = R.rows.slice(0, 40);
    aiuiTbl(P1, ['', '球数', '要求が中央', '実投球が中央', '中央以外の要求→中央へ', '中央の要求→中央を外れた', '3ボールになった打席→四球', ''], [rowOf('全体', R.all), ...shown.map(r => rowOf(ci4Who(N, CI4_UI.by === 'team' ? 'T' : CI4_UI.by, r.key), r))], true);
    if (R.rows.length > shown.length) aiuiE('p', 'aiui-note', P1, `球数の多い順に ${shown.length}行を出しています。ほかに ${R.rows.length - shown.length}行あります（AI専用ヘッドレスモードで、すべて読めます）。`);
    ci4Defs(P1, [['要求が中央', '要求の区画が真ん中 ÷ 要求の記録がある球'], ['実投球が中央', '実際の投球の区画が真ん中 ÷ コースの記録がある球'], ['中央以外の要求→中央へ', '要求が真ん中以外で、実投球が真ん中に入った球 ÷ 要求が真ん中以外で、両方の記録がある球（逆球・抜け球の目安）'],
      ['中央の要求→中央を外れた', '要求が真ん中で、実投球が真ん中でなかった球 ÷ 要求が真ん中で、両方の記録がある球'], ['3ボールになった打席→四球', '投球前に3ボールになり、結果まで記録された打席のうち四球で終わった打席（申告敬遠の打席を除く）'],
      ['幅', '95%の幅（Wilson）。球数が少ないと幅が広くなります'], ['形成中', `要求の球が ${min}球に届かない行。比べるには少なすぎるため、印を付けて順位は付けません`]]);
    // C5 12カウント
    const Q = ci4Count12(C, f), P2 = aiuiPanel(body, '12カウントの要求（球種・高さ・内外・ゾーン）', 'list');
    const pc = (a, n) => n ? Math.round(a * 100 / n) + '%' : '—';
    aiuiTbl(P2, ['投球前', '要求', '主な球種（要求）', '高・中・低', '内・真ん中・外', 'ゾーン内（要求）', '中央（要求）', 'ゾーン内（実投球）', ''], Q.rows.map(r => [
      `${r.key[0]}-${r.key[2]}`, r.n.toLocaleString(), r.types.slice(0, 3).map(([t, n]) => `${ci4Esc(PT_N[t] || t)} ${pc(n, r.n)}`).join('<br>') || '—',
      `${pc(r.high, r.n)}・${pc(r.mid, r.n)}・${pc(r.low, r.n)}`, `${pc(r.inner, r.n)}・${pc(r.middle, r.n)}・${pc(r.outer, r.n)}`, ci4Cell(r.zone), pc(r.center, r.n),
      r.actN ? `${pc(r.actZin, r.actN)}<small class="ci4-ci">${r.actZin}/${r.actN}</small>` : '—', ci4Form(r.forming, `要求 ${r.n}球＜${CI4_MIN.count}球`)]), true);
    ci4Defs(P2, [['要求', 'そのカウントで要求の記録がある球（申告敬遠を除く）'], ['高・中・低', '要求の区画の高さ（ゾーンの上段と上の外し＝高、下段と下の外し＝低）'], ['内・真ん中・外', '要求の区画の内外（打者の左右で内角を決める。左右の外しをふくむ）'],
      ['ゾーン内', 'ストライクゾーンの9区画のどれか'], ['形成中', `要求の球が ${CI4_MIN.count}球に届かないカウント`]]);
  });
}
// 分け方を変えたら、全試合の欄をまるごと描きなおす（絞り込みを変えたときと同じ道すじ）
function ci4PlogRedraw(box) { try { if (CI4_UI.lastN) plogDraw(CI4_UI.lastN, box); } catch (e) { console.error('[ci4] redraw', e); } }

// ---- 「捕手リードAIの保存中の試合」：首振り・合意・達成（C4）、理由の監査（C6）、理由の辞書（C1）----
function ci4AiSection(N, dlg, pane) {
  for (const o of pane.querySelectorAll(':scope>.ci4-ai')) o.remove();
  ci4Css(dlg || pane); const wrap = aiuiE('div', 'ci4-ai', pane); if (typeof PLOG_ST !== 'undefined' && PLOG_ST.src === 'all') wrap.classList.add('zpl-hide');
  const S = N && N.S, book = S && S.ai1035;
  if (!book) { aiuiE('p', 'aiui-note', wrap, '配球の監査：捕手リードAIの記録がまだありません。'); return; }
  // C4
  ci4Lazy(wrap, 'bat', '配球の監査：首振り・合意・要求の達成（読むだけ）', (body, run) => {
    const bar = aiuiE('div', 'aifilters aiui-fbar', body);
    plogSel(bar, '単位', [['C', '捕手'], ['P', '投手'], ['X', 'バッテリー（捕手×投手）'], ['T', '守備球団']], CI4_UI.kind, v => { CI4_UI.kind = v || 'C'; run(); });
    const B = ci4Battery(N, CI4_UI.kind), shown = B.rows.slice(0, 40), K = B.kind;
    aiuiE('p', 'aiui-note', body, `首振り・合意は捕手リードAIの年の集計（${ci4Esc(num(S.y))}年・全球団の公式戦・調整の版 ${ci4Esc(B.tuning || '未記録')}）、要求の達成は全試合の一球の記録（${B.plogYear != null ? B.plogYear + '年' : '記録なし'}）から数えます。2つは数える球の範囲がちがいます（下の定義）。物理エンジンのモードは記録に無いため分けていません。`);
    if (!B.rows.length) { aiuiE('p', 'aiui-note', body, 'この単位の記録がありません。'); return; }
    aiuiTbl(body, [K === 'C' ? '捕手' : K === 'P' ? '投手' : K === 'X' ? 'バッテリー' : '守備球団', '球数', '首振り率', ...(K === 'X' ? ['首振りなし'] : []), '合意区画どおり', '要求どおり', '要求の区画どおり', ''], shown.map(r => [
      ci4Esc(ci4Who(N, K, r.id)), r.n.toLocaleString(), ci4Cell(r.shake), ...(K === 'X' ? [ci4Cell(r.noShake)] : []), ci4Cell(r.agreedZone), ci4Cell(r.reqTZ), ci4Cell(r.reqZ), ci4Form(r.forming, `球数 ${r.n}＜${B.min}`)]), true);
    if (B.rows.length > shown.length) aiuiE('p', 'aiui-note', body, `球数の多い順に ${shown.length}行を出しています。ほかに ${B.rows.length - shown.length}行あります（AI専用ヘッドレスモードで、すべて読めます）。`);
    ci4Defs(body, [...B.def.filter(d => K === 'X' || d[0] !== '首振りなし'), ['形成中', `球数が ${B.min}球に届かない行（順位を付けない）`]]);
  });
  // C6
  ci4Lazy(wrap, 'aud', '配球の監査：理由の構造の検査（読むだけ）', body => {
    const A = ci4Audit(N, {});
    aiuiE('p', 'aiui-note', body, `${A.games}試合・${A.rows.toLocaleString()}球・理由 ${A.reasons.toLocaleString()}件を検査しました。範囲：${A.scope}。理由の文面は変えていません（検査に通らない理由があっても、印を付けるだけです）。`);
    aiuiTbl(body, ['検査', '対象', '通らない', '記録で決まらない', '対応する項目'], A.checks.map(c => [ci4Esc(c.label), c.n.toLocaleString(), c.fail ? `<span class="ci4-bad">${c.fail}</span>` : '<span class="ci4-ok">0</span>', c.skip ? c.skip.toLocaleString() : '—', ci4Esc(c.ci.join('・'))]), true);
    // 2026-12-07 07:22 U-2 の見なおし2回目 指摘⑧：利用者に意味の分からない言葉（ヘッドレスの命令の名前・「記録」の後の番号・「調整」）を、「AI専用ヘッドレスモード」「記録の番号」「調整の版」にした（値は同じ）。
    // 2026-12-07 06:24 U-2 の見なおし 指摘3・8：札は通らない例の最初の8件まで。省いた件数を書く。見出しは「通らない例」とし、検査の名前を（）に入れる（あるべき状態の文が違反の見出しに読めたため）。
    for (const c of A.checks) { for (const x of c.ex) aiuiE('p', 'ci4-ex', body, `通らない例（${c.label}）：${x.text || x.code || ''}（${x.why}。記録の番号 ${x.row}）`);
      if (c.fail > c.ex.length) aiuiE('p', 'aiui-note', body, `「${c.label}」の通らない ${c.fail}件のうち、上に出したのは最初の ${c.ex.length}件です（ほか ${c.fail - c.ex.length}件。AI専用ヘッドレスモードで、すべて読めます）。`); }
    const cs = A.conds.filter(c => c.n + c.skip > 0), bad = cs.filter(c => c.fail), top = cs.filter(c => !c.fail).slice(0, 12);
    const P = aiuiPanel(body, '規則の条件（記録で決まるものだけ）', 'list');
    aiuiTbl(P, ['条件', '確かめた', '成り立たない', '記録で決まらない', '項目'], [...bad, ...top].map(c => [ci4Esc(c.cond), c.n.toLocaleString(), c.fail ? `<span class="ci4-bad">${c.fail}</span>` : '0', c.skip.toLocaleString(), ci4Esc(c.ci || '—')]), true);
    aiuiE('p', 'aiui-note', P, `使われた条件 ${cs.length}種のうち、成り立たなかったもの ${bad.length}種と、確かめた数の多いもの ${top.length}種を出しています（ほか ${cs.length - bad.length - top.length}種。AI専用ヘッドレスモードで、すべて読めます）。判断のときの事実のうち記録に残らないもの（打者の読み・疲れの内訳など）は「記録で決まらない」に数え、合否を付けません。`);
  });
  // C1
  ci4Lazy(wrap, 'dict', '配球の監査：理由の辞書と文面の反復（読むだけ）', body => {
    const D = ci4DictStats(FINAL_RULES), F = ci4DictFire(FINAL_RULES, book), RP = ci4Repeat(book.recent, {});
    aiuiTbl(body, ['項目', '数'], [['規則', D.rules], ['文面', D.templates], ['群', D.groups], ['条件の種類', D.conds], ['どの型でも使う規則／型ごとの規則', `${D.style.common}／${D.style.styled}（${D.style.styles}型）`],
      ['今季に使われた規則', `${F.firedRules}／${F.rules}`], ['今季に使われた文面', `${F.firedTemplates}／${F.templates}`], ['同じ番号の規則・文面', `${D.dupCodes.length}・${D.dupTemplates.length}`], ['辞書に無い番号（記録）', `${F.unknownCodes.length}・${F.unknownTemplates.length}`]].map(r => r.map(String)));
    aiuiE('p', 'aiui-note', body, `今季の使用：捕手リードAIの年の集計（全球団の公式戦 ${F.games.toLocaleString()}試合・理由 ${F.uses.toLocaleString()}件）。手動・作戦・申告敬遠の球は数えていません。`);
    aiuiTbl(body, ['よく使われた規則', '回数'], F.top.map(t => [ci4Esc(t.code), t.n.toLocaleString()]), true);
    if (F.unfired.length) aiuiE('p', 'aiui-note', body, `今季まだ使われていない規則：${F.unfired.length}件（${F.unfired.slice(0, 12).map(u => u.code).join('・')}${F.unfired.length > 12 ? ` ほか ${F.unfired.length - 12}件` : ''}）。`);
    const P = aiuiPanel(body, '文面の反復（理由1件ごと）', 'layers');
    aiuiTbl(P, ['ものさし', '同じ文面', '同じ規則（同じ意味）'], [['直近8球（同じ試合・同じ守備球団）', ci4Cell(RP.repeat8), ci4Cell(RP.repeat8Code)], ['同じ打席', ci4Cell(RP.samePA), ci4Cell(RP.samePACode)], ['同じ試合', ci4Cell(RP.sameGame), ci4Cell(RP.sameGameCode)]], true);
    aiuiE('p', 'aiui-note', P, `範囲：捕手リードAIの詳細な記録（直近${RP.games}試合・${RP.pitches.toLocaleString()}球・理由 ${RP.items.toLocaleString()}件：要求 ${RP.request.toLocaleString()}・合意 ${RP.agreement.toLocaleString()}）。分母は理由の件数です。`);
  });
}
// 包み（元を先に呼ぶ。__CI4_OFF のときは足さない）
{
  if (typeof plogDraw === 'function') { const _pd = plogDraw; plogDraw = function (N, box) { const r = _pd.apply(this, arguments); try { CI4_UI.lastN = N; if (!CI4_OFF() && typeof document !== 'undefined') ci4PlogSection(N, box); } catch (e) { console.error('[ci4] plog', e); } return r; }; }
  if (typeof AIUI_VIEW !== 'undefined' && AIUI_VIEW && typeof AIUI_VIEW.analysis === 'function') { const _an = AIUI_VIEW.analysis; AIUI_VIEW.analysis = function (N, sc, dlg, pane, St) { const r = _an.apply(this, arguments); try { if (!CI4_OFF() && pane) ci4AiSection(N, dlg, pane); } catch (e) { console.error('[ci4] analysis', e); } return r; }; }
}
