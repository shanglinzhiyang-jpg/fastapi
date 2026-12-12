# DOT-NPB　AI専用ヘッドレスモード（第一版・O53：分析・表彰・オフシーズンの操作・選手の移動・チームの設定・育成・全球団の一球の記録・乱数の分離とセーブの再現性・1試合単位の進行・試合采配・常駐・完全な復旧つき）

ブラウザを使わずに、ゲームと同じ野球エンジンを Node.js で動かすための道具です。
別の簡単なシミュレーターは作っていません。ゲームの HTML から野球の本体（NPB_factory）をそのまま取り出して動かします。
画面・音・アニメーションは動かしません。それ以外の部分（試合の判定・乱数の順番・監督AI・配球AI〈捕手リードAI 1035 FINAL〉・疲労・球場・ラッキーゾーン・記録・表彰）はゲームのままです。

## いるもの

- Node.js 18 以上（試験は Node.js 22 でしています）
- 追加のインストールはいりません（npm install は不要）

## ファイル

| ファイル | 中身 |
|---|---|
| `headless-cli.mjs` | コマンドライン（JSON を入れて JSON を受け取る） |
| `headless-api.js` | 操作の本体（Node.js から `require` して使うこともできる） |
| `headless-env.js` | ブラウザの代わりの最小の土台（画面なし・種つき乱数・決まった時計） |
| `headless-build.js` | ゲームの HTML から `engine.js` を作る |
| `engine.js` | 野球エンジン（`dot-npb.O51.html` から自動で作ったもの） |
| `samples/` | コマンドの例 |
| `ai-manager.mjs`・`ai-direct.js`・`ai-offseason.js`・`ai-roster.js`・`ai-team.js`・`ai-dev.js`・`ai-analytics.js` | AI DIRECT COMMAND 1.8（AI が監督としてプレイするための統合コマンド。オフシーズンの操作は `ai-offseason.js`、選手の移動は `ai-roster.js`、チームの設定は `ai-team.js`、育成は `ai-dev.js`、分析は `ai-analytics.js`。説明は `AI_DIRECT_COMMAND.md`） |
| `headless-live.js` | 試合采配（試合の途中の継投・代打などの指示・判断を求める場面の通知・試合途中からの再開）の部品（`headless-api.js` が使う） |
| `headless-trial.js` | 試行・再試行・確定（試合の結果の条件を決めて、写し1つから何度も試す。納品129〜）の部品（`headless-api.js` が使う） |
| `headless-campaign.js` | 複数条件同時達成AI（キャンペーン：条件に重みをつけ、期間の残りから逆算して、試行の中から選んで1試合ずつ確定する。区切りから再開できる。納品130〜）の部品（`headless-api.js` が使う） |
| `ai-campaign.js` | AI DIRECT COMMAND の `campaign-*`（`headless-campaign.js` を呼ぶ） |
| `ai-server.mjs` | AI DIRECT COMMAND の常駐の形（標準入出力に1行1つの JSON。エンジンを読みこんだまま命令を待つ） |
| `pdb.js` | 分析の記録（全球団の一球・打席・試合の個人成績）を読む部品（`ai-analytics.js` と `headless-api.js` が使う） |
| `schemas/` | AI DIRECT COMMAND の応答の JSON スキーマ・キャンペーンの条件の JSON スキーマ（`campaign-1.0.schema.json`） |

AI（ChatGPT・Claude）に遊ばせるときは、まず `AI_DIRECT_COMMAND.md` を読ませてください。`node ai-manager.mjs advance-month --report full` のように、1つのコマンドで進行・集計・保存まで行います。

ゲームの HTML を新しくしたときは、エンジンを作り直します（納品の zip では、ゲームは1つ上のフォルダの `dot-npb.html`）。

```
node headless-cli.mjs build ../dot-npb.html
```

## まず動かす（1995年阪神・ラッキーゾーンあり・固定打順・月末まで）

```
node headless-cli.mjs run --input samples/01_hanshin1995_month.json --out result.json
```

1つのコマンドで、次のことを順に行います。結果を `result.json`（と画面）に出し、セーブを `kurose1995.json` に書きます。

1. `newSeason`：阪神（T）を1995年の顔ぶれにして、ラッキーゾーンありで始める
2. `setLineup`：打順を固定する
3. `advanceMonth`：月末まで進める

1995年の顔ぶれがあるのは、いまは阪神（T）と西武（L）だけです。ほかの球団は2004年なので、ペナントは「2004年のペナント・阪神だけ1995年の顔ぶれ」になります（結果の `warnings` にもそう出ます）。

続きは、同じセーブを使う命令ファイルを渡すだけです（`samples/02_next_month.json` など）。

## 命令ファイルの形

```json
{ "save": "kurose1995.json", "command": "advanceGames", "requestId": "r-001", "args": { "n": 10 } }
```

または、いくつかの命令を順に実行するときは次の形です。

```json
{ "save": "kurose1995.json", "commands": [ { "command": "advanceMonth" }, { "command": "getState" } ] }
```

- `save`：セーブのファイル。あれば最初に読みこみます（`newSeason` から始めるときは読みこみません）。状態を変える命令がすべて成功したら、最後にセーブします。「状態を変える命令」は、ヘッドレスの本体（headless-api.js）の表 `WRITE_CMDS` のものです（`setPhysicsMode` をふくむ。P7 から：前はコマンドラインが古い表を別に持っていて、`setPhysicsMode` だけを実行してもセーブされませんでした）。読むだけの命令・`setPhysicsTrace`（打球ごとの記録の切りかえ。メモリだけでセーブに入らない）・試合采配（`live…`）の命令だけのときは、セーブを書きかえません。`node headless-cli.mjs commands` は本体が受けつける命令をすべて出します。
- `requestId`：同じ ID の命令は二回実行しません（`DUPLICATE` のエラーを返します）。セーブに最近の200件を残すので、読みこみ直しても効きます。
- `seed`：乱数の種。省略するとセーブに書いてある種を使います（新しく始めるときは 1）。
- エラーになったら、その命令の前の状態にもどします。セーブも書きかえません。

すべての命令は `{ "ok": true, ... }` か `{ "ok": false, "error": { "code": "...", "message": "..." } }` を返します。

## 命令の一覧

| 命令 | args | すること |
|---|---|---|
| `newSeason` | `team`・`year`（その球団の顔ぶれの年）・`leagueYear`（全球団の年）・`luckyZone`（true / false / "auto"）・`games`（130・135・140・143・144・146・"auto"）・`doubleHeader`・`ceDH`・`extraInnings`（延長戦のイニング数 12〜18。既定12） | 新しいペナントを始める |
| `loadSave` | `path` | セーブを読む（ブラウザ版のセーブ〈ゲームの状態だけの JSON〉も読める） |
| `exportSave` | `path` | セーブを書く（一時ファイルに書いてから名前を変える＝途中で止まっても壊れない） |
| `getState` | — | 日付・試合数・成績・順位表 |
| `getRoster` | `team` | 選手の一覧（選手ID・守備位置・けが） |
| `setLineup` | `team`・`lineup`（9人の選手ID）・`positions`（守備位置の配列・省略可）・`nodh`（DHなしの8人・省略可） | 打順を固定する（DHなしの試合は DH の選手を抜いた8人・投手は9番） |
| `setPolicy` | `team`・`policy`：`rotation`（投手IDの配列）・`closer`・`lineup:"auto"`・`nextStarter` | 起用の方針 |
| `advanceGames` | `n`・`stop`（"atLeast" か "atMost"） | n試合進める（下の「進め方の単位」） |
| `advanceMonth` | — | 月末まで進める（次の日が翌月になるところで止まる） |
| `advanceTo` | `date`（"YYYY-MM-DD"・"MM-DD"・"seasonEnd"） | その日まで進める |
| `finishSeason` | — | レギュラーシーズンの終わりまで |
| `finishPostseason` | — | ポストシーズンと年間表彰まで |
| `runAwards` | — | 年間表彰（まだならそこまで進める。二回目は決まったものを返す＝二重に表彰しない） |
| `getAwards` | `year` | 表彰の記録。O43 から、年間表彰の `seasons[].spx` にスポンサー特別賞・オリジナル賞の結果が入る |
| `getBody` | `id`（選手）または `team`（球団・`"all"`）・`farm`（二軍もふくめる）・`days`（日ごとの記録の数・30まで） | 疲労・部位ごとの体の状態・体調の記録（BODY 1.0。下の「体の記録」）。読むだけ |
| `getScenario` | — | 球団のシナリオ（監督モード・修正47）の状態：題名・難易度・ルート・章ごとの目標と結果・ボーナス目標・リベンジを選べるか（選べないときは理由）・これまでのシナリオ。読むだけ（下の「シナリオとリベンジ」） |
| `scenarioSetup` | `difficulty`（`normal`・`hard`・`legend`）・`route`（`getScenario` の `setupOptions.routes` の id・省略でルートなし） | シナリオの難易度とルートを決める（ゲームの画面で就任したときに選ぶもの。1回だけ） |
| `scenarioRevenge` | `choice`（`accept`＝リベンジする・`decline`＝シナリオを終える） | 失敗に終わったシナリオのリベンジを選ぶ（翌年の開幕まで。ゲームの画面のシナリオのカードで選ぶもの） |
| `setPhysicsMode` | `mode`（`legacy`・`shadow`・`physics-v1`）・`extras`（P5・O57n から。`["bunt","doubleoff"]` か `"bunt,doubleoff"`。`[]` で外す。渡さないと physics-v1 のままなら今の extras を保つ） | 打球の物理のモード（BASEBALL PHYSICS 1.0。下の「打球の物理」）。`physics-v1`（P3-2・O57g から）はインプレーの打球の結果を物理で決める（選んだ人だけ）。`extras`（追加プレー）は physics-v1 のときだけ選べる。知らないモード・知らない追加プレー・legacy／shadow での extras は `BAD_ARGS`、`physics-v1` の部品がない古い版では `NOT_SUPPORTED` で断り、何も変えない。書きこみの命令（エラーなら元にもどる） |
| `getPhysicsStatus` | — | いまのモード・物理の版（`commitModel`＝physics-v1 のモデルの版。P4・P5 は `bp-1.0-p4`、P6（O57o）から `bp-1.0-p6`、`mapModel`＝能力・特殊能力の写像の版）・記録の包みがついているか・物理で結果を決めているか（`decides`）。P5 から `extras`（選んでいる追加プレー）・`extrasModel`（`bp-1.0-p5`）・`extrasNames`（選べる名前）。読むだけ |
| `getPhysicsSummary` | — | shadow の記録の集計（`commit` の欄：physics-v1 で物理が決めた打球の数・ファウル・結果のコード・対象外の数と理由・反映の失敗・N を持たない試合で旧経路にした打球の数 `legacyRoute`。`play` の欄：P3-1 の守備・送球・走者・裁定の解決と旧判定のくらべ。打球の数・有限か・時間・打球の速さ／角度／方向の分布・物理の終わり方・旧判定との対応・本塁打の比べ・試合の種類ごと。P4 から `map` の欄：能力・特殊能力などを物理の入力へ写した打球の数・上限で切った数 `clipped`・守備の写像 `fld`・グラブ `glove`・仮想の風の換算）。P5 から `extras` の欄：物理で決めたバントの数（種類ごと・結果の分類ごと・旧方式の式の見込み `legacyExpected`・打球の生成 `gen`・失敗 `err`）と帰塁のプレー（`doubleoff`：候補・送球・アウト・悪送球）。読むだけ |
| `getContactLog` | `limit`（1〜1000・既定50）・`offset`・`onlyDiff`・`batter`（選手のIDか名前）・`kind`（`R`＝公式戦など） | shadow の1球ずつの記録（`play`：P3-1 の解決。担当の野手・アウト・生還・終わりの塁・違いの理由。P4 から `map`：その打球に写した量と内訳 `parts`・上限で切った量 `clip`・理由 `why`）。読むだけ |
| `setPhysicsTrace` | `on`（`true`・`false`。必須） | P6 から。打球ごとの記録（`getContactLog` の中身）を残すかの切りかえ。**メモリだけの設定でセーブに入らない**。試合の結果・成績・`getPhysicsSummary` の集計は変わらない（BP-138 の容量・速さの比較のため）。`false` にすると、それまでの打球ごとの記録も消える。既定は `true`（ヘッドレスを作ったとき）。セーブを読みこんでも、この設定は変わらない |
| `getExtrasLog` | `limit`（1〜1000・既定50）・`offset`・`type`（`sac`・`safety`・`squeeze`）・`kind`（`sh`・`sh_e`・`sh_fc`・`fc`・`pop`・`out`・`roe`・`hit`） | P5：物理で決めたバントの1つずつの記録（打球の生成・解決・記録の分類・アウト・生還・帰塁）。メモリだけ（セーブに入らない・最大300件）。読むだけ |
| `getPhysicsCoverage` | — | まだできていないことの一覧（物理の計算 P1・比較 P2・1つのプレーの解決 P3-1 の `play`・physics-v1 の単一コミット P3-2 の `commit`・P4 の写像 `map`・P5 の追加プレー `extras`：版・名前・項目・係数）。読むだけ |
| `getPhysicsCalibration` | — | P6 から。物理の係数の台帳（仕様書29章）：校正の対象の4つの表（`BP2_GEN`・`BP_PARAM`・`BP3_K`・写像の `BPM_K`）のすべての係数について、今の値・P6 の前の値・版・出どころの質（`rule`・`assumed`・`calibrated`・写像は `derived`＝旧方式の式から写した値）・校正の回（`round`：1 か 2）・範囲・用途・根拠・変えた者。`check`（表の値と台帳が合っているか）・`cfgHash`（P6 の前と後の設定のハッシュ）。校正の基準は legacy（同じ版・同じ年代・同じ球団・同じ種）のシーズン成績で、実際の NPB の打球の測定値ではない。読むだけ（乱数・状態は変わらない） |
| `getSponsorAwards` | — | スポンサー特別賞・オリジナル賞の途中経過（いまの記録で選んだ見こみ。62賞。下の「スポンサー特別賞・オリジナル賞」） |
| `advanceUntilDecision` | — | 自分の試合がある日の前まで進め、その日の試合と予告先発・ローテーションを返す |
| `applyDecision` | `action`：`starters`（その日の試合ごとの先発の配列）・`starter`・`lineup`・`closer` | 采配を入れて、その日の試合を行う |
| `getPlayerStats` | `team`・`kind`（"bat" / "pit"）・`ids`・`minPA`・`minOuts`・`sort`・`limit` | 選手の成績（打撃：打率・出塁率・長打率・OPS・WPA・RE24。投手：防御率・WHIP・FIP・xFIP・K-BB%・HR/9・WPA・LI など）。O40 から、投手に `tempo`（投球の間合い）、打球を処理した選手に `defenseReaction`（守備の反応時間）がつく（下の「間合いと守備の反応時間」） |
| `getTeamStats` | `team` | 球団の成績 |
| `getGameHighlights` | `types`・`limit` | 見どころ（逆転・サヨナラ・満塁本塁打・大量得点と失点・延長・完封・連勝と連敗） |
| `getPitchLog` | `gameId` | 1球ずつの配球ログ（捕手の要求・投手の提案・合意した球・理由・首振り）。自分の試合だけ |
| `getFanVotes` | `year`（省略するとすべての年） | 球宴のファン投票の記録（O40 から）。`votes` は年ごとの配列で、`st` の 1・2 が中間発表、3 が最終結果。`res` はリーグ（C・P）→部門→[選手ID, 票数] の上位（外野手は5人・ほかは3人）。`fan` はファン投票で選ばれた選手。`nm` は選手ID→[名前, 球団]。O39 のエンジンでは `NOT_AVAILABLE` |
| `getCatcherAnalysis` | `team`（省略すると全球団）・`minPitches`（既定 100）・`detail`（false で組み合わせとカウント別を省く） | 捕手リードの分析（O41 から・今季）。捕手ごとに、捕手別防御率（`era`）・`lr`・要求球の実行率（`asRequested`）・意見の不一致（`disagree`）・首振り（`shake`）・決め球成功率（`putaway`）・読まれやすさ（`predictability`）・打たれた打席の責任の割合（`responsibility`）・投手との組み合わせ（`pairs`）・カウント別の要求（`counts`）。下の「捕手リードの責任分析」 |
| `getLineupAnalysis` | `team`（省略すると自分の球団）・`minPA`（選手の表の最低打席・既定 20）・`lineups`（模型で比べたい打順の配列・省略可） | 打順の機能性（O42 から・今季）。打順ごとの働き（`slots`）・出塁から次の打者の打点へのつながり（`chain`）・だれの出塁をだれが還したか（`links`）・チャンスを作った人と途切れさせた人（`batters`）・最近の試合の先発の打順（`current`）・代わりの打順の比較（`compare`・模型） |
| `compareLineups` | `lineups`（9人の選手IDの配列を1〜6個）・`days`（1〜30・既定 9）・`seeds`（乱数の種の配列・既定 [11, 22, 33]）・`includeAuto`（false で「監督AIのまま」を省く） | 代わりの打順の比較（ゲームと同じエンジン）。今の状態を作業用のゲームに写し、打順だけを変えて days 日進めた得点・失点・勝敗を、打順と種ごとに返す。今のゲームの状態とセーブは変えない |

