# CI4 第2段.2b-7 の計画：自分の球団のサインの履歴の README の直し（第2段.2b-6 の審査 B6-T7 の中1・軽2〜軽6）

- 書いた時刻：ファイルの保存の時刻を見ること（手で時刻を書かない）。**試験の前に書いた。基準は試験のあとで変えない。** 試験の前の訂正は §4、結果を見たあとの追加は §5。
- もと：**headless161**（第2段.2b-6）。新しい版：**headless163**（headless162 は第3段.4 の名前なので使わない）。HTML は変えない（O57zg2 のまま）。
- 守ること：**変えるのは headless の README.md の「CI4 第2段.2b」の節の文だけ。** コード（engine.js・headless-*.js）・HTML・1035 の判断と記録・乱数・セーブ・既存の命令の答えは変えない。
- 審査の返事：`deliveries/CI4/第2段.2b6/審査/U-2_B6-T7_headless161.md`（結論 fix・重大 0・中 1・軽 5）。2.2b-6 の報告 §4 に指摘ごとの扱いを書いた。

## 0. 文の中身をコードで確かめたこと（headless161 の engine.js・headless-live.js。engine.js は headless159 と同じ物なので、行番号は 2.2b-6 の計画 §0 と同じ）
2.2b-6 の計画 §0 の D1〜D11 に、次を足す。
| # | 確かめたこと | 場所 |
|---|---|---|
| D12 | **作戦の球では `reject` を 1 にする枝（`finalNegotiate` の `refused`）を通らない**。(a) `finalEligible` は、配球サインなら `a.z===policy.sign`、ウエストだけなら `a.z>=9` を返し、危険の判定（中央・高めのフォーク・同じ球のくりかえし）より前に終わる。(b) `finalRank` は `usable[i]=+finalEligible(...)` とし、予算で候補を外す条件は `!o.override&&Q>minimum+AI1035.budget` なので、override のときは範囲の中の候補を外さない。`work.legal` は `usable` と同じ配列で、`finalNegotiate` の `eligible=w.legal`。(c) `leadOptions` は、配球サインならコースがちがう候補を、ウエストだけならコース 9 未満の候補を飛ばしてから第1候補 `first` を選ぶ（`out=z>=9`）。(d) override のときは首振りが無いので `n.agreed`＝`first`（2865 行・2497 行の `!o.override`）。よって `eligible[n.agreed]` は真で、`refused` は偽 | `finalEligible`（1565〜1573 行）・`finalRank`（1574〜1590 行。予算の条件は 1588 行）・`finalNegotiate`（1648〜1653 行）・`leadOptions`（2843 行）・2497・2865 行 |
| D13 | 配球サインとウエストを一緒に出したときは、配球サインが先（`finalEligible` も `leadOptions` も `policy.sign!=null` を先に見る。ウエストの条件は `policy.sign==null` のときだけ） | 1567・1568・2843 行 |
| D14 | ブラウザの生中継で投げる前に作る先読み（`preview(policy)`）は、`leadDecision(st,policy,seed,rates)` を呼ぶ（同じ判断の処理）。生中継でない試合も `leadDecision` を呼ぶ | `preview`（3489〜3493 行）・3508 行 |
| D15 | **判断の監査（`au`）が付くのは `st.g.final&&st.duel.g.flags.c` のときだけ**。`flags.c` は AI設定の捕手リード `N.gopt.counterLead===2`（既定 2・選べる値 1・2）。1 のときは監査が無く、作戦の球の行は `source` 'M'・`exception` null（1742 行の `au?.exception||null`）・`risk` null・`forced` 真 | `leadDecision`（2878 行）・2314 行・`AI_DEFAULT`／`AI_ALLOWED`（836・837 行）・`finalCommit`（1739〜1742 行） |
| D16 | (a) 敬遠：`intentionalWalk` は、生中継の `ibb` の命令を、守備が自分の球団で、一塁が空いているときだけ通す。敬遠の打席は 3509〜3511 行で `source:'M'`・`rejects:0`・`reason:'ibb'` になり、行は 'MANUAL'（ウエストより先）。(b) `auto:'pit'`：`lvCmdFor` は `V.auto.pit` のとき `out={auto:'pit'}` だけを送り、`C.pitchout=false` にする。`leadPolicy` は `V.auto.pit` のとき `{}` を返す（配球サインも使わない）。(c) `_liveCheck` は `ibb`・`pitchout`・`auto` の組み合わせを誤りにしない | `intentionalWalk`（3704〜3706 行）・3509〜3511 行・`lvCmdFor`（45233〜45242 行）・`leadPolicy`（3156〜3162 行）・headless-live.js 99〜120 行 |

