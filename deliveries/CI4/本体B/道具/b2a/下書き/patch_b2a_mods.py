#!/usr/bin/env python3
# CI4 本体B-2a（下書き）：土台の mods の写しの zzci4b・zzci4v を直す（計画 CI4_BODY_B2a_PLAN.md §1.1・§1.4）。
# 使い方：python3 -I patch_b2a_mods.py <mods の写しのフォルダ>。直す前の文がちょうど1つずつ無ければ止める（何も書かない）。
# 直すこと：
#  zzci4b (1) モードの一覧に strict を足す (2) 知らないモードの文・モードを選ぶ命令の誤りの文に strict を足す
#         (3) strict の説明の文 (4) strict への・strict からの切りかえは、試合の途中（PT.live）と試合の途中のセーブ（N.ilSave）があるときは断る
#         (5) ヘッドレスの命令ごとの写し（CI4SH_API.mark・rollback）に、中央の禁止の集計の写し（CI4G_TX）も入れる
#         (6) 「プレーの設定」の「もどる」の前に「CI4（捕手の新しい評価）のモード」を足す（元の処理への戻り値は同じ番号にもどす）
#  zzci4v (7) 分析タブの欄のモードの文に strict を足し、「遊ぶ画面からは選べません」を今の事実に直す
#         (8) 分析タブに中央の禁止の集計のたたんだ欄を足す（CI4G_API.read だけを読む）
import os, sys
D = sys.argv[1]
B = os.path.join(D, 'tm_O53_99_zzci4b.js'); V = os.path.join(D, 'tm_O53_99_zzci4v.js')
b = open(B, encoding='utf-8').read(); v = open(V, encoding='utf-8').read()

def rep(t, a, c, what):
    n = t.count(a)
    if n != 1: sys.exit(f'PATCH_FAIL {what}: {n}')
    return t.replace(a, c)

# (1)
b = rep(b, "const CI4M_MODES = Object.freeze(['legacy', 'shadow']);",
        "const CI4M_MODES = Object.freeze(['legacy', 'shadow', 'strict']);   // 本体B-2a：strict（中央の要求の禁止）を足した", 'modes')
# (2)
b = rep(b, "（この版では legacy・shadow）。", "（この版では legacy・shadow・strict）。", 'unknown msg 1')
b = rep(b, "ヘッドレスは setCi4Mode で legacy か shadow を選びなおすと再開できる", "ヘッドレスは setCi4Mode で legacy・shadow・strict のどれかを選びなおすと再開できる", 'unknown msg 2')
b = rep(b, "err: `知らないモード「${String(mode)}」。legacy か shadow（${CI4M_LATER.join('・')} はのちの段で、この版では選べない）` };",
        "err: `知らないモード「${String(mode)}」。legacy・shadow・strict のどれか（${CI4M_LATER.join('・')} はのちの段で、この版では選べない）` };\n"
        "    // 本体B-2a：strict への・strict からの切りかえは、試合の途中と試合の途中のセーブがあるときは断る（途中から作りなおす試合のモードがずれないように）\n"
        "    { const cur = ci4mModeOf(N).mode; if ((mode === 'strict' || cur === 'strict') && mode !== cur) { let live = false; try { live = typeof PT !== 'undefined' && !!(PT && PT.live && !PT.live.done); } catch (e) { live = false; }\n"
        "      if (live) return { ok: false, code: 'NOT_NOW', err: '試合の途中は strict に変えられない・strict から変えられない（試合が終わってから変える）' };\n"
        "      if (N.ilSave) return { ok: false, code: 'NOT_NOW', err: '試合の途中のセーブ（イニングの頭から再開する記録）があるので、strict に変えられない・strict から変えられない（その試合を終えるか、その日を進めてから変える）' }; } }",
        'bad args + refusal')
# (3)
b = rep(b, ": 'いまの 1035 FINAL だけ（新しい評価は計算しない）。次の試合から効く' };",
        ": mode === 'strict' ? 'CPU と自分の球団の捕手AIが、ど真ん中（中央）を自動で要求・合意しない（投手の対案・首振りのあとの妥協・1035 の選びなおしも中央を外す）。監督が配球サインで中央を指定したときは投げる。投げた球が中央に入る失投は起こる。試合の結果が legacy と変わる。shadow の記録は取らない。次の試合から効く' : 'いまの 1035 FINAL だけ（新しい評価は計算しない）。次の試合から効く' };",
        'strict note')
