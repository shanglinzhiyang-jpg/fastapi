# CI4 第2段.2b-6 の計画：自分の球団のサインの履歴の README の直し（第2段.2b-5 の審査 B5-T7 の中1・中2・軽3・軽4）

- 書いた時刻：ファイルの保存の時刻を見ること（手で時刻を書かない）。**試験の前に書いた。基準は試験のあとで変えない。** 試験の前の訂正は §4、結果を見たあとの追加は §5。
- もと：**headless159**（第2段.2b-5）。新しい版：**headless161**（headless160 は本体B-1-2 の名前に取ってあるので使わない）。HTML は変えない（O57zg2 のまま）。
- 守ること：**変えるのは headless の README.md の「CI4 第2段.2b」の節の文だけ。** コード（engine.js・headless-*.js）・HTML・1035 の判断と記録・乱数・セーブ・既存の命令の答えは変えない。
- 審査の返事：`deliveries/CI4/第2段.2b5/審査/U-2_B5-T7_headless159.md`（結論 fix・中 2・軽 2）。

## 0. 文の中身をコードで確かめたこと（headless159 の engine.js・headless-live.js・headless-api.js。行番号は headless159 の物）
| # | 確かめたこと | 場所 |
|---|---|---|
| D1 | 1035 の記録の行の `team` は守備の球団（`st.F.T.id`）。`source` は `d.source`、`exception` は手動の球（`q.ibb`・`policy.manualBall`）なら 'MANUAL'、ほかは判断の監査の `exception` | `finalCommit` の行を作る所（1739〜1743 行） |
| D2 | 1球の指示（`policy`）は、生中継で自分の球団が**守る**球では `{sign, plan, shift, pitchout, cold, quick, visit}`、自分の球団が**打つ**球では `{swing, aim, hitRun}`（`hitRun` は `V.sent.hr`＝進塁打）。生中継でない試合と、その側を監督AIにまかせたとき（`V.auto`）は `{}` | `leadPolicy`（3156〜3162 行）、`simGameBody` の打席（3499〜3502 行：`side` は打者が自分の球団なら 'bat'） |
| D3 | 手動の操作の `policy.manual` は、打つ側では `{manual, timing, target}`、投げる側では `{manual, manualBall}`（投げる側はいつも `manualBall` が付く） | 11860〜11862 行 |
| D4 | ヘッドレスの生中継で出せる指示は、守りでは pit・def・ibb・shift・plan・pitchout、攻めでは ph・pr・bunt・steal・hr・swing・aim。配球サイン（`sign`）と手動の球は無い | headless-live.js 101〜105 行 |
| D5 | よって、**自分の球団が守った行**（getOwnSignHistory が返す行）で `forced` を真にするのは、ibb・manualBall（＝手動の投球。`manual` も真）・sign・pitchout・`duel.bunt`・`source==='M'` だけ。`aim`・`hitRun` と、`manualBall` の無い `manual`（手動の打撃）は、自分の球団が打つ球＝**相手の球団が守った行**にだけ付く（その行は返さない。`excluded.opponent` に数える） | D1〜D4、`finalCommit`（1706 行） |
| D6 | `source` が 'M' になるのは、`o.override`（`policy.sign!=null \|\| policy.pitchout`）のとき（`leadNegotiate` 2873 行・`duelNegotiate` 2495 行のはじめから 'M'。`finalNegotiate` 1651 行は、最初のサインが範囲の外のときだけ `o.override?'M':'C'` に入れかえるので、override なら 'M' のまま）と、敬遠・手動の球（3511・3515 行で `source:'M'`）だけ。override のときは `leadOptions` が指示の範囲の外の候補を飛ばす（2843 行。2484 行も同じ）ので、最初のサインはいつも範囲の中 | 2484・2495・2843・2855・2873・1651・3511・3515 行 |
| D7 | 本体のモジュールの注（109538 行「最初のサインが指定コースに入っていれば出し手は『捕手』のまま残る」）は D6 と合わない。本体A-4 の D6 の注（110173 行「1035 は配球サイン・ウエストの球も source:'M' にする」）は D6 と合う | 109538・110173 行 |
| D8 | override のときは `reason`（`req` の理由）と `agreement` が空（1684・1685 行の `!o.override`）、首振りが無い（2865 行・2497 行の `!o.override`）ので `reject` 0 | 1684・1685・2497・2865 行 |
| D9 | 生中継のウエスト（`pitchout`）は打席ごとの指示（`lvCmdFor` が打席のはじめに `V.sent` に入れて、`V.cmd.pitchout` を消す）なので、その打席の全部の球にかかる | `lvCmdFor`（45233〜45241 行）、`leadPolicy`（3159 行） |
| D10 | `cut` の「行」は `g.rows` の長さ（両球団の行・守備の球団が無い行・空の要素もふくむ） | `ci4OwnSigns`（`all = g.rows`） |
| D11 | NOT_MY_TEAM は「`team` を渡していて（null でない）、自分の球団とちがう」とき。自分の球団が無いセーブで `team` を渡すと NOT_MY_TEAM。NOT_READY になるのは、`team` を省いたとき・null のとき・自分の球団と同じとき | headless-api.js 248・252 行 |

