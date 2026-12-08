// ===== CE-003 の直し（O57u・XBH の開発版）：セーブの読みこみのときの「確定の途中で止まった取引」の調べで、空の入れものを足さない（この版以降のセーブだけ） =====
// 読みこみ（openNPB）で呼ぶ offRecover(N) は、取引の入れもの（off.tx・off.txOrder）を先に作ってから、止まった取引（journal）を調べていた。
// そのため、取引を1つもしていないセーブを読みこむと、空の入れもの（{} と []）が状態に足され、通しで進めた回と状態のハッシュがずれた（中身は同じ）。
// P6.1 の回帰試験 r96 の CE-003 で見つけた。P6 の版（headless132）でも同じ（P6.1 で入ったものではない）。
// U0′（2026-12-06）：最初の直し（U0：入れものがなければいつも作らない）は、古い版のセーブを読んだときに、古い版で読んだ結果と状態がずれた（CE-037 の legacy・shadow が不合格。
//   ちがいは off.tx・off.txOrder の空の入れものだけ・乱数は同じ）。そこで、作らないのは「この版以降で書いたセーブ」を読んだときだけにする。
//   ・セーブの直前（svBefore）：その場で作る記憶の写し（state.npb.__hm）に目印 offRec＝1 を足す。__hm はセーブのあと（svAfter）で前の値にもどるので、生きている状態は変わらない
//   ・読みこみ：記憶をもどす処理（hmLoad。__hm を消す）の直前に目印を読み、その N を覚える（WeakSet。状態には書かない）。
//     読みこみ（openNPB の中）のときだけ読む。physics-v1 の失敗で進める前にもどす処理（bp4TxRestore）も hmLoad を呼ぶが、そこでは読まない（前と同じ動き）
//   ・offRecover：目印のあるセーブから読んだ N で、入れものがないときだけ何も作らずに戻る（止まった取引は入れものの中にしかないので、ないときは調べることもない）。
//     それ以外（古い版のセーブ・新しく始めたシーズン・入れものがあるとき）は、もとの関数をそのまま呼ぶ（前とまったく同じ）
{
  const OFFREC_NEW = new WeakSet(); let inOpen = 0;
  const _svBefore0 = svBefore; svBefore = function (st) { const r = _svBefore0.apply(this, arguments); try { const N = st && st.npb; if (N && N.__hm && typeof N.__hm === 'object') N.__hm.offRec = 1; } catch (e) { } return r; };
  const _hmLoad0 = hmLoad; hmLoad = function (g) { try { const N = g && g.state && g.state.npb; if (inOpen > 0 && N && N.__hm && N.__hm.offRec === 1) OFFREC_NEW.add(N); } catch (e) { } return _hmLoad0.apply(this, arguments); };
  // openNPB はもとから async。前に重ねた処理（hmLoad・offRecover）は呼んだその場で同期に動くので、その間だけ inOpen を立てる
  const _openNPB0 = openNPB; openNPB = function (g) { inOpen++; try { return _openNPB0.apply(this, arguments); } finally { inOpen--; } };
  const _offRecover0 = offRecover; offRecover = function (N) { try { if (N && OFFREC_NEW.has(N)) { const o = offCfg(N); if (o && !isObj(o.tx) && !Array.isArray(o.txOrder)) return null; } } catch (e) { } return _offRecover0.apply(this, arguments); };
}