| `getOffseason` | — | オフシーズン（O46〜）：判断待ちの一覧（案件ごとの key・期限・何もしなかったときのゲームの処理・使う命令の例） |
| `getOffseasonList` | `what`：`draft`・`fa`・`compensation`・`renewal`・`posting`・`active-draft` | オフの一覧（読むだけ）：ドラフト候補・FA・補償・契約更改（査定額・下限）・ポスティング・現役ドラフト |
| `offseasonAction` | `action`：`type`（`draft.investigate`・`draft.board`・`draft.negotiate`・`fa.stay`・`fa.offer`・`fa.withdraw`・`comp.protect`・`comp.select`・`renew.offer`・`renew.auto`・`renew.offerAll`・`renew.approve`・`renew.arbitration`・`posting.decide`・`back.offer`・`adraft.submit`・`adraft.auto`・`adraft.withdraw`・`adraft.pref`・`adraft.round2`）と、その操作の引数 | オフの操作（ゲームの画面のボタンと同じ関数）。引数は `AI_DIRECT_COMMAND.md` のコマンドと同じ意味 |
| `getRosterList` | `what`：`roster`・`trade-offers`・`trade-eval`・`trade-recs`・`foreign`・`freeagents`・`waivers`・`release`・`ikusei`・`retired`・`plan` | 選手の移動の一覧（O47〜・読むだけ。ただし `trade-recs` はゲームと同じく乱数を使うので `rosterAction` の `trade.recs` を使う） |
| `rosterAction` | `action`：`type`（`roster.swap`・`trade.propose`・`trade.recs`・`trade.accept`・`trade.decline`・`foreign.open`・`foreign.scout`・`foreign.ask`・`foreign.sign`・`foreign.support`・`release.notify`・`waiver.post`・`waiver.claim`・`freeagent.offer`・`ikusei.promote`・`ikusei.resign`・`ikusei.release`・`ikusei.offer`・`ikusei.draftCount`・`retire.make`・`retire.back`・`retire.mode`・`retire.free`・`plan.note`） | 選手の移動の操作（入れかえ・トレード・外国人・戦力外・ウエイバー・自由契約・育成・引退・来季の構想のメモ） |
| `getTeamList` | `what`：`bullpen`・`bench`・`leaders`・`staff`・`settings` | チームの設定の一覧（O48〜・読むだけ）：投手の状態（登板できるか・連投・球数）・控え・リーダー・コーチ・いまの設定 |
| `teamAction` | `action`：`type`（`bullpen.win`・`bullpen.long`・`bullpen.mop`・`bullpen.limit`・`bullpen.streak`・`bullpen.multi`・`bullpen.lr`・`bullpen.setup`・`pitcher.convert`・`bench.catcher`・`bench.ph`・`bench.noPh`・`bench.def`・`bench.lock`・`rest.player`・`rest.pitcher`・`rest.mode`・`leaders.captain`・`leaders.chairman`・`leaders.pitcherCaptain`・`leaders.role`・`leaders.mentor`・`staff.offer`・`staff.swap`・`staff.release`・`staff.ken`・`staff.extend`・`settings.clear`） | チームの設定（継投の役割・球数・連投・回またぎ・左右・転向・正捕手・代打と守備固め・休養・リーダー・コーチ）。試合の中の判断に入る |
| `getDevList` | `what`：`players`・`camp`・`levels` | 育成の一覧（O49〜・読むだけ）：選手ごとの能力と重点・キャンプのメニュー・二軍と三軍の方針 |
| `devAction` | `action`：`type`（`dev.focus`・`dev.farm`・`camp.plan`・`camp.clear`・`camp.facility`・`camp.policy`・`t3.set`・`t3.move`・`fall.pick`） | 育成の操作（重点育成・二軍の出場の方針・キャンプの選手別メニュー・施設・春季キャンプの方針・三軍・秋季／冬季リーグ） |
| `getRecent` | `player`（ID か名前）または `team`・`games`（"5,10,20" が既定）・`players`（true で球団の選手全員）・`year` | 直近の試合の成績（O50〜・読むだけ）。記録は O50 以降のヘッドレスで行った公式戦（下の「分析の記録」） |
| `getSplits` | `player` または `team`・`as`（"batter" / "pitcher"）・`by`（"type,course,zone,count,side,inning,runners"）・`from`・`to`・`vs`・`year` | 球種別・コース別などの打率・被打率・OPS と、1球の集計（O50〜・読むだけ） |
| `searchPitches` | `pitcher`・`batter`・`catcher`・`team`・`batTeam`・`type`・`zone`・`course`・`count`・`balls`・`strikes`・`inning`・`outs`・`runners`・`side`・`k`・`result`・`velMin`・`velMax`・`source`・`shake`・`missed`・`from`・`to`・`lastGames`・`limit`・`page` | 全球団の一球単位の配球の検索（O50〜・読むだけ） |

`advanceGames`・`applyDecision` などの結果には、進んだ試合の一覧（スコア・先発・実際に使った打順）がつきます。

## 分析の記録（O50〜）

- ヘッドレスで公式戦の試合が終わるたびに、全球団の試合を1試合1ファイルで `logDir/pdb/` に残します（コマンドラインは `<セーブ名>.logs/pdb/`、AI DIRECT COMMAND は `<セーブ>.logs/pdb/`）。1球ずつ（球種・コース・球速・カウント・捕手の要求と合意・結果）・打席ごと・試合の個人成績が入ります。セーブには試合の一覧と指紋だけが入ります。
- 記録しても試合は変わりません（乱数・時計を使いません）。`logs: false` のときは記録しません。ブラウザ版では記録しません。
- `getRecent`・`getSplits`・`searchPitches` で読みます（読むだけ）。セーブの一覧にあって指紋が合う試合だけを使い、`coverage` に記録がある試合の数を返します。セーブを移すときは `pdb/` も一緒に移してください。

## 進め方の単位（大事）

ゲームは「1日」ずつ進みます。ゲームの1日は日程の3日ぶんで、自分の球団の試合が2〜3試合あることがほとんどです（ブラウザ版の「次の日へ」と同じ）。

- `advanceGames` の既定（`stop: "atLeast"`）は、n試合以上になった日で止まります。1〜2試合多く進むことがあります（`warnings` に出ます）。
- `stop: "atMost"` にすると、n試合をこえる日の前で止まります（少なくなることがあります）。
- 1試合ずつ先発を決めたいときは、`advanceUntilDecision` → `applyDecision` を使います。`starters` に、その日の試合の順に先発を並べます（`null` は監督AIのまま）。雨で中止になった試合があっても、行われた試合に順番に当てます。残った指定は取り消して、結果の `cancelledStarters` と `warnings` で知らせます。指定した投手がけがで使えなかったときは、`starterLog` に理由が出ます。

## 間合いと守備の反応時間（O40・推定の記録）

ゲームの試合の計算には「時間」がありません。そこで、選手と場面から決める模型で、1球・1打球ごとに推定の値を記録しています（`estimated: true`）。試合の結果には影響しません（O39 と O40 で、同じ種なら試合の結果は同じ）。公式戦だけ・全球団の試合です。

- `tempo`（投手）：前の球から次の球までの秒数。各打席の初球はふくめません。`pitches`（数えた球数）・`avg`（平均）・`empty`（走者なし）・`runners`（走者あり）・`lateClose`（終盤の接戦）・`afterShake`（首振りのあと）・`longest`（最長）・`dist`（12秒未満・12〜15秒・15〜20秒・20秒以上の球数）。
- `defenseReaction`（野手と投手）：前に飛んだ打球を処理した選手の、最初の一歩までの秒数。`chances`（打球の数）・`avg`（平均）・`outs`・`hits`・`errors`・`outRate`・`ground`（ゴロ）・`fly`（フライ）・`liner`（ライナー）・`mainPos`（いちばん多く守った位置）。

## 捕手リードの責任分析（O41・推定）

「打たれた＝捕手のリードが悪い」とは判定しません。捕手リードAI 1035 FINAL が1球ごとに出す予測失点（いちばん良い球・捕手の要求・合意した球・実際に決まった場所）から、1打席の結果を分けます。足すと、打席の結果の失点の見こみと、打席の最初のいちばん良い見こみの差にぴったり一致します。

- `responsibility`：打たれた打席（安打・四死球・失策）で、結果を悪くした分の割合。順に [捕手の要求, 投手の選択（首を振って自分の球にした分）, 投手の制球（狙いから外れた分）, 打者・運, 守備（失策の打席）, ベンチ（ベンチの指示・手動で決めた球）]。サインを投手が出した球の要求の分は「投手の選択」に入れます。
- `lr`：同じカウントのリーグ平均の捕手とくらべて、要求の良し悪しで防いだ失点（＋が良い）。全部の捕手の和はほぼ0です。
- `asRequested`：捕手の要求と同じ球種・同じコースに投げた割合。`disagree`：投手がいちばん投げたい球種と、要求の球種が違った割合。`putaway`：2ストライクに追いこんだ打席でアウトにした割合。`predictability`：カウントごとに捕手のいちばん多い要求球種を張れば当たる割合（高いほど読まれやすい）。
- どれも AI による推定値です（`estimated: true`）。公式戦・全球団・今季だけで、O41 より前の試合の記録はありません。

## 打順の機能性と、代わりの打順の比較（O42）

- `chain`：打順ごとに、出塁した回数（`reach`）と、その走者を次の打者が還した数（`byNext`）・2人あとが還した数（`byNext2`）・自分で還した数（本塁打・`self`）・それ以外（`byOthers`）。`nextRate` は次の打者が還した割合。
- `batters`：`made`（チャンスを作った：出塁したか、走者を得点圏に進めた）・`killed`（得点圏に走者がいて2アウト前に凡退し、点が入らなかった）・`ends`（走者を残してイニングを終わらせた）・`net`（作った − 途切れさせた − 走者を残して終わった）。
- `compare`（模型）：今季の打撃成績（安打の種類・四死球・三振・ゴロとフライ・併殺・走塁）から作った模型で、打順だけを変えて9回の試合を3000回くり返した1試合の得点の見こみ。案は、今の打順（最近の試合の先発）・出塁率の高い順・OPSの高い順・強い打者を1・2・4番に（統計の考え方）と、`lineups` で指定した打順。どの案も同じ乱数で比べ、何度やっても同じ数字です。延長・盗塁・代打・相手投手のちがいは入れないので目安です（0.05点より小さい差はほとんど差がない）。ゲームの乱数と状態は変えません。
- `compareLineups`（ゲームと同じエンジン）：模型ではなく、ゲームの試合のエンジンで実際に進めて比べます。1つの打順・1つの種ごとに作業用のゲームを作るので時間がかかります（目安：ゲームの1日あたり約1.6秒。3つの打順×3つの種×9日で約2〜3分）。試合の数が少ないと運の差が大きい（1試合の得点のばらつきは約3点）ので、days と seeds を増やすほど確かになります。

## スポンサー特別賞・オリジナル賞（O43〜O45）

- 仕様書の66賞のうち、ゲームに記録がなく選べない10賞（11・36・39・43・44・47・49・59・61・62）は外しました（O45）。スポンサー特別賞56賞とオリジナル賞6賞の、合わせて62賞です。賞の番号は仕様書の番号のままです。
- 結果は賞の番号ごとに、リーグ（`C`・`P`）の結果が入ります。トップオブマスター賞（69）だけは球団の記号ごとです（`C` は広島東洋カープ）。
- 1つの結果：`st`（`ok` 確定・`prov` 暫定・`sim` 模擬投票・`none` 該当なし・`hold` 保留）・`n`（候補の数）・`top`（上位3件：`nm`・`ids`・`score`・`parts`［項目・配点・百分位・記録］）・`missing`（記録のない項目）・`note`（簡易版・模擬などの注記）・`why`（選考理由）。
- 選考の方法は仕様書の共通選考ルールのとおりです（百分位の100点満点・資格の換算・縮約・保留と暫定・同点）。守備と走塁の賞は簡易版、ファン投票の賞は模擬投票です。記録が足りないときは `hold` で、足りない記録を `missing` と `note` に出します（63 清水建設は前年の順位が必要なので2年目から）。

## 乱数の分離・セーブ・読むだけの命令（O51〜）

- 試合の計算はゲームの乱数、記事・ニュース・新聞・SNS の文は演出用の乱数（セーブの `N.fxr`）を使います。演出がどうなっても試合は変わりません。ただし、納品130a で例外を 1 つ見つけました：監督の休養（借金が 25・30・40・50 に届いた日に起きることがある）は、毎日の記事の処理（`critDaily`）の中で演出用の乱数で決まり、休養すると監督代行の采配の型（`L.mgr`）が変わって、その球団の打順・作戦が変わります。そのため、記事の出方が違うと、そのあとの試合が変わることがあります（エンジンは変えていません）。
- `exportSave`・`exportBrowserSave`・`saveText()`（セーブの中身を文字列で返す。ファイルに書かない）は、ゲームの状態・乱数・時計を変えません。何回セーブしても、そのあとの試合は同じです。セーブには、エンジンの中の記憶（`state.npb.__hm`）が入り、`loadSave` のときに戻ります。
- 読むだけの命令（`getState`・`getRoster`・`getPlayerStats`・`getTeamStats`・`getPitchLog`・`getGameHighlights`・`getCatcherAnalysis`・`getLineupAnalysis`・`compareLineups`・`getSponsorAwards`・`getFanVotes`・`getOffseason`・`getOffseasonList`・`getRosterList`・`getTeamList`・`getDevList`・`getRecent`・`getSplits`・`searchPitches`・`getAwards`）は、実行の前の乱数・時計・演出の乱数を覚えて、終わったら元に戻します（`roChanged` は、命令が乱数などを動かして元に戻した回数。ふつうは0）。

## 1試合ずつ・試合采配・常駐・復旧（O52〜）

- O53 修正14：二軍の試合を、同じ二軍リーグの球団どうしの本当の対戦にした（打席ごと。その日の一軍の節の数だけ）。順位・選手の成績はこの試合の結果。二軍の成績の配列（`S.farm[ID].b`・`.p`）は前の並びのまま後ろに、二塁打・三塁打・得点・死球・犠飛・犠打・盗塁死・併殺打（打者 9〜16）と、ホールド・完投・完封・打者・被本塁打・失点・与死球・球数（投手 10〜17）を足した。シーズンの終わりに選手ごとに `p.fxr[年]`（球団・リーグ・成績）を残す。表彰の記録 `A.id` に沢村賞（`X:sawamura`）・ファームMVP（`E:fmvp`・`W:fmvp`）の選手ID。
- O53 修正13：イニング単位のセーブ・復元。`liveInnings`（通ったイニングの頭の一覧）・`liveRestoreInning`（`{ "inning": 3, "half": "top", "rng": "fresh" | "same" | 数 }`：試合の前の状態から、そのイニングの頭の打席の前まで作りなおして止まる）・`liveExportInning`（そのイニングの頭から再開する記録）。`liveExport` に `innings`。ゲームのエンジンにも、試合采配の入力の記録とイニングの頭の写し（ゲームの画面の「イニングのセーブ・やり直し」で使う）。従来の打席判定（pitchEngine 0）の試合采配は、試合の処理の乱数を試合の種から作るようにした（記録から作りなおせるように。一球ごとの判定は変わらない）。
- O53 修正12：`liveResume` の既定は、作りなおした場面のあとの試合の乱数を新しい種に入れかえる（`{ "live": 記録, "rng": "same" | "fresh" | 数 }`。既定 fresh。入れかえた種は記録に `[打席, {"_reseed": 種}]` で残り、作りなおすと同じになる）。`liveStart` にも `rng`（既定 same）。`liveExport` は指示の記録の写しを返す（書き出したあとに采配を続けても、書き出した記録は変わらない）。
- O53 修正9〜11：外国人補強で9000万円以下の助っ人をいつも5人以上（修正9）・阪神の外国人野手の外れ助っ人（修正10）・先発の登板間隔（中2日・中3日・中4日）と緊急先発（修正11。`bullpen --sp-rest`・`--sp-rest-for`・`--emergency`・`--em-auto`、ヘッドレスの `hlTeamAct` の `rotation.rest`・`rotation.restFor`・`rotation.emergency`・`rotation.emAuto`）。どれも、使わないときの試合はこれまでと同じ。
- O53：エンジンを O53 のゲームから作りなおした（試合の結果は O52 と同じ。記録・表彰に選手のIDを残す・外野の試合数を1試合1回で数える・監督プレイでは選手としてのイベントを起こさない・スポンサー特別賞とオリジナル賞を経歴に入れる）。エラーのときの巻きもどしは、エンジンの記憶だけを戻す（セーブを開く処理は、新しいエンジンで途中再開するときだけ）。

