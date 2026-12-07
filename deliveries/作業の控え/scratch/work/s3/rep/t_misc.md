## 同じ動きの比べ（same_hl の SAME-ALL の行）
- out/r101f/same_hl.log：SAME-ALL PASS 
- out/s31/same_hl.log：SAME-ALL PASS 

## 何もしない間の乱数（s3_idle2）
- legacy：1日の乱数 2092／何もしない間 開いたあと 0・1日のあと 0・1日のあと（2回目の待ち） 0／ページのエラー 0
- shadow：1日の乱数 2092／何もしない間 開いたあと 0・1日のあと 0・1日のあと（2回目の待ち） 0／ページのエラー 0
- physics-v1：1日の乱数 2071／何もしない間 開いたあと 0・1日のあと 0・1日のあと（2回目の待ち） 0／ページのエラー 0

## D-1（ふつうに遊んでエラーの印が出ないか）
- work/s3/t/d1_legacy.json：../headless142 legacy seed 41：11 区切り・エラーの印 0・止まった 0・最後 nextSeason 5 games 2005年 7試合
- out/r101f/d1_after_legacy.json：../headless146 legacy seed 41：11 区切り・エラーの印 0・止まった 0・最後 nextSeason 5 games 2005年 7試合
- work/s3/t/d1_shadow.json：../headless142 shadow seed 41：11 区切り・エラーの印 0・止まった 0・最後 nextSeason 5 games 2005年 7試合
- out/r101f/d1_after_shadow.json：../headless146 shadow seed 41：11 区切り・エラーの印 0・止まった 0・最後 nextSeason 5 games 2005年 7試合
- work/s3/t/d1_physics-v1.json：../headless142 physics-v1 seed 41：11 区切り・エラーの印 0・止まった 0・最後 nextSeason 5 games 2005年 7試合
- out/r101f/d1_after_physics-v1.json：../headless146 physics-v1 seed 41：11 区切り・エラーの印 0・止まった 0・最後 nextSeason 5 games 2005年 7試合
