## 3.0 結果の一覧（自動で作った表。判定は各試験の結果のまま）

| 試験 | 合計 | PASS | FAIL | INFO | ほか |
|---|---|---|---|---|---|
| A ヘッドレスの日次（s3_hl_a） | 23 | 22 | 0 | 1 |  |
| A-3h 選びなおし（s3_hl_a3） | 6 | 1 | 5 | 0 |  |
| B・G ブラウザ（s3_browser） | **未確認（結果なし）** | | | | |
| レビューの指摘・ブラウザ（review_br） | **未確認（結果なし）** | | | | |
| G-9（s3_g9） | **未確認（結果なし）** | | | | |
| B 30日（s3_b30） | **未確認（結果なし）** | | | | |
| 写真（s3_shots） | **未確認（結果なし）** | | | | |
| 何もしない間の乱数（s3_idle2） | 0 | 0 | 0 | 0 |  |
| レビューの指摘・ヘッドレス legacy | 12 | 4 | 0 | 8 |  |
| レビューの指摘・ヘッドレス shadow | **未確認（結果なし）** | | | | |
| レビューの指摘・ヘッドレス physics-v1 | **未確認（結果なし）** | | | | |
| 故障を入れる・ヘッドレス legacy | 41 | 38 | 0 | 3 |  |
| 故障を入れる・ヘッドレス shadow | **未確認（結果なし）** | | | | |
| 故障を入れる・ヘッドレス physics-v1 | **未確認（結果なし）** | | | | |
| E-3（s3_e3） | **未確認（結果なし）** | | | | |
| bp4 の記録（s3_bp4rec） | 0 | 0 | 0 | 0 |  |
| モードの復元 O57w（直す前） | **未確認（結果なし）** | | | | |
| モードの復元 O57x（S2） | **未確認（結果なし）** | | | | |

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
- **未確認（結果なし）**：ENOENT: no such file or directory, open '/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpa…

### レビューの指摘・ブラウザ（review_br）（review_br.json）
- **未確認（結果なし）**：ENOENT: no such file or directory, open '/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpa…

### G-9（s3_g9）（s3_g9.json）
- **未確認（結果なし）**：ENOENT: no such file or directory, open '/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpa…

### B 30日（s3_b30）（s3_b30.json）
- **未確認（結果なし）**：ENOENT: no such file or directory, open '/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpa…

### 写真（s3_shots）（s3_shots.json）
- **未確認（結果なし）**：ENOENT: no such file or directory, open '/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpa…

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
- **未確認（結果なし）**：ENOENT: no such file or directory, open '/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpa…

### レビューの指摘・ヘッドレス physics-v1（rhl_physics-v1.json）
- **未確認（結果なし）**：ENOENT: no such file or directory, open '/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpa…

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
- **未確認（結果なし）**：ENOENT: no such file or directory, open '/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpa…

### 故障を入れる・ヘッドレス physics-v1（fhl_physics-v1.json）
- **未確認（結果なし）**：ENOENT: no such file or directory, open '/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpa…

### E-3（s3_e3）（s3_e3.json）
- **未確認（結果なし）**：ENOENT: no such file or directory, open '/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpa…

### bp4 の記録（s3_bp4rec）（s3_bp4rec.json）
- 合計 0：

| 項目 | PASS | FAIL | INFO | ほか |
|---|---|---|---|---|

### モードの復元 O57w（直す前）（mode_restore_O57w.json）
- **未確認（結果なし）**：ENOENT: no such file or directory, open '/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpa…

### モードの復元 O57x（S2）（mode_restore_O57x.json）
- **未確認（結果なし）**：ENOENT: no such file or directory, open '/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpa…