- `advanceExactGames`（`{ "n": 3 }`）：自分の試合をちょうど n 試合進めます。1日に2〜3節ある日は日付を進めずに1節ずつ（ゲームの「次の試合へ ▶」と同じ）。1試合ずつ n 回と、n 試合を1回で、結果は同じです。
- 試合采配（ゲームの「試合采配」と同じ関数）：
  - `liveStart`（`{ "notify": ["need-pitcher","tired:100","late-close","pitcher-spot"], "plan": { "lim": 100, "off": "small", "win": [投手,投手,投手] }, "suggest": false }`）：自分の次の試合まで進めて試合を始め、最初の判断の場面（`decision`）で止まります。
  - `liveCommand`（`{ "command": { "pit": "p112" } }`。ほかに ph・pr・def・ibb・shift・plan・pitchout・bunt・steal・swing・hr・aim・auto・notify）：指示を入れて、次の判断の場面まで進めます。試合が終わると `done: true` と結果（`game.used` に実際に出た自分の選手）を返します。
  - `liveExport`：途中再開のための記録（試合の前の状態・通知の条件・指示の記録・いまの場面の指紋）。`liveResume`（`{ "live": 記録 }`）：新しいエンジンで同じ場面を作りなおして続けます。`liveStatus`・`liveAbort`（試合采配を始める前の状態にもどす）。
  - 通知の条件と指示の意味は `AI_DIRECT_COMMAND.md` の「試合采配」と同じです。
- 常駐：`ai-server.mjs`（`AI_DIRECT_COMMAND.md` の「常駐の形」）。
- エラーのときの完全な復旧：状態を変える命令がエラーになったら、ゲームの状態・乱数・時計・エンジンの中の記憶（1日・1試合の途中の記事の候補や表彰の材料もふくむ）を命令の前にもどします。1日・1節の処理の中でエンジンがエラーを記録して先へ進んだときも、命令のエラー（`ENGINE_ERROR`）にしてもどします。

## 試行・再試行・確定とメモリ（納品129〜）

試合を「写しを取る → 進める → 気に入らなければもどす」をくり返すときは、この命令を使ってください。写しは1つだけ、中身をヒープの外に持ちます。試行ごとに乱数の種を決めて記録するので、同じ写しから違う結果を試せて、選んだ試行をあとから作りなおせます。

| 命令 | args | すること |
|---|---|---|
| `trialBegin` | `compress`（省略＝外部の文字・`"utf8"`・`true`＝圧縮） | いまの状態の写しを1つ取る。試合采配・ほかの試行の途中は断る |
| `trialRun` | `games`（1〜30・既定 1）または `steps`、`rng`、`seed`、`cond`、`full` | 写しにもどしてから1回試す（1回目は写しのまま）。答えは試行の番号 `try`・使った種 `seed`・進めた自分の試合 `games`（`score` は［自分の得点, 相手の得点］）・条件を満たしたか `met` |
| `trialRetry` | なし | 写しの状態にもどす（次の `trialRun` も自分でもどすので、なくてもよい） |
| `trialUntil` | `trialRun` と同じ ＋ `maxTries`（既定 20）・`commit` | 条件 `cond` を満たすまで試す。満たした試行で止まる（`commit: true` ならそのまま確定）。満たさなければ `maxTries` 回で止まり、写しにもどす |
| `trialCommit` | `try`（省略＝いまの試行） | 試行を確定し、写しを離す。`try` に前の番号を入れると、写しからその種で作りなおして確定する（`rebuilt: true`） |
| `trialEnd` | なし | 写しにもどして、写しを離す（どの試行も残さない） |
| `trialStatus` | なし | 試行の回数・いまの試行・写しの大きさ・最近20回の記録 |
| `trial` | `trialBegin`＋`trialUntil` の args | 一回で：始める → 条件まで試す → 満たせば確定・満たさなければもどして終える（コマンドライン1回で使う形） |
| `releaseMemory` | なし | V8 が空いたまま手元に置いているヒープのページを OS に返す（読むだけ。状態・乱数は変えない）。`node --expose-gc` で起動したときだけ動き、そうでなければ `NO_GC`。試行をまとめて行ったあとに呼ぶと、プロセスのメモリ（RSS）が下がる（測った例：試行10回のあと 1063MB → 533MB、約0.3秒） |

- `rng`：`fresh`（既定。毎回新しい種）・`derive`（写しの乱数と試行の番号で決まる種。同じセーブなら毎回同じ並び）・`same`（写しのまま。ふつうに進めたときと同じ結果）・0 以上の数（その種）。種の入れかえは、試合采配の `rng` と同じく、エンジン全体の乱数の状態を種から作る方法で、ゲームの処理は変えません。
- `cond`：`win`（true＝勝ち・false＝負け）・`minMargin`（点差の下限）・`minRunsFor`（得点の下限）・`maxRunsAgainst`（失点の上限）・`minWins`（勝ち数の下限）・`noLoss`（負けなし）・`last`（true＝最後の試合だけで見る。既定は進めた試合のすべて）。Node.js から使うときは関数（`games => 真偽`）も渡せます。
- `steps`：試行の中で順に行う命令（`advanceExactGames`・`advanceGames`・`advanceUntilDecision`・`applyDecision`・`setLineup`・`setPolicy`）。例：`[{ "command": "setLineup", "args": {...} }, { "command": "advanceExactGames", "args": { "n": 1 } }]`。どれかが失敗したら写しにもどし、答えは `ok: false`・`restored: true`。
- 試行の途中は、試行の外で状態を変える命令（`advanceExactGames` など・`loadSave`・`newSeason`・試合采配）を `TRIAL_ACTIVE` で断ります（写しにもどすときに消えてしまうため）。読むだけの命令とセーブは使えます。
- 試行のあいだに書いた試合のログ・分析の記録（PDB）は、写しにもどすときに前の中身にもどします。
- コマンドライン：`{ "save": "x.json", "command": "trial", "args": { "games": 1, "rng": "derive", "maxTries": 30, "cond": { "win": true } } }` で、条件を満たせば確定してセーブします。命令の並び（`commands`）で `trialBegin`・`trialRun`・`trialCommit` を使うこともできます。確定しないで終わった試行は、試行の前にもどしてセーブしません（警告を出します）。

```js
const { DotHeadless } = require('./headless-api.js');
const H = new DotHeadless({ seed: 1 }); H.loadSave('x.json');
H.trialBegin();
const u = await H.trialUntil({ games: 1, rng: 'fresh', maxTries: 50, cond: { win: true, minMargin: 2 } });
if (u.met) await H.trialCommit(); else H.trialEnd();
```

### メモリについて（納品129で直したこと）
- **もれの原因と直し**：同じ同期の処理の中で「写し → 進める → もどす」を何百回もくり返すと、1回ごとにヒープが約4MB増えて減らず、2096MiB の上限では420回あまりで止まっていました。原因は、CI4 と配球理由のモジュールが使っていた `WeakRef` です（Node.js の V8 は、`WeakRef` を作った物・のぞいた物を、いまの同期の処理が終わるまで消しません。捕手リードAIの1試合ぶんの記録がループのあいだ全部残っていました）。`WeakRef` を `WeakMap` の番号に変えました（判定は同じ。試合の結果・乱数は変わりません）。今までどおり `_snapAll`・`_restoreAll` を直接使っても、もれません。
- **復元のあとに前の状態が残っていた件**：`_restoreAll` のあと、エンジンの「いまの状態」（`CUR_N`）と、1試合の中の一時の記録（`AWX_PA`・`CRES_P`。最後の試合の情報を持つ）が、次の日の処理・次の試合まで前の状態を指したままでした。そのため前の状態全体（このセーブで約44MB）が残り、復元のあとに読むだけの命令（AI DIRECT の疲労など）が前の状態を読んでいました。復元のときに、いまの状態に合わせる・空にするようにしました（読みこみと毎日の処理が同じことをしているので、試合の結果・乱数・セーブは変わりません）。
- **軽い写し**：`_snapAll({ compact: 'ext' })`（中身をヒープの外に持つ文字。ヒープ約0・外部約35MB。もどす速さは今までと同じ）・`{ compact: 'utf8' }`（外部約19MB。もどすのに約30ms多い）・`{ compact: 'deflate' }`（約6.5MB）。`_restoreAll` はどの形も読めます。`_snapAll()`（引数なし）は今までと同じ形（`st` の文字）。試合采配（`liveStart`）が持つ写しは `ext` にしました（`liveExport` の答えの形は今までと同じ）。
- **ログ・分析の記録をメモリに残す設定**（`logDir` なし・`logs` が既定のまま）：試合ごとの配球の詳細ログと PDB を、gzip にした Buffer で持ちます（前は物のまま持ち、1試合約0.76MB の JSON がたまりました）。読むと前と同じ中身を返します。長く動かすときは `logDir` を指定するか、`logs: false` にすると、メモリは増えません。
- **プロセスのメモリ（RSS）とヒープの差**：ヒープが200〜300MB でも、RSS は1.0〜1.3GB ほどになります。差の大部分は、V8 が試合の処理のあいだに広げて、GC のあとも空いたまま手元に置いているヒープのページ（256KB ずつ）です（測った例：RSS 1034MB のうち約530MB）。V8 は、プロセスが暇になったとき・メモリが足りなくなったときに返します。同期の処理を続けて暇がないときは、`releaseMemory` で返せます（`--expose-gc` が必要）。ヒープの上限を下げる（例：`--max-old-space-size=1024`）と、広げる量も小さくなります（測った例：同期のループで1000回の再試行のとき、上限 2096MiB で最大 RSS 1312MB、上限 1024MiB で 1081MB。どちらも1000回を終えた）。
- `errors` は新しい方の1000件、`requests`（requestId の重複の確認）は10000件まで持ちます（捨てた errors の数は `errorsDropped`）。
- 試行・再試行のあいだにイベントループへもどす処理（`setImmediate` など）は足していません（時計・乱数の順を変えないため）。

## 複数条件同時達成AI（キャンペーン・納品130〜）

「この期間に、チームの勝ち数・打者の成績・投手の成績・連続記録・起用を、いくつも同時に満たしたい」というときに使います。条件には重み（HARD・HIGH・NORMAL・SOFT）をつけます。期間の残りの試合から逆算して、1試合ずつ、本物のエンジンの試行（上の `trialRun`：写しから1試合を、決めた乱数の種で進める）の中からよい結果を選んで確定します。

- 試合の結果・成績を直接書きません。能力・確率・乱数の使い方・捕手リードAI 1035・CI4・PRG2・物理は変えません。種を変えて出た本物の結果から選ぶだけです。
- HARD の条件を破る候補（この先 HARD を満たせなくなる候補をふくむ）は確定しません。HARD を勝手にゆるめません。HARD を守れる候補が見つからなければ、確定しないで止めます（`blocked`）。
- 重みは辞書の順で比べます（HARD の違反の数 → HIGH の点 → NORMAL の点 → SOFT の点。足し算で HARD を軽くしない）。
- 確定した試合は変えません。探索の候補は試行の写しの中だけにあります。
- 区切り（チェックポイント）を原子的に書きます（一時ファイルに書いてから名前を変える。状態のファイルは gzip と sha256）。止めて別のプロセスで再開しても、続けて動かしたときと同じ結果になります（試行の種は「キャンペーンの種・試合の番号・試行の番号」だけで決まり、判断は確定した状態と試行の記録だけで決まる。時間・メモリは止めるときだけに使う）。
- 使わなければ何も変わりません（エンジンの関数を外から包むのはキャンペーンを始めたときだけで、包んだ関数は読むだけ）。

| 命令 | args | すること |
|---|---|---|
| `campaignPlan` | 条件の JSON（下）＋ `probe`（0〜200） | 始める前の確かめ：期間の日程・条件ごとの見こみ（必要な数・残りの試合・余裕）・不可能と矛盾の判定と理由・代わりの案。`probe: n` なら次の試合を n 回だけ試して（確定しない）、条件ごとの見こみ（選ぶとき・選ばないとき）を出す。状態は変えない |
| `campaignStart` | 条件の JSON ＋ `dir`（区切りのフォルダ）・`overwrite`・`run`（false＝準備だけ）・`games`・`tries`・`timeLimitSec` | 始める。矛盾・不可能なら探索しないで `CONTRADICTION`・`IMPOSSIBLE`（理由と代わりの案は `detail.issues`）。`games`・`tries`・`timeLimitSec` はこの1回で進める上限 |
| `campaignStep` | `games`・`tries`・`timeLimitSec`・`addTries`（予算を足す）・`moreTries`（`blocked` の試合に足す回数） | 続ける |
| `campaignPause` | なし | 止める（次の試行の区切りで止まり、区切りを書く）。別のプロセスからは、区切りのフォルダに `PAUSE` というファイルを置く（AI DIRECT の `campaign-pause`）。動いている間に置かれた `PAUSE` だけで止まる（`campaignStart`・`campaignStep`・`campaignResume` は、始めるときに前から残っている `PAUSE` を消す）。`SIGTERM`・`SIGINT` でも区切りを書いて止まる |
| `campaignResume` | `dir`・`maxTries`・`addTries`・`timeLimitSec`・`rssLimitMB`・`run`・`force` | 区切りから再開（`campaign.json` と状態のファイルの sha256 を確かめて読む）。エンジンが違えば `ENGINE_MISMATCH` |
| `campaignStatus` | なし | 進み具合（下の「進み具合の項目」） |
| `campaignVerify` | `replay`（true＝作りなおして比べる・`'exact'`＝捨てた試行もふくめて同じ順に作りなおす） | 確かめる（読むだけ）：成績の差・試合のログ・条件の値を公式の記録から計算しなおす・打席の並び・区切りのファイルの sha256・いまの状態と区切りが同じか。`replay: true` は、始める前の状態から台帳の種で全部の試合を作りなおす（選んだ試行だけ）。`replay.games`＝全部の試合の結果（試合の記録・乱数の状態）が台帳と同じか、`replay`＝最後の状態全体（記事の文をふくむ）が同じか。違えば `detail.replay.diffPaths` に違う所の一覧（場所と数）。`replay: 'exact'` は、台帳の試行の回数（`tried`）だけ、捨てた試行もふくめて同じ種・同じ順に作りなおす（時間は探索と同じくらい） |
| `campaignReport` | なし | 結果の報告：試合ごとの結果（何回試して何回目を選んだか・選んだ理由）・満たしていない条件と一番近い値・設定を戻したか |
| `campaignCancel` | `restore`（`keep`＝既定：確定した試合は残して設定を戻す・`initial`＝始める前の状態にもどす） | 取り消す |

キャンペーンの途中（止めている間もふくむ）は、ほかの状態を変える命令（試合を進める・セーブを読む・試行・試合采配）を `CAMPAIGN_ACTIVE` で断ります。

