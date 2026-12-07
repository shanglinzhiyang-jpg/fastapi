## 3.0 結果の一覧（自動で作った表。判定は各試験の結果のまま）

| 試験 | 合計 | PASS | FAIL | INFO | ほか |
|---|---|---|---|---|---|
| A ヘッドレスの日次（s3_hl_a） | 23 | 22 | 0 | 1 |  |
| A-3h 選びなおし（s3_hl_a3） | 6 | 1 | 5 | 0 |  |
| B・G ブラウザ（s3_browser） | 140 | 66 | 44 | 30 |  |
| レビューの指摘・ブラウザ（review_br） | 84 | 27 | 6 | 51 |  |
| G-9（s3_g9） | 9 | 3 | 0 | 6 |  |
| B 30日（s3_b30） | 15 | 15 | 0 | 0 |  |
| 写真（s3_shots） | 4 | 4 | 0 | 0 |  |
| 何もしない間の乱数（s3_idle2） | 0 | 0 | 0 | 0 |  |
| レビューの指摘・ヘッドレス legacy | 12 | 4 | 0 | 8 |  |
| レビューの指摘・ヘッドレス shadow | 12 | 4 | 0 | 8 |  |
| レビューの指摘・ヘッドレス physics-v1 | 12 | 4 | 0 | 8 |  |
| 故障を入れる・ヘッドレス legacy | 41 | 38 | 0 | 3 |  |
| 故障を入れる・ヘッドレス shadow | 41 | 38 | 0 | 3 |  |
| 故障を入れる・ヘッドレス physics-v1 | 42 | 39 | 0 | 3 |  |
| E-3（s3_e3） | 2 | 2 | 0 | 0 |  |
| bp4 の記録（s3_bp4rec） | 0 | 0 | 0 | 0 |  |
| モードの復元 O57w（直す前） | 17 | 0 | 0 | 17 |  |
| モードの復元 O57x（S2） | 17 | 13 | 4 | 0 |  |
| モードの復元 O57z3（r102） | 17 | 13 | 4 | 0 |  |

### A ヘッドレスの日次（s3_hl_a）（s3_hl_a.json）
- 合計 23：PASS 22・INFO 1

| 項目 | PASS | FAIL | INFO | ほか |
|---|---|---|---|---|
| A-2x-0 | 0 | 0 | 1 |  |
| A-2x-pre | 1 | 0 | 0 |  |
| A-2x | 20 | 0 | 0 |  |
| D-4k | 1 | 0 | 0 |  |

### A-3h 選びなおし（s3_hl_a3）（s3_hl_a3.json）
- 合計 6：PASS 1・FAIL 5

| 項目 | PASS | FAIL | INFO | ほか |
|---|---|---|---|---|
| A-3h | 1 | 5 | 0 |  |

不合格・その他：