- ブラウザの配球サインの値の形：画面の `set(z)` が `V.cmd.sign` にコースの番号（数）を入れる（46770・47471・59084・59154・109705 行）。試験の道具が入れる値と同じ形。

## 1. 直すこと（B6-T7 の指摘の番号）
| # | 直すこと | 指摘 |
|---|---|---|
| R5 | 「`reject` 0（首振りをしない）」の文はそのまま残し、根拠（D12）を短く足す：「作戦の球では、1035 の安全の判定は指示の範囲だけを見て、予算でも候補を外さないので、最初のサインが 1035 に入れかえられることもない（`reject` を 1 にする入れかえは起きない）」 | 中1 |
| R6 | 判断の監査がつく範囲を書く（D15）：作戦の球の監査は「AI設定の捕手リード（`N.gopt.counterLead`）が 2（既定）なら」。(1) を「`source:'M'`。判断の監査があれば `exception:'MANAGER'`、無ければ `exception` null・`risk` null」にする。「`source:'M'` で MANAGER でも MANUAL でもない行は、いまのエンジンでは出ない」を「判断の監査が無い作戦の球（捕手リードの設定が 1 のとき）だけで、判断の監査がある行には出ない」にする。`source` はいつも 'M' の根拠に、先読みも同じ処理を通ること（D14）を足す | 軽2 |
| R7 | ウエストの例外を書く（D16）：「その打席の行は、判断の監査があれば全部 'MANAGER'。ただし、その打席が敬遠になったとき（同じ打席に `ibb` も出したときなど）は敬遠が先で、行は 'MANUAL'。`auto:'pit'` を出したあとは、ウエストも配球サインも効かず、行は 'MANAGER' にならない。ヘッドレスの生中継は、どちらの組み合わせも誤りにしない」。配球サインとウエストを一緒に出したときは配球サインが先（D13） | 軽3 |
| R8 | 見出しに 2b-7 を足す | — |
| — | 道具：`道具/fix_readme_2b7.py`（直す所が節の中と README 全体にちょうど1か所でなければ止まる。`FIX_2B7_OK 7`） | — |
| T | 試験の道具の B6-T3b を計画どおりにする（`道具/ci4_own6b.js`：自分の球団が打つ次の打席に `aim:null`、終わりに `process.exit`） | 軽4 |
| V | 審査には、§0（2.2b-6 の D1〜D11 と、この版の D12〜D16）が使う行を全部、抜き書きにして渡す（道具 `道具/excerpt_b7.py` が §0 の行の範囲を engine.js・headless-live.js・headless-api.js・tm_O53_99_zzci4a.js から写す） | 軽5 |

### 1.1 直さないで、見つけたこととして報告するもの（次のコードの版の候補）
- F1・F2（第2段.2b-5 の報告 §1.1）、F3（第2段.2b-6）はそのまま。
- F3 に足す（指摘6）：本体のモジュールの注（tm_O53_99_zzci4a.js 511・663 行「作戦で決めた球にも判断の理由を記録する」）は、配球サイン・ウエストでは誤り（`reason` は空）。
- F4（この版で見つけたこと）：生中継の `ibb` の命令は、一塁に走者がいると黙って効かない（D16(a)。`_liveCheck` は誤りにしない）。F2（ぶつかる指示を誤りにしない）と同じ根。