### 条件の JSON
```json
{ "period": { "games": 6 }, "maxTries": 240, "seed": 4242,
  "conditions": [
    { "id": "e1", "tier": "HARD",   "type": "team",   "stat": "W", "op": "ge", "value": 4 },
    { "id": "e2", "tier": "HIGH",   "type": "batter", "stat": "H", "player": "p78", "op": "ge", "value": 7 },
    { "id": "e3", "tier": "NORMAL", "type": "team",   "stat": "shutoutW", "op": "ge", "value": 1 },
    { "id": "e4", "tier": "SOFT",   "type": "batter", "stat": "hitGames", "player": "p78", "op": "ge", "value": 5 } ] }
```
- `period`：`{ "games": n }`（次の試合から n 試合）・`{ "until": "YYYY-MM-DD" }`・`{ "month": "YYYY-MM" }`・`{ "season": true }`。始めるときに予定の試合の数に直します（雨で流れた試合は数えません）。`until`・`month` の期間は日付でも区切ります：雨天中止の振替で期間の外（`until` より後）になった試合は採りません。振替で期間の試合が予定より少なく終わったら、そこで終えます（`final.periodOver`。予定の次の試合が期間の後で、延期の試合も無いとき。延期の試合があるときは、同じ試合を3回試して3回とも期間の外なら、振替も期間の後とみて終えます）。予定の数を終えても期間内に自分の試合が残っているとき（延期の試合で日の決まっていないものをふくむ）は、この先の試合で変わりうる条件（`le`・率・順位・禁止など）を `unverified`（未確定）にし、満たしたとは言いません（`final.periodGamesLeft`）。
- 条件：`id`・`tier`（HARD・HIGH・NORMAL・SOFT。既定 HARD）・`type`（team・batter・pitcher・usage）・`stat`・`player`（選手の番号。例 `p78`。番号でない文字は名前としてさがし、同じ名前が2人以上なら `AMBIGUOUS`）・`op`・`value`・`min`・`max`・`window`（期間の中の何試合目か：`{ "games": [1,3] }`・`{ "from": 2, "to": 5 }`・`{ "date": "2000-05-03" }`＝計画の日程でその日の試合。雨天中止などでその試合が別の日になったら、その条件はその試合を数えず「破った」扱い（`reason.code: DATE_MOVED`）。HARD ならその試行は採りません）・`scope`（`period`＝既定・`season`＝今季の通算）・`text`（メモ）。
- `op`：`ge`（以上）・`le`（以下）・`eq`（ちょうど）・`range`（`min`〜`max`）・`none`（禁止：0 回）・`every`（毎試合。起用の条件だけ）。`>=`・`<=`・`==`・`atLeast` なども使えます。
- チームの数：`games`・`W`・`L`・`D`・`RS`（得点）・`RA`（失点）・`HR`・`H`・`AB`・`BB`・`K`・`SB`・`ER`・`OUT`・`shutoutW`（完封勝ち）・`shutoutL`（完封負け）・`comebackW`・`comebackL`（逆転）・`walkoffW`・`walkoffL`（サヨナラ）・`blowoutW`・`blowoutL`（大差。`blowoutMargin` 点以上・既定 5）・`grandSlam`。率：`winPct`・`AVG`・`ERA`。順位：`rank`（期間の終わり）。連続：`winStreak`・`loseStreak`・`shutoutWStreak`・`shutoutLStreak`。
- 打者の数：`G`・`PA`・`AB`・`H`・`2B`・`3B`・`HR`・`RBI`・`R`・`BB`・`K`・`SB`・`CS`・`SF`・`SH`・`GIDP`・`HBP`・`RAB`・`RH`（得点圏の打数・安打）・`grandSlam`・`TB`・`multiHit`・`multiHR`・`hitGame`（試合の数）。率：`AVG`・`OBP`・`SLG`・`OPS`・`RISP`。連続：`hitlessPA`・`hitlessAB`（無安打）・`hitsAB`（連続安打）・`hrPA`・`kPA`・`hitGames`（連続試合安打）・`playedGames`。
- 投手の数：`G`・`GS`・`W`・`L`・`SV`・`HLD`・`IP`（回。内部はアウトの数）・`OUT`・`K`・`BB`・`H`・`HR`・`R`・`ER`・`HBP`・`BF`・`CG`・`SHO`・`QS`。率：`ERA`・`WHIP`。連続：`consecK`（連続奪三振）・`scorelessOuts`（連続無失点のアウトの数。`innings` で回を指定できる）。
- 連続の条件：`op: "ge"` で `value` の長さに届く（`count` で回数）、`op: "le"` でそれより長くしない、`op: "none"` で一度も起こさない。`draws: "break"` で引き分けを途切れにする（既定は飛ばす）。
- 起用（usage）：`slot`（`slot` 番を打つ）・`pos`（`pos` を守る：C・1B・2B・3B・SS・LF・CF・RF・OF・DH・P）・`start`（先発出場）・`appear`（出場）・`sub`（途中出場）・`ph`（代打）・`firstTeam`（一軍）・`farm`（二軍）・`closer`（抑え）・`rotation`（`players` の 1〜6 人で先発を回す）。`every` の `slot`・`firstTeam`・`farm`・`closer`・`rotation` は、始めるときにゲームの設定（固定打順・抑え・先発の順番）に入れて、終わったら元にもどします（`applySettings: false` で入れない）。
- そのほか：`strategy`（`smart`＝既定：逆算と選ぶ力の見こみ・`smart0`：選ぶ力の見こみなし・`naive`：残りの予算を残り試合で等分した回数まで試す単純な探索）・`searchVersion`（探索の版。`2`＝新しいキャンペーンの既定〈納品130b〉・`1`＝納品130a と同じ探索。`searchVersion` の無い古い `campaign.json` は `1` として再開する。`naive` はどちらでも同じ）・`maxTries`（試行の総数の上限。既定 2000）・`perGameMax`（1試合の上限。既定 4000）・`onBudget`（`pause`＝既定：止めて保存・`playOut`：探索せずに残りを進める）・`seed`・`timeLimitSec`・`rssLimitMB`（超えたらメモリを返し、まだ超えていれば止める）・`checkpointEvery`（何試合ごとに区切りを書くか。既定 1）・`autoRelease`（既定 true：200 試行ごとに `releaseMemory`。`--expose-gc` のとき）・`signals`・`blowoutMargin`・`applySettings`。スキーマは `schemas/campaign-1.0.schema.json`。

### 不可能と矛盾の判定（始める前と、試合を確定するたび）
- `impossible_rule`：ルールで不可能（自分の球団の選手でない・投手でない選手の投手成績・期間の試合が残りの日程より多い など）。
- `impossible_math`：数で不可能（率の範囲の外・残りの試合で必要な数に届かない など。1試合の上限は実際より大きめに見るので、届かないと判定したものは本当に届かない）。
- `contradiction`：条件どうしが同時に成り立たない（例：23試合で13連敗を2回・同じ試合で完封負けとチームの本塁打）。区間の計算で最初の矛盾だけを出します（そこから出てくる矛盾は出しません）。理由と代わりの案（`alt`）をつけます。
- `impossible_state`：確定した試合のために、もう満たせなくなった（途中で出る）。
- `needs_roster_move`：いまのままでは満たせないが、選手を動かせば満たせる（例：二軍の選手の一軍の出場）。`warning`：注意だけ。
- 見つからなかっただけのもの（めったに起きないもの）は不可能とは言いません。見こみ（`estimate`）が小さいと出します。

### 選び方（smart）
1. 逆算：条件ごとに、いまの値・必要な数・残りの試合（窓の中）・余裕を出す。
2. 1試合ごとに試行を重ね、試行の記録（最大 600 件）から、条件ごとの1試合の出来事の分布を作る（連続記録は打席・アウトの並びの動的計画法）。
3. 残りの試合で満たせる見こみ（Φ）を条件ごとに出し、候補の点数を「HARD を守るか → HIGH → NORMAL → SOFT」の辞書の順でつける。この先の試合でも選べることを見こむ（1条件あたり k^(1/条件の数)）。
4. 決める：その試合でほしい出来事をぜんぶ持つ候補（`wants`）・どの条件もこれまでの一番よい値と同じ（`ideal`）・これまでの記録の上から 1/k に入った（`top`）・予定の回数に届いて損が小さい（`base`）・1試合の上限（`cap`）のどれかで確定する。HARD を守れる候補がなければ確定しない（`blocked`）。
5. 予算は「残りの試行 ÷ 残りの試合」を基本にし、難しい試合には最大で3倍まで使う。

### 選び方の版 2（`searchVersion: 2`・納品130b・新しいキャンペーンの既定）
版 1（上の 1〜5）で、試行が多くかかっていた所を直しました。予算・1試合の上限（3倍まで）は同じです。
1. 出場の見こみ：選手の数の条件（本塁打・奪三振など）は「その選手がこの先の試合に出る確率（今季の出場試合 ÷ チームの試合）× 出たときの値 ＋ 出ない確率 × 0」で見こむ。出るかどうか（ローテーション・休養）は種では選べないので、選べるものとして数えない。出場の確率は試合の始めに決めて区切りに入れる。
2. 出たときの値の分布：試行の記録に、平均と散らばりを合わせた裾（負の二項分布かポアソン）を少し混ぜる（まだ出ていない大きな値・まれな出来事に 0 でない確率をつける）。0/1 の出来事は（回数＋0.5）÷（試行＋1）。
3. 比べ方：HARD を守るか → 段ごとの見こみ（Φ の積の対数）を、上の段から順に、決めた許し幅（HARD 1e-4・HIGH 1e-3・NORMAL 1e-2。SOFT は丸めない）で丸めて比べる。上の段がほぼ同じときだけ下の段で決める（下の段のために上の段を犠牲にしない）。
4. 止め方：その試合でもう1回試したときに、段ごとの見こみがどれだけ上がりそうか（EI）を、過去の試行の標本と、出来事の分布からの計算の大きいほうで見積もる。どの段も線（HARD 5e-4・HIGH 2e-3・NORMAL 5e-3・SOFT 1e-2）より小さければ確定する（`how: "enough"`）。その試合でほしい出来事をぜんぶ持つ候補が出たら確定する（`wants`）。
5. 1試合目は 8 回（版 1 は 20 回）試してから分布を作る。
6. 率の条件（防御率・打率など）の「この試合でほしい出来事」は、この試合のあとの通算が範囲に入るか、範囲に近づくこと（その選手が出ていなければ変わらないのでよい。まだ通算が無ければ範囲に入ること）。HARD・HIGH の率・連続の条件は、4 の見積もりでは見こみにくいので、一番よい候補がこの試合でほしい出来事を持つまでは、EI が小さくても確定せず、1 試合の上限まで探す。
7. 先の試合の見こみ：見こみ（Φ）は、先の試合でも何回か試して一番よいものを選べる（選ぶ力）として計算する。版 2 では、その回数を「いまの試合が 1 試合の上限まで使ったあとに残る予算 ÷ 先の試合の数」にする（先の試合で必ず使える回数だけをあてにする。版 1 は「残りの予算 ÷ 残りの試合」）。終わりの 3 試合ほどでは、いまの試合が上限まで使うと先の試合は 1 回ずつしか試せないので、先の試合で選べないものとして見こむ（HARD をいまの試合で守る候補を選ぶ）。
8. 見こみの低い上の段：HARD・HIGH の条件で、一番よい候補の見こみ（Φ）が 0.5 より小さく、その候補がこの試合でほしい出来事を持たないときも、4 の EI が小さくても確定せず、1 試合の上限まで探す（Φ が小さいと 1 回の改善の絶対の量が線より小さくなり、予算が残っていてもあきらめてしまうため）。
9. けが：試行の中で条件の選手がけがをしたら、休むことが確かな試合の数（（けがの日数 − 1）÷ 8 の切り捨て。けがの日数は自分の試合 1 つの間に 4 か 6 減るのを測った値で、8 で割って少なめに見る）を、その条件の期間の残りの試合から引く。それで満たせない候補は、その条件を破ったものとして扱う（HARD なら確定しない）。見こみ（Φ）そのものは直さない。単純な探索（naive）には使わない（naive は版 1 と同じ）。
10. HARD を守れる候補がなく、守れない HARD の選手がこの試合の 10 回以上の試行で一度も出ていないときは、早めに `blocked` にする（`reason: "PLAYER_ABSENT"`・`absent`：出ていない条件）。
11. 試合の台帳に `ei`（確定したときの段ごとの EI）を、`campaign.json` の `used.planMs` に探索の計算の時間（ミリ秒・試合を進める時間はふくまない）を残す。
先読み（何試合か先までまとめて選ぶ）は版 2 でもしていません（下の「わかっている制限」）。

### 結果の種類
`achieved`（すべて満たした）・`partial`（HARD は満たした。`final.result` が `achievedHardHigh`＝HIGH まで満たした・`achievedHard`＝HARD だけ）・`unmet`（満たしていない HARD がある）・`budget`（予算を使いきって止めた。区切りから続けられる）・`blocked`（HARD を守れる候補が見つからず止めた。確定していない）・`paused`・`cancelled`・`error`。満たしていない条件を満たしたとは書きません（`final.conditions` の `status` は `met`・`pending`・`violated`）。

### 進み具合の項目（`campaignStatus`）
`status`・`period`（試合の数・最初と最後の日）・`gamesCommitted`・`date`・`tries`・`accepted`・`rejected`・`rebuilds`・`errors`・`budget`（`maxTries`・`left`）・`avgTryMs`・`elapsedSec`・`memory`（`maxRssMB`・`maxHeapMB`・`rssMB`・`heapMB`・`releases`・`poolRecords`）・`current`（いまの試合・試行の回数・一番よい候補）・`stop`（止めた理由：`done`・`budget`・`blocked`・`time`・`memory`・`pauseRequest`・`stepGames`・`stepTries`・`seasonEnd`・`error`）・`checkpoint`・`conditions`（条件ごとの `value`・`target`・`need`・`slack`・`room`・`remainingGames`・`status`・`estimate`）。

### 区切りのフォルダ
`campaign.json`（キャンペーンの記録：条件・予算・台帳〈試合ごとの種・選んだ試行・結果の指紋〉・試行の記録・いまの試合の探索の途中）・`init.json.gz`（始める前の状態）・`state-NNNN.json.gz`（NNNN 試合を確定したあとの状態）。どれも一時ファイルに書いてから名前を変えます。古い状態のファイルは最新の2つまで残します。

```js
const { DotHeadless } = require('./headless-api.js');
const H = new DotHeadless({ seed: 1 }); H.loadSave('x.json');
const plan = await H.campaignPlan({ spec });                 // 矛盾・不可能・見こみ
const r = await H.campaignStart({ ...spec, dir: 'camp1' });  // 終わるか止まるまで
// 別のプロセスで：const H2 = new DotHeadless({ seed: 1 }); await H2.campaignResume({ dir: 'camp1' });
const v = await H.campaignVerify({ replay: true });          // 公式の記録と作りなおしで確かめる
const v2 = await H.campaignVerify({ replay: 'exact' });    // 捨てた試行もふくめて同じ順に作りなおす（時間がかかる）
H.writeSave('x.json');
```

### わかっている制限（キャンペーン）
- 打順（`slot`）・守備（`pos`）は、エンジンの打席ごとの記録（打席の `slot`・守備の表）から読みます。セーブの試合の記録（ボックススコア）には打順がないので、公式の記録との照合はできません。
- 代走と守備固めは分けていません（どちらも `sub`）。
- 期間は始めるときに予定の試合の数に直します（あとで雨で流れても、数は変えません）。`games` の期間で雨天中止があると、何試合目かの日付が計画とずれます。報告の試合の `date` は実際の日付（試合の記録の節の日付）です。ずれた試合の番号は報告の `final.scheduleShifted` に出ます。計画の日付は区切りのフォルダの `campaign.json` の台帳（`ledger`）の試合に `shifted: true`・`plannedDate` として残ります（報告の試合の一覧には出しません）。
- 日付の窓は計画の日程の何試合目かで持ち、実際の日付が違えば数えません（満たしたことにしない側に倒します）。振替の試合が別の番号の試合になった場合に、その日の試合を数えられないことがあります。
- 順位（`rank`）の見こみは目安です。チームの率は `winPct` だけ今季の通算（`scope: season`）を使えます。
- 先読み（何試合か先までまとめて選ぶ）・ビーム探索・確定した試合のやりなおし（バックトラック）・並列の探索は、していません（確定した試合を変えない決まりと、1つの写しで動かすメモリのため）。
- 版 2 の線と許し幅は、開発用の種（11・12。7 の直しを比べたときは 21・22 も）だけで決めました（判定の種 1〜8 で値を選んではいない）。率の条件の直し（選び方の版 2 の 6）は、シナリオ C の最初の判定の試験で HIGH を落としたのを見て、先の試合の見こみの直し（7）は、判定の試験の 1 組（G X4）で HARD を落としたのを見て、見こみの低い上の段の直し（8）は、シナリオ B の判定の試験で HIGH を落としたのを見て、けがの直し（9）は、取り置きの種（13〜16）の 1 組（G Y15）で HARD を落としたのを見て足しました（納品130b の報告）。9 の 8 は種で選んだ値ではなく、ゲームのけがの日数の減り方を測った値（4 か 6）に余裕を足したものです。版 2 でも、まれな出来事（完封勝ちなど）を1試合で何十回も探すことがあります（期待値で線を超える間は探す）。比べた数字は納品130b の報告にあります。
- 続けて動かしたときと再開したときで、`rebuilt`（選んだ試行を作りなおしたか）の印は違うことがあります（結果・状態は同じ）。
- **確定は「その時点でセーブして読みなおした」のと同じ扱いです（v7・納品130a・`fresh: 2`）。** 試行の前と、区切りのファイルから再開するときに、エンジンの状態をセーブから読みこんだのと同じにそろえます。セーブに入らない一時的なもの（節の記事の候補 `CR_BUF`、試合のあとの記事の候補 `K68_BUF`）は空にし、時（年・節）だけを鍵にするキャッシュ（リーグ平均 `LG_CACHE` など 9 個）は始めの値にもどし、セーブに入らないが日と年から決まるもの（その日の記事が月を見るための参照 `PH_G`、年度別の外国人枠 `FR_MAX`）は、いまのゲームとその年の枠にします。これで、続けて流す・区切りから再開する・選んだ種だけで作りなおす（`replay: true`）・捨てた試行もふくめて作りなおす（`replay: 'exact'`）が、同じ最後の状態（記事・SNS・観客をふくむ全部）になります。そのかわり、ダブルヘッダーの1試合目（自分の球団の振替試合など）のあとに残る記事の候補は、その時点でセーブして読みなおしたときと同じに出ません（この候補はセーブに入りません）。候補が減るので、同じ節のほかの記事の選ばれ方や文の言いまわしなど、試合の外のものが、ふつうに続けて遊んだときと変わることがあります（納品130a の C では、出なかった候補 1 件のほかに記事 2 件が変わった）。その試合の結果・成績・順位表は変わりません（C の 23 試合、B の 23 試合で確かめた）。ただし、記事の出方が変わると、記事の処理の中で決まる監督の休養（上の「乱数の分離」の例外）が変わることがあり、そのあとの試合の結果も変わります（納品130a の耐久 F の 1 回目では、100 試合のうち 82 試合目から v6.4 と違った）。エンジン・ゲームの本体・173u の試行（trial）の動きは変えていません。
- v6.4 以前（`fresh: 1`・印なし）で作ったキャンペーンは、そのときの動きのまま確かめます（`replay: true` の `mode` が `fresh`・`v6-mirror`）。その場合は、選んだ種だけで作りなおすと、記事・SNS・観客など試合の外の一部が違うことがあります（納品130 の報告 6章の9）。違うときは `diffPaths` で違う所が分かります。