| id | 内容 | 値（先頭） |
|---|---|---|
| A-3h[physics-v9→legacy] | ヘッドレス：physics-v9 のセーブで advanceGames が止まったあと、setPhysicsMode legacy を選びなおして1日進めると、元の有効なセーブで最初から legacy を選んで1日進めた… | {"stop":{"ok":false,"code":"ENGINE_ERROR","unchanged":true},"reselect":true,"adv":[true,true],"day":[2,3,3],"noBp":["0893ef2f0c2d0e9f","0893ef2f0c2d0e9f"],"all":["0893ef2f0c2d0e9f","0893ef2f0c2d0e9f"],"rng":[646018146,64… |
| A-3h[physics-v9→shadow] | ヘッドレス：physics-v9 のセーブで advanceGames が止まったあと、setPhysicsMode shadow を選びなおして1日進めると、元の有効なセーブで最初から shadow を選んで1日進めた… | {"stop":{"ok":false,"code":"ENGINE_ERROR","unchanged":true},"reselect":true,"adv":[true,true],"day":[2,3,3],"noBp":["0893ef2f0c2d0e9f","0893ef2f0c2d0e9f"],"all":["b5db302040023074","b5db302040023074"],"rng":[646018146,64… |
| A-3h[physics-v9→physics-v1] | ヘッドレス：physics-v9 のセーブで advanceGames が止まったあと、setPhysicsMode physics-v1 を選びなおして1日進めると、元の有効なセーブで最初から physics-v1 を… | {"stop":{"ok":false,"code":"ENGINE_ERROR","unchanged":true},"reselect":true,"adv":[true,true],"day":[2,3,3],"noBp":["ebf9dd5282cd8d94","ebf9dd5282cd8d94"],"all":["d0e48850fdacb39a","d0e48850fdacb39a"],"rng":[646018146,64… |
| A-3h[版 bp-9.9→shadow] | ヘッドレス：版 bp-9.9 のセーブで advanceGames が止まったあと、setPhysicsMode shadow を選びなおして1日進めると、元の有効なセーブで最初から shadow を選んで1日進めた回と… | {"stop":{"ok":false,"code":"ENGINE_ERROR","unchanged":true},"reselect":true,"adv":[true,true],"day":[2,3,3],"noBp":["753cc3614214aa3f","753cc3614214aa3f"],"all":["31c3a69ec989cedb","31c3a69ec989cedb"],"rng":[309937262,30… |
| A-3h[版 bp-9.9→physics-v1] | ヘッドレス：版 bp-9.9 のセーブで advanceGames が止まったあと、setPhysicsMode physics-v1 を選びなおして1日進めると、元の有効なセーブで最初から physics-v1 を選ん… | {"stop":{"ok":false,"code":"ENGINE_ERROR","unchanged":true},"reselect":true,"adv":[true,true],"day":[2,3,3],"noBp":["6606d31b040e68d3","6606d31b040e68d3"],"all":["fe83c870d2f36994","fe83c870d2f36994"],"rng":[507597811,50… |

### B・G ブラウザ（s3_browser）（s3_browser.json）
- 合計 140：PASS 66・FAIL 44・INFO 30

| 項目 | PASS | FAIL | INFO | ほか |
|---|---|---|---|---|
| A-1 | 4 | 0 | 0 |  |
| A-3 | 3 | 0 | 0 |  |
| A-1x | 20 | 5 | 0 |  |
| B-0 | 3 | 0 | 0 |  |
| B-0s | 0 | 0 | 3 |  |
| B-1 | 12 | 27 | 0 |  |
| B-1d | 24 | 9 | 24 |  |
| B-4 | 0 | 3 | 3 |  |

不合格・その他：

| id | 内容 | 値（先頭） |
|---|---|---|
| A-1x[physics-v9・プロ野球を開く（残りの日あり）] | 物理のモードが「physics-v9」で残りの日があるセーブを開く：残りの日の処理の前に止まり、残りの日のまま（lastDay が進まない）。ほかは残りの日の無いセーブを開いた回と同じ。開くときに引いた乱数の数も同じ（S… | {"pendKept":true,"diff":["全選手","セーブ全体"],"draws":[0,0],"lastDay":[2,1],"stop":[0,1],"msg":""} |
| A-1x[PHYSICS-V1・プロ野球を開く（残りの日あり）] | 物理のモードが「PHYSICS-V1」で残りの日があるセーブを開く：残りの日の処理の前に止まり、残りの日のまま（lastDay が進まない）。ほかは残りの日の無いセーブを開いた回と同じ。開くときに引いた乱数の数も同じ（S… | {"pendKept":true,"diff":["全選手","セーブ全体"],"draws":[0,0],"lastDay":[2,1],"stop":[0,1],"msg":""} |
| A-1x[空の文字・プロ野球を開く（残りの日あり）] | 物理のモードが「空の文字」で残りの日があるセーブを開く：残りの日の処理の前に止まり、残りの日のまま（lastDay が進まない）。ほかは残りの日の無いセーブを開いた回と同じ。開くときに引いた乱数の数も同じ（S3 が引かな… | {"pendKept":true,"diff":["全選手","セーブ全体"],"draws":[0,0],"lastDay":[2,1],"stop":[0,1],"msg":""} |
| A-1x[数の2・プロ野球を開く（残りの日あり）] | 物理のモードが「数の2」で残りの日があるセーブを開く：残りの日の処理の前に止まり、残りの日のまま（lastDay が進まない）。ほかは残りの日の無いセーブを開いた回と同じ。開くときに引いた乱数の数も同じ（S3 が引かない… | {"pendKept":true,"diff":["全選手","セーブ全体"],"draws":[0,0],"lastDay":[2,1],"stop":[0,1],"msg":""} |
| A-1x[版 bp-9.9・プロ野球を開く（残りの日あり）] | 物理のモードが「版 bp-9.9」で残りの日があるセーブを開く：残りの日の処理の前に止まり、残りの日のまま（lastDay が進まない）。ほかは残りの日の無いセーブを開いた回と同じ。開くときに引いた乱数の数も同じ（S3 … | {"pendKept":true,"diff":["全選手","セーブ全体"],"draws":[0,0],"lastDay":[2,1],"stop":[0,1],"msg":""} |
| B-1[legacy] 1週間 K=1 | 1週間の1日目の 0 の途中でエラー → その日（自動の練習を含む）を全部取り消し、残りの日を進めない。それまでの日は対照と同じ。その日をやりなおすと対照の次の日と同じ（B-2） | {"cause":"[npb] day","where":"1日の処理","dayIdx":0,"diff":["エンジンの一時記憶"],"prevSameAsCtl":true,"day":[2,2],"said":"処理のエラーで止めた（4月4日。エラーの日は取り消した。日付は進めていない）","resume":{"diff":["全選手","セーブ全体","エンジンの一時記憶"],"rng":true},"msg":"処理のエラー… |
| B-1[legacy] 1週間 K=2 | 1週間の1日目の 0 の途中でエラー → その日（自動の練習を含む）を全部取り消し、残りの日を進めない。それまでの日は対照と同じ。その日をやりなおすと対照の次の日と同じ（B-2） | {"cause":"[npb] day","where":"1日の処理","dayIdx":0,"diff":["エンジンの一時記憶"],"prevSameAsCtl":true,"day":[2,2],"said":"処理のエラーで止めた（4月4日。エラーの日は取り消した。日付は進めていない）","resume":{"diff":["全選手","セーブ全体","エンジンの一時記憶"],"rng":true},"msg":"処理のエラー… |
| B-1[legacy] 1週間 K=1213 | 1週間の1日目の 0 の途中でエラー → その日（自動の練習を含む）を全部取り消し、残りの日を進めない。それまでの日は対照と同じ。その日をやりなおすと対照の次の日と同じ（B-2） | {"cause":"[npb] day","where":"1日の処理","dayIdx":0,"diff":["エンジンの一時記憶"],"prevSameAsCtl":true,"day":[2,2],"said":"処理のエラーで止めた（4月4日。エラーの日は取り消した。日付は進めていない）","resume":{"diff":["全選手","セーブ全体","エンジンの一時記憶"],"rng":true},"msg":"処理のエラー… |
| B-1[legacy] 1週間 K=1214 | 1週間の1日目の 0 の途中でエラー → その日（自動の練習を含む）を全部取り消し、残りの日を進めない。それまでの日は対照と同じ。その日をやりなおすと対照の次の日と同じ（B-2） | {"cause":"[npb] day","where":"1日の処理","dayIdx":0,"diff":["エンジンの一時記憶"],"prevSameAsCtl":true,"day":[2,2],"said":"処理のエラーで止めた（4月4日。エラーの日は取り消した。日付は進めていない）","resume":{"diff":["全選手","セーブ全体","エンジンの一時記憶"],"rng":true},"msg":"処理のエラー… |
| B-1[legacy] 1週間 K=2050 | 1週間の2日目の 0 の途中でエラー → その日（自動の練習を含む）を全部取り消し、残りの日を進めない。それまでの日は対照と同じ。その日をやりなおすと対照の次の日と同じ（B-2） | {"cause":"[npb] day","where":"1日の処理","dayIdx":1,"diff":["全選手","セーブ全体","エンジンの一時記憶"],"prevSameAsCtl":true,"day":[3,3],"said":"3日すすんで、処理のエラーで止めた（4月7日。エラーの日は取り消した）","resume":{"diff":["全選手","セーブ全体"],"rng":true},"msg":"処理のエラー … |
| B-1[legacy] 1週間 K=2051 | 1週間の2日目の 0 の途中でエラー → その日（自動の練習を含む）を全部取り消し、残りの日を進めない。それまでの日は対照と同じ。その日をやりなおすと対照の次の日と同じ（B-2） | {"cause":"[npb] day","where":"1日の処理","dayIdx":1,"diff":["全選手","セーブ全体","エンジンの一時記憶"],"prevSameAsCtl":true,"day":[3,3],"said":"3日すすんで、処理のエラーで止めた（4月7日。エラーの日は取り消した）","resume":{"diff":["全選手","セーブ全体"],"rng":true},"msg":"処理のエラー … |
| B-1[legacy] 1週間 K=3912 | 1週間の2日目の 0 の途中でエラー → その日（自動の練習を含む）を全部取り消し、残りの日を進めない。それまでの日は対照と同じ。その日をやりなおすと対照の次の日と同じ（B-2） | {"cause":"[npb] day","where":"1日の処理","dayIdx":1,"diff":["全選手","セーブ全体","エンジンの一時記憶"],"prevSameAsCtl":true,"day":[3,3],"said":"3日すすんで、処理のエラーで止めた（4月7日。エラーの日は取り消した）","resume":{"diff":["全選手","セーブ全体"],"rng":true},"msg":"処理のエラー … |
| B-1[legacy] 1週間 K=3913 | 1週間の2日目の 0 の途中でエラー → その日（自動の練習を含む）を全部取り消し、残りの日を進めない。それまでの日は対照と同じ。その日をやりなおすと対照の次の日と同じ（B-2） | {"cause":"[npb] day","where":"1日の処理","dayIdx":1,"diff":["全選手","セーブ全体","エンジンの一時記憶"],"prevSameAsCtl":true,"day":[3,3],"said":"3日すすんで、処理のエラーで止めた（4月7日。エラーの日は取り消した）","resume":{"diff":["全選手","セーブ全体"],"rng":true},"msg":"処理のエラー … |
| B-1d[legacy] 1週間 cpuFrontTeam | 1週間の1日目に cpuFrontTeam が処理のあとでエラー（印 [cpu] front）→ その日を全部取り消し、残りの日を進めない。それまでの日は対照と同じ。やりなおすと対照の次の日と同じ | {"cause":"[cpu] front","dayIdx":0,"diff":["エンジンの一時記憶"],"prevSameAsCtl":true,"day":[2,2],"said":"処理のエラーで止めた（4月4日。エラーの日は取り消した。日付は進めていない）","resume":{"diff":["全選手","セーブ全体","エンジンの一時記憶"],"rng":true},"msg":"処理のエラー 1日の処理の途中で、CPU… |
| B-1d[legacy] 1日 HOOK:last | HOOK:last が処理のあとでエラー（印 throw）→ その日を全部取り消し（前と一致）。やりなおすと対照と同じ（B-2）。窓の文が合う | {"cause":"[host] hook","where":"1日の処理","diff":[],"day":[2,2],"resume":{"diff":[],"draws":[2092,2092],"rng":true},"msg":"【処理のエラー】\n1日の処理の途中で、毎日の処理がエラーになった。\nその日の処理（日付・練習・試合・二軍・成績・記録）を全部取り消して、進める前の状態にもどした。日付も進めていない。\nエラー：S… |
| B-1d[legacy] まとめ | 直接の注入 9 関数 × 1日・1週間：取り消し 10 のうち合格 8。届かなかった 8。取り消しが起きなかった 0 | {"fatal":10,"fatalPass":8,"notReached":8,"notRolled":0} |
| B-1[legacy] まとめ | エラーの点：乱数 78（1日 34・1週間 44）＋直接の注入 18。取り消し 22（乱数 12・直接 10）のうち合格 12。エンジンの中で受けとめた点 66。印の場所なのに取り消さなかった 0 | {"day":34,"week":44,"fatal":12,"fatalPass":4,"non":66,"direct":{"fatal":10,"fatalPass":8,"notReached":8,"notRolled":0}} |
| B-4[legacy] | エンジンの中で受けとめたエラーの点は、直す前の版（O57x）と同じ結果（S3 で動きを変えていない） | {"same":0,"tot":10,"bad":[{"K":44,"d":["一時記憶"]},{"K":131,"d":["一時記憶"]},{"K":218,"d":["一時記憶"]},{"K":306,"d":["一時記憶"]},{"K":393,"d":["一時記憶"]}]} |
| B-1[shadow] 1週間 K=1 | 1週間の1日目の 0 の途中でエラー → その日（自動の練習を含む）を全部取り消し、残りの日を進めない。それまでの日は対照と同じ。その日をやりなおすと対照の次の日と同じ（B-2） | {"cause":"[npb] day","where":"1日の処理","dayIdx":0,"diff":["エンジンの一時記憶"],"prevSameAsCtl":true,"day":[2,2],"said":"処理のエラーで止めた（4月4日。エラーの日は取り消した。日付は進めていない）","resume":{"diff":["全選手","セーブ全体","エンジンの一時記憶"],"rng":true},"msg":"処理のエラー… |
| B-1[shadow] 1週間 K=2 | 1週間の1日目の 0 の途中でエラー → その日（自動の練習を含む）を全部取り消し、残りの日を進めない。それまでの日は対照と同じ。その日をやりなおすと対照の次の日と同じ（B-2） | {"cause":"[npb] day","where":"1日の処理","dayIdx":0,"diff":["エンジンの一時記憶"],"prevSameAsCtl":true,"day":[2,2],"said":"処理のエラーで止めた（4月4日。エラーの日は取り消した。日付は進めていない）","resume":{"diff":["全選手","セーブ全体","エンジンの一時記憶"],"rng":true},"msg":"処理のエラー… |
| B-1[shadow] 1週間 K=1213 | 1週間の1日目の 0 の途中でエラー → その日（自動の練習を含む）を全部取り消し、残りの日を進めない。それまでの日は対照と同じ。その日をやりなおすと対照の次の日と同じ（B-2） | {"cause":"[npb] day","where":"1日の処理","dayIdx":0,"diff":["エンジンの一時記憶"],"prevSameAsCtl":true,"day":[2,2],"said":"処理のエラーで止めた（4月4日。エラーの日は取り消した。日付は進めていない）","resume":{"diff":["全選手","セーブ全体","エンジンの一時記憶"],"rng":true},"msg":"処理のエラー… |
| B-1[shadow] 1週間 K=1214 | 1週間の1日目の 0 の途中でエラー → その日（自動の練習を含む）を全部取り消し、残りの日を進めない。それまでの日は対照と同じ。その日をやりなおすと対照の次の日と同じ（B-2） | {"cause":"[npb] day","where":"1日の処理","dayIdx":0,"diff":["エンジンの一時記憶"],"prevSameAsCtl":true,"day":[2,2],"said":"処理のエラーで止めた（4月4日。エラーの日は取り消した。日付は進めていない）","resume":{"diff":["全選手","セーブ全体","エンジンの一時記憶"],"rng":true},"msg":"処理のエラー… |
| B-1[shadow] 1週間 K=2050 | 1週間の2日目の 0 の途中でエラー → その日（自動の練習を含む）を全部取り消し、残りの日を進めない。それまでの日は対照と同じ。その日をやりなおすと対照の次の日と同じ（B-2） | {"cause":"[npb] day","where":"1日の処理","dayIdx":1,"diff":["全選手","セーブ全体","エンジンの一時記憶"],"prevSameAsCtl":true,"day":[3,3],"said":"3日すすんで、処理のエラーで止めた（4月7日。エラーの日は取り消した）","resume":{"diff":["全選手","セーブ全体"],"rng":true},"msg":"処理のエラー … |
| B-1[shadow] 1週間 K=2051 | 1週間の2日目の 0 の途中でエラー → その日（自動の練習を含む）を全部取り消し、残りの日を進めない。それまでの日は対照と同じ。その日をやりなおすと対照の次の日と同じ（B-2） | {"cause":"[npb] day","where":"1日の処理","dayIdx":1,"diff":["全選手","セーブ全体","エンジンの一時記憶"],"prevSameAsCtl":true,"day":[3,3],"said":"3日すすんで、処理のエラーで止めた（4月7日。エラーの日は取り消した）","resume":{"diff":["全選手","セーブ全体"],"rng":true},"msg":"処理のエラー … |
| B-1[shadow] 1週間 K=3912 | 1週間の2日目の 0 の途中でエラー → その日（自動の練習を含む）を全部取り消し、残りの日を進めない。それまでの日は対照と同じ。その日をやりなおすと対照の次の日と同じ（B-2） | {"cause":"[npb] day","where":"1日の処理","dayIdx":1,"diff":["全選手","セーブ全体","エンジンの一時記憶"],"prevSameAsCtl":true,"day":[3,3],"said":"3日すすんで、処理のエラーで止めた（4月7日。エラーの日は取り消した）","resume":{"diff":["全選手","セーブ全体"],"rng":true},"msg":"処理のエラー … |
| B-1[shadow] 1週間 K=3913 | 1週間の2日目の 0 の途中でエラー → その日（自動の練習を含む）を全部取り消し、残りの日を進めない。それまでの日は対照と同じ。その日をやりなおすと対照の次の日と同じ（B-2） | {"cause":"[npb] day","where":"1日の処理","dayIdx":1,"diff":["全選手","セーブ全体","エンジンの一時記憶"],"prevSameAsCtl":true,"day":[3,3],"said":"3日すすんで、処理のエラーで止めた（4月7日。エラーの日は取り消した）","resume":{"diff":["全選手","セーブ全体"],"rng":true},"msg":"処理のエラー … |
| B-1d[shadow] 1週間 cpuFrontTeam | 1週間の1日目に cpuFrontTeam が処理のあとでエラー（印 [cpu] front）→ その日を全部取り消し、残りの日を進めない。それまでの日は対照と同じ。やりなおすと対照の次の日と同じ | {"cause":"[cpu] front","dayIdx":0,"diff":["エンジンの一時記憶"],"prevSameAsCtl":true,"day":[2,2],"said":"処理のエラーで止めた（4月4日。エラーの日は取り消した。日付は進めていない）","resume":{"diff":["全選手","セーブ全体","エンジンの一時記憶"],"rng":true},"msg":"処理のエラー 1日の処理の途中で、CPU… |
| B-1d[shadow] 1日 HOOK:last | HOOK:last が処理のあとでエラー（印 throw）→ その日を全部取り消し（前と一致）。やりなおすと対照と同じ（B-2）。窓の文が合う | {"cause":"[host] hook","where":"1日の処理","diff":[],"day":[2,2],"resume":{"diff":[],"draws":[2092,2092],"rng":true},"msg":"【処理のエラー】\n1日の処理の途中で、毎日の処理がエラーになった。\nその日の処理（日付・練習・試合・二軍・成績・記録）を全部取り消して、進める前の状態にもどした。日付も進めていない。\nエラー：S… |
| B-1d[shadow] まとめ | 直接の注入 9 関数 × 1日・1週間：取り消し 10 のうち合格 8。届かなかった 8。取り消しが起きなかった 0 | {"fatal":10,"fatalPass":8,"notReached":8,"notRolled":0} |
| B-1[shadow] まとめ | エラーの点：乱数 78（1日 34・1週間 44）＋直接の注入 18。取り消し 22（乱数 12・直接 10）のうち合格 12。エンジンの中で受けとめた点 66。印の場所なのに取り消さなかった 0 | {"day":34,"week":44,"fatal":12,"fatalPass":4,"non":66,"direct":{"fatal":10,"fatalPass":8,"notReached":8,"notRolled":0}} |
| B-4[shadow] | エンジンの中で受けとめたエラーの点は、直す前の版（O57x）と同じ結果（S3 で動きを変えていない） | {"same":0,"tot":10,"bad":[{"K":44,"d":["一時記憶"]},{"K":131,"d":["一時記憶"]},{"K":218,"d":["一時記憶"]},{"K":306,"d":["一時記憶"]},{"K":393,"d":["一時記憶"]}]} |
| B-1[physics-v1] 1週間 K=1 | 1週間の1日目の 0 の途中でエラー → その日（自動の練習を含む）を全部取り消し、残りの日を進めない。それまでの日は対照と同じ。その日をやりなおすと対照の次の日と同じ（B-2） | {"cause":"[npb] day","where":"1日の処理","dayIdx":0,"diff":["エンジンの一時記憶"],"prevSameAsCtl":true,"day":[2,2],"said":"処理のエラーで止めた（4月4日。エラーの日は取り消した。日付は進めていない）","resume":{"diff":["全選手","セーブ全体","エンジンの一時記憶"],"rng":true},"msg":"処理のエラー… |
| B-1[physics-v1] 1週間 K=2 | 1週間の1日目の 0 の途中でエラー → その日（自動の練習を含む）を全部取り消し、残りの日を進めない。それまでの日は対照と同じ。その日をやりなおすと対照の次の日と同じ（B-2） | {"cause":"[npb] day","where":"1日の処理","dayIdx":0,"diff":["エンジンの一時記憶"],"prevSameAsCtl":true,"day":[2,2],"said":"処理のエラーで止めた（4月4日。エラーの日は取り消した。日付は進めていない）","resume":{"diff":["全選手","セーブ全体","エンジンの一時記憶"],"rng":true},"msg":"処理のエラー… |
| B-1[physics-v1] 1週間 K=1319 | 1週間の1日目の 0 の途中でエラー → その日（自動の練習を含む）を全部取り消し、残りの日を進めない。それまでの日は対照と同じ。その日をやりなおすと対照の次の日と同じ（B-2） | {"cause":"[npb] day","where":"1日の処理","dayIdx":0,"diff":["エンジンの一時記憶"],"prevSameAsCtl":true,"day":[2,2],"said":"処理のエラーで止めた（4月4日。エラーの日は取り消した。日付は進めていない）","resume":{"diff":["全選手","セーブ全体","エンジンの一時記憶"],"rng":true},"msg":"処理のエラー… |
| B-1[physics-v1] 1週間 K=1320 | 1週間の1日目の 0 の途中でエラー → その日（自動の練習を含む）を全部取り消し、残りの日を進めない。それまでの日は対照と同じ。その日をやりなおすと対照の次の日と同じ（B-2） | {"cause":"[npb] day","where":"1日の処理","dayIdx":0,"diff":["エンジンの一時記憶"],"prevSameAsCtl":true,"day":[2,2],"said":"処理のエラーで止めた（4月4日。エラーの日は取り消した。日付は進めていない）","resume":{"diff":["全選手","セーブ全体","エンジンの一時記憶"],"rng":true},"msg":"処理のエラー… |
| B-1[physics-v1] 1週間 K=2145 | 1週間の2日目の 0 の途中でエラー → その日（自動の練習を含む）を全部取り消し、残りの日を進めない。それまでの日は対照と同じ。その日をやりなおすと対照の次の日と同じ（B-2） | {"cause":"[npb] day","where":"1日の処理","dayIdx":1,"diff":["全選手","セーブ全体","エンジンの一時記憶"],"prevSameAsCtl":true,"day":[3,3],"said":"3日すすんで、処理のエラーで止めた（4月7日。エラーの日は取り消した）","resume":{"diff":["全選手","セーブ全体"],"rng":true},"msg":"処理のエラー … |
| B-1[physics-v1] 1週間 K=2146 | 1週間の2日目の 0 の途中でエラー → その日（自動の練習を含む）を全部取り消し、残りの日を進めない。それまでの日は対照と同じ。その日をやりなおすと対照の次の日と同じ（B-2） | {"cause":"[npb] day","where":"1日の処理","dayIdx":1,"diff":["全選手","セーブ全体","エンジンの一時記憶"],"prevSameAsCtl":true,"day":[3,3],"said":"3日すすんで、処理のエラーで止めた（4月7日。エラーの日は取り消した）","resume":{"diff":["全選手","セーブ全体"],"rng":true},"msg":"処理のエラー … |
| B-1[physics-v1] 1週間 K=3962 | 1週間の2日目の 0 の途中でエラー → その日（自動の練習を含む）を全部取り消し、残りの日を進めない。それまでの日は対照と同じ。その日をやりなおすと対照の次の日と同じ（B-2） | {"cause":"[npb] day","where":"1日の処理","dayIdx":1,"diff":["全選手","セーブ全体","エンジンの一時記憶"],"prevSameAsCtl":true,"day":[3,3],"said":"3日すすんで、処理のエラーで止めた（4月7日。エラーの日は取り消した）","resume":{"diff":["全選手","セーブ全体"],"rng":true},"msg":"処理のエラー … |
| B-1[physics-v1] 1週間 K=3963 | 1週間の2日目の 0 の途中でエラー → その日（自動の練習を含む）を全部取り消し、残りの日を進めない。それまでの日は対照と同じ。その日をやりなおすと対照の次の日と同じ（B-2） | {"cause":"[npb] day","where":"1日の処理","dayIdx":1,"diff":["全選手","セーブ全体","エンジンの一時記憶"],"prevSameAsCtl":true,"day":[3,3],"said":"3日すすんで、処理のエラーで止めた（4月7日。エラーの日は取り消した）","resume":{"diff":["全選手","セーブ全体"],"rng":true},"msg":"処理のエラー … |
| B-1d[physics-v1] 1週間 cpuFrontTeam | 1週間の1日目に cpuFrontTeam が処理のあとでエラー（印 [cpu] front）→ その日を全部取り消し、残りの日を進めない。それまでの日は対照と同じ。やりなおすと対照の次の日と同じ | {"cause":"[cpu] front","dayIdx":0,"diff":["エンジンの一時記憶"],"prevSameAsCtl":true,"day":[2,2],"said":"処理のエラーで止めた（4月4日。エラーの日は取り消した。日付は進めていない）","resume":{"diff":["全選手","セーブ全体","エンジンの一時記憶"],"rng":true},"msg":"処理のエラー 1日の処理の途中で、CPU… |
| B-1d[physics-v1] 1日 HOOK:last | HOOK:last が処理のあとでエラー（印 throw）→ その日を全部取り消し（前と一致）。やりなおすと対照と同じ（B-2）。窓の文が合う | {"cause":"[host] hook","where":"1日の処理","diff":[],"day":[2,2],"resume":{"diff":[],"draws":[2071,2071],"rng":true},"msg":"【処理のエラー】\n1日の処理の途中で、毎日の処理がエラーになった。\nその日の処理（日付・練習・試合・二軍・成績・記録）を全部取り消して、進める前の状態にもどした。日付も進めていない。\nエラー：S… |
| B-1d[physics-v1] まとめ | 直接の注入 9 関数 × 1日・1週間：取り消し 10 のうち合格 8。届かなかった 8。取り消しが起きなかった 0 | {"fatal":10,"fatalPass":8,"notReached":8,"notRolled":0} |
| B-1[physics-v1] まとめ | エラーの点：乱数 78（1日 34・1週間 44）＋直接の注入 18。取り消し 22（乱数 12・直接 10）のうち合格 12。エンジンの中で受けとめた点 66。印の場所なのに取り消さなかった 0 | {"day":34,"week":44,"fatal":12,"fatalPass":4,"non":66,"direct":{"fatal":10,"fatalPass":8,"notReached":8,"notRolled":0}} |
| B-4[physics-v1] | エンジンの中で受けとめたエラーの点は、直す前の版（O57x）と同じ結果（S3 で動きを変えていない） | {"same":0,"tot":10,"bad":[{"K":44,"d":["一時記憶"]},{"K":130,"d":["一時記憶"]},{"K":216,"d":["一時記憶"]},{"K":303,"d":["一時記憶"]},{"K":389,"d":["一時記憶"]}]} |

### レビューの指摘・ブラウザ（review_br）（review_br.json）
- 合計 84：PASS 27・FAIL 6・INFO 51

| 項目 | PASS | FAIL | INFO | ほか |
|---|---|---|---|---|
| G-3 | 9 | 0 | 9 |  |
| G-9 | 3 | 0 | 3 |  |
| G-7 | 6 | 0 | 6 |  |
| G-4 | 3 | 6 | 15 |  |
| G-5b | 3 | 0 | 3 |  |
| G-6b | 0 | 0 | 6 |  |
| G-8 | 3 | 0 | 3 |  |
| G-0 | 0 | 0 | 6 |  |

不合格・その他：

| id | 内容 | 値（先頭） |
|---|---|---|
| G-4[legacy] 直した版 deliverMorning | 開幕の日の朝のおしらせ（deliverMorning [npb] morning）でエラー → 押す前の状態と一致（hold・openFix を含む）・取り消しのあと開幕監査・試合前の確認の窓が出ない・エラーを外して押す… | {"st1":{"day":1,"lastDay":0,"done":null,"hold":1,"openFix":0,"built":false,"pend":0,"my":false,"me":true},"picks":0,"picksAfter":0,"diffItems":[],"diffKeys":[],"resumeDiff":["セーブ全体"],"cnt":{"before":{"n":0,"stop":0,"pres… |
| G-4[shadow] 直した版 deliverMorning | 開幕の日の朝のおしらせ（deliverMorning [npb] morning）でエラー → 押す前の状態と一致（hold・openFix を含む）・取り消しのあと開幕監査・試合前の確認の窓が出ない・エラーを外して押す… | {"st1":{"day":1,"lastDay":0,"done":null,"hold":1,"openFix":0,"built":false,"pend":0,"my":false,"me":true},"picks":0,"picksAfter":0,"diffItems":[],"diffKeys":[],"resumeDiff":["セーブ全体"],"cnt":{"before":{"n":0,"stop":0,"pres… |
| G-4[shadow] 直した版 playRoundR | 監督の1試合（[mgr] one）でエラー → 押す前の状態と一致（hold・openFix を含む）・取り消しのあと開幕監査・試合前の確認の窓が出ない・エラーを外して押すと対照と同じ | {"st1":{"day":1,"lastDay":0,"done":null,"hold":1,"openFix":0,"built":false,"pend":0,"my":false,"me":true},"picks":0,"picksAfter":0,"diffItems":[],"diffKeys":[],"resumeDiff":["セーブ全体"],"cnt":{"before":{"n":0,"stop":0,"pres… |
| G-4[physics-v1] 直した版 processDay | 開幕の日の朝の処理（advance の中の1日の処理 [npb] day）でエラー → 押す前の状態と一致（hold・openFix を含む）・取り消しのあと開幕監査・試合前の確認の窓が出ない・エラーを外して押すと対照と… | {"st1":{"day":1,"lastDay":0,"done":null,"hold":1,"openFix":0,"built":false,"pend":0,"my":false,"me":true},"picks":0,"picksAfter":0,"diffItems":[],"diffKeys":[],"resumeDiff":["全選手","セーブ全体"],"cnt":{"before":{"n":0,"stop":0… |
| G-4[physics-v1] 直した版 deliverMorning | 開幕の日の朝のおしらせ（deliverMorning [npb] morning）でエラー → 押す前の状態と一致（hold・openFix を含む）・取り消しのあと開幕監査・試合前の確認の窓が出ない・エラーを外して押す… | {"st1":{"day":1,"lastDay":0,"done":null,"hold":1,"openFix":0,"built":false,"pend":0,"my":false,"me":true},"picks":0,"picksAfter":0,"diffItems":[],"diffKeys":[],"resumeDiff":["全選手","セーブ全体"],"cnt":{"before":{"n":0,"stop":0… |
| G-4[physics-v1] 直した版 playRoundR | 監督の1試合（[mgr] one）でエラー → 押す前の状態と一致（hold・openFix を含む）・取り消しのあと開幕監査・試合前の確認の窓が出ない・エラーを外して押すと対照と同じ | {"st1":{"day":1,"lastDay":0,"done":null,"hold":1,"openFix":0,"built":false,"pend":0,"my":false,"me":true},"picks":0,"picksAfter":0,"diffItems":[],"diffKeys":[],"resumeDiff":["全選手","セーブ全体"],"cnt":{"before":{"n":0,"stop":0… |

### G-9（s3_g9）（s3_g9.json）
- 合計 9：PASS 3・INFO 6

| 項目 | PASS | FAIL | INFO | ほか |
|---|---|---|---|---|
| G-9 | 3 | 0 | 6 |  |

### B 30日（s3_b30）（s3_b30.json）
- 合計 15：PASS 15

| 項目 | PASS | FAIL | INFO | ほか |
|---|---|---|---|---|
| D-1b | 3 | 0 | 0 |  |
| B-6 | 3 | 0 | 0 |  |
| D-3 | 3 | 0 | 0 |  |
| E-1 | 3 | 0 | 0 |  |
| E-2 | 3 | 0 | 0 |  |

### 写真（s3_shots）（s3_shots.json）
- 合計 4：PASS 4

| 項目 | PASS | FAIL | INFO | ほか |
|---|---|---|---|---|
| F-1 | 4 | 0 | 0 |  |

### 何もしない間の乱数（s3_idle2）（s3_idle2.json）
- 合計 0：

| 項目 | PASS | FAIL | INFO | ほか |
|---|---|---|---|---|

### レビューの指摘・ヘッドレス legacy（rhl_legacy.json）
- 合計 12：PASS 4・INFO 8

| 項目 | PASS | FAIL | INFO | ほか |
|---|---|---|---|---|
| G-1 | 1 | 0 | 3 |  |
| G-2a | 1 | 0 | 1 |  |
| G-2b | 1 | 0 | 1 |  |
| G-5h | 1 | 0 | 1 |  |
| G-6h | 0 | 0 | 2 |  |

### レビューの指摘・ヘッドレス shadow（rhl_shadow.json）
- 合計 12：PASS 4・INFO 8

| 項目 | PASS | FAIL | INFO | ほか |
|---|---|---|---|---|
| G-1 | 1 | 0 | 3 |  |
| G-2a | 1 | 0 | 1 |  |
| G-2b | 1 | 0 | 1 |  |
| G-5h | 1 | 0 | 1 |  |
| G-6h | 0 | 0 | 2 |  |

### レビューの指摘・ヘッドレス physics-v1（rhl_physics-v1.json）
- 合計 12：PASS 4・INFO 8

| 項目 | PASS | FAIL | INFO | ほか |
|---|---|---|---|---|
| G-1 | 1 | 0 | 3 |  |
| G-2a | 1 | 0 | 1 |  |
| G-2b | 1 | 0 | 1 |  |
| G-5h | 1 | 0 | 1 |  |
| G-6h | 0 | 0 | 2 |  |

### 故障を入れる・ヘッドレス legacy（fhl_legacy.json）
- 合計 41：PASS 38・INFO 3

| 項目 | PASS | FAIL | INFO | ほか |
|---|---|---|---|---|
| C-0 | 0 | 0 | 2 |  |
| C-1 | 16 | 0 | 0 |  |
| C-1d | 18 | 0 | 0 |  |
| C-2 | 4 | 0 | 0 |  |
| C-SUM | 0 | 0 | 1 |  |

### 故障を入れる・ヘッドレス shadow（fhl_shadow.json）
- 合計 41：PASS 38・INFO 3

| 項目 | PASS | FAIL | INFO | ほか |
|---|---|---|---|---|
| C-0 | 0 | 0 | 2 |  |
| C-1 | 16 | 0 | 0 |  |
| C-1d | 18 | 0 | 0 |  |
| C-2 | 4 | 0 | 0 |  |
| C-SUM | 0 | 0 | 1 |  |

### 故障を入れる・ヘッドレス physics-v1（fhl_physics-v1.json）
- 合計 42：PASS 39・INFO 3

| 項目 | PASS | FAIL | INFO | ほか |
|---|---|---|---|---|
| C-0 | 0 | 0 | 2 |  |
| C-1 | 16 | 0 | 0 |  |
| C-1d | 18 | 0 | 0 |  |
| C-2 | 5 | 0 | 0 |  |
| C-SUM | 0 | 0 | 1 |  |

### E-3（s3_e3）（s3_e3.json）
- 合計 2：PASS 2

| 項目 | PASS | FAIL | INFO | ほか |
|---|---|---|---|---|
| E-3 | 2 | 0 | 0 |  |

### bp4 の記録（s3_bp4rec）（s3_bp4rec.json）
- 合計 0：

| 項目 | PASS | FAIL | INFO | ほか |
|---|---|---|---|---|

### モードの復元 O57w（直す前）（mode_restore_O57w.json）
- 合計 17：INFO 17

| 項目 | PASS | FAIL | INFO | ほか |
|---|---|---|---|---|
| M-1 | 0 | 0 | 3 |  |
| M-2 | 0 | 0 | 4 |  |
| M-3 | 0 | 0 | 3 |  |
| M-4 | 0 | 0 | 4 |  |
| M-5 | 0 | 0 | 3 |  |

### モードの復元 O57x（S2）（mode_restore_O57x.json）
- 合計 17：PASS 13・FAIL 4

| 項目 | PASS | FAIL | INFO | ほか |
|---|---|---|---|---|
| M-1 | 3 | 0 | 0 |  |
| M-2 | 4 | 0 | 0 |  |
| M-3 | 1 | 2 | 0 |  |
| M-4 | 2 | 2 | 0 |  |
| M-5 | 3 | 0 | 0 |  |

不合格・その他：

| id | 内容 | 値（先頭） |
|---|---|---|
| M-3[shadow] | ブラウザ：G.save → ページを開きなおして loadSave → start で1日：モード・包みが保存の前と同じ。同じ乱数で、保存しないで続けた回と状態が同じ | {"saved":true,"loaded":true,"before":{"inst":true,"mode":"shadow"},"after":{"inst":true,"mode":"shadow"},"diff":["物理の記録"],"draws":[2685,2685]} |
| M-3[physics-v1] | ブラウザ：G.save → ページを開きなおして loadSave → start で1日：モード・包みが保存の前と同じ。同じ乱数で、保存しないで続けた回と状態が同じ | {"saved":true,"loaded":true,"before":{"inst":true,"mode":"physics-v1"},"after":{"inst":true,"mode":"physics-v1"},"diff":["物理の記録"],"draws":[2685,2685]} |
| M-4[physics-v1（追加プレー bunt）→legacy] | ブラウザ：同じページで physics-v1（追加プレー bunt） のあとに legacy を開く：あとのモードだけが効く（包み・追加の処理が残らない）。あとのセーブだけを開いた回と状態が同じ | {"first":{"inst":true,"mode":"physics-v1","ex":["bunt"]},"then":{"inst":false,"mode":"legacy","ex":[]},"fresh":{"inst":false,"mode":"legacy","ex":[]},"diff":["物理の記録"]} |
| M-4[shadow→legacy] | ブラウザ：同じページで shadow のあとに legacy を開く：あとのモードだけが効く（包み・追加の処理が残らない）。あとのセーブだけを開いた回と状態が同じ | {"first":{"inst":true,"mode":"shadow","ex":[]},"then":{"inst":false,"mode":"legacy","ex":[]},"fresh":{"inst":false,"mode":"legacy","ex":[]},"diff":["物理の記録"]} |

### モードの復元 O57z3（r102）（mode_restore.json）
- 合計 17：PASS 13・FAIL 4

| 項目 | PASS | FAIL | INFO | ほか |
|---|---|---|---|---|
| M-1 | 3 | 0 | 0 |  |
| M-2 | 4 | 0 | 0 |  |
| M-3 | 1 | 2 | 0 |  |
| M-4 | 2 | 2 | 0 |  |
| M-5 | 3 | 0 | 0 |  |

不合格・その他：

| id | 内容 | 値（先頭） |
|---|---|---|
| M-3[shadow] | ブラウザ：G.save → ページを開きなおして loadSave → start で1日：モード・包みが保存の前と同じ。同じ乱数で、保存しないで続けた回と状態が同じ | {"saved":true,"loaded":true,"before":{"inst":true,"mode":"shadow"},"after":{"inst":true,"mode":"shadow"},"diff":["物理の記録"],"draws":[2685,2685]} |
| M-3[physics-v1] | ブラウザ：G.save → ページを開きなおして loadSave → start で1日：モード・包みが保存の前と同じ。同じ乱数で、保存しないで続けた回と状態が同じ | {"saved":true,"loaded":true,"before":{"inst":true,"mode":"physics-v1"},"after":{"inst":true,"mode":"physics-v1"},"diff":["物理の記録"],"draws":[2685,2685]} |
| M-4[physics-v1（追加プレー bunt）→legacy] | ブラウザ：同じページで physics-v1（追加プレー bunt） のあとに legacy を開く：あとのモードだけが効く（包み・追加の処理が残らない）。あとのセーブだけを開いた回と状態が同じ | {"first":{"inst":true,"mode":"physics-v1","ex":["bunt"]},"then":{"inst":false,"mode":"legacy","ex":[]},"fresh":{"inst":false,"mode":"legacy","ex":[]},"diff":["物理の記録"]} |
| M-4[shadow→legacy] | ブラウザ：同じページで shadow のあとに legacy を開く：あとのモードだけが効く（包み・追加の処理が残らない）。あとのセーブだけを開いた回と状態が同じ | {"first":{"inst":true,"mode":"shadow","ex":[]},"then":{"inst":false,"mode":"legacy","ex":[]},"fresh":{"inst":false,"mode":"legacy","ex":[]},"diff":["物理の記録"]} |

