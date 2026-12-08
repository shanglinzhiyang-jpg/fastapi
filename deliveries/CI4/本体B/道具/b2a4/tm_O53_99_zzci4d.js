// ===== CI4 本体B-2a-4：新しいゲームの CI4 のモードの初期値を strict にする =====
// 計画と合格の基準：deliveries/CI4/本体B/CI4_BODY_B2a4_PLAN.md（組み立ての前に書いた。書いた時刻はファイルの保存の時刻を見ること）。
// ユーザーの指示（2026-12-08）：「初期設定はlegacyじゃなくてstrictにして」。
//  ・ペナントのデータ N を新しく作ったとき（getN(g, true) が、まだ正しいリーグの無いセーブにリーグを作ったとき）だけ、N.ci4Mode を 'strict' にする。
//    ブラウザの新しいゲームも、ヘッドレスの newSeason も、どちらも openNPB → getN(g, true) で N を作るので、同じ所で効く。最初の1日を進める前に入る。
//  ・すでにあるセーブ（N にリーグがある）は変えない。キーが無い古いセーブは今までどおり legacy（セーブの互換）。
//    自分でモードを選んだセーブ（ci4Mode がある）も変えない。モードは「プレーの設定」の「CI4（捕手の新しい評価）のモード」と、ヘッドレスの setCi4Mode で今までどおり変えられる。
//  ・新しいセーブのキーは足さない（ci4Mode は本体A からあるキー）。乱数を引かない。1035 FINAL の区間は変えない。getN は元を必ず1回、同じ引数で呼び、戻り値を変えない。
{
  const CI4D_DEFAULT = 'strict';
  const okN = N => !!(N && typeof N === 'object' && N.L && typeof N.L === 'object' && N.L.players && typeof N.L.players === 'object' && N.L.teams && typeof N.L.teams === 'object');
  if (typeof getN === 'function') {
    const _gn = getN;
    getN = function (g, create) {
      let fresh = false;
      try { const st = g && g.state; fresh = !!(create && st && typeof st === 'object' && !okN(st.npb)); } catch (e) { fresh = false; }
      const N = _gn.apply(this, arguments);
      if (fresh) { try { if (okN(N) && N.ci4Mode === undefined) N.ci4Mode = CI4D_DEFAULT; } catch (e) { } }
      return N;
    };
  }
}