# (5)
b = rep(b, "    mark: () => mark(),\n    rollback: (m, N) => rollback(m, N),",
        "    mark: () => { const m = mark(); try { if (typeof CI4G_TX !== 'undefined' && CI4G_TX) m.ci4g = CI4G_TX.mark(); } catch (e) { } return m; },   // 本体B-2a：中央の禁止の集計も写す\n"
        "    rollback: (m, N) => { const r = rollback(m, N); try { if (m && m.ci4g && typeof CI4G_TX !== 'undefined' && CI4G_TX) CI4G_TX.rollback(m.ci4g); } catch (e) { } return r; },",
        'mark/rollback')
# (6) 「プレーの設定」の項目。zzci4b の sc.pick の包みの中で、「もどる」の前に1つ足し、選ばれたら選択を出して、設定の画面をもう一度出す
old6 = ("        if (title === 'プレーの設定' && o && typeof o.note === 'string') { let line = ''; try { const m = ci4mModeOf(N); line = `\\n捕手の新しい評価（CI4）：${m.ok ? m.mode : '知らないモード（' + m.mode + '）'}`; } catch (e) { } o = Object.assign({}, o, { note: o.note + line }); }\n"
        "        return prev.call(this, title, items, o);")
new6 = ("        if (title === 'プレーの設定' && o && typeof o.note === 'string' && Array.isArray(items) && items.length >= 1) {\n"
        "          // 本体B-2a：「もどる」の前に「CI4（捕手の新しい評価）のモード」を足す。選ばれたら選択を出して、この画面をもう一度出す。ほかの項目の番号は元の番号にもどす\n"
        "          const self = this, at = items.length - 1, base = o.note;\n"
        "          const noteNow = () => { let line = ''; try { const m = ci4mModeOf(N); line = `\\n捕手の新しい評価（CI4）：${m.ok ? m.mode : '知らないモード（' + m.mode + '）'}`; } catch (e) { } return base + line; };\n"
        "          const mine = () => { let m = { mode: '?' }; try { m = ci4mModeOf(N); } catch (e) { } return { label: 'CI4（捕手の新しい評価）のモード', right: m.ok ? m.mode : '知らない', sub: 'legacy・shadow・strict（中央の要求の禁止）を選ぶ' }; };\n"
        "          return (async () => {\n"
        "            for (;;) {\n"
        "              const its = items.slice(0, at).concat([mine()], items.slice(at));\n"
        "              const k = await prev.call(self, title, its, Object.assign({}, o, { note: noteNow() }));\n"
        "              if (k !== at) return k > at ? k - 1 : k;\n"
        "              try { await ci4gModePick(self, N, prev); } catch (e) { }\n"
        "            }\n"
        "          })();\n"
        "        }\n"
        "        return prev.call(this, title, items, o);")
b = rep(b, old6, new6, 'gopt item')
# モードを選ぶ窓（setModeImpl を使う）。gOptMenu の包みの前に置く
anchor7 = "  // ---- 画面：「プレーの設定」の説明の文に、いまの CI4 のモードを1行足す（表示だけ。題名・項目・順・戻り値は同じ） ----"
pick7 = ("  // ---- 本体B-2a：「プレーの設定」から CI4 のモードを選ぶ窓（いまのモードに ✓。変えたら知らせる。断られたら理由を出す） ----\n"
         "  const CI4G_MODE_SUB = { legacy: 'いまの捕手リードAI（1035 FINAL）だけ。初期値', shadow: '1035 FINAL のまま、新しい評価を横で計算して記録する（試合は legacy と同じ）', strict: 'ど真ん中（中央）を自動で要求・合意しない。監督の配球サインの中央は投げる。失投の中央は起こる。試合の結果が変わる' };\n"
         "  const ci4gModePick = async function (sc, N, pick) {\n"
         "    const m0 = ci4mModeOf(N), its = CI4M_MODES.map(k => ({ label: k, right: m0.ok && m0.mode === k ? '✓' : '', sub: CI4G_MODE_SUB[k] || '' }));\n"
         "    const j = await pick.call(sc, 'CI4（捕手の新しい評価）のモード', its, { note: '次の試合から効く。strict に変える・strict から変えるのは、試合の途中と、試合の途中のセーブがあるときはできない。' });\n"
         "    if (j < 0 || j >= CI4M_MODES.length) return;\n"
         "    const r = setModeImpl(N, CI4M_MODES[j]);\n"
         "    if (r && r.ok) { if (typeof sc.say === 'function') sc.say(`CI4 のモード：${r.mode}`); }\n"
         "    else if (typeof sc.info === 'function') await sc.info('CI4（捕手の新しい評価）のモード', [String(r && r.err || '変えられなかった')]);\n"
         "  };\n")
