// ===== CI4 本体 第A段：CI4 のモード（legacy・shadow）と CIShadow v0（試合を変えない、新しい捕手の評価） =====
// 計画と合格の基準：deliveries/CI4/本体A/CI4_BODY_A_PLAN.md（§6 に作り方の細部。コードの前に書いた）。監査：deliveries/CI4/本体A/AUDIT_DECISION_PATH.md。
// 本体A-2（直しの版。計画 deliveries/CI4/本体A-2/CI4_BODY_A2_PLAN.md）：独立した審査 A-T12 の指摘1〜6 と A-T9 のブラウザの直し（M1〜M9）。
// ・1035 FINAL の区間は変えない。区間の外の leadCommit を外から包むだけ。元を必ず1回呼び、引数と戻り値を変えない。元の例外はそのまま外へ出す。
// ・shadow は乱数を引かない（RND・Math.random・lg.*・ps.rng・sRand・duelRandom を呼ばない）。真値を読まない（§6.3：st.model・rates・
//   st.pitcher の form/stuff/drift/duel・st.heat・seed・st.duel の打者の狙い）。捕手の見え方（view）に写した値だけで計算する。
//   M1：能力（制球・体力・利き腕）は試合の選手の表の素の選手（st.ctx.P）から読む。自分の選手の球で st.p はその日の調子と隠れた補正
//   （ctx.me.cond・ctx.me.adj）を足した写しなので読まない。
// ・セーブに書くのはモードのキー N.ci4Mode だけ（legacy のときは置かない）。shadow の記録はこのモジュールの変数だけ（メモリ。セーブに入らない）。
//   M2：記録は「どのセーブ（N の入れ物）のものか」を持ち、別のセーブを開いたら消す（openNPB を包む。1球の前にも確かめる）。
//   M3：取り消しで記録をもどす（mark・rollback。ヘッドレスの命令ごとの写し・ブラウザの1日の写し bp4TxSnap・bp4TxRestore）。
//   M4：同じ試合を作りなおしたら（途中保存からの再開・イニングの頭から）、その試合の記録を消して記録しなおす。同じ1球の鍵は新しい方にする。
// ・finalScatter・zoneHot・finalForecast など 1035 の関数のキャッシュ・共有の入れ物にさわらない（着く区画の求積はこのモジュールで計算しなおす）。
// ・時計：ヘッドレスは window.__rawNow（ゲームの時計を進めない生の時計。物理の bp2Now と同じ）。無いときは計らない。ブラウザは performance.now。
// ・legacy の試合では、セーブのモードを読むほかは何もしない（M8：試合を WeakMap に入れない。いまの試合の入れ物を1つ覚えるだけ）。
// ・知らないモード：1日を始める前の検査（daytxCheck を包む）で止める。止まったときは元の daytxStop を呼び、文と題名だけを CI4 のものにする（M7）。
//   予備に、試合の最初の1球を確定する前（leadCommit の前）でも止める（そこまでに試合の準備と最初の球の判断で引いた乱数は、ブラウザではもどらない）。
// ・画面：「プレーの設定」の説明の文に、いまの CI4 のモードを1行足す（gOptMenu を包む。題名・項目・順・戻り値は同じ）。
//   M7：知らないモードのときだけ、「プレーの設定」の前に別の選択「CI4（捕手の新しい評価）のモード」（legacy にもどす・そのまま）を出す。
const CI4M_MODES = Object.freeze(['legacy', 'shadow']);
const CI4M_LATER = Object.freeze(['ci4-strategy', 'ci4-battery', 'ci4-physics']);
const CI4SH_VER = Object.freeze({ model: 'ci4s-v0', depth: 2, cap: 20000, plan: 'CI4_BODY_A_PLAN §6・CI4_BODY_A2_PLAN' });
// リーグの値（縮める先）と縮める重み。校正していない（第B段で校正する）
const CI4SH_LG = Object.freeze({ bb: 0.085, k: 0.175, hbp: 0.008, hr: 0.024, babip: 0.295, wb: 200, wp: 300 });
function ci4mUnknownMsg(m) { return `知らない CI4（捕手の新しい評価）のモード「${String(m)}」（この版では legacy・shadow）。このままでは試合を進められない（1日を始める前に止まる。予備に、試合の最初の1球を確定する前にも止まる）。ブラウザは設定の「プレーの設定」を開くと legacy にもどせる。ヘッドレスは setCi4Mode で legacy か shadow を選びなおすと再開できる`; }
function ci4mModeOf(N) {
  const m = N && typeof N === 'object' ? N.ci4Mode : undefined; if (m == null) return { mode: 'legacy', ok: true };
  if (typeof m !== 'string' || !CI4M_MODES.includes(m)) return { mode: String(m), ok: false, unknown: true, err: ci4mUnknownMsg(m) };
  return { mode: m, ok: true };
}
