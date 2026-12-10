// =============================================================================================
//  SNS の乱数の分離の残り（ユーザーの指示 2026-12-10「SNSは別の乱数にして」）
//  ・O51 で、記事・ニュース・SNS の入口（snsAdd・snsDaily など）は演出用の乱数（セーブに入る N.fxr）を使うようにした。
//    しかし、ニュースを出したとき（newsPush）に自分のチームのニュースを SNS の投稿にする包みは、投稿者と返事の文を
//    snsWho・snsPick で選ぶところが snsAdd の外にあり、ゲームの乱数を使っていた。そのため、出たニュースの数で試合の結果が変わっていた。
//  ・この版から、newsPush の中は、そのニュースごとに決まる乱数（年・日・ニュースの文から作る。O51 の rqFill と同じ作り）を使う。
//    演出用の乱数の流れ（N.fxr）も進めないので、ニュースが1本増えても、ほかの記事・SNS の投稿の文は変わらない。もとの newsPush 自体は乱数を使わない。
//  ・演出の入口の中（FX_DEPTH>0）で出たニュースも同じ（入口の乱数の流れを進めない）。
// =============================================================================================
{
  if (typeof newsPush === 'function' && typeof sRand === 'function') {
    const _n = newsPush; newsPush = function (S, t, me) {
      let N = null; try { N = CUR_G && CUR_G.state && CUR_G.state.npb; } catch (e) { N = null; }
      if (!N || typeof N !== 'object' || !N.L) return _n.apply(this, arguments);
      const old = baseballRandom; FX_STACK.push(old); baseballRandom = sRand(hashStr(`np|${N.S ? num(N.S.y) : 0}|${N.S ? num(N.S.done) : 0}|${String(t)}`)); FX_DEPTH++;
      try { return _n.apply(this, arguments); } finally { FX_DEPTH--; FX_STACK.pop(); baseballRandom = old; }
    };
  }
}