## 結果が毎回同じになるしくみ

- `Math.random` を種つきの乱数に置きかえ、その状態をセーブに残します。
- ブラウザと Node.js では、並べかえ（`Array.prototype.sort`）の比べる回数と、数学関数（`Math.exp`・`Math.sin`・`Math.pow` など）の最後の1けたが違います。そこでゲームの側（O39）で、並べかえはどこでも同じ動きの安定した並べかえに、数学関数はどこでも同じ値になる計算（fdlibm と同じ手順）に置きかえました。
- この結果、同じセーブ・同じ種・同じ采配なら、ブラウザ版（通常の画面）とヘッドレス版で、1日・10日・130試合（開幕からシーズンの終わり）のどれでも、順位・成績・試合記録・本塁打の記録・分析の記録が完全に一致することを確かめました。

## 速さの目安（Node.js 22・4コアの仮想機）

| 内容 | 時間など |
|---|---|
| 起動（エンジンの読み込み） | 0.9秒 |
| 新しいシーズン | 0.4秒 |
| 1か月（ゲームの9日・21試合） | 14秒（1日あたり 約1.6秒） |
| 1シーズン（140試合） | 98秒 |
| ポストシーズンと年間表彰 | 1.8秒 |
| セーブ（シーズンの終わり） | 9.9MB・0.13秒（詳細ログは別に 139ファイル・11.6MB） |
| 最大メモリ | 約1GB（1つのプロセスで2つのゲームを動かした場合） |
| コマンドライン1回（1995年阪神・ラッキーゾーンあり・固定打順・月末まで） | 17秒（セーブ 6.2MB） |

1球ずつの配球ログ（自分の試合）は、セーブの横の `〈セーブの名前〉.logs/` に試合ごとの圧縮ファイルで残ります。

## 試験

試験のファイルは `tests/` にあります。結果は `OFF_TESTS.tsv` の HL- の行です。

- `tests/off_headless.js`：ヘッドレスモードの試験（16項目）。`node tests/off_headless.js . 作業用のフォルダ 結果.json`
- `tests/off_hl_equiv.js`：ブラウザ版（通常の画面）との一致（1日・10日・130試合）。ブラウザを動かすので Playwright（`npm install playwright` と `npx playwright install chromium`）がいります。`tests/lib.js` はその共通の部品です。
- `tests/hl_perf.js`：速さとメモリ。`node tests/hl_perf.js . 作業用のフォルダ 結果.json`
- `tests/off_trk.js`：間合い・守備の反応時間・ファン投票の記録（O40・9項目）。O39 と O40 のヘッドレスのフォルダと、O40 のゲームを渡す。
- `tests/off_cres.js`：捕手リードの責任分析（O41・10項目）。O40 と O41 のヘッドレスのフォルダと、O41 のゲームを渡す。
- `tests/off_lnu.js`：打順の機能性と代わりの打順の比較（O42・9項目）。O41 と O42 のヘッドレスのフォルダと、O42 のゲームを渡す。
- `tests/off_addev.js`：育成の設定（O49）が実際の成長・出場に効くか（二軍の成長・年度の切り替えの成長・キャンプのテーマ・春季キャンプの方針・二軍の出場・三軍・秋季リーグ）。`node tests/off_addev.js . O48のフォルダ 4月末のセーブ.json 作業用のフォルダ 結果.json`
- `tests/off_addev_eq.js`：育成の設定が入ったセーブで、ブラウザ版とヘッドレス版が同じ結果になるか。`node tests/off_addev_eq.js ../dot-npb.html . 設定の入ったセーブ.json 結果.json 日数`
- `tests/off_adana.js`：分析の記録（O50）がゲームの数と合うか（全球団の全試合・投球数と打席数・試合の個人成績の合計＝シーズンの成績・球種別＝O38 の記録）、記録しても試合が変わらないか、読むだけか、取り消した試合を使わないか。`node tests/off_adana.js . O49のフォルダ 4月末のセーブ.json 作業用のフォルダ 結果.json 日数`
- `tests/off_rngsep.js`：乱数の分離（演出の乱数の種だけを変えても試合が同じ）・セーブを100回くりかえして中身と状態が変わらない・毎日101回セーブしても試合が変わらない・毎日読みこみ直しても続けたのと同じ・読むだけの命令を何回実行しても乱数が変わらない・AI用コマンドの分析をはさんでも同じ。`node tests/off_rngsep.js . 4月末のセーブ.json 作業用のフォルダ 結果.json 日数`
- `tests/off_rngsep_browser.js`：ブラウザ版で、毎日100回セーブしても、セーブしないのと同じ状態になるか（Playwright）。`node tests/off_rngsep_browser.js ../dot-npb.html 4月末のセーブ.json 結果.json 日数`
- `tests/off_step.js`：1試合ずつの進行（O52）。`node tests/off_step.js ../dot-npb.html . 4月末のセーブ.json 作業用のフォルダ 結果.json 6`
- `tests/off_live.js`：試合采配（O52・9項目：指示が実際の起用になる・同じ指示なら同じ・途中再開・間違った指示・通知の条件・エンジンのエラー・コマンドラインと常駐・やめる・ブラウザ版との一致）。`node tests/off_live.js ../dot-npb.html . 監督モードのセーブ.json 4月末のセーブ.json 作業用のフォルダ 結果.json`
- `tests/off_resident.js`：常駐の形（O52）。`node tests/off_resident.js . 作業用のフォルダ 結果.json`
- `tests/off_recover.js`：エラーのときの完全な復旧（O52）。`node tests/off_recover.js . セーブ.json 結果.json 6 [くらべる前の版のフォルダ]`
- `tests/off_midday.js`：日の途中のセーブと読みこみ直し（O52）。`node tests/off_midday.js . セーブ.json 結果.json 8`
- `tests/off_adteam.js`：チームの設定（O48）が実際の起用に使われるか（試合の中の判断と、ボックススコア・登板の台帳・先発の捕手）。設定なしなら O47 と同じ試合になることも確かめる。`node tests/off_adteam.js . O47のフォルダ 4月末のセーブ.json 作業用のフォルダ 結果.json`
- `tests/off_adteam_eq.js`：設定の入ったセーブで、ブラウザ版とヘッドレス版の試合が同じか（Playwright がいる）
- `tests/off_adros.js`：AI DIRECT COMMAND の選手の移動（O47）。1シーズンとオフを進めて、入れかえ・トレード・申し入れ・外国人・ウエイバー・誤った操作・戦力構想・戦力外・任意引退・自由契約の選手・翌年の復帰と育成・読取の影響なし。`node tests/off_adros.js . 作業用のフォルダ 結果.json`
- `tests/off_adros_eq.js`：選手の移動の、ブラウザ版との一致（Playwright がいる）。`node tests/off_adros_eq.js ../dot-npb.html . 4月末のセーブ.json 結果.json`
- `tests/off_adoff.js`：AI DIRECT COMMAND のオフシーズンの操作（O46・12項目）。1シーズンを進めて、シーズン中のドラフトのボードから次の年の開幕の前まで。`node tests/off_adoff.js . 作業用のフォルダ 結果.json`
- `tests/off_adoff_eq.js`：オフシーズンの操作の、ブラウザ版との一致（Playwright がいる）。`node tests/off_adoff_eq.js ../dot-npb.html . 表彰のあとのセーブ.json 結果.json`
- `tests/off_aidc.js`：AI DIRECT COMMAND 1.0（12項目）。本物のコマンドラインを別のプロセスとして呼ぶ。`node tests/off_aidc.js . 作業用のフォルダ 結果.json full`（full をつけると1シーズンを最後まで進めて表彰まで）
- `tests/off_spx.js`：スポンサー特別賞・オリジナル賞（O43〜O45）。1シーズンを最後まで進めて年間表彰をする。O42 と O45 のヘッドレスのフォルダと、O45 のゲームを渡す。

## わかっている制限（この版でできないこと）

1. （O51 で解決）セーブを読みこまずに続けた結果と、セーブから再開した結果は同じです。O52 から、日の途中のセーブでも同じです。
2. （O52 で解決）1試合ずつ進められます（`advanceExactGames`）。
3. （O52 で解決）試合の途中の代打・継投・代走・守備交代などを指示できます（試合采配）。1球ごとの配球の指定はしません（捕手リードAI 1035 が決めます）。
4. 選手の成績は今季の通算だけです（期間別はまだありません）。
5. （O43〜O45 で解決）スポンサー特別賞とオリジナル賞は入っています（記録がなく選べない10賞は外しています。下の10）。
6. 1球ずつの配球ログ（`getPitchLog`）は自分の試合だけです（ゲームと同じ）。
7. 間合いと守備の反応時間は推定の値です（上の「間合いと守備の反応時間」）。O40 より前の試合の記録はありません。
8. 捕手リードの責任の割合は AI の推定値です（上の「捕手リードの責任分析」）。今季だけで、O41 より前の試合の記録はありません。
9. 代わりの打順の比較の `compare` は模型での目安です。ゲームと同じエンジンで比べるときは `compareLineups` を使います。最近の試合の打順（`current`）は O42 から記録します。
10. スポンサー特別賞のうち、ゲームに記録がなく選べない10賞は外しています。1回だけの出来事の賞は、O43 から記録した候補の上位8件の中で比べます。選考処理にある球場の補正は入れていません（同じ年・同じリーグの中で比べます）。
11. シナリオの命令（修正47）はヘッドレスだけのものです。球界シナリオ（その年の球界の出来事・史実モード／IFモード）を選ぶ命令はありません（ヘッドレスでは選ばないまま進みます）。シナリオの途中のお知らせ（章の達成・失敗・リベンジのチャンス）は命令の結果に出ないので、年が替わるたびに（オフを進めて翌年になったら、開幕の前に）`getScenario` で確かめます。

## シナリオとリベンジ（修正47・ヘッドレスだけ）

監督モードで再現の球団を選ぶと、ゲームと同じく球団のシナリオが始まります（ゲームの画面では、ホームのシナリオのカードで難易度とルートを選び、失敗したらリベンジを選びます）。ヘッドレスでは次の命令で同じことをします。どれもゲームの同じ関数を呼ぶだけで、ゲーム本体（HTML・`engine.js`）は変えていません。

1. `getScenario`：`needsSetup: true` なら、`setupOptions`（難易度とルート）から選んで `scenarioSetup` を送る。選ばないままシーズンの終わりの判定になると、ゲームと同じく NORMAL・ルートなしで決まる
2. シーズンを進める。章の目標の判定は、ゲームと同じく公式戦が終わったあとのオフの間で、**遅くとも年が替わるとき**（`finishPostseason` の直後にもう判定していることも、まだのこともある）。章の目標を期限内に達成すると次の章へ。章に失敗すると「挽回の章」（1年）、そこでも失敗するとシナリオは失敗に終わる（シーズンの途中の関門で目標を達成した章は、その時点で達成になることもある）
3. 失敗に終わると（年が替わったところで）、その年の開幕（最初の試合）まで `revenge.available: true`（`years`＝リベンジの2年、`deadline`＝期限、`commands`＝使う命令）。`scenarioRevenge` で `accept`（もう2年続投して残りの目標に挑む。この2年は解任されない。契約も2年目まで延びる）か `decline`（失敗のまま。監督は続けられる）を選ぶ。選ばずに開幕を過ぎると失敗のまま
4. リベンジの2年が終わると、結果（達成・失敗）がこれまでのシナリオ（`past`、`revenge: true`）に残り、シナリオはなくなる

選べないときは `NOT_AVAILABLE` と理由（進行中・達成した・もう選んだ・退任や解任・失敗の理由が「監督を退任した」「球団を去った」・開幕を過ぎた）が返り、状態は変わりません。

## 体の記録（BODY 1.0・`getBody`）

疲労・部位ごとの体の状態・体調の詳細を、選手ごとに記録します（ブラウザ版の選手カード「体調」のページ・コンディション管理の「体調・部位」のタブと同じ中身）。
はじめは記録するだけでしたが、**修正48（O57a）から、部位ごとの疲れを故障の判定に使います**（下の「部位ごとの疲れと故障の判定」）。試合の結果の計算・起用・能力は変えません。乱数を引く回数も変えません（故障が起きたかどうかが変わるので、その後の試合の進み方は前の版と変わります）。記録はセーブ（`N.bd`）に入ります。古いセーブにはないので、読みこんだあとの最初の日から記録します（そのときもう故障している選手は、きっかけ「記録を始める前からの故障」。ゲームの故障の記録に名前があればその名前）。

- 部位（10か所）：肩・ひじ・手首・背中・腰・わき腹・太もも・ハムストリング・ひざ・足首。部位の値は、実際の出場から計算する負荷のモデル（チームマネジメントの疲労と同じ考え方）：
  - 野手：先発で最後まで1.0／途中交代0.75／途中出場0.35 × 守備位置ごとの部位の重み ＋ 1打席ごと（手首・わき腹・背中・腰）＋ 塁に出た1回ごと（太もも・ハムストリング・足首）
  - 投手：（登板の準備 先発0.10・救援0.15 ＋ 球数÷100）× 部位の重み（肩1.0・ひじ0.85・背中0.35・わき腹0.35・腰0.3 ほか）
  - 二軍の試合も同じ式（二軍の成績の打席・球数から）
  - 負荷が入る試合：一軍の公式戦・ポストシーズン・二軍の試合。紅白戦・ファーム日本選手権・交流試合・国際大会・ウインターリーグの試合の負荷は入らない（出場の台帳がない）。オープン戦はゲームがチームの勝敗だけを決めるので入らない。これらの故障（国際大会・ウインターリーグなど）は故障の記録に入る
  - `acute`（急性 0〜100）：暦日ごとに回復（時定数 肩・ひじ4日、ほか6日。30歳から少しずつ遅く。修正29で 2.0日・2.5日 から長くした）。30未満 良好／30〜54 張り／55〜79 疲労／80以上 強い疲労
  - `chronic`（蓄積 0〜100）：21日の積み重ね
- `condition`（体調 0〜100）＝ 100 − 0.6×最大の部位 − 0.2×10部位の平均 − 0.15×最大の蓄積。85以上 万全／70〜84 良好／50〜69 疲れ気味／50未満 要休養。故障中は `score: null`
- `fatigue`：野手はチームマネジメントの疲労（`fatigue`・`threshold`・`label`）、投手は登板間隔と3日・7日・14日の球数・連投（ゲームの台帳の値そのまま）
- `form`：打者の調子（ゲームの値 −1〜1）。投手の調子の値はゲームにないので `null`
- `injury`・`injuryHistory`：故障の名前・部位・きっかけ・離脱した日・離脱の日数。部位は **ゲームが決めた故障の名前から** 決める（名前のない故障は `part: null`＝部位の記録なし。部位を作らない）。一時帰国（家庭の事情）は体の故障ではないので `bodyInjury: false`
- `recentDays`：ゲームの1日ごと（暦の2〜3日ぶん。日付はゲームの画面の日付で、その1日の試合のあとの状態。選手1人の `day`・`condition` と同じ日の計算）の体調（新しい順・30回。二軍の選手は試合に出た日と故障中の日だけ）。`recentGames`：試合ごとの部位の負荷（15試合）。`season`：今季の出場（一軍 `games`・`pa`・`pitches`、二軍 `farmGames`・`farmPa`・`farmPitches`。一軍と二軍は分けて数える）・故障・体調ごとの日数
- 前の年の故障とシーズンのまとめは5年分残します
- `injury.atInjury`・`injuryHistory[].atInjury`（修正48）：故障したときの体の状態。`multiplier`（故障の判定にかけた倍率）・`judgedBy`（節ごとの故障の判定／試合中のアクシデント）・`injuredPart`・`acute`・`chronic`（故障した部位の急性・蓄積）・`mostTiredPart`（いちばん疲れていた部位）。修正48 より前の故障と、前の年の故障は `null`