## 2. 試験と合格の基準（headless163。比べる相手は headless161）
| 番号 | 試験 | 合格の基準 |
|---|---|---|
| B7-T1 | 組み立て | headless163 と headless161 で、ちがうファイルは README.md だけ（ほかはバイト単位で同じ）。README の差は「## CI4 第2段.2b：」の節の中だけ。`fix_readme_2b7.py` を 161 の README の写しに当てると 163 の README とバイト単位で同じ（`FIX_2B7_OK 7`） |
| B7-T2 | README の言葉 | 節に、R5〜R8 の言葉（道具 `ci4_own7.js` の `W`）があり、消す言葉（同じ道具の `Nn`）が無い |
| B7-T3a | 作戦の球の行（R5・R6・R7。白箱） | 同じセーブ（pq_state.json・種 31）で、2 試合進めた所と 3 試合進めた所から1試合ずつ生中継で回す。2 打席目以降の自分の球団が守る打席ごとに、試験の道具が `V.cmd.sign` とウエスト（`liveCommand` の `pitchout`）を、サイン 0〜12・ウエストだけ・サイン 3＋ウエストの 15 種類の順にくりかえし入れる（2 試合目は 1 試合目の続きの順から）。終わった試合の答えで、印の打席の自分の球団の行が**どれも** `exception:'MANAGER'`・`source:'M'`・`forced` 真・`reject` 0・`reason` 空・`req` と `ag` のコースが指示の範囲（サインがあればそのコース、ウエストだけなら 9 以上）。15 種類がどれも、行のある打席を1つ以上持つ。MANAGER の行は印の打席だけ。生中継が終わらない・`V.cmd` に届かないときは UNVERIFIED |
| B7-T3b | ウエストの例外（R7） | 2 試合進めた所から別に1試合。一塁が空いている最初の自分の球団が守る打席（2 打席目以降）に `ibb:true`・`pitchout:true`、次の守る打席は指示なし、その次の守る打席の前に `V.cmd.sign=5` にして `auto:'pit'`・`pitchout:true`。`ibb`＋`pitchout` の打席の自分の球団の行は**どれも** `exception:'MANUAL'`・`source:'M'`。`auto:'pit'` の打席から試合の終わりまでの行に、`exception:'MANAGER'` の行と、`source:'M'` で `exception` が 'MANUAL' でない行が**無い**。打席が来ない・行が無いときは UNVERIFIED |
| B7-T3c | 判断の監査が無い作戦の球（R6） | 2 試合進めた所から別に1試合。試験の中だけで `N.gopt.counterLead` を 1 にしてから（セーブには書かない）生中継を始め、2 打席目以降の最初の自分の球団が守る打席にサイン 7、次にウエストだけ、その次は指示なし。サイン 7 とウエストの打席の自分の球団の行が**どれも** `exception` null・`source:'M'`・`forced` 真・`risk` null・`reject` 0・`req` と `ag` のコースが指示の範囲。その試合に `exception:'MANAGER'` の行が無い。行が無いときは UNVERIFIED |
| B7-T4 | 前の試験の回しなおし | `ci4_own2.js`〜`ci4_own5.js` と `ci4_own6b.js` を 163 で回し、161（第2段.2b-6 の列の出力。own6b は own6 の 161 の出力）と合否がちがう所は own6b の B6-T2 だけ。そのときの足りない言葉はちょうど「2b-5・2b-6 で説明を直した」「いまのエンジンでは自分の球団が守った行に出ない」の2つ（R6・R8 で変えた言葉）、残った言葉 0。own6b の B6-T3a・B6-T3b・B6-T3c は PASS |
| B7-T5 | 非干渉 | same_hl（163 と 161）SAME-ALL PASS。ci4_quick の答えを 161 と比べて（比べない欄は ms だけ）ちがう所 0 |
| B7-T6 | 回帰 | コードと HTML が変わらないので、ゲーム全体の回帰試験は第3段.2（O57zg2）の S32-T10（r123）をそのまま使う（この版で新しく回さない）。CI4 の道具（fix2・memo）を 163 で回し、161（第2段.2b-6 の出力）と合否がちがう所 0 |
| B7-T7 | 独立した審査 | G-T14・I-T11・J-T11・B5-T7・B6-T7 と別の審査役に、差・README の節・§0 の行を全部ふくむ抜き書き（V）・試験の出力（生の JSON もふくむ）・B6-T7 の返事を渡す。基準1〜6（B6-T7 と同じ）で指摘「重大」「中」0 件、結論 ship |

## 3. 進め方
1. headless161 を写して headless163 を作り、`fix_readme_2b7.py` を当てる。
2. 試験の列 `道具/b7_lane.sh`（heavy.sh で順に。出力は `$S/out/b2b7/a`）を回す。判定は `道具/judge_b7.py`。
3. 報告を書き、B7-T7 を頼む。2.2b-6 と一緒に納品する。

## 4. 試験の前の訂正
- 判定の台本 `judge_b7.py`（judge_b6.py の写しから作った）を、出力が無いうちに空のまま試し回しして、書き間違い2つ（B7-T5 の ci4_quick の比べるファイルの名前の行が切れていた・B7-T6 の 161 と 163 のファイルが入れかわっていた）を見つけ、結果が出る前に直した。基準は変えていない。
- 試験の列は 04:16 に始めた（`$S/out/b2b7_lane.out`。時刻は列の記録の物）。

## 5. 試験の結果を見たあとの追加
- B7-T1〜B7-T6 は合格（PASS 14・FAIL 0・UNVERIFIED 0）。B7-T7 は ship（軽 5）。基準は変えていない。
- B7-T7 の指摘4（道具の T が効いたか）について、結果を見たあとで engine.js を読んだ（試験ではない）：`lvPump`（45281 行）が、自分の球団が打つ打席で打者が変わると `V.cmd.aim` を null にする。B6-T7 の指摘4 の前提は、この行のとおりなら成り立たない。次に試験の道具を直す版では、`liveCommand` のあとに `V.cmd.aim` を読んで確かめることを試験の前に決める。
