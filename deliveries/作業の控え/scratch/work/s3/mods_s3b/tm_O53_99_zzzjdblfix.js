// ===== BASEBALL PHYSICS 1.0 — P6.1：予備日の振替試合の中の物理の失敗を、のみこまずに止める =====
// 不具合（P6 の受入試験 BP7-03 で見つけた。修正33・P3-2 のときからある）：
//   ダブルヘッダーなしの設定で、予備日の振替試合（tm_O53_99_zzdbl.js の dhPlayFree）は playRoundR の包みの中の try/catch で動く。
//   physics-v1 の物理の反映の失敗（BP3_COMMIT）がこの中で起きると、catch が「[dbl] free play」とログに出して先へ進み、
//   その日の残りの試合も進んでいた（ヘッドレスは命令をエラーにせず、状態も命令の前にもどらない）。仕様書 BP-140「黙って先へ進まない」に反する。
//   ブラウザ版は、BP3_COMMIT を tm_O53_99_zzzftx.js が「のみこまれても失敗として数える」ので、前から元の状態にもどっていた。
// 直し方（physics-v1 のときだけ効く。legacy・shadow では BP3_COMMIT が作られないので、何も変わらない）：
//   ・物理の反映の失敗のエラー（bp4Err が作る）を覚えておく
//   ・1節の処理（playRoundR）が終わったとき、その中で失敗があったら、のみこまれていてもそのエラーを投げなおす
//     （1日の処理の外側のエラーの扱い：ヘッドレスは命令をエラーにして命令の前の状態にもどす。ブラウザ版は前と同じく元の状態にもどす）
// ・zzdbl の catch の中身（legacy のエラーの扱い）は変えない。ゲームの乱数・AI の判断・1035・セーブの形は変えない。
const BPDBL = { pend: null, n: 0 };
{ const _e = bp4Err; bp4Err = function (msg) { const e = _e.apply(this, arguments); BPDBL.pend = e; return e; }; }
{ const _p = playRoundR; playRoundR = function () {
  BPDBL.pend = null;
  const r = _p.apply(this, arguments);
  const e = BPDBL.pend; BPDBL.pend = null;
  if (e) { BPDBL.n++; throw e; } // 節の中で物理の反映が失敗していた（のみこまれていた）
  return r;
}; }