### 部位ごとの疲れと故障の判定（修正48・O57a）

- 部位の危険度 `r = 1 + 6×急性² + 4×蓄積²`（急性・蓄積は 0〜100 を 0〜1 にしたもの）。選手の倍率 ＝ clamp(いちばん高い部位の r ÷ 基準, 0.5, 3.5)。体の記録がまだない選手は r＝1
- **節ごとの故障の判定**（一軍の選手ごとの確率）：これまでの確率（耐久・特能・年齢・トレーナーなど）に倍率をかける（基準 1.64）。故障する部位は、故障の一覧の1つ1つを、その部位の r で重みづけして選ぶ（負荷を計算していない部位〈ふくらはぎ・首・手の指・病気など〉は重み1）。疲れていない選手は前とまったく同じ故障が選ばれる
- **試合中のアクシデント**（公式戦の1試合ごと・出場した選手ごと）：確率に倍率をかける（基準 1.75）。記事になる故障の名前はこれまでどおりなので、部位の重みづけはしない
- 基準は、倍率の平均がほぼ1になるように1シーズンの測定で決めた（リーグ全体の故障の数がおおきく変わらないように）。疲れている選手ほど故障しやすく、休んでいる選手は故障しにくい
- 変えないもの：国際大会・秋季リーグ・選手モード（自分の選手）の故障、二軍の試合（故障の判定がない）、サッカー
- 止めるとき：`window.__BODYINJ_OFF = true`（または体の記録を止める `window.__BODY_OFF`）で前と同じ判定に戻る

## 打球の物理（BASEBALL PHYSICS 1.0・P2：shadow。O57e／P3-1：1つのプレーの解決の記録。O57f／P3-2：physics-v1。O57g〜O57i／P4：写像。O57l〜O57m）

- **既定は `legacy`**：いままでどおり。物理の計算も記録もせず、セーブにも物理の項目を置かない（前の版のセーブと同じ形）。
- **`shadow`**：試合の結果・乱数・時計・成績は `legacy` と完全に同じ。インプレーの打球ごとに、旧判定の結果を見ないで物理の打球（速さ・角度・方向・回転）を作り、軌道・バウンド・フェンス・フェア／ファウルを計算して、旧判定の結果と並べて記録する。乱数は物理専用（ゲームの乱数を引かない）。
  - 記録はメモリだけ（最後の2万球。集計はすべて）。セーブ・読みこみで消える。セーブに入るのはモードの2項目（`bpMode`・`bpModeVer`）だけ。
  - 記録するのは一球ごとの判定（既定の設定）のインプレーの打球だけ。ファウル・空振り・バント・従来の打席判定は記録しない。公式戦でない試合（フレッシュオールスターなど）の打球も記録し、`kind` をつける。
  - 安打か凡打かのくらべは、まだ「未評価」（野手・送球・走者は P3 から）。打球の生成の係数は仮の値（校正は P6）。
  - **P3-1（O57f）から**：記録する打球ごとに、守備（9人の反応・走る速さ・届く所・捕球の確率）・送球（中継・ずれ・悪送球）・走者（打者と走者の判断・到着の時刻）・裁定（フォース・タッチ・第三アウトと得点・内野フライ・本塁打・エンタイトルツーベース・ファウル）を時刻の順に解決し、旧判定とくらべて記録する（`getPhysicsSummary` の `play`、`getContactLog` の `play`）。**試合の結果・成績・守備記録には使わない**（使うのは P3-2 の `physics-v1`、選んだ人だけ）。乱数は物理専用の流れで、試合の乱数には触れない。係数はすべて仮（校正は P6）。できていないプレー（バント・盗塁・挟殺など）は `getPhysicsCoverage` の `play`。
- 知らないモードが入ったセーブを読むと警告（`warnings`）を出し、`legacy` と同じに進む（セーブの値は書きかえない）。新しいペナントは `legacy`。
- **`physics-v1`（P3-2・O57g から。選んだ人だけ）**：一球ごとの判定（既定の設定）でインプレーになった打球の結果を、物理（P2 の打球の生成と P3-1 の解決）で決めなおし、打席の終わりに一度だけ試合へ反映する（アウト・走者・得点・打者と投手の成績・守備の記録。旧判定の安打・併殺・進塁の抽選と守備の担当の抽選は通らない）。
  - 物理でファウルになった打球はファウルの球にする。結果のコードは 1B・2B・3B・HR・GO・FO・LO・ROE（FC は外への互換で GO）。中継・記事・実況は反映した結果を使う。
  - 結果は `legacy` と一致しない（物理の経路ではアウト・進塁・担当の抽選をしないので、そのあとのゲームの乱数の並びもちがう）。係数はすべて仮で、安打・本塁打・失策・ファウルの数は実際の NPB とずれる（校正は P6）。
  - 対象外（旧経路のまま）：バント・スクイズ・セーフティバント（P5 の extras `bunt` を選んだときだけ物理）・ソロ専の投手・従来の打席判定・盗塁・暴投など。ゲームのデータ（N）を持たない試合（交流試合・国際大会・自分の選手の試合など）のインプレーの打球も旧経路で、その数を `getPhysicsSummary` の `commit.legacyRoute`（試合の種類ごと）に出す。
  - 解決・反映に失敗したプレーは旧判定に置きかえず、エラー（`BP3_COMMIT`）で止める。ヘッドレスの書きこみの命令は `ENGINE_ERROR` になり、命令の前の状態（物理の記録をふくむ）にもどる。ブラウザ版（O57i から）は、1日の処理・監督の1試合・試合采配の1節の前の状態にもどし、その「次の日へ」の操作の残りを止めて、おしらせ「物理エンジンのエラー」で知らせる（その試合はやりなおしになる。ブラウザの乱数はもどせない）。
  - セーブに入るのはモード（`bpMode: "physics-v1"`）とモデルの版（`bpModeVer`）だけ。版のちがう physics-v1 のセーブは黙って今の版で進めず、エラーで止める（`setPhysicsMode` で選びなおすと今の版になる）。
  - 例：`{"command":"setPhysicsMode","args":{"mode":"physics-v1"}}` → `{"command":"advanceGames","args":{"n":3}}` → `{"command":"getPhysicsSummary"}`（`commit` の欄）
- **P4（O57l・headless129 から。O57m・headless130 で 1035 の打者の頭脳の底上げを足した）：能力・特殊能力・場面・配球・球場を物理の打球へ写す**。P3 までの物理の打球は、選手の素のミート・パワー・バットコントロール・弾道・引っぱり・投手のゴロ傾向・投球の位置・球の質・野手の個人の能力だけを読んでいた。P4 では、旧方式の打席の計算に入る残りの分（場面の補正・特殊能力・チーム特性・試合采配・ボールの飛び・投手の球威と制球・1035 の配球の効果・チーム単位の守備の補正・失策の補正・ドームの空調・試合の風の設定）を、旧方式の式そのものの係数で、物理の入力（接触の質・打球の速さ・打ち出しの角度・仮想の風・野手の能力・失策の倍率・打者走者の出だし）へ写す。
  - shadow：試合の結果は legacy のまま（変わらない）。物理の記録（`getContactLog` の `map`）にだけ写像が入る。physics-v1：写像を入れた物理の打球で結果を決める。
  - 1035 の配球の効果は、1035 の一球の応答（leadResponse）の接触の質（`m.contact` の第1引数）を同じ式で読みなおして写す（1035 の関数は置きかえない）。写すのは .105×quality（投球の位置・球の質の分は物理が自前なので引く）と、打者の頭脳（ゲームの設定 batterBrain。初期設定でオン）のときの +0.002（O57m から）。基準の .004 は旧方式の基準の値なので写さない（物理の打球の全体の大きさは P6 で物理の側の係数を校正した）。守備位置（シフト）・打者の構え（強振・当てにいく）は物理の野手の位置と飛びの写像で入れる。
  - 球場の本塁打・安打の出やすさは写さない（物理では球場の形で決まる。二重に入れない）。甲子園のラッキーゾーンは球場の形、ドームの空調は仮想の風で入れる。本塁打の記録（飛距離・ラッキーゾーンに入ったか・空調の助け）は physics-v1 では物理の打球の値。
  - 対象外：二塁打・三塁打の割合だけを決める能力（ギャップ・三塁打など。P6 でも写していない）。番外の本塁打の特殊能力（ど真ん中・芯を外しても被弾）とソロ専は旧経路のまま。写像の係数は、飛びの換算（`carryPerLn`：P6 で 28.6 m → 11 m に校正）のほかは仮。上限で切った打球は記録に残す（黙って切らない）。
  - モデルの版が `bp-1.0-p4` になった。P3-2 の版（`bp-1.0-p3-2`）で physics-v1 にしたセーブは、読みこむと警告を出し「版がちがう」になる（黙って P4 の版で進めない）。`setPhysicsMode` で physics-v1 を選びなおすと P4 の版で続けられる。legacy・shadow のセーブはそのまま。
  - 能力・特殊能力ごとの経路の一覧（台帳）は、試験の道具 `harness/bp5_ledger.js` が作る（納品物の `LEDGER.md`）。
- **P5（O57n・headless131 から）：対応したルールを1つずつ選べる「追加プレー」（extras）**。どれも既定はオフで、physics-v1 のときだけ選べる。extras を選ばない physics-v1 は P4（O57m）と結果・乱数がまったく同じ（モデルの版も `bp-1.0-p4` のまま。P4 のセーブはそのまま続く）。
  - `doubleoff`（帰塁・41章）：空中で捕った打球（2アウト未満）で、タッチアップしない走者は捕った時点の位置から塁へもどる（もどる時間を消さない）。走者の位置は打球（見えること）だけで決め、捕れるかどうかの結果は使わない：ライナーは打った瞬間に止まり、まだ空中なら塁の近く（3 m）へもどり始める。浅い飛球は塁の近く（1.5 m）までもどって待ち、深い飛球はハーフウェイ（7.5 m）。エンドラン・スクイズで走っていた走者は走った分だけ遠い。守備は、もどる走者とタッチアップの走者の見込みの大きいほうへ1回だけ投げる。塁に触れれば帰塁のアウト（フォースアウトではないので、その前の生還は得点）。悪送球なら、アウトでない走者は1つ先へ。
  - `bunt`（バント・43章）：インプレーになったバント（送りバント・セーフティ・スクイズ）の打球と守備・走塁を物理で決める。1球の判定（ボール・ファウル。2ストライクのファウルは三振。1035 のバントには空振り・三塁走者の挟殺の分岐はない）は 1035 の leadAtBat のまま（変えない）。打球は打者のバント・バント職人・バント下手・投球の高さ・球速・ピッチアウトから、守備はチームのバント守備・投手の守備・バントシフト／前進守備から。送りバントでは一塁手・三塁手が前に出て、二塁手が一塁、遊撃手が二塁（二塁走者がいれば三塁）に入る（捕った野手が別の塁の受け手を兼ねない）。スクイズの三塁走者は投球と同時に走り、セーフティの打者は打ちながら走り出す。記録は公認野球規則 9.08(a)（2アウト未満で走者が進み打者が一塁でアウト＝犠打、先の走者をアウトにしようとして失敗＝犠打、先の走者がアウト＝野選、小飛球＝飛球アウト、セーフティは犠打にしない）。
  - 選び方：`{"command":"setPhysicsMode","args":{"mode":"physics-v1","extras":["bunt","doubleoff"]}}`。セーブには extras が空でないときだけ `bpExtras` が入り、読みこむと戻る。知らない名前の入ったセーブは読めるが状態が「おかしい」（`modeOk:false`）になり、進めるとエラーで止まる（黙って外さない）。legacy にもどすと extras も消える。
  - 対象外：盗塁・牽制・暴投・捕逸・挟殺・悪送球のスタンド入り（旧経路のまま）。物理のバントの打席は、旧方式のバントと同じく RE24・WPA・打球の種類の記録に入らない。物理のバントにリクエスト（ビデオ判定）はない。帰塁のアウトは走塁死に数えない。前の版（O57m）で extras つきのセーブを読むと extras を知らずに extras なしの physics-v1 として進む。extras の係数は仮（P6 の校正は extras なしの physics-v1 だけ）。
  - 例：`{"command":"setPhysicsMode","args":{"mode":"physics-v1","extras":["bunt"]}}` → `{"command":"liveStart","args":{"notify":"every"}}` → `{"command":"liveCommand","args":{"command":{"bunt":"squeeze"}}}` → `{"command":"getExtrasLog","args":{"type":"squeeze"}}`
- **P6（O57o・headless132 から）：校正**。physics-v1 の係数の一部を、同じ版・同じ年代・同じ球団・同じ種の legacy のシーズン成績に合わせた（実際の NPB の打球の測定値ではない）。どの係数を何から何に・なぜ変えたかは `getPhysicsCalibration`（台帳・P6 の前と後の設定のハッシュ）。
  - 写像の飛びの換算（旧方式の本塁打の倍率 → 仮想の風の飛距離）：P4・P5 の 1/0.035＝28.6 m では、物理の本塁打が倍率の約2.3倍の強さで反応した（2011年の統一球などで本塁打・二塁打が大きく減った）。物理の反応が倍率と同じになる 11 m に直した（写像の版 `mapModel` も `bp-1.0-p6`）。
  - **既知の制約**：2004年（校正の年代）以外では、直したあとも本塁打・得点・二塁打が legacy より少ない（2010年・2011年の統一球の年が P6 の合格の基準を外れた）。物理の本塁打が旧方式の本塁打の式にない材料（旧方式の BABIP の残り・ミート・バットコントロール・弾道）で動くことと、フェンスを越えるかどうかの境目の現象で本塁打が少ない環境ほど反応が大きいことによる（係数の値では直らない。写像の作り直しが必要）。くわしくは納品の「物理P6」の報告。
  - 足したしくみ：野手が後ろ向きに動くときの補正（向きを変える時間・走る速さの落ち。横移動・方向転換は未対応）と、フェンスに当たった球を外野手が拾う時間（決まった時間。クッションのばらつきは未対応）。
  - 版：physics-v1 のモデルの版が `bp-1.0-p6` になった。**P4・P5（`bp-1.0-p4`）の physics-v1 のセーブは読めるが、黙って進めずエラーで止まる**（`setPhysicsMode` で physics-v1 を選びなおすと今の版で進む）。legacy・shadow のセーブ・試合は P5 とまったく同じ。
  - `setPhysicsTrace`（`{"on":false}`）：打球ごとの記録を残さない（メモリだけの設定。結果・集計・セーブは同じ）。
  - 検証の結果・残る差（犠飛が legacy より多いなど）は納品の「物理P6」の報告にある。
- 例：`{"command":"setPhysicsMode","args":{"mode":"shadow"}}` → `{"command":"advanceDays","args":{"days":10}}` → `{"command":"getPhysicsSummary"}`


## CI4 第1段：配球の記録と理由の監査（読むだけ）
| 命令 | 引数 | 返すもの |
|---|---|---|
| `getLeadDictionary` | `team`（文面の反復を守備球団で絞る。省略可） | 理由の辞書の静的な数（規則・文面・群・条件・型・差し込み・重複）、今季の発火（使われた規則・文面・まだ使われない規則）、文面の反復（直近8球・同じ打席・同じ試合。理由1件が単位） |
| `getReasonAudit` | `team`・`detail`（真なら印の付いた球をすべて。既定は50件まで） | 理由の構造の検査（段階と主体・差し込み・同じ群・比べた候補・記録で決まる条件）。各検査の対象・通らない・記録で決まらない・例 |
| `getCenterStats` | `year`・`team`・`catcher`・`pitcher`・`by`（all・team・c・p・count） | 中央の要求・実投球・逆球（中央以外の要求→中央）・中央の要求→外れ・3ボールからの四球。率・分子・分母・95%の幅（Wilson）・形成中 |
| `getCountTable` | `year`・`team`・`catcher`・`pitcher` | 12カウントの要求の球種・高中低・内外・ゾーン内・中央・実投球のゾーン内・結果の種類 |
| `getBatteryTable` | `kind`（C 捕手・P 投手・X 捕手×投手・T 守備球団）・`year` | 首振り率・首振りなし（組）・合意区画どおり・要求どおり・要求の区画どおり。定義と分母・形成中 |

- 5つとも読むだけの命令（何回実行しても乱数・時計・演出の乱数・セーブを変えない）。
- 範囲：getLeadDictionary の反復と getReasonAudit は捕手リードAIの詳細な記録（直近3試合・各600球まで）。getCenterStats・getCountTable・要求の達成は全試合の一球の記録（N.plog）。首振り・合意は捕手リードAIの年の集計。
- 物理エンジンのモードは一球の記録に無いので、モード別には分けない。自分の球団の試合で監督が指定した球（手動・作戦）は一球の記録では区別できず、「要求」に混ざることがある。