## 1. 直すこと（B5-T7 の指摘の番号）
| # | 直すこと | 指摘 |
|---|---|---|
| R1 | `forced` の文を、自分の球団が守った行で `forced` が真になる場合を全部書く形にする：(1) 監督の作戦の球（配球サイン・ウエスト。`exception:'MANAGER'`・`source:'M'`）、(2) 手動の球（敬遠・監督の1球。`exception:'MANUAL'`・`source:'M'`）、(3) 相手のバント・スクイズの球（`source` は 'C' か 'P'、`exception` は null・'CENTER-02'・'FORK-HIGH'）。`source:'M'` で `exception` が 'MANAGER' でも 'MANUAL' でもない行は、いまのコードでは自分の球団が守った行に出ない（出たら作戦か手動の球として扱う）と書く。`aim`・`hitRun`・手動の打撃は攻める側の指示で、相手の球団が守った行にだけ付く（この命令は返さない）と書く | 中1 |
| R2 | 配球サイン・ウエストの行の `source` は、コード（D6）のとおり 'M' と書き、その根拠（最初のサインがいつも指示の範囲の中）を短く書く。見分けは `exception` で行う、を残す | 中2 |
| R3 | 監督の作戦の球の行の形を書く：`reason` 空・`reject` 0・首振り無し、`req`（範囲の中の第1候補）と `ag` は指示の範囲の中。生中継のウエストはその打席の全部の球にかかる | 軽3 |
| R4 | `cut` の「行」を「`rows` の長さ（両球団の行・守備の球団が無い行もふくむ）」にする。NOT_READY を「`team` を省いたとき・null のとき・自分の球団と同じとき。自分の球団が無いセーブで `team` を渡すと NOT_MY_TEAM」にする。節の見出しに 2b-6 を足す | 軽4 |
| — | 道具：`道具/fix_readme_2b6.py`（直す所が README にちょうど1か所でなければ止まる） | — |

### 1.1 直さないで、見つけたこととして報告するもの（次のコードの版の候補）
- F1・F2（第2段.2b-5 の報告 §1.1）はそのまま。
- F3：本体のモジュールの注（D7。109538 行）は、コードと合わない。コードを変える版で注を直す（この版はコードを変えない）。