b = rep(b, anchor7, pick7 + anchor7, 'mode pick')
# (7) zzci4v
v = rep(v, "const modeJp = st.mode === 'shadow' ? 'shadow（1035 FINAL の配球はそのまま。新しい評価を横で計算して記録する）' : st.mode === 'legacy' ? 'legacy（1035 FINAL だけ。新しい評価は計算しない）' : String(st.mode);",
        "const modeJp = st.mode === 'shadow' ? 'shadow（1035 FINAL の配球はそのまま。新しい評価を横で計算して記録する）' : st.mode === 'legacy' ? 'legacy（1035 FINAL だけ。新しい評価は計算しない）' : st.mode === 'strict' ? 'strict（中央の要求の禁止。新しい評価は計算しない）' : String(st.mode);",
        'zzci4v modeJp')
v = rep(v, "'記録がありません。shadow は、いまは AI専用ヘッドレスモード（setCi4Mode）でだけ選べます。遊ぶ画面からは選べません。'",
        "'記録がありません。shadow は、メニューの「プレーの設定」の「CI4（捕手の新しい評価）のモード」か、AI専用ヘッドレスモード（setCi4Mode）で選べます。'",
        'zzci4v note')
# (8) zzci4v：分析タブに「CI4：中央の要求の禁止（strict）の集計（読むだけ）」のたたんだ欄を足す（CI4G_API.read だけを読む。数字は集計の値だけ）
anchor8 = "  function defs(body) {"
g8 = """  // ---- 本体B-2a：中央の要求の禁止（strict）の集計（CI4G_API.read だけを読む。見た目の状態はモジュールの変数。セーブに入れない） ----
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
        ['ガードが選びなおした判断（要求・上位4つ・投手の球・1035 の資格）', `${nn(G.lead)}・${nn(G.picks)}・${nn(G.duel)}・${nn(G.elig)}`]
      ].map(r => [ci4Esc(r[0]), r[1]]), true);
      const P2 = aiuiPanel(body, '監督の指定（別に数える）', 'list');
      aiuiTbl(P2, ['項目', '値'], [
        ['配球サインで中央を指定（合意）', rateCell(M.signAgrCenter, M.signN)],
        ['手で決めた1球が中央', rateCell(M.ballCenter, M.ballN)],
        ['3ボールになった打席の四球', rateCell(R.threeBall.bb, R.threeBall.pa)]
      ].map(r => [ci4Esc(r[0]), r[1]]), true);
      const P3 = aiuiPanel(body, 'カウントごと（自動の配球）', 'bars');
      aiuiTbl(P3, ['カウント', '判断', '要求が中央', '合意が中央', '実投球が中央'], R.byCount.map(c => [c.count, nn(c.n), rateCell(c.req, c.n), rateCell(c.agr, c.n), rateCell(c.act, c.n)]), true);
      gdefs(body);
    });
  }
  function gdefs(body) {
    ci4Defs(body, [['中央', 'ストライクゾーンの9区画のまん中（ど真ん中）'], ['自動の配球', '監督の配球サイン・手で決めた1球・ピッチアウト・申告敬遠が無い球。CPU の球団と、自分の球団の捕手AIの球'],
      ['実投球が中央', '実際に投げた球が着いた区画が中央。要求が中央でなくても、制球のずれ（失投）で中央に入る'], ['ガードが選びなおした判断', 'strict で、1035 FINAL や投手の考えが中央を選んだので、同じ値の比べ方で中央以外を選びなおした判断の数'],
      ['strict の試合', 'その試合の最初の判断のときに、モードが strict だった試合']]);
  }
"""
v = rep(v, anchor8, g8 + anchor8, 'zzci4v guard section')
v = rep(v, "try { if (!CI4_OFF() && pane && typeof document !== 'undefined') section(N, dlg, pane); } catch (e) { console.error('[ci4v] analysis', e); }",
        "try { if (!CI4_OFF() && pane && typeof document !== 'undefined') { section(N, dlg, pane); guardSection(N, dlg, pane); } } catch (e) { console.error('[ci4v] analysis', e); }",
        'zzci4v analysis hook')
open(B, 'w', encoding='utf-8').write(b); open(V, 'w', encoding='utf-8').write(v)
print('PATCH_B2A_OK')