## CI4 第2段.2b：自分の球団だけのサインの履歴（読むだけ。第2段.2b-2・2b-3・2b-4・2b-5・2b-6・2b-7 で説明を直した）
| 命令 | 引数 | 返すもの |
|---|---|---|
| `getOwnSignHistory` | `team`（省略可。自分の球団の ID と**同じ文字のときだけ**通る。ちがう球団・小文字・数・空文字などは誤り NOT_MY_TEAM）・`game`（省略可。試合の key の文字。JSON の引数で渡す。ほかの値は、どの試合にも当たらない） | 1035 の詳しい記録のうち、**いまの自分の球団が守った球の行だけ**（要求・投手の案・合意・首振り・理由など、記録のまま・独立した写し）。相手の球団の守備の行・守備の球団が記録に無い行・自分の球団が出ない試合は返さず、数だけ（`excluded.opponent`・`held.noTeam`・`excluded.otherGames`）。自分の球団は監督の操作する球団（`N.mgr.team`、無ければ `N.me.team`。呼び出し側の申告では決めない） |
| `getOwnBatterySign` | `team`（同上） | 誤り NOT_READY。ヘッドレスは、1球ごとの「サインが決まったあと・投げる前」では止まれない（試合は1試合単位で進み、生中継 `liveStart`・`liveCommand` でも止まるのは打席の前だけで、そのときは次の球のサインはまだ作られていない）。この命令は、NO_GAME・NOT_MY_TEAM にならないときは**いつも未対応（CI-311）として扱う**（「まだ作られていない」〔CI-310〕の答えは返さない）。サインを作らず、試合も進めない。確定したサインは getOwnSignHistory で読む |

- 記録の範囲：元は `S.ai1035.recent`。**記録が詳しく残った試合の直近3つ**（列は全球団で1つ）。**ふつうは自分の球団の試合だけが詳しく残る**ので、ふつうは自分の球団の直近3試合になる。`N.ai1035Log='all'`（全試合を詳しく残す）のときなどはほかの球団の試合も詳しく残り、自分の試合が押し出されて 0 試合になることがある。監督の球団（`N.mgr.team`）と `N.me.team` がちがうセーブでは、`N.me.team` の球団の試合も詳しく残る。各試合 600 球まで（`cut`：600 球の上限で切れた試合は true、切れていなければ false。その試合の記録の行の数〔記録の `rows` の長さ。両球団の行も、守備の球団が無い行もふくむ。答えの `n`〔自分の球団の行だけ〕ではない〕が 600 以上で、記録の試合の球の数 `pitches` が有限の数でない〔無い・文字・真偽・配列・null・NaN・Infinity など。古い記録。NaN・Infinity はセーブの JSON では null になるので、起きるのはメモリの中の値だけ〕ときは null〔分からない〕。記録の行の数で見るので、`n` が 300 ほどでも `cut` が true や null になることがある）。
- **確定したサインだけ**（1球に最後の1行）。行の `req` は、判断の監査がある球では捕手リードAIの要求（第1候補）で、最初のサインと同じとはかぎらない。ただし**監督の作戦の球**（配球サイン〔ブラウザだけ。ヘッドレスの生中継には無い〕と、ウエスト〔生中継の `pitchout`〕。両方を出したときは配球サインが先）にも、AI設定の捕手リード（`N.gopt.counterLead`）が 2（既定）なら判断の監査があり（行の `exception` が 'MANAGER'・`source` が 'M'）、その `req` は**指示の範囲の中の第1候補**（配球サインは指定したコースの候補の中、ウエストは外す球の候補の中で選んだ球。捕手リードAIが全部の候補から自由に選んだ要求ではない）。作戦の球では、最初のサインもいつも指示の範囲の中から選ばれ、`source` はいつも 'M'（最初のサインが範囲の中でも 'C' にはならない。ブラウザの生中継で投げる前に作る先読みも、同じ判断の処理を通る）。作戦の球の行の形は、`req` と `ag` が指示の範囲の中・`reject` 0（首振りをしない）・`reason` 空（要求の理由も合意の理由も記録しない）。作戦の球では、1035 の安全の判定は指示の範囲だけを見て、予算でも候補を外さないので、最初のサインが 1035 に入れかえられることもない（`reject` を 1 にする入れかえは起きない）。生中継のウエストは打席ごとの指示で、出した打席の全部の球にかかる（その打席の自分の球団の行は、判断の監査があれば全部 'MANAGER'）。ただし、その打席が敬遠になったとき（同じ打席に `ibb` も出したときなど）は敬遠が先で、行は 'MANUAL'。`auto:'pit'`（守りを監督AIにまかせる）を出したあとは、ウエストも配球サインも効かず、行は 'MANAGER' にならない。ヘッドレスの生中継は、どちらの組み合わせも誤りにしない。**自分の球団が守った行で `forced` が真になるのは次の3つだけ**：(1) 監督の作戦の球（`source:'M'`。判断の監査があれば `exception:'MANAGER'`、無ければ `exception` null・`risk` null）、(2) 手動の球（敬遠と監督の1球。`exception:'MANUAL'`・`source:'M'`）、(3) 相手のバント・スクイズの球（`source` は 'C' か 'P'、`exception` は null・'CENTER-02'・'FORK-HIGH' のどれか。候補はしぼられず、`req` はふだんと同じ第1候補）。`source:'M'` が付くのは (1)(2) だけなので、`source:'M'` で `exception` が 'MANAGER' でも 'MANUAL' でもない行は、判断の監査が無い作戦の球（捕手リードの設定が 1 のとき）だけで、判断の監査がある行には出ない（もし出たら、作戦か手動の球として扱う。CI4 本体 第A段の `manualOther` と同じ分け方）。1035 の `forced` の式には狙い球（`aim`）・進塁打（`hitRun`）・手動の打撃もあるが、どれも自分の球団が**打つ**ときの指示なので、相手の球団が守った行にだけ付く（この命令はその行を返さず、`excluded.opponent` に数える）。試合中の配球の方針（生中継の `liveCommand` の `plan`：low・zone・waste・brk。ブラウザの「配球：低めに集める」など）は候補の重みを変えるだけで、`forced` を真にせず、`exception` も 'MANAGER' にしない（`liveStart` の `plan`〔先発の降板ライン・攻撃方針・勝ちパターン〕は配球の指示ではない）。手動かどうかは `source` でなく `exception` で見分ける（`source:'M'` は監督の作戦の球と手動の球の印で、それだけでは手動と決まらない。`exception:'MANUAL'` は敬遠と監督の1球だけ）。**敬遠（申告敬遠の命令でも、ゲームが自動で決めた敬遠でも、投げた球の数だけ `exception:'MANUAL'` の行が残る）・手動の球（`exception:'MANUAL'`）と、判断の監査が無い球（`risk` が null で `exception` が 'MANUAL' でない行）では、`req` はその球の最初のサイン**（手動の球では指示した球で、`ag` と同じ・`reject` 0・`reason` は空）。首振りで消えた最初のサインの専用の欄は記録に無い。失効したサインは記録に無いので返さない（対象外）。
- **試合の途中の球は、試合が終わるまで入らない**。生中継の最中に呼ぶと、終わった試合だけが返る。
- 持ち主は「いまの自分の球団」で決める（前の季の試合でも、行の `team` がいまの自分の球団なら返す）。自分の球団が無い状態では誤りにせず、`team:null`・試合 0 で返す。
- key の無い試合も、自分の球団が出ていれば返す（その試合の答えには `key` の欄が無い。`game` を渡したときは当たらない）。
- 答えの欄：`v`（CI4 の命令で共通の値。この節の答えの形を変えたとき〔第2段.2b-2 の欄・2b-3 の `cut` の null〕も変えていないので、答えの形の見分けには使えない）・`team`・`source`・`games`（試合ごとに key・y・round・day・home・away・score・`n`〔返した行の数〕・`cut`・`rows`）・`total`・`excluded`・`held`。`game` を渡したときだけ `gameAsked`（渡した値）と `gameFound`（recent にその key の試合があったか。自分の球団が出ない試合でも真）。
- 誤り：NOT_MY_TEAM（`team` を渡していて、自分の球団とちがう。自分の球団が無いセーブで `team` を渡したときも）・NO_GAME（ゲームを読みこんでいない）・NOT_AVAILABLE（この命令の無い古いエンジン）・NOT_READY（getOwnBatterySign。NO_GAME・NOT_MY_TEAM にならないときはいつも。つまり、ゲームを読みこんでいて、`team` を省いたとき・null のとき・自分の球団と同じ文字のとき。自分の球団が無いセーブでは、`team` を省くか null なら NOT_READY、`team` を渡すと〔どの値でも〕NOT_MY_TEAM）。

## CI4 本体 第A段：CI4 のモード（legacy・shadow）と shadow の記録
- 計画：CI4_BODY_A_PLAN.md（§6 に作り方の細部）。**legacy（いまの捕手リードAI 1035 FINAL）と shadow のどちらでも、試合の結果・乱数・成績・セーブの公式の部分・1035 の判断と記録は同じ**。shadow は、1球ごとに 1035 が決めたあとで、新しい評価（CIShadow v0）を裏で計算して記録するだけ。
- セーブのキーは `ci4Mode` の1つ（legacy のときは置かない）。**キーが無い古いセーブは legacy**。知らない値（'ci4-x'・数など。のちの段のモード名 ci4-strategy・ci4-battery・ci4-physics もこの版では知らない値）は、1日を始める前に止まる（日付・練習・試合・成績・乱数は進めない）。読みこみの警告にも出る。
- モードは試合ごとに、その試合の最初の球のときの値で決まり、試合の途中では変わらない。

| 命令 | 引数 | 答え |
|---|---|---|
| `setCi4Mode` | `mode`（'legacy'・'shadow'・'strict'。strict は本体B-2a から） | `before`・`mode`・`model`（'ci4s-v0'）・`note`。モードが変わると shadow の記録を消す。誤り：BAD_ARGS（ほかの値）・NOT_NOW（試合采配の途中。strict への・strict からの切りかえは、試合の途中のセーブ〔イニングの頭から再開する記録〕があるときも）・NO_GAME |
| `getCi4Mode` | なし | `mode`・`modeOk`・`modeError`・`inSave`・`modes`・`later`（のちの段のモード）・`model`・`configHash`・`records`（いまの記録の数）・`games`（記録した shadow の試合の数）。読むだけ |
| `getCi4Shadow` | `limit`（1〜500、既定 50）・`offset`（古い方から数える。無いときは新しい方の `limit` 件） | `summary`（件数・1035 の要求と同じ割合・球種だけ・区画だけ同じ割合・差の分布・深さ2で最良が変わった割合・計算の時間の中央と99%点〔µs〕・`configHash`・`coverage`・監督の指示の球 `cons`）・`records`（1球の記録）・`recentGames`（いまの記録の中の直近20試合の要約）。読むだけ |

- 1球の記録の主な欄：`best`（shadow の最良。深さ2）・`best1`（深さ1の最良）・`req`（1035 の要求〔判断の監査の第1候補〕。無い球は null）・`ini`（最初のサイン）・`agr`（合意）・`act`（実投球）・`res`（結果）・`end`（打席の終わりの記号）。候補の `c` は「値−その場面の RE」（期待失点の変化。小さいほど捕手によい）。`dq`＝1035 の要求の値−shadow の最良の値（同じ shadow の型で比べた差。0 以上）。`react`（見逃しのボール・見逃しのストライク・空振り・ファウル・死球・インプレーの確率。和が1）。`exec`（最良の候補の実行の分布の要約）。`exc:'MANUAL'`（申告敬遠・監督の1球〔監督が球種とコースを決めた球〕。一致の割合から外す。1035 が監督の上書きとした球〔`source:'M'`〕で、配球サインでもウエストでもないものもここに入り、その数を `manualOther` に出す）。`cons:1`（監督の指示の球＝配球サイン・ウエスト。1035 は指示の中で選び、shadow は全部の候補から選ぶので、**一致の割合・差の分布から外し**、`summary.cons`・`consReqN`・`consSameReq` に別に数える）。`kind`（試合の種類）・`key`（1球の鍵＝試合ID＋1035 の判断の番号。試合ID が無い試合〔ヘッドレスの試合采配など〕は 1035 の判断の番号だけ。判断の番号が無い球は試合・打席・球の番号など）。
- shadow が使う入力は、公開の値（カウント・走者・登録の球種・能力・投球数）と観測（捕手の感じた制球・打者の観測・今季の成績）だけ。投手のその日の本当の状態・打者の本当の得意不得意・次の乱数は使わない。能力は素の選手の値（自分の選手〔プロの選手モード〕の球でも、その日の調子や隠れた補正を足さない値）。**値は校正していない（第A段は数を出すだけで、どちらがよいかは言わない）**。
- 記録はメモリだけ（最大 20,000 球。古いものから捨て、捨てた数を `dropped` に数える。要約は捨てた球もふくむ）。セーブ（書き出し）では消えない。
- **記録が消える時**：別のセーブを開いたとき（`loadSave`・`newSeason`・ブラウザでセーブを読みこむ。記録は読みこんだデータの入れ物ごとに持つので、同じセーブのファイルでも読みこみなおすと消える〔ヘッドレスの `loadSave` は毎回読みこみなおす〕。ブラウザでプロ野球の画面を開きなおしただけ〔読みこみなおしていない〕では消えない）、モードを変えたとき（`setCi4Mode`）、`reset` のとき。ブラウザの 1035 の画面で「乱数をそろえて比較」を押したときも消える（比較はセーブの写しで試合を回すので、別のセーブとみなす。比較の球は記録しない）。
- **記録がもどる時**：書く命令が失敗して状態をもどしたとき・`liveAbort`・試合采配の失敗で試合の前にもどしたとき・`liveResume`／`liveRestoreInning` で写しにもどしたときは、記録と要約も写しを取った時にもどる（ブラウザの1日の取り消しも同じ）。ただし、写しを取ったあとで別のセーブを開いて記録が消えたときは、もどさずに空のまま（要約も 0）。`liveExport` で書き出した記録から `liveResume` したときは、同じエンジンでも新しいエンジンでも、shadow の記録は持ちこさない（記録は空から。書き出しに CI4 の記録の印を入れないため）。`liveExportInning` の答えにも印を入れない。`liveRestoreInning` は同じエンジンの中のやり直しなので、印（試合采配を始めた時の物）を中で渡し、試合采配を始めた時の記録にもどしてから、作りなおした試合の球を記録する（試合采配の前の試合の記録は残る。本体A-5 で直した。本体A-4〔headless152z〕から headless157 までは、このとき記録が空になっていた。試合・セーブ・乱数は変わらない）。
- **作りなおし**：試合は 1035 の試合の鍵と試合ID で見分ける。試合ID の無い試合（試合采配の試合など）は 1035 の試合の鍵だけで見分け、同じ鍵で試合ID の無い試合がもう一度来たら作りなおしとみなす。同じセーブの中で同じ試合を作りなおしたとき（ブラウザの試合采配のイニングの頭からの作りなおし・途中保存からの再開）は、その試合の前の記録を消して、作りなおした試合の球で記録しなおす（`coverage.rebuilt`・`rebuiltDrop`）。同じ1球の鍵の記録が来たら新しい方にする（`coverage.dupKey`）。
- `coverage`：`evaluated`（計算して記録した球）・`noN`（試合の文脈にセーブが無い試合〔二軍・国際大会など〕の球。計算しない。読みこんでいるセーブが shadow のときに数える）・`noNKind`（その種類ごと。試合の種類〔`KS` 紅白戦・`FJ`・`FR` など〕があればそれ。無い試合は球団の id で、`INTL`＝国際大会〔日本代表の試合〕、`EX`＝交流試合〔日米野球・復興試合・東西対抗など〕。見分けられない試合は `?`）・`byKind`（試合の種類ごとの計算した球）・`manual`・`manualOther`（`manual` のうち、申告敬遠でも監督の1球でもない監督の上書きの球）・`cons`・`rebuilt`・`rebuiltDrop`・`dupKey`。`configHash` は shadow の型の設定（リーグの値・重み・版）の hash。

