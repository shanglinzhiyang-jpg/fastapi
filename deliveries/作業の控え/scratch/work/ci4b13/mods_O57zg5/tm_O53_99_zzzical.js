// ===== BASEBALL PHYSICS 1.0 — P6（校正の台帳） =====
// 仕様書 21章・58章・69章（BP-129〜144）・29章の係数の台帳（1293 行：版・出どころの質・範囲・用途・校正の根拠・変えた者）。
// ・P6 で値を変えた係数と、P6 で足した係数（後退の補正・フェンス際の処理）を1つずつ書く。round：1＝1回目の校正、2＝検証の1回目が基準を外れたあとの2回目。値そのものは各表（BP2_GEN・BP_PARAM・BP3_K）にあり、
//   ここは「何を・何から何に・なぜ」の記録と、表の今の値が記録と合っているかの検査（bp6Check）だけ。試合の計算には使わない。
// ・出どころの質（src）：rule（規則）／measured（実測）／assumed（仮）／calibrated（校正：ゲームの中の基準に合わせた）。
//   P6 の校正の基準は「同じ版・同じ年代・同じ球団・同じ種の legacy（旧判定）のシーズン成績」。実際の NPB の打球の測定値ではない（測定値のデータはない）。
// ・P6 で変えていない BP2_GEN・BP3_K の係数は、P2〜P5 のまま仮（assumed）。範囲は 09〜12章の初期案があるものだけ。ないものは「なし」と書く（作らない）。
// ・設定のハッシュ：P6 の前（old の値）と後（今の表の値）の両方を、同じ式（BP.hash）で出す。
const BP6_VER = Object.freeze({ model: 'bp-1.1', ledger: 3 }); // ledger 3（P6.1）：年代横断の校正（打球の生成 G3・写像 map 5・走者のタッチアップの余裕）を足した（BP61_CAL・BP61_REMOVED・BP61_HIST）。ledger 2：P6 の検証の1回目のあとの2回目の校正（carryPerLn・cd）
const BP6_BY = 'P6 校正の作業（2026-12-06・自動の試験で選定）';
const BP6_BASIS0 = '2004年・巨人・種101/102 の legacy（同じ版）の1シーズン（840試合）の成績に合わせた。決まった打球の組（同じ打球）で向きを確かめ、1シーズンで合わせた';
// t：表、k：係数、o：P6 の前、n：P6 の後、lo・hi：校正で試した範囲（ゲームが受けつける範囲ではない）、use：用途、why：根拠
const BP6_CAL = Object.freeze([
  { t: 'BP2_GEN', k: 'thBase', o: 10, n: 16, lo: 10, hi: 16, use: '打球の打ち出しの角度の中心（度）', why: 'P5 はゴロが多すぎた（60日の試験でゴロ .52・legacy の区分では .42）。ゴロ・ライナー・フライの割合を legacy に近づけた（.42 前後）' },
  { t: 'BP2_GEN', k: 'thSdMax', o: 28, n: 25, lo: 25, hi: 28, use: '打ち出しの角度のばらつきの上限（度）', why: '中心を上げたぶん、内野フライが増えすぎないように幅をせまくした' },
  { t: 'BP2_GEN', k: 'thSdMin', o: 16, n: 14, lo: 14, hi: 16, use: '打ち出しの角度のばらつきの下限（度）', why: '同上' },
  { t: 'BP_PARAM', k: 'cd', o: 0.35, n: 0.385, lo: 0.30, hi: 0.40, use: '空気抵抗（抗力係数）', round: 2, why: '打ち出しの角度を上げると本塁打が legacy より約3割多くなった（HR/PA .041・legacy .031）。1回目の校正では 0.40 にした。' + '2回目（検証で2010年・2011年が基準を大きく外れたあと）：写像の飛びの換算 carryPerLn を 28.6 m から 11 m に直すと、2004年の本塁打が約2割減る（正の倍率の打者の本塁打が減るため）。' + '同じ打球（種101・12日・空中の打球 6171）で carryPerLn と cd を組にして調べ、本塁打の数が1回目（legacy の約 +4%）と同じくらいで、倍率への反応 η が 1 に近い組（11 m・0.385）を選んだ。球場・ボールの設定の倍率は変えていない' },
  { t: 'BPM_K', k: 'carryPerLn', o: 28.5714, n: 11, lo: 4, hi: 28.5714, use: '写像：旧方式の本塁打の倍率の残り（ln）を、仮想の風の飛距離（m）に直す換算', round: 2, src: 'calibrated', basis: '2004年・巨人・種101（校正の種）の physics-v1 の12日の公式戦の空中の打球 6171（打ち出しは同じ。風だけを変えて軌道を計算しなおした）', why: '検証の1回目で、2010年（HR/PA −18%・R/G −14%・二塁打 −20%）・2011年の統一球（HR/PA −60%・R/G −34%・二塁打 −60%）が基準を大きく外れた。' + '原因：写像の換算が P4 のまま tm_O35_10_hrvenue（飛距離 1 m で本塁打 3.5%）の 1/0.035＝28.6 m だった。物理の本塁打は飛距離に対してこれより強く反応するので、倍率の残り（2011年の平均 −0.90：統一球 0.66 ほか）が平均 −20 m（多くは上限 −25 m）の向かい風になり、本塁打だけでなくフェンス際・外野の間の打球（二塁打・三塁打）も消えた。' + '同じ打球で倍率の残りを ±0.2 ずらすと、本塁打の数の変わり方 η＝ln(HR(+0.2)/HR(−0.2))/0.4 は 28.6 m で 2.27（旧方式は 1）、10 m で 1.00、11 m（cd 0.385）で約 1.03。11 m にした' },
  { t: 'BP3_K', k: 'reactIF', o: 0.40, n: 0.27, lo: 0.27, hi: 0.40, use: '内野手の反応（秒）', why: '打ち出しの角度を上げたあとも BABIP が legacy より高かった（ゴロが内野を抜けすぎ）。09章の範囲（0.15〜0.65）の中で反応を速くした' },
  { t: 'BP3_K', k: 'allowGround', o: 1.3, n: 1.8, lo: 1.3, hi: 1.8, use: 'ゴロに届く余裕（m・グラブの届く幅）', why: '同上。内野の届く範囲を広げて、内野を抜けるゴロを legacy の BABIP に合わせた' },
  { t: 'BP3_K', k: 'cGround', o: 3.0, n: 1.85, lo: 1.85, hi: 3.0, use: 'ゴロの捕球の基本（logit）', why: 'P5 から失策が legacy より少なかった（打ち出しの角度を変えたあとで 0.34/試合・legacy は 0.86）。ゴロの捕球を少しむずかしくして、失策を legacy に近づけた' },
  { t: 'BP3_K', k: 'accWild', o: 2.6, n: 1.75, lo: 1.7, hi: 2.6, use: '悪送球になるずれ（標準偏差の倍数）', why: '同上（送球の失策）' },
  { t: 'BP3_K', k: 'trIF', o: 0.65, n: 0.42, lo: 0.42, hi: 0.65, use: '内野手の捕ってから投げるまで（秒）', why: '併殺が legacy より少なかった（打ち出しの角度を変えたあとで 0.90〜1.05/試合・legacy は 1.64）。捕ってから投げるまでを速くした' },
  { t: 'BP3_K', k: 'pivot', o: 0.55, n: 0.35, lo: 0.30, hi: 0.55, use: '併殺の二塁での持ちかえ（秒・捕球の技術 hnd 50 の値）', why: '同上（併殺）。校正の途中で 0.30〜0.35 を試したが、下限 pivotLo（P5 は 0.35）で止まり、どれも実際は 0.35 だった。そのため値は 0.35 とした' },
  { t: 'BP3_K', k: 'pivotLo', o: 0.35, n: 0.20, lo: 0.20, hi: 0.35, use: '併殺の二塁での持ちかえの下限（秒）', why: 'pivot を 0.35 にすると、P5 の下限 0.35 では捕球の技術（hnd）が 50 より上の野手がみな 0.35 で止まり、技術の差が消える。技術の向きを残すために下げた（hnd 100 で 0.20）' },
  { t: 'BP3_K', k: 'trLo', o: 0.35, n: 0.25, lo: 0.25, hi: 0.35, use: 'P6 で表に出した：捕ってから投げるまでの下限（秒）。P5 までは式の中の決まった数 0.35', why: 'trIF を 0.42 にすると、下限 0.35 では捕球の技術（hnd）が約68より上の内野手がみな 0.35 で止まり、技術の差が消える。技術の向きを残すために下げた（hnd 約92 まで差が残る）' },
  { t: 'BP3_K', k: 'vDP', o: 0.9, n: 0.7, lo: 0.7, hi: 0.9, use: '併殺をねらう判断のしきい値', why: '同上（併殺をねらう場面をふやした）' },
  { t: 'BP3_K', k: 'goStd', o: 0.30, n: 0.15, lo: 0, hi: 0.30, use: '走者が次の塁をねらう余裕（秒）', why: '外野の安打で一つ先の塁へ進む走者が少なく、二塁打が legacy より少なかった。走者の判断を少し積極的にした（0 にした試験では得点・二塁打がかえって減り、失策がふえた）' },
  { t: 'BP3_K', k: 'reactOF', o: 0.45, n: 0.50, lo: 0.45, hi: 0.60, use: '外野手の反応（秒）', why: '外野の反応（0.45〜0.60）と持ちかえ（1.05〜1.25）を変えて、二塁打・BABIP・得点の両方が基準に入る組を選んだ' },
  { t: 'BP3_K', k: 'trOF', o: 1.05, n: 1.15, lo: 1.05, hi: 1.25, use: '外野手の捕ってから投げるまで（秒）', why: '同上（外野の安打での進塁）' },
  { t: 'BP3_K', k: 'backTIF', o: 0, n: 0.10, lo: 0, hi: 0.10, use: 'P6 で足した：内野手が後ろ向きに動くときの向きを変える時間（秒×後ろ向きの割合）', why: '09章「後退・横移動・方向転換には別の補正」。P5 までは前にも後ろにも同じ速さで動けた。後退だけを足した（横移動・方向転換は未対応）' },
  { t: 'BP3_K', k: 'backTOF', o: 0, n: 0.20, lo: 0, hi: 0.30, use: 'P6 で足した：外野手が後ろ向きに動くときの向きを変える時間（秒×後ろ向きの割合）', why: '同上。P5 では外野手が頭の上の打球にも前の打球と同じ速さで着き、二塁打が legacy の約56%（2B/PA .021・legacy .038）・三塁打がほぼ0（.0001・legacy .0043）だった' },
  { t: 'BP3_K', k: 'backV', o: 0, n: 0.05, lo: 0, hi: 0.10, use: 'P6 で足した：後ろ向きに走るときの速さの落ち（割合×後ろ向きの割合）', why: '同上' },
  { t: 'BP3_K', k: 'wallPick', o: 0, n: 0.90, lo: 0, hi: 0.90, use: 'P6 で足した：フェンスに当たった球を外野手が拾うときに足す時間（秒）', why: '36章の捕球姿勢「壁際」。P5 では外野手が地面で拾う時刻が7秒に届く打球がなく（決まった打球の組 8727 球のうち外野の地面の処理 2594 球で、6秒台は 20 球）、三塁打がほぼ0だった。はね返りの向きのばらつきは入れていない（固定の時間）' },
]);
// ---- P6.1（年代横断の校正）の台帳。P6 の台帳（BP6_CAL）は履歴として残す。同じ係数を P6.1 で変えたときは、P6.1 の値が今の値 ----
// o：P6 の値（P6.1 で足した係数は null）、n：P6.1 の値（P6.1 で除いた係数は null）。round：P6.1 の校正の回（台帳の calHistory に各回の値と結果）
const BP61_BY = 'P6.1 年代横断の校正の作業（2026-12-06・自動の試験で選定）';
const BP61_BASIS0 = '校正の組（2004年・2008年・2011年 巨人の種101/102・111/112・121/122 の legacy の1シーズン）と、決まった入力の感度（能力を1つずつ動かす）に合わせた。検証の組（未使用の種・年度）は校正に使っていない';
// round：1＝打球の生成の作りなおし（G3。道具の中の試作 a〜f を決まった入力で測って選び、版 O57q に入れた）、2＝写像 map 5 と守備・走者（校正の組の 2004年 種101・2011年 種121 の40日の試合で候補 base〜N をくらべ、版 O57s に入れた）。
// src：calibrated（校正）／derived（旧方式の式から写した値。校正していない）。G3 の決まった入力の測定は g3/a〜f.json（試作）・g3/dpow135.json、40日の候補は r/dg（報告の「係数の履歴」）
const BP61_G3 = '打球の生成の作りなおし（G3・P6.1-C）：P6 は打球の速さの上のすそが正規分布で、パワー・飛びの差が本塁打に効く倍率が環境によって変わり（低い環境ほど急）、パワーの弾性が約3（P6 の版の決まった入力で pow40〜80 が 3.9〜2.2、旧方式は1）、ミート30→80 で本塁打が ln +1.49（4.4倍、旧方式は変わらない）だった（P61_DIAG.md の A）。';
const BP61_CAL = Object.freeze([
  { t: 'BP2_GEN', k: 'vBase', o: 160, n: 155, lo: 150, hi: 160, use: '打球の速さの基準（km/h・パワー50）', why: BP61_G3 + '上のすそを指数の形（尺度 vUp）にし、vPow を変えたぶん、打球の速さの平均と本塁打の量がもとに近くなるように基準を下げた（試作 a 150・b 156・c 155・d 158 を試した。c の能力50の平均の速さ 140.5 km/h）' },
  { t: 'BP2_GEN', k: 'vPow', o: 0.5, n: 0.36, lo: 0.17, hi: 0.5, use: 'パワー1あたりの打球の速さの上限の増え方（km/h）', why: BP61_G3 + '上のすそが指数なので、パワーの弾性は vPow×0.92÷vUp。これを旧方式の本塁打のパワーの傾き 1.38/50 に合わせた（0.36×0.92÷12＝0.0276）。決まった入力（試作 f）でパワーの弾性 η_pow は pow40〜80 で 1.19・0.97・1.01・1.03・1.03（CE-005 の範囲 0.75〜1.33）' },
  { t: 'BP2_GEN', k: 'vLo', o: 0.68, n: 0.8, lo: 0.68, hi: 0.8, use: '芯への近さ0の打球の速さ（上限に対する割合）', why: BP61_G3 + '芯への近さ（qc）が打球の速さに効く幅をせまくし、ミート（qc を持ち上げる）が本塁打に漏れにくくした（vLo＋vHi＝1 のまま）。試作 f でミート30→80 の本塁打の ln は +0.33（CE-006 の基準 |ln|≤0.40）' },
  { t: 'BP2_GEN', k: 'vHi', o: 0.32, n: 0.2, lo: 0.2, hi: 0.32, use: '芯への近さ1で足す打球の速さ（上限に対する割合）', why: '同上（vLo と組）' },
  { t: 'BP2_GEN', k: 'vMax', o: 195, n: 190, lo: 190, hi: 195, use: '打球の速さの上限（km/h）', why: '値を 190 にした理由の記録が作業のメモに残っていない（試作 a〜f はすべて 195）。上限に当たる打球の割合は最終の版で測って報告に書く（理由を作らない）' },
  { t: 'BP2_GEN', k: 'vUp', o: null, n: 12, lo: 5, hi: 12, use: 'G3 で足した：打球の速さの上のすその尺度（km/h・指数の形）', why: BP61_G3 + '上のすそを Δ ずらすと本塁打が exp(Δ/vUp) 倍になり、環境・球場・パワーの場所によらず同じ倍率になる。試作 a・b（5）はパワーの弾性が pow70 で 1.48・0.93 とゆれ、d（9）は 0.98〜1.14、c・e・f（12）は 0.90〜1.27（e・f は 0.97〜1.19）' },
  { t: 'BP2_GEN', k: 'vDn', o: null, n: 10, lo: 7, hi: 10, use: 'G3 で足した：打球の速さの下のすその標準偏差（km/h・正規）', why: 'P6 の vSd（7・上下同じ正規）を上と下に分けた。下のすそは本塁打に効かず、弱い打球の割合（BABIP・内野フライ）に効く。試作 a・b 7、d 9、c・e・f 10' },
  { t: 'BP2_GEN', k: 'kM', o: null, n: 1, lo: 0.3, hi: 1, use: 'G3 で足した：ミート・バットコントロールが芯を外した打球を持ち上げる強さ（tanh の傾き）', round: 2, why: BP61_G3 + '芯を外した打球（qc＜qT）だけを tanh(kM·c/50)·(qT−q0) 持ち上げ、ミートが BABIP に効いて本塁打にほとんど効かないようにした。試作で 0.3（a・b）・0.5（c：版 O57q の値）・0.6（d・e）・0.75（f）を試した。校正の組のシーズンの試験は1回目（r/cal/it1）から 1 を入れて走らせ、40日の候補（r/dg の base〜N）もすべて 1。0.5 と 1 を同じ条件の試合でくらべた記録は残っていない。ミートの BABIP の傾き（CE-006）は最終の版の決まった入力で測って報告に書く' },
  { t: 'BP2_GEN', k: 'qT', o: null, n: 0.6, lo: 0.55, hi: 0.65, use: 'G3 で足した：ミートが持ち上げる「芯を外した打球」のさかい（芯への近さ）', why: '試作 c・e 0.6、d 0.65、f 0.55 を試し、版には 0.6 を入れた' },
  { t: 'BP2_GEN', k: 'bctCon', o: null, n: 0.12, lo: 0.12, hi: 0.12, src: 'derived', use: 'G3 で足した：バットコントロール1をミートに換算する値', why: '旧方式の bcon の式（バットコントロール1＝ミート 0.12）をそのまま写した。P6 の qBct（芯への近さへの直接の加算）の置きかえ' },
  { t: 'BP2_GEN', k: 'conSwing', o: null, n: 12, lo: 12, hi: 12, src: 'derived', use: 'G3 で足した：当てにいく打撃のミート換算', why: '旧方式の leadResponse の m.contact の ＋0.012（ミート 12 ぶん）をそのまま写した。P6 の qSwing の置きかえ' },
  { t: 'BP2_GEN', k: 'powSwingP', o: null, n: 12.705, lo: 12.705, hi: 12.705, src: 'derived', use: 'G3 で足した：強振のパワー換算', why: '旧方式の強振の本塁打の倍率 1.42 を ln(1.42)÷(1.38/50) でパワーに直した（パワーの弾性が1なので旧方式と同じ倍率）。P6 は強振で打球の速さの上限 ＋3 km/h の決まった数だった' },
  { t: 'BP2_GEN', k: 'powSwingC', o: null, n: -18.508, lo: -18.508, hi: -18.508, src: 'derived', use: 'G3 で足した：当てにいく打撃のパワー換算', why: '旧方式の当てにいく打撃の本塁打の倍率 0.6 を ln(0.6)÷(1.38/50) でパワーに直した' },
  { t: 'BP2_GEN', k: 'thSdLo', o: null, n: 10, lo: 10, hi: 10, src: 'derived', use: 'G3 で表に出した：打ち出しの角度のばらつきの下限（度）', why: 'P6 までは式の中の決まった数 10。値は同じ（表に出しただけ）' },
  { t: 'BP2_GEN', k: 'thSdMax', o: 25, n: 33, lo: 25, hi: 40, round: 2, use: '打ち出しの角度のばらつきの上限（度・芯を外した打球）', why: 'G3 では芯を外した打球の角度が広く散る（内野フライ・叩きつけたゴロ）ほうが、legacy の打球の型の割合に近かった。試作 34・40・38、40日の候補で 40（base〜E）・33（F・G・I〜N）・30（H）を試した。30・8（H）は BABIP が 2004年 +.020・2011年 +.015 と高く、33・10 にした' },
  { t: 'BP2_GEN', k: 'thSdMin', o: 14, n: 10, lo: 8, hi: 14, round: 2, use: '打ち出しの角度のばらつきの下限（度・芯の打球）', why: '同上（thSdMax と組）' },
  { t: 'BP3_K', k: 'reactOF', o: 0.50, n: 0.60, lo: 0.50, hi: 0.70, round: 2, use: '外野手の反応（秒）', why: 'G3 の打球では外野手が捕る打球が legacy より多く、二塁打・得点が少なかった（40日の base：2004年 二塁打 0.74 倍・得点 0.71 倍）。反応 0.6・0.65・0.7 を試した。0.7（G）は 2004年の BABIP ＋.013・2011年の失策 1.16 倍・犠飛 2.17 倍。0.6（J：map 5）は BABIP ＋.011・＋.016、本塁打 1.01・1.02 倍、得点 1.00・0.97 倍' },
  { t: 'BP3_K', k: 'tagHomeStd', o: null, n: 0.75, lo: 0.35, hi: 0.80, round: 2, use: 'P6.1 で足した：三塁走者が外野の捕球でタッチアップして本塁をねらう余裕（秒）。安打で本塁をねらう余裕（homeGoStd 0.35）と分けた', why: '犠飛が legacy の約2倍だった（40日の J：2004年 2.07 倍・2011年 1.79 倍）。原因を2つ測った：外野の飛球のアウトが legacy の 1.36 倍（打球の型の割合）と、タッチアップの判断が決まった式で、捕った深さ 80 m より先ではほぼ必ず生還をねらうこと（sfprobe）。安打の進塁（homeGoStd）は変えず、タッチアップだけの余裕を分けた。0.7（K）：犠飛 1.39・1.00 倍、0.8（L）：1.04・0.81 倍・得点 0.93・0.90 倍。犠飛と得点の両方を見て 0.75 にした' },
  { t: 'BPM_K', k: 'carryPerLn', o: 11, n: 9, lo: 9, hi: 11, round: 1, use: '写像：倍率（ln）を仮想の風の飛距離（m）に直す換算。map 5 からは試合の風・ドームの空調だけ', why: 'G3 の打球に合わせて校正した。試作（cpl 9）で飛びの弾性 η は中くらいの打球の組で 1.01〜1.07（低い組 1.18・高い組 0.72〜0.75）' },
  { t: 'BPM_K', k: 'powPerLn', o: null, n: 37, lo: 37, hi: 37, round: 2, use: 'map 5 で足した：本塁打の倍率（ln）をパワーに直す換算', why: '本塁打の経路を飛び（仮想の風）からパワー（打球の速さの上のすそ）へ移した。飛びの弾性は打球の組で 0.72〜1.18 とゆれ、パワーの弾性は 1 の近くでそろうため。G3 の決まった入力で dPow を ±15・±30 動かした本塁打の ln の傾き（1点あたり 約0.027）の逆数（g3/dpow135.json）' },
  { t: 'BPM_K', k: 'qHr', o: null, n: 1.4, lo: 1.4, hi: 1.4, src: 'derived', use: 'map 4 で足した：1035 の接触の質を本塁打の倍率にする係数（exp(qHr×nn)）', why: '旧方式の leadResponse の power の exp(1.40×quality) をそのまま写した。P6 は接触の質を dCon（BABIP の経路）だけに入れていて、本塁打の経路がなかった（P61_DIAG.md の B）。物理が自前で持つ部分（ど真ん中・球の質）は引いた残り（nn）だけを入れる' },
  { t: 'BPM_K', k: 'conLeak', o: null, n: 0.00668, lo: 0.00668, hi: 0.00668, round: 1, use: 'map 4 で足した：写像のミート（dCon）1 あたりに物理の本塁打の ln が増える分（本塁打の経路から引く）', why: '旧方式ではミートは本塁打を変えないので、BABIP の経路（dCon）が物理の打球の速さを通して本塁打に漏れる分を引く（二重の計上をしない：CE-010）。G3 の決まった入力で測った反応' },
  { t: 'BPM_K', k: 'pbipRef', o: null, n: 0.74, lo: 0.74, hi: 0.74, src: 'derived', use: 'map 4 で足した：インプレーの割合の基準', why: '旧方式の本塁打は m.hr×power÷max(0.12, 1−四球−三振−死球)（インプレーあたり）。物理の本塁打はインプレーの打球からしか出ないので、基準 0.74 からの差を ln で本塁打の経路に入れる' },
  { t: 'BPM_K', k: 'pbipLo', o: null, n: 0.12, lo: 0.12, hi: 0.12, src: 'derived', use: 'map 4 で足した：インプレーの割合の下限', why: '旧方式の式の max(0.12, …) をそのまま写した' },
  { t: 'BPM_K', k: 'lim', o: { con: 45, pow: 30, th: 15, carry: 25, wind: 15, err: 30, react: 0.25, fld: 30 }, n: { con: 150, pow: 80, th: 15, carry: 30, wind: 18, err: 30, react: 0.25, fld: 30 }, lo: null, hi: null, round: 2, use: '写像の上限（ミート・パワー・飛び・風）', why: 'P6 はミートの上限 ±45 で 2004年の打球の約49％が切られ、能力の差が消えていた（P61_DIAG.md の B）。G3 は芯を外した打球の持ち上げが tanh でなだらかに飽和するので、ミートは 150 まで広げた。map 5 で本塁打の経路がパワーに入るので、パワーは 80 に広げた（CE-012：上限で切られる打席を 5％以下）。飛び 30・風 18 は、map 4 のときに試合の風・空調・倍率の和が切られないように広げた。切られた割合は最終の版で測って報告に書く' },
]);
// P6.1 で除いた係数（G3 で式が変わった）。o：P6 の値
const BP61_REMOVED = Object.freeze([
  { t: 'BP2_GEN', k: 'qCon', o: 0.0035, why: 'ミート1が芯への近さに足す値（P6）。G3 ではミートは芯を外した打球だけを持ち上げる（kM・qT）。P6 の式では芯の打球も上がり、ミートで本塁打が増えた（ミート30→80 で ln +1.49）' },
  { t: 'BP2_GEN', k: 'qBct', o: 0.0015, why: 'バットコントロール1が芯への近さに足す値（P6）。G3 ではミート換算（bctCon 0.12）にして kM の式に入れる' },
  { t: 'BP2_GEN', k: 'qSwing', o: 0.04, why: '打撃の方針（強振 −・当てにいく ＋）が芯への近さに足す値（P6）。G3 では旧方式の倍率をパワー換算（powSwingP・powSwingC）・ミート換算（conSwing）で入れる' },
  { t: 'BP2_GEN', k: 'vSd', o: 7, why: '打球の速さのばらつき（P6・上下同じ正規）。G3 で上のすそ（vUp・指数）と下のすそ（vDn・正規）に分けた' },
]);
// 校正の回ごとの記録（値・結果の詳しい表は報告 P61_REPORT.md の「係数の履歴」）
const BP61_HIST = Object.freeze([
  { round: 1, build: 'O57q（headless135）', what: '打球の生成 G3・写像 map 4', how: '道具の中の試作 a〜f（決まった入力・能力を1つずつ動かす）で、パワーの弾性・ミートの本塁打の ln・ミートの BABIP の傾き・弾道の型の比を測って選んだ' },
  { round: 2, build: 'O57r（headless136）→ O57s（headless137）', what: '写像 map 5（本塁打の経路をパワーへ）・角度のばらつき・外野の反応・タッチアップの余裕・写像の上限', how: '校正の組の 2004年 種101・2011年 種121 の40日の試合で、候補 base・nob・A〜N を legacy とくらべた（r/dg）。選んだ組（F の生成＋外野 0.6＋タッチアップ 0.75）を版に入れ、校正の組の6シーズンで確かめた（r/cal3）' },
]);
const BP6_P6_HASH = '9a68c83d', BP6_P5_HASH = 'e1f847ca'; // P6（納品90の headless132）の校正の後の設定のハッシュ（同じ式 BP.hash）
function bp6Tables() {
  const T = {}; try { T.BP2_GEN = BP2_GEN; } catch (e) { } try { T.BP_PARAM = BP_PARAM; } catch (e) { } try { T.BP3_K = BP3_K; } catch (e) { } try { T.BPM_K = BPM_K; } catch (e) { }
  return T;
}
// BP_PARAM の値は {v,…}。BPM_K の lim・postureLn・windRef は値そのものがオブジェクト（写しを返す）
const bp6Val = (T, t, k) => { const X = T[t]; if (!X || !(k in X)) return undefined; const v = X[k]; if (v && typeof v === 'object') return t === 'BPM_K' ? JSON.parse(JSON.stringify(v)) : v.v; return v; };
const BP6_TABLES = Object.freeze(['BP2_GEN', 'BP_PARAM', 'BP3_K', 'BPM_K']);
// 表の今の値が台帳の n と合っているか。合わなければ理由を返す（直さない）
function bp6Check() {
  const T = bp6Tables(), bad = [];
  const latest = {}; for (const c of BP6_CAL) latest[c.t + '.' + c.k] = c; for (const c of BP61_CAL) latest[c.t + '.' + c.k] = c;
  for (const r of BP61_REMOVED) if (bp6Val(T, r.t, r.k) !== undefined) bad.push(`${r.t}.${r.k}：P6.1 で除いたが表にある`);
  for (const c of Object.values(latest)) { const v = bp6Val(T, c.t, c.k); if (c.n == null) { if (v !== undefined) bad.push(`${c.t}.${c.k}：P6.1 で除いたが表にある`); continue; } if (v === undefined) bad.push(`${c.t}.${c.k}：表にない`); else if (typeof c.n === 'object' ? JSON.stringify(v) !== JSON.stringify(c.n) : Math.abs(v - c.n) > 1e-12) bad.push(`${c.t}.${c.k}：表は ${JSON.stringify(v)}・台帳は ${JSON.stringify(c.n)}`); }
  return { ok: !bad.length, bad };
}
// 設定のハッシュ（校正の対象の3つの表の値）。before は台帳の o を入れた値
function bp6Hashes() {
  const T = bp6Tables(), cur = {};
  for (const t of BP6_TABLES) { const X = T[t]; if (!X) continue; const o = {}; for (const k of Object.keys(X)) o[k] = bp6Val(T, t, k); cur[t] = o; }
  const before = JSON.parse(JSON.stringify(cur));
  for (const c of BP6_CAL) { if (before[c.t]) { if (c.o === 0 && !(c.k in before[c.t])) continue; before[c.t][c.k] = c.o; } }
  const h = o => (typeof BP !== 'undefined' && BP && typeof BP.hash === 'function') ? BP.hash(o) : null;
  return { before: BP6_P5_HASH, p6: BP6_P6_HASH, after: h(cur), note: 'before＝P5（納品89）の設定・p6＝P6（納品90）の校正の後（どちらもその版で同じ式 BP.hash で出した値）・after＝今（P6.1）' };
}
// 台帳の全体：校正した係数・P6 で足した係数と、変えていない係数（仮）の一覧
function bp6Ledger() {
  const T = bp6Tables(), cal = {}, cal61 = {}, rows = [];
  for (const c of BP6_CAL) cal[c.t + '.' + c.k] = c;
  for (const c of BP61_CAL) cal61[c.t + '.' + c.k] = c;
  for (const t of BP6_TABLES) {
    const X = T[t]; if (!X) continue;
    for (const k of Object.keys(X)) {
      const c = cal[t + '.' + k], c61 = cal61[t + '.' + k], v = bp6Val(T, t, k), P = t === 'BP_PARAM' ? X[k] : null;
      if (c61) rows.push({ table: t, key: k, value: v, before: c61.o, revision: 'bp-1.1', sourceQuality: c61.src || 'calibrated', range: c61.lo == null ? null : [c61.lo, c61.hi], rangeNote: c61.lo == null ? '範囲は値の中（why）' : (c61.src === 'derived' ? '旧方式の式から写した値（範囲なし）' : '校正で試した範囲'), usage: c61.use, basis: (c61.basis || BP61_BASIS0) + '。' + c61.why, by: BP61_BY, round: c61.round || 1, phase: 'P6.1', p6: c ? { value: c.n, before: c.o, round: c.round || 1, why: c.why } : null });
      else if (c) rows.push({ table: t, key: k, value: v, before: c.o, revision: BP6_VER.model, sourceQuality: c.src || 'calibrated', range: [c.lo, c.hi], rangeNote: '校正で試した範囲', usage: c.use, basis: (c.basis || BP6_BASIS0) + '。' + c.why, by: BP6_BY, round: c.round || 1 });
      else if (P) rows.push({ table: t, key: k, value: v, before: v, revision: 'bp-1.0-p1', sourceQuality: P.src, range: [P.lo, P.hi], rangeNote: 'ゲームが受けつける範囲', usage: P.use, basis: P.note, by: 'P1 の作業（変えていない）' });
      else if (t === 'BPM_K') rows.push({ table: t, key: k, value: v, before: v, revision: 'bp-1.0-p4', sourceQuality: 'derived', range: null, rangeNote: '範囲の定めなし', usage: '写像（能力・特殊能力・場面を物理の入力へ）', basis: '旧方式の式（buildMatchup・fieldContact・leadResponse）の係数をそのまま写した値。P6 では変えていない', by: 'P4 の作業（変えていない）' });
      else rows.push({ table: t, key: k, value: v, before: v, revision: t === 'BP2_GEN' ? 'bp-1.0-p2' : 'bp-1.0-p3', sourceQuality: 'assumed', range: null, rangeNote: '範囲の定めなし（仕様書の初期案があるものは表の注記）', usage: t === 'BP2_GEN' ? '打球の生成' : '守備・送球・走者', basis: '仕様書の初期案の範囲から決めた仮の値。P6 では変えていない', by: (t === 'BP2_GEN' ? 'P2' : 'P3') + ' の作業（変えていない）' });
    }
  }
  const H = bp6Hashes(), C = bp6Check();
  for (const r of BP61_REMOVED) rows.push({ table: r.t, key: r.k, value: null, before: r.o, revision: 'bp-1.1', sourceQuality: 'removed', range: null, rangeNote: 'P6.1 で除いた', usage: '（除いた）', basis: r.why, by: BP61_BY, phase: 'P6.1' });
  return { ver: BP6_VER, check: C, cfgHash: H, calibrated: BP6_CAL.length, calibrated61: BP61_CAL.filter(c => (c.src || 'calibrated') === 'calibrated').length, derived61: BP61_CAL.filter(c => c.src === 'derived').length, removed61: BP61_REMOVED.length, calHistory: BP61_HIST, rows,
    target: 'legacy（同じ版・同じ年代・同じ球団・同じ種）のシーズン成績。実際の NPB の打球の測定値ではない',
    note: 'K・BB は1球の判定（1035 のまま）で決まり、物理は変えない。本塁打はボールの設定の倍率（BPM の仮想の風）と球場の形を通る。球場のパークファクターは物理に写さない（二重の計算の防止・BP-115）' };
}
const BP6 = Object.freeze({ VER: BP6_VER, CAL: BP6_CAL, check: bp6Check, hashes: bp6Hashes, ledger: bp6Ledger });
try { if (typeof window !== 'undefined' && !window.__HEADLESS) window.__bp6 = BP6; } catch (e) { }
