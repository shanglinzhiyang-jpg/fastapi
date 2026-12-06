
## 2026-12-06 zh_a（headless141a・S1A）がメモリ不足で止まった
- zh_a は legacy の部分（Z-2〜Z-6・Z-11 の legacy・25 項目）を終えたあと、shadow の Z-4 の途中で EXIT 137（SIGKILL。メモリ不足で OS に止められた）。
- 原因：zh 2本（約 6GB ずつ）が走っている間に、修正版 S2 のブラウザの試験（Chromium 約 2〜3GB）とヘッドレスの試験を同時に走らせた（私の段取りの誤り）。
- 対処：止まる前の記録は zh_a.killed.log・zh_a.killed.json に残した。shadow・physics-v1 だけを zh_a2 として走らせなおす（legacy の結果は zh_a のものを使う）。zh が 2 本走っている間はブラウザを動かさない。

## zh_old（直す前の版 headless140、記録だけ。2026-12-06 終了 EXIT 0）
- 3モード × Z-12（every7・every997・day・prewarm-fwd・prewarm-rev・prewarm-old）。sameAsOn（キャッシュありの回と同じ）：true 15・false 3。
- false の3つは、3モードとも prewarm-old（能力が変わる前の値で先にキャッシュを作った回）。legacy state 94ffd4ee856b8dc4（キャッシュあり 6a157d8bcc2e96ae）・rng 843128125（1353287149）、shadow a0ec2005e7b93756（ae3efb5caf711167）、physics-v1 fd9365d39ca1a4dd（13b6085d8d9fea3a、rng は同じ）。
- → 直す前の版では、キャッシュのキーが結果を決めきらず、画面などが先に作った値で試合の結果が変わる（S1 で直した不具合の再現）。全部消す（every7・every997・day）・作る順（fwd・rev）では変わらなかった。
## 2026-12-06 16:2x S1 B-4 の結果（work/s1/t/b4.json、heavy.sh hl で実行）
- 比べた版：headless140（O57v＝直す前）・headless141b（S1B）・headless141（S1）。セーブ 11 個（オフの途中 md10・md40、r98 の r46・r47・r48_old、bp4 の old_O57d・phys_d3・shadow_O57e、r98save の old_physics-v1、base_leg、p）。
- 11 個すべて：読みこみ・進める（3日 または オフ→開幕→2日）でエラーなし。乱数・一球の記録（plog）・終わった試合の数が3つの版で同じ。
- 状態のハッシュ：9 個は3つの版で同じ。r47・base_leg（オフ→開幕を通る2つ）は直す前と S1 でちがうが、ドラフトの写し（tm.off.dr の候補の p・later、ilSave）を除いたハッシュは同じ
  ＝S1 の決め（ドラフトの記録を写しにする）どおりのちがいだけ。