## CI4 本体B-2a：strict（中央の要求の禁止）
- **B-2a-4（headless171c〜。計画 CI4_BODY_B2a4_PLAN.md）：新しいゲームは strict で始まる**。`newSeason`（とブラウザの新しいゲーム）でペナントのデータを作ったとき、`ci4Mode`＝'strict' を置く（最初の試合の前）。（headless171c〜：正しいリーグの無いセーブにゲームがリーグを作ったときも strict。headless171e〜：players・teams が配列の壊れたセーブも同じ。）legacy で始めたいときは `newSeason` のすぐあとに `setCi4Mode {"mode":"legacy"}`。**すでにリーグのあるセーブは変えない**：キーの無い古いセーブ（リーグのあるもの）は今までどおり legacy、モードを選んだセーブはそのモード。strict と legacy の中身（配球・乱数・セーブ）は前の版と同じ。新しいセーブのキーは足していない。
- 計画：CI4_BODY_B2a_PLAN.md。`setCi4Mode {"mode":"strict"}` で選ぶ（ブラウザはメニューの「プレーの設定」の「CI4（捕手の新しい評価）のモード」）。セーブのキーは `ci4Mode`＝'strict'（legacy はキーを置かない）。**strict のセーブを、strict を知らない古い版で開くと、知らないモードとして1日を始める前に止まる**（その版で legacy にもどせる）。
- strict の試合では、**全12球団の CPU と自分の球団の捕手AIの自動の配球**が、ど真ん中（中央 z=4）を要求・代案・合意しない。全12カウント・全捕手タイプ・全投手・全試合進行方式（自動試合・試合采配・ヘッドレス）で同じ。首振りのあとの再提案・投手の対案・候補が足りないときの代わり・1035 の最終の選びなおしでも中央にもどさない。中央以外の候補が1つも無いときは、中央にせずに誤りで止める。
- **監督の明示の指定は許す**：自分の球団の配球サイン（`sign`）・手で決めた1球・ピッチアウト・申告敬遠は、中央を指定すればそのまま投げる（集計は手動として別に数える）。
- **投げた球が中央に入る失投は従来どおり起こる**（制球の処理と物理エンジンの判定は変えていない）。実際に中央に入った球は別に数える。
- 1035 FINAL の凍結の区間の文は変えていない（外から包むだけ）。ガードは乱数を引かない。legacy と shadow の試合は B-2a の前と同じ。
- モードは試合ごとに、その試合の最初の判断のときの値で決まり、試合の途中では変わらない。

| 命令 | 引数 | 答え |
|---|---|---|
| `getCi4Guard` | `mode`（'all'・'strict'・'other'。既定 'all'。strict＝strict の試合だけ、other＝それ以外の試合だけ） | `auto`（自動の配球：判断の数 `n`・中央の要求 `reqCenter`・合意 `agrCenter`・投手の対案 `altCenter`・投手が先に出したかった球 `pitcherTopCenter`・1035 の監査の要求と最良・CENTER-02・中央の例外の理由・率 `reqRate`・`agrRate`・実際に中央に入った球 `actCenter`/`actN`・中央でない合意から中央に入った球 `offToCenter`/`offN`・ガードが選びなおした数 `guard`）・`manual`（監督の指定）・`cls`（種類ごとの全部の数）・`byCount`（12カウント）・`byStyle`（捕手タイプ）・`bySide`・`bySit`（2ストライク・終盤の接戦・最終回の3-0・3ボール）・`byTeam`（守備の球団）・`threeBall`（3ボールからの四球）・`modes`（モードごとの試合の数）・`games`・`kinds`・`note`。読むだけ |

- 集計はメモリだけ（セーブに入らない）。別のセーブを開いても消えない（この起動のあいだの合計）。書く命令が失敗して状態をもどしたとき・`liveAbort`・写しにもどしたときは、集計も写しを取った時にもどる。
- 「自動」は監督の明示の指定が無い球。strict の試合で `auto.reqCenter`・`auto.agrCenter`・`auto.altCenter` が 0 でなければ不具合。
- **B-2a-2（headless168〜。計画 CI4_BODY_B2a2_PLAN.md）**：1035 FINAL の次の球の計画（カウントが進んだときの分岐。判断の記録の `audit.plan` の `endZ`・`routes`、生中継の「次球の分岐と予測失点」、分析の「打席の計画」）からも、strict の自動の判断では中央を外す（凍結区間の文は変えず、外から包む）。B-2a（headless167）では、計画に中央が出て、その値が 1035 の候補の順位の値（routeQ）にも入っていた（要求・合意の中央は 0）。そのため **strict の試合の結果は headless167 と変わる**（legacy は同じ）。
- `getCi4Guard` の `auto` に、記録の次の球の計画の数 `planN`・終わりの球が中央の数 `planEndCenter`・分岐の候補の数 `planRouteN`・分岐の候補が中央の数 `planRouteCenter` と、`guard.cont`（次の球の計画を中央抜きで計算した判断の数）を足した。strict の試合で `planEndCenter`・`planRouteCenter` が 0 でなければ不具合。`ver.guard` は 'ci4g-strict-2'。
- **B-2a-3（headless169〜。計画 CI4_BODY_B2a3_PLAN.md）**：(1) strict の試合で、配球サインの区画が中央でない判断とピッチアウトの判断でも、次の球の計画を中央抜きで計算する（今の球は監督の指定のまま。中央の配球サインの判断の計画は今までどおり）。(2) strict の自動の判断で、捕手の評価の「比較モデル（各項単独）」の候補（判断の `best[1]`〜`best[3]`）が中央のときは、同じ式で項の値を計算しなおして中央以外を選びなおす（計算しなおしが元とちがったら第1候補を使い、`guard.cmpMiss` に数える）。(1) は strict の試合で、監督の配球サイン・ピッチアウトの球の区画の中の球種の順位を変えることがある（どれだけ変わるかは未確認）。(2) が変えるのは捕手の評価の比較モデルの記録（`S.leadV2.catchers.*.seqRuns`・`adaptRuns`・`planRuns`）だけで、試合の結果は変えない。legacy は同じ。（headless170 で直した説明。headless169 の README は「どちらも strict の試合の結果・記録の数を変える」と書いていた：審査 B2A3-T15 の指摘3）
- `getCi4Guard` の `auto.guard` に `cmp`（比較モデルの候補を選びなおした判断）・`cmpMiss`（計算しなおしが元とちがった判断。0 でなければ不具合）を、`manual` に監督の指定の判断の計画の数（`signOffPlan*`＝中央でない配球サイン、`signCenPlan*`＝中央の配球サイン、`pitchoutPlan*`、`signContM`・`pitchoutContM`）を足した。strict の試合で `signOffPlanEndCenter`・`signOffPlanRouteCenter`・`pitchoutPlanEndCenter`・`pitchoutPlanRouteCenter` が 0 でなければ不具合。`ver.guard` は 'ci4g-strict-3'。
- 「作りなおした試合」（`rebuilt`）は、同じ試合がもう一度始まったときの数。`liveRestoreInning` などで写しにもどしてから作りなおしたときは、集計を写しの時にもどしてから数えなおすので、この数は増えない。

## CI4 PRG2：理由の生成 2.0（headless170〜。読むだけ。計画 deliveries/CI4/PRG2/CI4_PRG2_PLAN.md）
| 命令 | 引数 | 返すもの |
|---|---|---|
| `getPitchReasons` | `game`（試合の鍵。省略で直近3試合すべて）・`team`（守備の球団で絞る）・`limit`（試合ごとの行の上限。既定 600）・`tier`（short・standard・detail。省略で AI の設定の「理由の表示量」）・`mode`（'record' で文面を記録の文面に固定。試験用）・`audit`（false で確かめを省く） | 球ごとに、理由ごとの意味 ID（`R.<規則コード>`）・文面 ID・段（request・agreement）・主体（段で決まる：request は C 捕手・agreement は P 投手。監督の指定〔記録の例外 MANAGER・MANUAL〕の球は理由が無いので出ない）・表示の文・全文・1035 の記録の文（`orig`）・差し込みの照らしに通ったか（`ok`）・通らなかった理由（`why`）・選べた文面の数・直前8球に全部出ていたか（`excluded`）・記録で確かめた規則の条件（`audit.fail`＝記録と合わない条件、`audit.skip`＝記録で決まらない条件）。PRG-1（headless171b〜）：行の `tactic`＝その球に作戦がからんだか（記録の forced。配球サイン・ピッチアウト・申告敬遠・攻撃側のバントやエンドランなど。理由の主体は変えない）、理由ごとの `near`＝直前8球に近い文〔組み立ての重複の門と同じ定義〕しか残らず、近い文を選んだか |
| `getReasonDictionary` | なし | 辞書の版・登録数（既存 1,035・足した 428。headless172h の組み立ての出力）・意味コード数（既存 415・足した 44）・組み立ての門で落ちた数（重複の種類ごと）・既存の文面どうしの重複の組（消さずに登録）・無効数・このセーブの直近3試合で選ばれた文面と意味の数・数え |

- PRG-0 の辞書は 1035 FINAL の既存の 415 規則・1,035 文面だけ（新しい文面 0）。文は、記録の理由と同じ規則の文面から、同じ試合・同じ守備の球団の直前8球に出た文を避けて選ぶ。差し込みの値は、1035 が記録した文を記録の文面に照らして読みもどした値（判断のときの値）だけを使う。判断・記録・セーブ・乱数は変えない（文は呼んだときに作る。セーブに入らない）。
- 元は S.ai1035.recent（記録が詳しく残った試合の直近3つ。各600球まで）。試合の途中の球は、試合が終わるまで入らない。
- 切りかえ：エンジンの `window.__PRG2_OFF` が真なら画面は今までの文（命令の答えは同じ。`off` の欄が真になる）。
- PRG-1（headless171〜）：辞書に、既存の規則と同じ理由を言う新しい文面と、既存の規則にむすんだ新しい意味（カウント・交渉の段など）を足した（数は `getReasonDictionary` の `registered`・`meanings`）。新しい文面は、文に書いた事実（カウント・走者・アウト・回・点差・同じ打席の前の球・打者と投手の交代・首振りと合意）が、その球の記録の行で全部成り立つときだけ選ぶ。事実は判断のときにあった物だけ（その球の実投球・結果・あとの球は使わない）。監督の指定は投げる前に分からないので使わない。新しい意味は、記録の理由の規則がその意味のむすぶ規則にあり、段が同じときだけ、その理由の代わりの文になる（`meaningId` が新しい意味の ID、`rule` が記録の規則）。配球・試合・乱数・セーブは PRG-0 と同じく変えない。
- PRG-2（headless172〜）：辞書に、捕手の配球思想（14 の型）の意味（`meaningId` が `S.` で始まる）と、前の球・投手の交代・走者などの状況の意味（`O.`）を足した。型の意味は、その球の捕手の主の型（記録の行の `style` の最初の値）がその型で、記録の理由がその型の規則のときだけ、その理由の代わりの文になる（副の型のことは言わない）。状況の意味は、文に書いた状況がその球の記録の行で成り立つときだけ選ぶ。配球・試合・乱数・セーブは変えない。
- PRG-2.2（headless172d〜。辞書 prg2-d2.3・コード prg2-2.2）：文面に「立てば使わない条件」（forbids）を足した。選ぶ（select）ときは、文の言うことと、その球の記録の行の事実を照らし、食いちがう文面を表示に使わない：前の球と「別の高さ」「反対側」と言う文は、同じ打席の前の球の実際のコースと、要求（合意の段は合意）のコースが同じ区分（高め・真ん中・低め／内角・真ん中・外角）のとき、首振りのあとの合意の文の「別の候補」「球種を変え」「コースを変え」「球種だけ」「コースだけ」は、要求と合意の球種・コースと食いちがうとき、「早めに追い込む」は 2 ストライクのとき、「代わりにフォーク」と、差し込みがフォークになる「代わりに{pitch}」、前の球から「コースを変え（別のコース・コースを移）」と言う文は前の球と同じコースのとき、「前の球で〜た{pitch}」は球種がちがうとき、「前の球…速度帯が近い・異なる」は速度帯（1035 の PT_M の速さの差 5 以内）が合わないとき。前の球が指定の球（ウエスト・バント・エンドラン・申告敬遠・手動など）のときは、1035 が前の球の記録（h.last）を書きかえないので、前の球を材料にする規則（要件 last）の新しい文面を使わない（1035 の文面か記録の文のまま）。前の球の結果（空振り・見逃し・ファウル・ボール）で分けた、高さ・横を変えると言わない代わりの文面を足した。その規則の文面が全部除かれたときは、その規則にむすんだ意味の文を使い、それも無いときだけ記録の文のまま。記録に固定（record）と記録の文は変えない。登録は 1,384（既存 1,035＋新 349）。配球・試合・乱数・セーブは変えない。
- PRG-2.3（headless172e〜。辞書 prg2-d2.4・コード prg2-2.3）：legacy で要求が真ん中（区画 4）の行では、コースの名を差し込む新しい文面が「新しい文面は真ん中を言わない」守りで使えず、「反対側の」「別候補の」と言う記録の文にもどっていた。コースの名を言わない文面に置きかえた（意味と条件は同じ）。走者の塁を言う文面（主武器の後逸の危険）を足した。既存の文面のうち、{finishPitch}（1035 の続きの計画の次の球）が要求の球種と同じになる TAN-01・TAN-11・XSEQ-10 は、選ぶ（select）ときに表示に使わない。独立した審査で事実の誤り・不自然・水増しとされた文面を直すか外した。記録に固定（record）と記録の文は変えない。登録は 1,399（既存 1,035＋新 364。組み立ての出力 結果/prg2d_build/build.json。headless172e の README の 1,385 は古い数だった）。配球・試合・乱数・セーブは変えない。
- PRG-2.4（headless172g〜。辞書 prg2-d2.6・コード prg2-2.4）：独立した審査（O57zh4e の P15）で事実の誤りとされた主張を表示に使わない。既存の XSEQ-01（直前の球と途中まで似た軌道）は、1035 の条件と目的が前の球と軌道を比べない（目的 tunnel は主武器と比べる）ので、選ぶ（select）ときに全部の行で使わない。既存の TSU-13（第二の決め球{finishPitch}）は、差し込みの球が 1035 の第二の決め球と同じかを判断の前の欄で照らせないので、全部の行で使わない。既存の PAIR-07（異なる変化方向の{pitch}）は、同じ打席の直前の行の実投球がチェンジアップで、その行が指定の球でなく、要求（合意の段は合意）の球種の変化の向き（1035 の PT_M の横・縦の角度）がチェンジアップと 45 度以上ちがう行だけで使う。「ボール先行」と言う新しい文面は 2 ストライク（3-2）で使わない。前の球と軌道を比べる新しい文面・水増し・不自然とされた文面を外し、主武器と比べる代わりの文面（カウントごと）を足した。打者の低めの変化球への警戒を読んで高めを使う理由・フォークを低めに要求する理由は、カウントごとの文面を足した（D45b。前の球と同じ高さへの要求の行で、記録の文〔「高さを変える」〕にもどらない。打席の初球〔前の球が無い〕の行は、計画 D43 のとおり記録の文も候補に残る）。記録に固定（record）と記録の文は変えない。登録は 1,404（既存 1,035＋新 369）・意味コード数 460（組み立ての出力 結果/prg2e_build/build.json）。配球・試合・乱数・セーブは変えない。
- PRG-2.5（headless172h〜。辞書 prg2-d2.7・コード prg2-2.5）：独立した審査（O57zh4g の P15・P8）で、表示の行の事実と照らせないとされた主張を表示に使わない。前の球・前の打席・投手交代・代打を言う既存の文面は、表示の行の事実（この試合の前の行だけから作る）で照らせる行だけで候補にする（救援の投手の最初の打者・打席の初球・2 球つづけて外角・遅い球への手の出かた・同じ投手と打者の前の打席など）。1035 が前の球を読む条件の規則の行では、前の球を言う新しい文面を候補にしない。新しい文面の門を版9 にした（前の球を言う文面は、文が言う前の球の事実を requires に持つこと・語の言いかえで落ちた物の一覧を組み立ての出力に書く）。「ピンチ」と言う新しい文面は、1035 の条件（終盤の接戦か満塁）に合う言い方に置きかえた。照らして合う文面が 1 つも残らない理由（候補が全部外れた行）では、外した主張が記録の文として画面にもどらないよう、新しい文の表示に記録の文の代わりに断りの文「（照らして合う理由の文が無いため、この理由は出していません）」を出す。getPitchReasons の理由の hidden がその行で真になり、hc に原因の印（skip・guard・flag・claim・last）が入る（ほかの行は null）。印は、候補が 0 になった道（why 'skip'）では文面ごとに先に当たった原因を + でつなぎ、記録の文が文面で読めない道（why 'slots'）では 1 つだけ（skip・guard・flag の順に先に当たった物）。orig は記録の文のまま。今までの文（1035 の記録の文）の表示では記録の文を出す。記録に固定（record）と記録の文は変えない。登録は 1,463（既存 1,035＋新 428）・意味コード数 459・門 版9 で落ちた新しい文面 160（組み立ての出力 結果/prg2f_build/build.json）。配球・試合・乱数・セーブは変えない。
- 近い文を避ける（PRG-1・headless171b〜）：直前8球（同じ試合・同じ守備の球団）に出た文と同じ文に加えて、辞書の組み立てで「近い」と判定した同じ規則の文面の組（差し込みだけちがう・語順だけちがう・文字の 2-gram の重なり 0.75 以上）も、ほかに選べる文面があるときは選ばない。残りが無いときだけ近い文を選び `near` を真にする。生中継の球跡タブは、表示の量が「短文」でも全文を出す（PRG-0 は短文で最初の文だけになり、後半の文が消えていた）。