## 2. 試験と合格の基準（headless161。比べる相手は headless159）
| 番号 | 試験 | 合格の基準 |
|---|---|---|
| B6-T1 | 組み立て | headless161 と headless159 で、ちがうファイルは README.md だけ（ほかはバイト単位で同じ）。README の差は「## CI4 第2段.2b：」の節の中だけ（`fix_readme_2b6.py` が `FIX_2B6_OK` と直した数を出す） |
| B6-T2 | README の言葉 | 節に、R1〜R4 の言葉（道具 `ci4_own6.js` の `W` の一覧）があり、消す言葉（同じ道具の `Nn` の一覧：「行の `forced` が真になるのは、(1) 監督の作戦の球、(2) 相手のバント」「両球団の行の合計」「自分の球団が無いセーブでも NOT_READY」）が無い |
| B6-T3a | 配球サインの行（R1・R2・R3。白箱） | 同じセーブ（pq_state.json・2 試合進めた所・種 31）で生中継を始め、2 打席目以降で自分の球団が守る最初の打席の前に、**試験の道具がエンジンの中の `V.cmd.sign` を 7 にし**（ヘッドレスの命令には配球サインが無いので、ブラウザの配球サインと同じ値を直接入れる。ゲームの命令ではない）、自分の球団が守る次の打席の前に 10、その次の打席の前に null にもどす。終わった試合の答えで：その2打席の自分の球団の行がそれぞれ1つ以上あり、**どれも** `exception` 'MANAGER'・`source` 'M'・`forced` 真・`req` と `ag` のコースが指示のコース（7 か 10）・`reject` 0・`reason` 空。試合の中で MANAGER の行はその2打席だけ。`source` が 'C' か 'P' で MANAGER の行が 0 |
| B6-T3b | 狙い球・進塁打の行（R1。白箱で記録を読む） | 同じ条件で、2 打席目以降で自分の球団が打つ最初の打席に `aim:'st'`・`hr:true`、自分の球団が打つ次の打席に `aim:null`。終わった試合の記録（`S.ai1035.recent` のその試合の `rows`。道具が直接読む）で、その打席の行が1つ以上あり、どれも `team` が相手の球団・`forced` 真。その行の `id` が、getOwnSignHistory の答えの行に1つも無い |
| B6-T3c | 指示なしの行（R1） | 別に開いた実行で、指示なしで1試合ずつ 15 回進め、新しく入った自分の球団の試合の行を集める。(i) `source:'M'` の行は MANAGER か MANUAL だけ、(ii) MANAGER・MANUAL でない `forced` 真の行は、どれも `source` 'C' か 'P'、`exception` が null・'CENTER-02'・'FORK-HIGH' のどれか、`k` が ball・foul・inplay のどれかで、inplay なら `result` が 'BUNT'（バントの球の必要条件。engine 3520〜3524 行）。行が 0 なら UNVERIFIED |
| B6-T4 | 非干渉 | same_hl（161 と 159）SAME-ALL PASS。ci4_quick の答えを 159 と比べて（比べない欄は ms だけ）ちがう所 0 |
| B6-T5 | 前の試験の回しなおし | `ci4_own2.js`〜`ci4_own5.js` を 161 と 159 で回し、合否がちがう所は own5 の B5-T2 だけ（161 では消した言葉のため FAIL になりうる。そのときの「足りない言葉・残った言葉」が R1〜R4 で直した言葉だけ） |
| B6-T6 | 回帰 | コードと HTML が変わらないので、ゲーム全体の回帰試験は第3段.2（O57zg2）の S32-T10 の結果をそのまま使う（この版で新しく回さない）。CI4 の道具（fix2・memo）を 161 で回し、159（第2段.2b-5 の出力）と合否がちがう所 0 |
| B6-T7 | 独立した審査 | B5-T7・J-T11 と別の審査役に、差・README の節・§0 のコードの確かめ（抜き書き）・試験の出力・B5-T7 の返事を渡す。基準1〜6（B5-T7 と同じ）で指摘「重大」「中」0 件、結論 ship |

## 3. 進め方
1. headless159 を写して headless161 を作り、`fix_readme_2b6.py` を当てる。
2. 試験の列 `道具/b6_lane.sh`（heavy.sh で順に。出力は `$S/out/b2b6/a`）を回す。判定は `道具/judge_b6.py`。
3. 報告を書き、B6-T7 を頼む。納品。

## 4. 試験の前の訂正
- B6-T5・B6-T6・B6-T4（ci4_quick）の 159 の側は、第2段.2b-5 の列の出力（`$S/out/b2b5/a` の `*_159.json`。同じ道具・同じ引数・同じセーブ）を使い、この列では 161 だけを回す（159 は第2段.2b-5 から変わっていない）。
- B6-T5 の own5 の B5-T2：161 で FAIL になるときに足りなくてよい言葉は「両球団の行の合計」（R4 で消す）と「2b-5 で説明を直した」（R4 で見出しが「2b-5・2b-6 で説明を直した」になる）だけ。残った言葉は 0。own3 の I-T6・own4 の J-T4 は、159 でも FAIL（第2段.2b-5 の報告）なので、合否が同じなら合格（足りない言葉も判定の出力に出す）。
- B6-T1 の「直した数」は道具の `FIX_2B6_OK 7`（7 か所。見出し・`cut` の2か所・配球サイン・`forced` の文・NOT_MY_TEAM・NOT_READY）。

## 5. 試験の結果を見たあとの追加
- `own6_161`（B6-T2・B6-T3）は 02:54:03 に出力（`own6_161.json`・`own6_161.log`）を書き終えて `CI4B6_DONE 5 PASS 0 FAIL 0 UNVERIFIED` を出したが、node が終わらなかった（`ci4_own6.js` の終わりに `process.exit` が無く、ヘッドレスのエンジンの時計の処理で node が待ちつづけた見こみ）。出力は書けていたので、02:58 にその node だけを止めた（列の記録は `EXIT own6_161 143`）。判定は出力の JSON を読むので、この止め方は結果に関わらない。列のつぎの試験から先は、ふだんどおり進んだ。道具は直していない（直すなら、終わりに `process.exit(0)` を足す。判定は変わらない）。
