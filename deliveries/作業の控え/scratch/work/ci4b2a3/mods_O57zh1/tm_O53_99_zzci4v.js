// ============================================================================================
// CI4 本体B-1 B1-4（計画 deliveries/CI4/本体B/CI4_BODY_B_PLAN.md §7.9）：分析タブの「捕手リードAIの保存中の試合」の下に、
// たたんだ欄「CI4（新しい評価）：shadow の記録（読むだけ）」を1つ足す。書いた時刻はファイルの保存の時刻を見ること。
//  ・読むのは CI4SH_API（status・read・game）だけ。数字は記録の値（割合は記録の数から数えた物）だけ。無い値は「未記録」。理由の文は作らない。
//  ・ゲームの状態・記録・乱数・セーブにさわらない（開いた欄・選んだ試合はモジュールの変数。セーブに入れない）。
//  ・表は分析タブの既存の部品（aiuiTbl・ci4Lazy・ci4TblFit・ci4MoreBtn・ci4Defs）をそのまま使う。__CI4_OFF のときは足さない。
// ============================================================================================
{
  const V = { mine: 'mine', gk: null };   // 見た目の状態（自分の球団の試合だけか・選んだ試合）。セーブに入れない
  const has = () => typeof CI4SH_API !== 'undefined' && CI4SH_API && typeof CI4SH_API.read === 'function';
  const myTeam = N => (N && N.mgr && N.mgr.team) || (N && N.me && N.me.team) || null;
  // 試合ID（例 2004-R-0-G-S-g1）からホーム・ビジター（形がちがうときは null）
  const gidTeams = gid => { const m = String(gid == null ? '' : gid).split('-'); return m.length >= 6 && TEAM[m[3]] && TEAM[m[4]] ? { h: m[3], a: m[4] } : null; };
  const gName = g => { const t = gidTeams(g.gid); return t ? `${g.y != null ? g.y + '年 ' : ''}${plogTm(t.h)}－${plogTm(t.a)}` : String(g.gid == null ? '未記録' : g.gid); };
  const NA = '未記録';
  const pt = t => t == null ? NA : (PT_N[t] || String(t));
  const zn = z => Number.isInteger(z) && z >= 0 && z < ZONE_NAME.length ? ZONE_NAME[z] : NA;
  const tz = c => c && c.t != null ? `${pt(c.t)}・${zn(c.z)}` : NA;
  const f3 = x => typeof x === 'number' && isFinite(x) ? x.toFixed(3) : NA;
  const rateCell = (k, n) => n ? `${ci4P1(k / n)}<small class="ci4-ci">${k.toLocaleString()}/${n.toLocaleString()}</small>` : `—<small class="ci4-ci">分母 0</small>`;
  const nn = x => typeof x === 'number' && isFinite(x) ? x.toLocaleString() : NA;
  function section(N, dlg, pane) {
    for (const o of pane.querySelectorAll(':scope>.ci4-v')) o.remove();
    if (!has()) return;
    ci4Css(dlg || pane); const wrap = aiuiE('div', 'ci4-v', pane); if (typeof PLOG_ST !== 'undefined' && PLOG_ST.src === 'all') wrap.classList.add('zpl-hide');
    ci4Lazy(wrap, 'vsh', 'CI4（新しい評価）：shadow の記録（読むだけ）', (body, run) => {
      const st = CI4SH_API.status(N), R = CI4SH_API.read({ limit: 1 }), S = R && R.ok ? R.summary : null;
      // 1. 説明
      const modeJp = st.mode === 'shadow' ? 'shadow（1035 FINAL の配球はそのまま。新しい評価を横で計算して記録する）' : st.mode === 'legacy' ? 'legacy（1035 FINAL だけ。新しい評価は計算しない）' : st.mode === 'strict' ? 'strict（中央の要求の禁止。新しい評価は計算しない）' : String(st.mode);
      aiuiE('p', 'aiui-note', body, `いまのモード：${modeJp}。評価の型：${st.model}。記録：${nn(S ? S.records : st.records)}球／上限 ${nn(S ? S.cap : null)}球（上限で消えた記録 ${nn(S ? S.dropped : null)}球）。評価の誤り：${nn(S ? S.err : null)}件。`);
      aiuiE('p', 'aiui-note', body, 'shadow の記録はメモリだけにあり、セーブに入りません（別のセーブを開くと消えます）。上限をこえると古い球から消えます。');
      if (!S || !S.records) {
        aiuiE('p', 'aiui-note', body, '記録がありません。shadow は、メニューの「プレーの設定」の「CI4（捕手の新しい評価）のモード」か、AI専用ヘッドレスモード（setCi4Mode）で選べます。');
        defs(body); return;
      }
      // 2. 全体の要約
      const P1 = aiuiPanel(body, '全体の要約（いまある記録の範囲）', 'bars');
      aiuiTbl(P1, ['項目', '値'], [
        ['計算した球', nn(S.n)],
        ['1035 の要求と CI4 の最良が同じ（球種と区画）', rateCell(S.sameReq, S.reqN)],
        ['球種が同じ', rateCell(S.sameType, S.reqN)],
        ['区画が同じ', rateCell(S.sameZone, S.reqN)],
        ['期待失点の差の平均（要求−最良）', f3(S.dqMean)],
        ['合意した狙いと CI4 の最良が同じ', rateCell(S.sameAgr, S.agrN)],
        ['手動の球（一致から外す）', nn(S.manual)],
        ['監督の指示（作戦）の球（一致から外す）', nn(S.cons)],
        ['実投球の予測を書いた球', S.act ? `${nn(S.act.n)}<small class="ci4-ci">書けなかった ${nn(S.act.nul + S.act.typeMismatch)}</small>` : NA]
      ].map(r => [ci4Esc(r[0]), r[1]]), true);
      // 3. 試合ごと
      const my = myTeam(N), all = (R.recentGames || []).slice().reverse(), mineOk = V.mine === 'mine' && my,
        rows = mineOk ? all.filter(g => { const t = gidTeams(g.gid); return t && (t.h === my || t.a === my); }) : all;
      const P2 = aiuiPanel(body, '試合ごと（新しい順・最大 20 試合）', 'list');
      const bar = aiuiE('div', 'aifilters aiui-fbar', P2);
      plogSel(bar, '試合', [['mine', '自分の球団の試合'], ['all', 'すべての試合']], V.mine, v => { V.mine = v || 'mine'; run(); });
      if (V.mine === 'mine' && !my) aiuiE('p', 'aiui-note', P2, '自分の球団が決まっていないので、すべての試合を出しています。');
      if (!rows.length) aiuiE('p', 'aiui-note', P2, '記録のある試合がありません（記録の新しい 20 試合の中）。');
      else aiuiTbl(P2, ['試合', '球数', '1035 の要求と同じ', '期待失点の差の平均', '手動', '作戦'], rows.map(g => [
        `${ci4Esc(gName(g))}<small class="ci4-ci">${ci4Esc(g.gid)}</small>`, nn(g.n), rateCell(g.sameReq, g.reqN), f3(g.dqMean), nn(g.manual), nn(g.cons)]), true);
      // 4. 1球の記録
      if (rows.length) {
        if (!rows.some(g => g.gk === V.gk)) V.gk = rows[0].gk;
        const P3 = aiuiPanel(body, '1球の記録（選んだ試合・古い順）', 'target');
        const bar2 = aiuiE('div', 'aifilters aiui-fbar', P3);
        plogSel(bar2, '試合', rows.map((g, i) => [String(i), `${gName(g)}（${g.n}球）`]), String(rows.findIndex(g => g.gk === V.gk)), v => { const g = rows[Number(v)]; if (g) V.gk = g.gk; run(); });
        const Gm = CI4SH_API.game(V.gk, 1000);
        if (!Gm || !Gm.ok) aiuiE('p', 'aiui-note', P3, `この試合の記録を読めませんでした（${ci4Esc(Gm && Gm.err || '理由は不明')}）。`);
        else {
          const L = Gm.records, shown = CI4_UI.more.vsh ? L : L.slice(0, 40);
          aiuiTbl(P3, ['回', '打者', 'カウント', '要求', 'CI4 の最良', '実投球', '結果', '差（要求−最良）'], shown.map(r => {
            const req = r.exc === 'MANUAL' ? '手動' : tz(r.req), res = r.res ? (PLOG_KN[r.res] || r.res) + (r.end ? '→' + (PLOG_CN[r.end] || r.end) : '') : NA;
            return [r.inn != null ? `${r.inn}回${r.bot ? '裏' : '表'}` : NA, ci4Esc(r.bat != null ? plogNm(N, r.bat) : NA), `${r.b}-${r.s}・${r.outs}アウト`,
              ci4Esc(req) + (r.cons ? '<small class="ci4-ci">作戦</small>' : ''), ci4Esc(tz(r.best)), ci4Esc(r.act ? tz(r.act) : NA), ci4Esc(res), f3(r.dq)]; }), true);
          if (L.length > 40) { aiuiE('p', 'aiui-note', P3, CI4_UI.more.vsh ? `この試合の記録 ${L.length}球を全部出しています。` : `最初の 40球を出しています。ほかに ${L.length - 40}球あります。`); ci4MoreBtn(P3, 'vsh', CI4_UI.more.vsh ? '最初の40球だけにする' : 'すべて出す', run); }
          if (Gm.total > L.length) aiuiE('p', 'aiui-note', P3, `この試合の記録は ${Gm.total}球あり、最初の ${L.length}球まで読んでいます。`);
        }
      }
      defs(body);
    });
  }
  // ---- 本体B-2a：中央の要求の禁止（strict）の集計（CI4G_API.read だけを読む。見た目の状態はモジュールの変数。セーブに入れない） ----
  const VG = { sel: 'strict' };
  const hasG = () => typeof CI4G_API !== 'undefined' && CI4G_API && typeof CI4G_API.read === 'function';
  function guardSection(N, dlg, pane) {
    if (!hasG()) return;
    ci4Css(dlg || pane); const wrap = aiuiE('div', 'ci4-v ci4-g', pane); if (typeof PLOG_ST !== 'undefined' && PLOG_ST.src === 'all') wrap.classList.add('zpl-hide');
    ci4Lazy(wrap, 'vgd', 'CI4：中央の要求の禁止（strict）の集計（読むだけ）', (body, run) => {
      const R = CI4G_API.read({ mode: VG.sel });
      let mjp = NA; try { const m = ci4mModeOf(N); mjp = m.ok ? m.mode : '知らないモード（' + m.mode + '）'; } catch (e) { }
      aiuiE('p', 'aiui-note', body, `いまのモード：${mjp}。strict の試合では、CPU と自分の球団の捕手AIの自動の配球が、ど真ん中（中央）を要求・合意しません。監督の配球サイン・手で決めた1球の中央は投げます。投げた球が中央に入る失投は起こります。`);
      aiuiE('p', 'aiui-note', body, 'この表は、この起動のあいだに処理した試合の球だけを数えます（メモリだけで、セーブに入りません。別のセーブを開いても消えません。1日・1試合の取り消しではもどります）。');
      const bar = aiuiE('div', 'aifilters aiui-fbar', body);
      plogSel(bar, '試合', [['strict', 'strict の試合'], ['other', 'ほかのモードの試合'], ['all', 'すべての試合']], VG.sel, x => { VG.sel = x || 'strict'; run(); });
      if (!R || !R.ok) { aiuiE('p', 'aiui-note', body, `集計を読めませんでした（${ci4Esc(R && R.err || '理由は不明')}）。`); return; }
      const A = R.auto, M = R.manual, G = A.guard;
      aiuiE('p', 'aiui-note', body, `数えた試合：strict ${nn(R.modes.strict || 0)}試合・ほかのモード ${nn(R.modes.other || 0)}試合（作りなおした試合 ${nn(R.rebuilt)}）。${R.err ? '集計の誤り ' + nn(R.err) + '回。' : ''}`);
      if (!A.n && !M.signN && !M.ballN) { aiuiE('p', 'aiui-note', body, 'まだ数えた球がありません。'); gdefs(body); return; }
      const P1 = aiuiPanel(body, '自動の配球（監督の指定が無い球）', 'target');
      aiuiTbl(P1, ['項目', '値'], [
        ['自動の配球の判断', nn(A.n)],
        ['捕手の要求が中央', rateCell(A.reqCenter, A.n)],
        ['合意が中央', rateCell(A.agrCenter, A.n)],
        ['投手の対案が中央', rateCell(A.altCenter, A.n)],
        ['投手が先に出したかった球が中央', rateCell(A.pitcherTopCenter, A.n)],
        ['1035 の監査の要求が中央', rateCell(A.auditReqCenter, A.n)],
        ['1035 の監査の最良が中央', rateCell(A.auditBestCenter, A.n)],
        ['実投球が中央（失投をふくむ）', rateCell(A.actCenter, A.actN)],
        ['中央でない合意から中央に入った（失投）', rateCell(A.offToCenter, A.offN)],
        ['1035 の次の球の計画の終わりの球が中央', rateCell(A.planEndCenter, A.planN)],
        ['1035 の次の球の計画の分岐の候補が中央', rateCell(A.planRouteCenter, A.planRouteN)],
        ['ガード：第1候補が中央だったので選びなおした判断', nn(G.lead)],
        ['ガード：上位4つに中央があったので作りなおした判断', nn(G.picks)],
        ['ガード：投手の考えの第1が中央だった判断', nn(G.duel)],
        ['ガード：1035 の資格で中央の候補を外した判断', nn(G.elig)],
        ['ガード：次の球の計画を中央抜きで計算した判断', nn(G.cont)],
        ['ガード：比較モデルの候補を中央抜きで選びなおした判断', nn(G.cmp)],
        ['ガード：比較モデルの計算しなおしが元とちがった判断', nn(G.cmpMiss)]
      ].map(r => [ci4Esc(r[0]), r[1]]), true);
      const P2 = aiuiPanel(body, '監督の指定（別に数える）', 'list');
      aiuiTbl(P2, ['項目', '値'], [
        ['配球サインで中央を指定（合意）', rateCell(M.signAgrCenter, M.signN)],
        ['手で決めた1球が中央', rateCell(M.ballCenter, M.ballN)],
        ['中央でない配球サイン・ピッチアウトの次の球の計画の終わりの球が中央', rateCell(M.signOffPlanEndCenter + M.pitchoutPlanEndCenter, M.signOffPlanN + M.pitchoutPlanN)],
        ['中央でない配球サイン・ピッチアウトの次の球の計画の分岐の候補が中央', rateCell(M.signOffPlanRouteCenter + M.pitchoutPlanRouteCenter, M.signOffPlanRouteN + M.pitchoutPlanRouteN)],
        ['中央の配球サインの次の球の計画の終わりの球が中央（今までどおり）', rateCell(M.signCenPlanEndCenter, M.signCenPlanN)],
        ['3ボールになった打席の四球（申告敬遠を除く全部の球）', rateCell(R.threeBall.bb, R.threeBall.pa)]
      ].map(r => [ci4Esc(r[0]), r[1]]), true);
      const P3 = aiuiPanel(body, 'カウントごと（自動の配球）', 'bars');
      aiuiTbl(P3, ['カウント', '判断', '要求が中央', '合意が中央', '実投球が中央'], R.byCount.map(c => [c.count, nn(c.n), rateCell(c.req, c.n), rateCell(c.agr, c.n), rateCell(c.act, c.n)]), true);
      gdefs(body);
    });
  }
  function gdefs(body) {
    ci4Defs(body, [['中央', 'ストライクゾーンの9区画のまん中（ど真ん中）'], ['自動の配球', '監督の配球サイン・手で決めた1球・ピッチアウト・申告敬遠が無い球。CPU の球団と、自分の球団の捕手AIの球'],
      ['実投球が中央', '実際に投げた球が着いた区画が中央。要求が中央でなくても、制球のずれ（失投）で中央に入る'], ['ガード：第1候補', 'strict で、捕手の要求の第1候補が中央だったので、元の値の比べ方で中央以外を選びなおした判断の数'],
      ['ガード：上位4つ', '首振りのあとの妥協の候補（上位4つ）に中央があったので、中央を除いて作りなおした判断の数'],
      ['ガード：投手の考え', '投手が先に出したい球の第1が中央だったので、中央以外を選びなおした判断の数'],
      ['ガード：1035 の資格', '1035 FINAL の資格の判定で、中央の候補を「よくない」にした判断の数。中央の候補のどれかが資格の内だった判断をすべて数える（1035 が中央を選ぶつもりだったとは限らない）'],
      ['ガード：次の球の計画', '1035 FINAL の次の球の計画（カウントが進んだときの分岐）を、中央を除いて計算した自動の判断の数。1035 FINAL が動く設定では strict の自動の判断のすべて。1035 が動かない設定（投打対戦なし・捕手の対抗策が旧）では 0。中央でない配球サイン・ピッチアウトの判断の計画も中央を除くが、ここではなく監督の指定の表に出す'],
      ['ガード：比較モデルの候補', '捕手の評価の「比較モデル（各項単独）」（組み立て・適応・試合計画の項だけで見たときの最良）の候補が中央だったので、同じ式で計算しなおして中央以外を選びなおした判断の数。計算しなおしが元とちがった判断は、ガードのあとの第1候補を使い、別に数える'],
      ['作りなおした試合', '同じ試合がもう一度始まったときの数。試合采配のイニングの頭からの作りなおし（写しにもどす）は、集計を写しの時にもどしてから数えなおすので、この数は増えない'],
      ['次の球の計画', '1035 FINAL が判断ごとに記録する、次のカウントで投げる予定の球（終わりの球と、ボール・ストライク・ファウルの分岐）'],
      ['strict の試合', 'その試合の最初の判断のときに、モードが strict だった試合']]);
  }
  function defs(body) {
    ci4Defs(body, [['要求', '捕手リードAI（1035 FINAL）が選んだ第1候補の球種と区画'], ['CI4 の最良', 'shadow の評価（深さ2）で、期待失点（値−RE）が一番小さい候補の球種と区画'],
      ['実投球', '実際に投げた球種と、着いた区画'], ['差（要求−最良）', '同じ shadow の評価で、要求の期待失点 − 最良の期待失点。0 なら同じ値で、大きいほど shadow の評価では要求が不利'],
      ['手動・作戦', '手動で選んだ球と監督の指示の球。1035 の要求と同じかどうかの割合から外す'], ['未記録', 'その値が記録に無い（理由は作りません）']]);
  }
  if (typeof AIUI_VIEW !== 'undefined' && AIUI_VIEW && typeof AIUI_VIEW.analysis === 'function') {
    const _an = AIUI_VIEW.analysis;
    AIUI_VIEW.analysis = function (N, sc, dlg, pane, St) { const r = _an.apply(this, arguments); try { if (!CI4_OFF() && pane && typeof document !== 'undefined') { section(N, dlg, pane); guardSection(N, dlg, pane); } } catch (e) { console.error('[ci4v] analysis', e); } return r; };
  }
}
