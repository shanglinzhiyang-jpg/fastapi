# DOT-NPB　AI DIRECT COMMAND 1.16（AI専用の統合操作・分析・試合采配）

AI（ChatGPT や Claude）が監督としてプレイするための入口です。1つのコマンドで、セーブの読みこみ・確かめ・試合の進行・集計・セーブの確定・結果の返却までを行います。ゲームのソースを読んだり、集計のプログラムを作ったりする必要はありません。

- ゲームと同じ野球エンジンを使います（`headless/engine.js`。ゲームの HTML から作ったもの。簡易版のシミュレーターは作っていません）。
- ブラウザ・画面・音はいりません。Node.js 18 以上だけで動きます（追加のインストールはいりません）。
- 結果は標準出力に JSON を1つ返します。診断のメッセージは標準エラーに出します。終了コードは、成功が 0、失敗が 1 です。

## まず動かす

```
node ai-manager.mjs init --team T --year 1995 --lucky-zone on --games 130 --lineup p75,p74,p79,p77,p76,p81,p78,p72,p80
node ai-manager.mjs advance-month --report full
node ai-manager.mjs report --type player --player 川尻
node ai-manager.mjs report --type homeruns --pitcher 古溝
```

セーブは、指定しなければ `saves/current.json` です（`--save PATH` で変えられます）。

## コマンド

| コマンド | すること | 主な指定 |
|---|---|---|
| `init` | 新しいペナントを作る。既存のセーブは `--force` がなければ上書きしない（`--force` のときは前のセーブを `.bak-<revision>` に残す） | `--team`（G・T・D・YB・C・S・H・L・F・M・Bu・BW）・`--year`（その球団の顔ぶれの年）・`--league-year`・`--lucky-zone on/off/auto`・`--games 130/135/140/143/144/146/auto`・`--extra-innings 12〜18`（延長戦のイニング数。既定12）・`--lineup ID,...`・`--seed` |
| `status`（`resume`） | いまの日付・段階・残り試合・設定・revision・エンジン・乱数の状態の指紋 | — |
| `advance` | 進める。止まる条件と、返すレポートの細かさを指定できる | `--games N [--stop atLeast/atMost]`・`--days N`・`--until month-end/season-end/YYYY-MM-DD`・`--stop-on ...`・`--report none/summary/full` |
| `advance-month` | `advance --until month-end` の別名 | `--report` |
| `report` | 集計済みの分析（読取専用） | `--type`（下の表）・`--player 名前かID`・`--split opponent/month/situation/all`・`--pitcher`/`--batter`・`--page`・`--limit` |
| `replay` | 配球の再検証（自分の試合の一球ログ・読取専用） | `--list`・`--game ID`・`--pa N`・`--pitcher`・`--batter`・`--inning` |
| `manage` | 采配の変更。`--dry-run` で確かめるだけ | `--lineup`（9人）・`--positions`・`--nodh`・`--auto-lineup`・`--rotation`・`--closer`・`--next-starter`・`--extra-innings 12〜18`（延長戦のイニング数。ゲームの球場・リーグ設定と同じ。次の試合から） |
| `highlights` | 見どころ（読取専用） | `--from`・`--to`・`--types`・`--min-importance 1〜3`・`--limit` |
| `awards` | ポストシーズンを進めて、年間表彰を1回だけ確定する | `--include-postseason`（必須） |
| `export` | セーブを書き出す | `--out PATH`・`--browser`（ブラウザ版で読める形） |
| `verify` | セーブとマニフェスト・エンジン・乱数・revision を確かめる（読取専用） | — |
| `schema` | 応答の JSON スキーマ（`schemas/ai-direct-1.0.schema.json`） | — |
| `offseason` | オフシーズン：判断待ちの一覧（`status`）・判断待ちが出るところまで進める（`advance`） | `status`・`advance [--until decision/opening/md:N/event:名前/YYYY-MM-DD] [--days N]` |
| `draft` | 新人ドラフト：候補の一覧・調査・指名ボード・入団交渉 | `--list`・`--investigate`・`--board`・`--picks`・`--negotiate`・`--bonus` |
| `fa` | FA：自分の球団の資格者への残留条件・宣言した選手への提示・取り下げ | `--list`・`--stay`・`--offer`・`--withdraw`・`--salary`・`--years` |
| `compensation` | FAの補償：プロテクト名簿・人的補償の選択 | `--list`・`--protect`・`--ids`・`--select`・`--choice`・`--player` |
| `contract` | 契約更改（年俸の査定・複数年・出来高・承認・調停） | `--list`・`--offer`・`--salary`・`--years`・`--incentive`・`--consent`・`--auto`・`--auto-all`・`--offer-all`・`--approve`・`--arbitration` |
| `posting` | ポスティング（海外挑戦）の容認・却下、帰国する選手への提示 | `--list`・`--approve`・`--reject`・`--reason`・`--back-offer` |
| `active-draft` | 現役ドラフト：候補の提出・2巡目・指名の希望 | `--list`・`--submit`・`--auto`・`--withdraw`・`--pref`・`--round2 on/off` |
| `roster` | 一軍・二軍・育成の名簿と人数・外国人の枠、一軍と二軍の入れかえ | `--list`・`--team`・`--up 選手 --down 選手` |
| `trade` | トレード：届いた申し入れ・編成部のおすすめ・相手の判断の見こみ・申し込み・受ける・断る | `--list`・`--recs`・`--evaluate`・`--propose`・`--team`・`--give`・`--take`・`--accept`・`--decline` |
| `foreign` | 外国人の補強：候補・調査・年俸の問い合わせ・契約・生活支援 | `--list`・`--open`・`--scout`・`--ask`・`--sign`・`--support on/off` |
| `release` | 戦力外：候補（ゲームのAIの案と理由）・通告 | `--list`・`--notify`・`--reason` |
| `waiver` | ウエイバー：公示・他球団の公示の請求 | `--list`・`--post`・`--claim` |
| `freeagent` | 自由契約の選手（トライアウトの結果つき）への提示 | `--list`・`--offer`・`--salary` |
| `ikusei` | 育成：支配下登録・再契約・自由契約・育成契約の打診・育成ドラフトの人数 | `--list`・`--promote`・`--resign`・`--years`・`--release`・`--offer`・`--draft-count` |
| `retire` | 引退する選手：任意引退か自由契約か・任意引退にする・復帰・保有権を外す | `--list`・`--mode 選手 --as reserve/free`・`--make`・`--back`・`--free` |
| `plan` | 来季の戦力構想の材料（弱い所・層・年俸・予算・契約が終わる選手・ベテラン・若手）・AIのメモ | `--list`・`--note` |
| `bullpen` | 投手の状態（登板できるか・連投・球数）と、継投の役割・球数制限・連投制限・回またぎ・左右の方針・先発と救援の転向・投手の休養 | `--list`・`--win`・`--long`・`--mopup`・`--setup`・`--limit`・`--streak`・`--streak-all`・`--multi`・`--lr`・`--convert`・`--to`・`--rest`・`--days`・`--clear` |
| `bench` | 正捕手と第二捕手・代打の専門・代打に出さない選手・守備固めの専門・一軍固定と二軍固定・野手の休養と休養の方針・疲労度 | `--list`・`--catcher`・`--catcher2`・`--every`・`--ph`・`--no-ph`・`--defense`・`--lock`・`--where`・`--rest`・`--rest-mode`・`--keep` |
| `leaders` | キャプテン・選手会長・投手キャプテン・役割（副キャプテン・バッテリーリーダーなど）・若手の指導役 | `--list`・`--captain`・`--chairman`・`--pitcher-captain`・`--role`・`--player`・`--mentor`・`--young` |
| `staff` | コーチの一覧と候補・招へい・配置転換・解任・兼任・延長 | `--list`・`--offer`・`--role`・`--salary`・`--years`・`--swap`・`--with`・`--release`・`--ken`・`--to`・`--extend` |
| `dev` | 選手ごとの能力と重点育成（ミート・パワー・守備など）・二軍の出場の方針 | `--list`・`--focus 選手:能力`・`--farm auto/young/veteran` |
| `camp` | キャンプ（秋季・自主トレ・春季）の選手別の練習メニュー（区分とテーマ）・施設・春季キャンプの方針 | `--list`・`--player`・`--plan`・`--phase ac/jt/sc`・`--group`・`--theme`・`--clear`・`--facility`・`--policy` |
| `levels` | 一軍・二軍・三軍の育成方針：二軍の出場の方針・三軍・秋季／冬季リーグに出す選手 | `--list`・`--third on/off`・`--to3`・`--from3`・`--fall ph/awb --ids` |
| `recent` | 直近5・10・20試合の成績：選手（打撃・投球・試合ごと）・球団（勝敗・得失点）・球団の選手全員 | `--player`・`--team`・`--players`・`--games 5,10,20`・`--year` |
| `splits` | 球種別・コース別・ゾーン別・カウント別・左右別・回別・走者別の打率・被打率・OPS と、1球の集計（球種の割合・球速・空振り率・ボール球を振った割合） | `--player`・`--team`・`--as batter/pitcher`・`--by`・`--from`・`--to`・`--vs` |
| `pitches` | 全球団の一球単位の配球の検索（投手・打者・捕手・球団・球種・コース・カウント・場面・結果・球速・サイン・首振り・逆球） | 下の「分析」 |
| `physics` | 物理エンジン（試験版）のモード・版・extras・記録の状態を読む／選ぶ（1.14・物理 P7） | （なし：読むだけ）・`--set legacy/shadow/physics-v1`・`--extras bunt,doubleoff/none`・`--trace on/off`（常駐だけ）。下の「物理エンジン（試験版）」 |
| `trial` | 条件（勝つ・点差・得点・失点・勝ち数・負けなし）を満たすまで、いまの状態の写しから自分の試合を試し、満たした試行で確定してセーブを更新する。満たさなければセーブは元のまま（1.15・納品129） | `--games N`・`--rng`（fresh・derive・same・種）・`--max-tries N`・`--win`・`--lose`・`--min-margin N`・`--min-runs N`・`--max-against N`・`--min-wins N`・`--no-loss`・`--last` |
| `campaign-plan`・`campaign-start`・`campaign-step`・`campaign-resume`・`campaign-status`・`campaign-pause`・`campaign-verify`・`campaign-report`・`campaign-cancel`（`campaign --action plan` などでも同じ） | 複数条件同時達成AI：いくつもの条件（チーム・打者・投手・連続記録・起用）に重みをつけて、期間の中で同時に満たすように、試行の中から選んで1試合ずつ確定する（1.16・納品130）。下の「複数条件同時達成AI」 | `--spec FILE`・`--dir DIR`・`--probe`・`--tries`・`--games`・`--time-limit-sec`・`--max-tries`・`--add-tries`・`--replay`・`--restore` |

すべてのコマンドで `--save PATH`・`--json`（いつも JSON です）・`--pretty`（読みやすく）・`--help` が使えます。`node ai-manager.mjs <コマンド> --help` でそのコマンドのオプションが出ます。

### report の種類（`--type`）

| 種類 | 中身 |
|---|---|
| `summary`・`full` | シーズンのはじめからのレポート（下の「出力の細かさ」と同じ形） |
| `standings` | 両リーグの順位表 |
| `team` | 球団の成績・対戦相手ごとの勝敗 |
| `players`・`pitchers` | 選手の成績（打撃：打率・出塁率・長打率・OPS・WPA・RE24 など。投手：防御率・WHIP・FIP・xFIP・K-BB%・WPA・LI・間合い〈推定〉など）。ページ分割 |
| `player` | 1人の選手：通算・指標・対戦相手別・月別・場面別（打者：得点圏・チャンス・2ストライク・0対0・重要な安打・選球。投手：球種別・球数帯別・巡目別・制球・1球目のストライク・三者凡退）・本塁打（打者）・被本塁打（投手）・捕手なら捕手リードの分析 |
| `catchers` | 捕手リードの責任分析（推定） |
| `lineup` | 打順の機能性と、代わりの打順の比較（模型） |
| `manager` | 最近の試合の先発と打順・ローテーション・抑え・監督の記録 |
| `titles` | タイトル争い（両リーグの上位5人。打率・OPS・防御率は規定に届いた選手だけ） |
| `month` | 月ごとの勝敗 |
| `homeruns` | 本塁打の記録（飛距離・打球速度・角度・方向・球場・ラッキーゾーン）。`--pitcher`・`--batter`・既定は自分の球団 |
| `awards` | 表彰の記録と、スポンサー特別賞・オリジナル賞の途中経過 |
| `fanvotes` | 球宴のファン投票（模擬） |
| `body` | 疲労・部位ごとの体の状態・体調の記録（BODY 1.0）。`--player 名前かID` で1人（部位ごとの状態・日ごとの体調・試合ごとの負荷・故障の記録）、なければ球団の一覧（`--team`・`--farm` で二軍も）。中身は README の「体の記録」 |
| `physics` | 物理エンジン（試験版）の状態・集計・守備・対応の表・係数の台帳（1.14・物理 P7）。`--part status,summary,fielding,coverage,ledger` か `all`（既定は status・summary・fielding）。`--year`・`--since-day` で守備の記録をしぼる。値はヘッドレスの読むだけの命令（`getPhysicsStatus`・`getPhysicsSummary`・`getFieldingPhysics`・`getPhysicsCoverage`・`getPhysicsCalibration`）と同じ。下の「物理エンジン（試験版）」 |

選手は ID でも名前でも指定できます（名前の一部でもよい）。同じ名前が何人かいて自分の球団に1人だけなら、その選手にします。決められないときは `AMBIGUOUS` のエラーで候補を返します。

## 応答の形

```json
{
  "schemaVersion": "1.0", "ok": true, "command": "advance",
  "requestId": "monthly-001", "revision": 2, "mode": "canonical",
  "phase": "regularSeason", "stopReason": "month-end",
  "range": { "from": "2004-04-01", "to": "2004-04-26", "days": 9 },
  "gamesPlayed": 19, "savePath": ".../saves/current.json",
  "report": { "team": {}, "period": {}, "standings": [], "players": {}, "highlights": [], "nextDecisions": [], "warnings": [] },
  "warnings": [], "timingMs": { "load": 0, "simulate": 0, "report": 0, "save": 0 }
}
```

失敗のときは `{"ok": false, "error": {"code": "...", "message": "..."}}` を返します。何も変えずに止まります。おもなエラーは `NO_SAVE`・`EXISTS`・`LOCKED`・`REVISION_MISMATCH`・`REQUEST_ID_REUSED`・`NOT_REGULAR_SEASON`・`SEASON_NOT_FINISHED`・`POSTSEASON_REQUIRED`・`NO_PLAYER`・`AMBIGUOUS`・`NOT_SUPPORTED`・`BAD_ARGS` です。

### 出力の細かさ（`--report`）

- `summary`：勝敗（今季と期間）・順位表・期間の注目選手（打者と投手の上位3人）・見どころ・次の判断の候補（けが・不振・打たれている投手・疲労度が基準をこえた選手・次の日の試合と予告先発）。
- `full`：summary に足して、全選手の期間と通算の成績・両リーグの順位表・期間の全試合・対戦相手ごとの勝敗・疲労度の一覧・タイトル争い・采配の履歴（試合ごとの先発と打順）。
- `none`：レポートなし（速い）。

記録がないものは `null` で返し、理由（`...Reason`・`note`）をつけます。推定で埋めることはしません。

## 進め方（`--mode`）と「一括と分割」

- `canonical`（既定）：1日ごとに、セーブの形に書き出してから読み直して、次の日を進めます。こうすると、「1回で10日」でも「1日ずつ10回（別々のコマンド）」でも、確定する結果がまったく同じです。間に `report` などの読取をはさんでも変わりません。ブラウザ版でいえば、毎日セーブして読みこみ直しながら遊んだのと同じ結果です。
- `continuous`：読み直さずに続けて進めます。ブラウザ版で読みこみ直さずに遊んだのと同じ結果です。エンジン（O51〜）は、ゲームの中の記憶もセーブに残して戻すので、`continuous` と `canonical`、コマンドを分けた場合と一度に進めた場合が、すべて同じ結果になります（O50 までは、`continuous` でコマンドを分けると結果が変わっていました）。

ゲームは「1日」（日程の3日ぶん。自分の試合が2〜3試合あることが多い）ずつ進みます。止まるのはいつも1日の試合が終わったところです。`--games N` の既定（`atLeast`）は N 試合以上になった日で止まり、`--stop atMost` は N 試合をこえる日の前で止まります。月末（`month-end`）は、次の日が翌月になるところで止まり、翌月には入りません。

### 停止条件（`--stop-on`）

カンマで区切っていくつでも指定できます：`losing-streak:5`（5連敗）・`win-streak:5`・`injury`（自分の球団に新しいけが人）・`fatigue`（ゲームの疲労度〈0〜100〉が年齢ごとの基準〈72・66・60〉をこえた。`fatigue:80` のように数字も指定できる。疲労度は能力を下げず、監督AIが休ませる選手を選ぶときに使われる）・`debt:10`（借金10）。

止まった理由は `stopReason` に入ります（`games`・`days`・`month-end`・`date`・`season-end`・`losing-streak（3連敗）` など）。

## 保存・重複・同時更新・復旧

- 保存の順番：一時ファイル → 前のセーブを `.prev` に写す → 置きかえ → 確定のマニフェスト（`.manifest.json`）。マニフェストが確定の印です。書きこみの途中で止まっても、次に起動したときに `.prev`（最後に確定したセーブ）にもどします（応答の `recovered: true`）。
- `revision`：確定のたびに1つ増えます。`--expected-revision N` をつけると、いまの revision が N でないとき、何もせずに `REVISION_MISMATCH` を返します。
- `--request-id ID`：同じ ID・同じ引数で再送すると、確定済みの結果をそのまま返します（`replayed: true`。二度は進めません）。同じ ID で引数が違うと `REQUEST_ID_REUSED` です。最近の200件を `.results/` に残します。
- 更新系（`init`・`advance`・`manage`・`awards`・`game` など）は同じセーブに1つずつ動きます（`.lock`）。別の処理が更新中なら `LOCKED` を返します。止まった処理が残したロックは外して進めます。
- 読取系（`status`・`report`・`replay`・`highlights`・`verify`・`export`）はセーブを書きかえず、ゲームの乱数も進めません。

## 乱数・セーブ・再現性（エンジン O51〜）

- 乱数は2本です。試合の計算（打席・投球・故障・観客・選手の成長など）はゲームの乱数、演出（試合の記事・ニュース・新聞・SNS の文）は演出用の乱数（セーブの `N.fxr`）を使います。記事やSNSの文がどうなっても、試合の結果は変わりません（試験：演出の乱数の種だけを変えても、全試合・成績・選手・ゲームの乱数が同じ）。
- セーブは試合を変えません。セーブ（`export` や、`advance` の中の毎日の書き出し）を何回しても、ゲームの状態・乱数・時計は1か所も変わらず、そのあとの試合も同じです（試験：毎日101回セーブしたゲームと、一度もセーブしないゲームが毎日同じ／セーブを100回くりかえして中身が毎回同じ）。ブラウザ版のセーブ（自動セーブをふくむ）も同じです。
- 分析・一覧（読取系のコマンド、ヘッドレスの読むだけの命令）は、何回実行しても乱数を変えません（試験：1080回実行して、乱数・時計・演出の乱数が1回も動かない）。
- ゲームの中の記憶（史実のペースの補正・元祖貧打の積み上げ・記事やSNSの言い回しの重複よけ・記事の候補など）は、セーブの `__hm` に入り、読みこんだときに戻ります。セーブから再開した結果と、読みこまずに続けた結果がまったく同じです（記事・SNS の文もふくめて）。
- O50 までのセーブを読みこむと、そのセーブには記憶が入っていないので、読みこんだあとの最初の日は、記憶がない状態から始まります（2回目のセーブからは入ります）。O50 までのエンジンと O51 のエンジンでは、同じセーブから進めても試合の結果は同じになりません（演出の乱数を分けたため）。

- 日の途中（1日に2〜3節ある日の「次の試合へ」のあと・試合采配の途中）のセーブでも、その日の記事の候補などが入るようにしました（エンジン O52〜）。日の途中でセーブして読みこみ直しても、続けたのと同じです（O51 は、試合は同じでも、その日の記事・SNS の文が変わることがありました）。

## 1試合ずつ進める（`advance --games N --unit game`・O52〜）

- `--unit game` をつけると、自分の試合をちょうど N 試合進めて止まります。1日に2〜3節ある日は、日付を進めずに1節ずつ（ゲームの「次の試合へ ▶」と同じ）、その日の最後の節は「次の日へ」と同じに進みます。応答の `roundSteps`（日付を進めずに行った節の数）・`daySteps`（日を進めた回数）で分かります。
- 1試合ずつ N 回のコマンドと、N 試合を1回のコマンドで、結果はまったく同じです。ブラウザ版で「次の試合へ ▶」「次の日へ」を押したのとも同じです（試験）。
- 1試合ずつ進めた結果と、`--days` で1日ずつ進めた結果は同じになりません。ゲームでも「次の試合へ ▶」は、1日の始まりの処理（監督の毎日の処理・CPU球団の入れかえなど）より前にその節を行うためです。

## 試合采配：試合の途中の継投・代打（`game`・O52〜）

ゲームの「試合采配（監督モード）」と同じ関数で、自分の試合を決めた場面ごとに止めて、指示を受けます（指示はその場で試合に入り、試合の記録にもそのまま出ます）。

```
node ai-manager.mjs game --start --notify need-pitcher,tired:100,late-close,pitcher-spot --lim 100
node ai-manager.mjs game --pit p112        # 継投（次の打者から）
node ai-manager.mjs game --ph p73          # 代打
node ai-manager.mjs game --continue        # 指示なしで次の場面へ
```

- `game --start`：自分の次の試合まで（ほかの球団だけの節・試合のない日を、ゲームのボタンと同じ順に）進めて、試合前の作戦（`--lim` 先発の降板ライン 90/100/110/120/0、`--off` 攻撃方針 small/kyoda/kidou、`--win` 7・8・9回の投手3人）を入れて試合を始め、最初の判断の場面で止まります。
- 判断の場面（`live.decision`）：理由（`why`）・回・表裏・攻撃か守りか・アウト・走者・点・打者と次の2人・投手と球数とその日の成績・自分の打順・ベンチ（出せる野手）・ブルペン（投げたか・いま投げているか・肩の準備）・使える指示・作戦。`mustChoosePitcher: true` は、代打を出した投手の穴を埋める投手を選ぶ場面です（指示がなければ最初の使える救援投手）。`--suggest` をつけると、ゲームの「承認制」の監督AIの案（`suggestion`）もつきます。
- 通知の条件（`--notify`、カンマ区切り）：`need-pitcher`（投手を選ぶ必要）・`tired:球数`（自分の投手がその球数をこえた。10球ごとに1回）・`runs:失点`（自分の投手がその失点になった）・`late-close`（7回以降で2点差以内：各回のはじめと得点圏に走者）・`pitcher-spot`（5回以降の投手の打席）・`risp`（得点圏に走者）・`inning`（各回のはじめ）・`every`（毎打席）・`start`（試合のはじめ）。既定は `need-pitcher,tired:100,late-close,pitcher-spot`。通知のない場面は、それまでの指示のまま進みます。止まること自体は試合を変えません（毎打席止まって何も指示しないのと、まったく止まらないのとで、結果が同じ）。
- 指示：守り（`--pit 投手`・`--def 打順:選手`・`--ibb`・`--shift normal|pull|in|bunt`・`--plan low|zone|waste|brk`・`--pitchout`）、攻撃（`--ph 選手`・`--pr 塁:選手`〈1＝一塁〉・`--bunt sac|safety|squeeze`・`--steal go|dbl|no`・`--swing power|contact`・`--hr`〈進塁打〉・`--aim 球種`）、`--auto bat|pit|both`（その側を最後まで監督AIにまかせる）、`--notify ...`（この先の通知の条件を変える）。間違った指示（いない選手・投げた投手・攻撃のときの継投など）はエラーで、何も変えません。
- 試合の途中はセーブを書きかえません（試合の前のまま）。途中の記録（試合の前の状態・通知の条件・指示の記録）は `<セーブ>.live.json` に残り、次の `game` コマンドはそこから同じ場面を作りなおして続けます（エンジンを読みこみ直しても、プロセスが変わっても、同じ試合になります）。試合が終わると、試合の結果（その節のほかの試合・その日の終わりの処理をふくむ）をセーブに確定して、途中の記録を消します。応答の `live.game.used` に、実際に出た自分の球団の打者・投手が入ります。
- 試合の途中は、ほかの更新のコマンドは `LIVE_ACTIVE` で断ります。`game --abort` で試合をやめると、セーブは試合の前のまま（その日の試合は行っていない）。`game --status` で、いまの判断の場面を返します。
- 同じ指示なら同じ結果です。ブラウザ版の試合采配で同じ打席に同じ指示を入れたのとも、ゲームの状態（全部）まで同じです（試験。ヘッドレスだけの分析の記録の索引と、詳細ログの保存の形はのぞく）。

### 途中から再開したときの試合の乱数（`--rng`・エンジン O53 修正12〜・ツール 1.10）

- これまでは、途中の記録から場面を作りなおすと、試合の乱数（一球ごとの判定の乱数・打席の結果の見積もり）もまったく同じ状態にもどったので、同じ場面から采配を変えてためしても、同じ乱数で結果が決まりやすくなっていました（試験：采配を2とおりにして次の打席の結果が同じになった割合 14/16）。
- 1.10 から、`game`（途中の記録のファイルから作りなおすとき）の既定は、作りなおした場面のあとの試合の乱数を新しい種に入れかえます（同じ割合 2/16。同じ采配で8回ためすと8とおり）。
  - `--rng same`：これまでと同じ（入れかえない。止めずに続けたのとまったく同じ結果）。
  - `--rng 数`：その種に入れかえる（同じ種なら何度でも同じ結果）。
  - `game --start --rng 数|fresh`：最初の打席の前に入れかえる（既定は same：セーブから同じ試合）。
- 入れかえた種は途中の記録に `[打席, {"_reseed": 種}]` として残るので、その記録から作りなおすと同じ場面・同じ結果になります（再現できる）。場面の作りなおしの照合（`RESUME_MISMATCH`）は、入れかえの前の指紋で行います。応答の `live.rng` に `mode`（fresh・seed）・`seed`・`stampBeforeReseed` が出ます。
- 常駐の形（`ai-server.mjs`）でメモリのまま続けるときは、作りなおさないので入れかえません。
- 入れかえるのは試合の乱数とエンジン全体の乱数で、試合の結果だけでなく、そのあとの日程の試合の乱数も変わります。

### イニング単位のセーブ・復元（`--innings`・`--restore-inning`・エンジン O53 修正13〜・ツール 1.11）

```
node ai-manager.mjs game --innings                              # 通ったイニングの頭（表・裏の最初の打席）の一覧
node ai-manager.mjs game --restore-inning 3 --half top          # 3回表の頭から（そのあとの指示は捨てる）
node ai-manager.mjs game --restore-inning 3 --rng same          # 前と同じ乱数で（同じ采配なら前と同じ結果）
```

- 途中の記録（`<セーブ>.live.json`）は、試合の前の状態と指示の記録を持っているので、どのイニングの頭からでも作りなおせます（試合の前の状態から、そのイニングの頭の打席の前まで作りなおし、そこで止まる。判断の場面の `why` に `restore`）。
- 乱数は既定で新しい種（`--rng fresh`）。`--rng same` で前と同じ、`--rng 数` でその種。入れかえた種は記録に残るので、そのあと作りなおしても同じです。
- まだ通っていないイニングは `NO_INNING`。セーブ（`<セーブ>`）そのものは試合が終わるまで試合の前のままです（ほかの `game` コマンドと同じ）。
- ゲームの画面では、試合采配の「采配メニュー → イニングのセーブ・やり直し」で同じことができ、さらに「ここでセーブする」で、セーブにイニングの記録を書けます（読みこみ直して試合采配を始めると、そのイニングの頭から再開）。

## 常駐の形（`ai-server.mjs`・O52〜）

```
node ai-server.mjs --save saves/current.json --mode continuous
{"id":"1","command":"advance","args":{"games":3,"report":"none"}}
{"id":"2","command":"game","args":{"start":true}}
{"id":"3","command":"game","args":{"pit":"p112"}}
{"command":"shutdown"}
```

- 標準入力に1行に1つの JSON（`command` と `args`。args はコマンドラインのオプションと同じ名前の camelCase：`--request-id` → `requestId`）、標準出力に1行に1つの結果（`id` つき）。来た順に1つずつ実行します。`ping`・`stats`・`shutdown` もあります。
- エンジンとセーブの読みこみ（数秒）は最初の1回だけです。そのあとは、ディスクのセーブが最後に確定したものと同じで、メモリのゲームの状態も同じことを毎回確かめて、メモリのエンジンをそのまま使います。別のプロセスがセーブを書きかえたら、気づいて読みこみ直します。試合采配はメモリのまま続けます。
- 結果は、コマンドを1回ずつ実行したときとまったく同じです（試験：13個のコマンドで、すべての結果とセーブが同じ）。

## エラーのときの完全な復旧（O52〜）

- 更新の命令がエラーになったら（1日の途中・試合の途中でエンジンの中のエラーが起きたときもふくむ）、ゲームの状態・乱数・時計・エンジンの中の記憶を、命令の前とまったく同じにもどします。そのあと同じ命令をやり直した結果は、一度も失敗しなかったときと同じです（試験：2日目の始まり・試合の途中〈3試合目の計算の途中〉で失敗させて確かめた）。
- エンジンは、1日の処理・1節の処理の中のエラーを記録して先へ進む作りです（ゲームの画面ではそのまま続けます）。ヘッドレスの更新の命令では、これを命令のエラー（`ENGINE_ERROR`）にして、途中までの状態を残しません。記事・SNS の処理だけのエラーは、試合に関係しないので、これまでどおり記録して続けます。
- 試合采配の途中のエラーは `LIVE_FAILED` で、試合采配を始める前の状態にもどします。常駐の形では、エラーのあとメモリのエンジンを捨てて、最後に確定したセーブから読みこみ直します。

## オフシーズン（ドラフト・FA・補償・契約更改・ポスティング・現役ドラフト）

ゲームの編成センター（ブラウザ版）のボタンが呼ぶのと同じゲームの関数を呼びます。ゲームのオフの手続きは期限つきで、期限までに何もしなければ、ゲームの決まった処理になります（たとえば契約更改は、期限の最終交渉で差が小さければ合意し、合意できなければ選手が調停を申請します）。だから、オフは「新しい判断待ちが出たところで止まる」進め方を使います。

```
node ai-manager.mjs advance --until season-end --stop-on decision   # シーズン中：8月下旬にドラフトの指名ボードの判断待ちで止まる
node ai-manager.mjs draft --list
node ai-manager.mjs draft --investigate 岡田          # 調べるほど、スカウトの推定の幅がせまくなる（12回まで）
node ai-manager.mjs draft --board p862,p836,p863,p888,p834 --picks 5
node ai-manager.mjs advance --until season-end
node ai-manager.mjs offseason advance                 # ポストシーズン・ドラフト会議・表彰を通って、次の判断待ちで止まる
node ai-manager.mjs offseason status                  # 判断待ちの一覧（期限・何もしないとどうなるか・使うコマンド）
node ai-manager.mjs fa --stay 和田 --salary 160000000 --years 2
node ai-manager.mjs contract --list
node ai-manager.mjs contract --offer 和田 --salary 155000000 --years 2
node ai-manager.mjs contract --offer-all
node ai-manager.mjs offseason advance --until opening # 年度の切り替え・キャンプ・オープン戦を通って、次の年の開幕の前まで
node ai-manager.mjs advance-month --report full       # 次のシーズン
```

- 判断待ち（`pending`）：`key`（同じ案件なら変わらない名前）・`kind`・`title`・`required`（true は決めることが求められるもの。false はしてもしなくてもよいもの）・`deadline`（期限の日。オフの日程の段階で決まるものは目安の日）・`ifNoAction`（期限までに何もしなかったときのゲームの処理）・`state`・`command`（使うコマンドの例）。
- `offseason advance` の止まり方（`--until`）：`decision`（既定。新しい `required` の判断待ちが出たところ）・`opening`（次の年の最初の公式戦の日の前）・`md:N`（オフの日程の段階。10で1か月。97 ドラフト会議・104 表彰・106 FA宣言・108〜 契約更改・112 現役ドラフト・0 年度の切り替え・10 キャンプ・28 開幕）・`event:名前`・`YYYY-MM-DD`・`--days N`。試合はこのコマンドでは進めません（次の年の開幕の前で止まる）。
- 応答には、通りすぎた行事（`passedEvents`）・新しい判断待ち（`newDecisions`）・操作しないまま期限が来た判断待ち（`resolvedWithoutAction`）・自分の球団の選手の移籍と入団と退団（`myMoves`）・ゲームのお知らせ（`notes`：トレードの申し入れなど）が入ります。
- シーズン中の `advance` のレポートの「次の判断」（`nextDecisions`）にも、オフの判断待ち（ドラフトの指名ボードなど）が入ります。ドラフトの候補の一覧と指名ボードの判断待ちは、ゲームの日程の段階 md 78（試合の日付では8月下旬。ゲームの画面では「9月下旬」と書かれている時期）に出て、ドラフト会議（md 97・ポストシーズンの間）の前まで決められます。`--stop-on decision` で、新しく出たところで止められます。
- 選手は名前でもIDでも指定できます。ドラフトの候補は候補の名前かID、契約更改は案件（`ren:2005:p75`）か選手です。
- ゲームの規則で受け付けられない操作（時期がちがう・資格がない・予算をこえるなど）は、`REJECTED` とゲームの理由を返して、何も変えません。
- 規則は、ゲームの設定（現代型・史実準拠・カスタム）のままです。年によってない制度（史実準拠の現役ドラフトは2022年から、など）は `offseason status` の `systems` に出ます。
- 一覧（`--list`・`offseason status`）は読むだけです。一覧を作るときにゲームの中で契約の推定などが作られることがあるので、作ったあとで前の形にもどしています（読取をはさんでも結果が変わらないことを試験で確かめています）。

## 選手の移動（入れかえ・トレード・外国人・戦力外・ウエイバー・自由契約・育成・引退）

ゲームの画面（二軍との入れかえ・トレード・外国人補強・戦力外・ウエイバー・育成・任意引退）のボタンが呼ぶのと同じゲームの関数を呼びます。規則（一軍の人数・外国人の枠・支配下70人・トレードの期間〈7月末まで・11月から〉・補強資金・保留名簿の公示の日・育成の制度）はゲームのままで、受け付けられないときは `REJECTED` とゲームの理由を返して何も変えません。

```
node ai-manager.mjs roster                                   # 一軍・二軍・育成と、人数・外国人の枠・固定
node ai-manager.mjs roster --up 鮎川 --down 石嶺              # 二軍の鮎川を一軍に、一軍の石嶺を二軍に
node ai-manager.mjs trade --recs                             # 編成部のおすすめ（案を作るときに乱数を使うので、セーブを更新する）
node ai-manager.mjs trade --evaluate --team G --give 高波 --take ローズ   # 相手の判断の見こみ（読むだけ・逆提案つき）
node ai-manager.mjs trade --propose --team G --give 高波 --take ローズ    # 申し込み（成立すれば選手が動く）
node ai-manager.mjs trade                                    # 届いている申し入れ → trade --accept ID / --decline ID
node ai-manager.mjs foreign --open                           # 今年の外国人の候補を出す（画面で外国人補強を開いたときと同じ）
node ai-manager.mjs foreign --scout p819 ; foreign --ask p819 ; foreign --sign p820
node ai-manager.mjs release --notify 山沖 --reason 若手に出場機会を   # オフ・保留名簿の公示の日まで
node ai-manager.mjs plan --note "来季は救援と外野を補強"        # AIの構想のメモ（ゲームの計算には使わない）
```

- トレードの申し込みは、相手球団の判断（ゲームの trEval）で成立か不成立が決まります。成立すると、支配下70人をこえる分は自分の球団の二軍の選手が自由契約になります（`trade --evaluate` の `releases` で先に分かります）。不成立のときは相手の言葉と、成立に近いときは逆提案（もう1人足せば成立する選手）を返します。
- 届いた申し入れは、判断待ち（`trade:offer:…`）にも出ます。返事をしないと期限で消えます（断ったのと同じ）。
- 外国人の能力はスカウトの推定（幅と信頼度）です。調査を重ねると幅がせまくなります。年俸は代理人に問い合わせてから数日で分かります。本当の能力は契約してから分かります。
- 今季限りで引退する選手は、年度の切り替えのときに、任意引退（保有権を残す・既定）か自由契約（完全引退）になります。`retire --mode` で決めます。任意引退選手は、年度の切り替えのあと `retire --back` で復帰（二軍・能力はブランクと年齢で下がる）できます。
- オフの判断待ち（`offseason status`）に、トレードの申し入れ・編成会議（戦力外）・ウエイバーの公示・自由契約の選手・契約が終わる育成選手が入ります。

## チームの設定（継投の役割・球数・連投・回またぎ・左右・正捕手・代打と守備固め・リーダー・コーチ・休養）

```
node ai-manager.mjs bullpen                                        # 投手ごとの登板できるか（ゲームの判定）・連投・球数・登板数と、いまの役割
node ai-manager.mjs bullpen --win 7:弓長,8:猪俣,9:古溝 --long 葛西 --mopup 太田
node ai-manager.mjs bullpen --limit 藪:100 --streak-all 2 --multi 中西:forbid --lr strict
node ai-manager.mjs bullpen --convert 山崎 --to RP                 # 先発⇄救援（ローテーションの入れかえ）
node ai-manager.mjs bullpen --sp-rest 3                            # 先発の登板間隔：中3日（2・3・4・default）
node ai-manager.mjs bullpen --sp-rest-for 藪:3                     # 藪を中3日で先発させる（間隔があいたら順番より先に先発）
node ai-manager.mjs bullpen --emergency 葛西 --em-limit 60         # 緊急先発：次の自分の試合だけ葛西が先発（60球まで）
node ai-manager.mjs bullpen --em-auto on                           # ローテ全員が登板間隔不足のとき、救援の投手を緊急先発に
node ai-manager.mjs bench --catcher 木戸 --catcher2 関川 --every 4 --ph 鮎川 --defense 平尾
node ai-manager.mjs leaders --captain 和田 --mentor 和田 --young 今岡
node ai-manager.mjs staff --swap bat --with bat2
```

- 新しい設定（勝ちパターン・ロングリリーフ・敗戦処理・球数制限・連投制限・回またぎ・左右の方針・正捕手と第二捕手・代打と守備固めの専門・若手の指導役）は、エンジン（O48〜）のつなぎ口から、監督AIの試合の中の判断に入ります（表示だけではありません）。
  - 勝ちパターン：7回以降の1〜3点リード（9回以降の本拠地の同点も）で、その回の指定の投手が登板できれば、その投手が出ます。
  - ロングリリーフ：先発が5回までに降りたとき。ロングリリーフに指定した投手は、2イニング目も投げられます（球数・失点しだい）。
  - 敗戦処理：4点以上のビハインドのとき。
  - 球数制限：その球数に達したら交代します（打席の途中では代えないので、1打席分こえることがあります）。
  - 連投制限：「何連投まで」（1＝連投させない）。投手別か球団全体。ゲームの登板できるかの判定に足します。
  - 回またぎ：allow（2イニング目も投げさせる）・forbid（1イニングで交代）・auto（ゲームのまま）。
  - 左右の方針：auto（ゲームのまま：終盤の接戦で左打者のとき7割で左の救援）・strict（終盤の接戦は、打者と同じ利き腕の救援）・off（左右を考えない）。
  - 正捕手・第二捕手：先発の捕手。第二捕手は `--every N` 試合に1回と、正捕手が出られない日。試合の途中の捕手の交代は、捕手リードAIの判断のままです。
  - 代打・守備固めの専門：監督AIが代打・守備固めを出すとき、先に選ばれます（出すかどうかはゲームの判断）。代打に出さない選手も指定できます。
  - 若手の指導役：春季キャンプの「ベテランの教え」で、指定した指導役が優先されます（ゲームの条件：同じ守備・投手のベテラン、24歳以下、1人が教えるのは2人まで）。
- 抑え・セットアッパー・ローテーション・休養・キャプテンなどの役割・コーチは、ゲームにある設定をそのまま使います（セットアッパーは `bullpen --setup`、抑えとローテーションは `manage`）。
- 先発⇄救援の転向（`bullpen --convert 投手 --to SP|RP`）は、ゲームのローテーションの設定（manage --rotation と同じ）で行います。ローテーションが監督AIにおまかせのときは、いまの先発の投手から作り、そのあとは監督の指定のローテーションになります。救援から先発にした投手は、はじめの2回の先発で球数の上限が下がります（ゲームの決まり）。
- 複数の指定を1つのコマンドに書くと、書いた順に行い、どれかが受け付けられなければ何も変えません。
- 投手の疲労（連投・球数）は投手の力を下げません。登板できるかと、監督AIの継投の順番に使われます。
- 設定は、ライブで自分が采配する試合には使いません（その試合は打席ごとに決めます）。
- `bullpen --clear` で新しい設定をすべて解除すると、設定をしなかったのと同じ試合になります。

### 先発の登板間隔と緊急先発（エンジン O53 修正11〜・ツール 1.9）

- `--sp-rest 2|3|4|default`：先発の登板間隔（中2日・中3日・中4日。default＝中4日＝これまでどおり）。ローテーションの順番のまま、この間隔があいた先発から投げます（足りない先発は飛ばす）。ローテーションを4人にすると中3日、3人にすると中2日で回ります。ローテーションが監督AIにおまかせのときは、いまのローテーションを固定します。
- `--sp-rest-for 投手:2|3|4|none`：その投手を中N日で先発させます。指定の間隔があいたら、ローテーションの順番より先に先発します（ほかの先発の順番はそのまま。中N日未満では投げない）。先発の投手（ローテーションか役割が先発）だけ。
- `--emergency 投手 [--em-limit 球数]`・`--emergency none`：緊急先発。次の自分の試合だけ、その一軍の投手（救援の投手・登板間隔の短い先発も可）が先発します。投げたら指名は消えます（雨天中止なら次の試合へ）。ローテーションの順番は進めません。球数の目安は20〜150球（なし＝ゲームの判断）。
- `--em-auto on|off`：ローテーションの全員が登板間隔不足のとき、休んでいる救援の投手（前日・当日に投げていない・スタミナ順。抑えとセットアッパーは除く）を緊急先発にします。off のときは、これまでどおり「最も休んだローテの投手」が先発します。
- 試合の中（監督AIの継投の判断）：中3日の先発は球数の目安が12球、中2日は25球（中1日以下は35球）少なくなります。救援の投手の緊急先発は「40＋スタミナ×0.5」球まで。`--em-limit` があれば、それ以下。
- `bullpen`（一覧）の `starters`：登板間隔の設定・中N日の指定・緊急先発・自動・次の先発（kind：em＝緊急先発・emauto＝自動の緊急先発・pri＝中N日の指定・rot＝ローテーション・ai＝監督AIにおまかせの予想）・ローテーションの投手ごとの「中何日か・投げられるか」。
- 優先：ヘッドレスの `applyDecision` の `starter`（その日の先発の直接の指定）＞緊急先発＞中N日の指定＞ローテーション。
- どれも使わないときは、これまでとまったく同じ試合です（試験 SR-OFF）。設定はセーブ（N.mgr）に入ります。ゲームの画面では「投手起用」のメニューの下の4項目で同じ設定ができます。

## 育成（重点育成・練習メニュー・キャンプ・二軍と三軍の方針）

```
node ai-manager.mjs dev                                  # 選手ごとの能力・重点
node ai-manager.mjs dev --focus 平尾:fld,高波:con,藪:ctl  # 重点育成
node ai-manager.mjs dev --farm young                     # 二軍の試合は若手を優先して出す
node ai-manager.mjs camp --player 平尾                   # キャンプの段階ごとのメニュー（ゲームの提案か監督の指定）
node ai-manager.mjs camp --plan 平尾 --phase sc --group young --theme con
node ai-manager.mjs camp --policy bat                    # 春季キャンプの方針（年に1回・開幕の前）
node ai-manager.mjs levels --third on --to3 鮎川          # 三軍を置いて選手を移す
node ai-manager.mjs levels --fall ph --ids 平尾,高波      # 秋季リーグ（フェニックス・リーグ）に出す選手
```

- 重点育成（`dev --focus`）は、エンジン（O49〜）のつなぎ口から、ゲームの成長の3か所に入ります。
  1. 二軍の若手の成長（ゲームでは26歳以下の二軍の選手が10日ごとに少し伸びる）：抽選で選ばれる能力を、重点の能力に置きかえます（伸びる量はゲームのまま）。
  2. 年度の切り替えの成長：重点の能力が上がった分を1.3倍にします（下がったときはそのまま）。
  3. キャンプ：監督がテーマを決めていない選手は、重点の能力をテーマにします。
- キャンプの選手別のメニュー（`camp --plan`）は、ゲームのキャンプ（秋季 ac・自主トレ jt・春季 sc）の区分（basic 基本・young 若手の強化・rest 休養・rehab 復帰支援）とテーマ（伸ばす能力・投手の新しい球種 `pt:球種`）です。実施の前だけ決められます。故障中の選手に高負荷の区分は選べません（ゲームの決まり）。
- 春季キャンプの方針（`camp --policy bat|pit|def|young|cond`）は、ゲームの春季キャンプの方針の画面と同じで、年に1回、開幕の前に選びます（CPU球団もそのとき方針を選びます）。
- 二軍の出場の方針（`dev --farm`）は、二軍の試合に出る選手の選び方に足します（young：24歳以下・veteran：28歳以上を優先）。ゲームでは、二軍の試合の出場は能力の成長には使われません（出場の機会だけが変わります）。
- 三軍（`levels --third`・`--to3`）と、秋季・冬季リーグに出す選手（`levels --fall`）は、ゲームの制度をそのまま使います。秋季・冬季リーグに出た選手は少し伸びます（ゲームの決まり）。
- 疲労回復と休養の指示は `bench --rest`・`bullpen --rest`・`bench --rest-mode` です。

## 分析（直近の試合・球種別とコース別・全球団の一球）

```
node ai-manager.mjs recent --player 桧山                 # 直近5・10・20試合（打撃と投球・試合ごと）
node ai-manager.mjs recent --team T --players --games 5,10  # 球団の直近の勝敗と、出た選手全員の直近の成績
node ai-manager.mjs splits --player 藪                   # 投手：球種別・コース別・カウント別・左右別の被打率・被OPS と1球の集計
node ai-manager.mjs splits --player 桧山 --by course,zone # 打者：コース別の打率
node ai-manager.mjs splits --team G --as pitcher         # 球団の投手全体
node ai-manager.mjs pitches --team G --count 3-2 --type fk --limit 20   # 巨人の投手のフルカウントのフォーク
node ai-manager.mjs pitches --batter 松井 --course 高め内角 --k swing    # 松井が高め内角を空振りした球
node ai-manager.mjs pitches --result hr --from 2004-05-01 --to 2004-05-31 # 5月の全球団の被本塁打の球
```

- 記録：エンジン（O50〜）が、ヘッドレスで行った公式戦の試合が終わるたびに、全球団の試合を1試合1ファイルで残します（セーブの横の `<セーブ>.logs/pdb/`。gzip）。中身は、1球ずつ（打者・投手・捕手・回・アウト・走者・点差・カウント・捕手の要求・合意・実際の球種とコースと球速と位置・結果・その球で終わった打席の結果・サインを出した人・首振り・打球の方向と速さ）と、打席ごと（結果・犠飛と犠打と併殺・打点・最後の球）と、試合の個人成績（ゲームの試合の記録と同じ数）です。セーブには試合の一覧と指紋だけが入ります（1試合 約40文字）。
- 記録しても試合は変わりません（乱数・時計を使わない。O49 と O50 で同じ試合になることを試験で確かめています）。ブラウザ版では記録しません（ブラウザの保存領域も使いません）。
- 読むときは、セーブの一覧にあり、指紋が合う試合だけを使います。失敗して取り消したコマンドの試合・前の状態に戻したセーブのあとの試合・書きかえられた記録は使わず、`warnings` で知らせます。`report.coverage` に、記録がある試合の数と公式戦の数を返します。
- 記録があるのは、O50 以降のヘッドレスで行った公式戦だけです。ブラウザ版で遊んだ試合・O49 までの試合・オープン戦とポストシーズンは入りません（自分の球団のシーズン全体の球種別の被打撃は、これまでどおり `report --type player` の `byPitchType`〈O38 から〉にあります）。従来の打席判定の試合は1球の記録がなく、打席の記録だけです。
- 球種別・コース別は、打席の最後の球の球種・コース・カウントで分けます（ゲームの O38 の球種別と同じ数え方で、O38 の記録と一致することを試験で確かめています）。AVG＝安打÷打数、OBP＝(安打＋四球＋死球)÷(打数＋四球＋死球＋犠飛)、SLG＝塁打÷打数。各行に同じ期間のリーグ全体（`league`）がつきます。
- コース：`zone` は捕手から見た位置（0〜8 がストライクゾーンの 3×3〈0 が高め左〉、9 高め・10 低め・11 左・12 右のボール）、`course` は打者から見た名前（ゲームと同じ「高め内角」「低め外角」など。`--course` は「内角高め」の書き方も受け付けます）。
- `pitches` の条件：`--pitcher`・`--batter`・`--catcher`（名前か ID）・`--team`（投げた球団）・`--bat-team`（打った球団）・`--type st,fk`・`--zone 0,4`・`--course`・`--count 3-2`（投げる前）・`--balls`・`--strikes`・`--inning 7-9`・`--outs 2`・`--runners none/on/risp/loaded/first/0〜7`・`--side L/R`（打者）・`--k ball,strike,swing,foul,inplay`・`--result hit,hr,xbh,k,bb,out,1B,…`（その球で終わった打席の結果）・`--vel-min`・`--vel-max`・`--source C/P/M`（サイン）・`--shake`（首を振った球）・`--missed`（合意したコースに行かなかった球）・`--from`・`--to`・`--last-games N`・`--limit`（既定 50・最大 1000）・`--page`・`--summary-only`。結果には、合う球の数・球種別とゾーン別の集計・1球ずつの行が入ります。
- 分析のコマンドは読むだけです（セーブ・revision・乱数を変えません）。

## 物理エンジン（試験版）（`physics`・`report --type physics`・ツール 1.14・物理 P7）

インプレーの打球の結果を、物理（打球・野手・送球・走者・裁定）で決める試験版のエンジンを選べます。**既定は legacy**（いままでの判定）で、旧セーブも legacy のままです。

| 指定 | すること | セーブ |
|---|---|---|
| `physics` | いまのモード・物理の版（`saveVer`。physics-v1 は `bp-1.1`）・extras・試合の結果を物理が決めるか（`decides`）・打球ごとの記録を残すか（`trace`） | 変えない（読むだけ） |
| `physics --set physics-v1 [--extras bunt,doubleoff]` | 物理で試合の結果を決める。extras（追加プレー）は physics-v1 のときだけ：`bunt`＝インプレーのバント、`doubleoff`＝飛球・ライナーの帰塁。`--extras none` で外す | セーブに入る（revision が1つ進む） |
| `physics --set shadow` | 試合の結果・乱数・成績は legacy のまま。打球ごとに物理の候補を記録するだけ | セーブに入る |
| `physics --set legacy` | いままでの判定にもどす（それまでの成績はそのまま） | セーブに入る |
| `physics --trace on/off` | 打球ごとの記録（`report --type physics` の `fielding`）を残すか。メモリだけの設定で、試合の結果・集計は変わらない。off にすると今までの記録も消える | 変えない。**常駐（`ai-server.mjs`）だけ**（1回ずつ起動するコマンドラインでは次のコマンドに残らないので `NOT_SUPPORTED`） |

- 物理のモードは `--set` で選びます（`--mode` は全部のコマンドで進め方〈`canonical`・`continuous`〉の意味なので、`physics --mode physics-v1` は `BAD_ARGS` で「`--set` で選ぶ」と返します）。
- `--set`・`--extras` は、ほかの更新のコマンドと同じに扱います：ロック・`--expected-revision`・セーブとマニフェストの確定（原子的な書きこみ）・同じ `--request-id` の再送（2回目は前の結果を返して進めない）・別の引数での再利用は `REQUEST_ID_REUSED`。
- 知らないモード・shadow や legacy に extras・知らない extras は `BAD_ARGS`（理由つき）で、セーブは1バイトも変わりません。物理の部品がない古いヘッドレスでは `NOT_SUPPORTED`。
- 選んだモードは、そのあとの `advance`・`game` などすべての試合に使われます。ヘッドレスの `setPhysicsMode` と同じ関数で切りかえるので、ヘッドレスで同じ操作をした結果と同じです。
- 常駐の形で `--trace off` にすると、canonical の1日ごとの読みなおしのあとも off のままにします（読みなおしたエンジンに同じ設定をかけなおす）。常駐を終えると、既定（on）にもどります。
- **集計と打球ごとの記録はメモリだけです**（セーブに入りません）。そのため `report --type physics` の `summary`・`fielding` は、1回ずつ起動するコマンドラインではセーブを読んだあとに進めた分がないので空（`n` が 0、守備は記録なしの理由）、canonical では1日ごとに（最後の日のあとも）読みなおすので `advance` のあとは空、常駐の continuous ではエンジンを使いまわしている間の分です。範囲は `summary.since`・`summary.n`・`fielding.n` で確かめてください。シーズン全体の守備の集計がほしいときは、常駐の continuous で進めるか、ヘッドレスで進めて `getFieldingPhysics` を読みます。
- `report --type physics` の値は作りません。ヘッドレスの読むだけの命令をそのまま呼び、記録のない値は null と理由（`reason`・`reactWhy` など）です。読んでも乱数・セーブは変わりません。
- 試験版なので、legacy との既知の差があります（`--part coverage` の中身。ヘッドレスの `getPhysicsCoverage` と同じ）。

```bash
node ai-manager.mjs physics --set physics-v1 --extras doubleoff --request-id phys-1
node ai-manager.mjs advance --games 3 --report none
node ai-manager.mjs report --type physics --part status,coverage
```

## 複数条件同時達成AI（`campaign-*`・1.16・納品130）

いくつもの条件（チームの勝ち数・打者や投手の成績・連続記録・起用）に重み（HARD・HIGH・NORMAL・SOFT）をつけて、期間の中で同時に満たすように、自分の試合を1試合ずつ「写しから試して、よい結果を選んで確定」します。中身はヘッドレスの `campaignPlan`〜`campaignCancel` です（条件の書き方・選び方・不可能と矛盾の判定・結果の種類・制限は README の「複数条件同時達成AI」）。

- 試合の結果・成績を直接書きません。能力・確率・乱数の使い方・捕手リードAI 1035・CI4・PRG2・物理は変えません。種を変えて出た本物の結果から選ぶだけです。HARD を破る候補は確定しません。
- AI DIRECT はコマンドごとに別のプロセスなので、キャンペーンの続きは区切りのフォルダ（`--dir`）から読みます。確定した試合はセーブに書きます（ほかの更新のコマンドと同じく、ロック・`revision`・`--request-id`・`--expected-revision` が効きます）。
- キャンペーンの途中は、同じセーブで試合を進めるコマンドを使わないでください（区切りとセーブがずれます。続けるときは `campaign-step`・`campaign-resume`、やめるときは `campaign-cancel`）。

| コマンド | すること | 主な指定 |
|---|---|---|
| `campaign-plan` | 条件ができるかどうか（矛盾・不可能の判定と理由・代わりの案）・必要な数・残りの試合・余裕・予算の見こみ。読取専用 | `--spec FILE`・`--probe N`（次の試合を N 回だけ試して見こみを出す。確定しない） |
| `campaign-start` | 始める。矛盾・不可能なら探索しない（`CONTRADICTION`・`IMPOSSIBLE`。理由は `error.detail.issues`） | `--spec FILE`・`--dir DIR`・`--overwrite`・`--tries N`・`--games N`・`--time-limit-sec S`（この1回で進める上限）・`--max-tries N`（予算） |
| `campaign-step` | 区切りから少しだけ進める | `--dir`・`--tries`・`--games`・`--time-limit-sec`・`--add-tries N`（予算を足す） |
| `campaign-resume` | 区切りから続ける（終わるか止まるまで） | `--dir`・`--max-tries`・`--add-tries`・`--time-limit-sec`・`--force`（エンジンが違っても続ける） |
| `campaign-status` | 区切りのファイルから状態を返す。読取専用 | `--dir` |
| `campaign-pause` | 別のプロセスで動いているキャンペーンに、次の試行の区切りで止まるよう頼む（`DIR/PAUSE` を置く）。動いていなければ何もしない（次の `campaign-start`・`campaign-step`・`campaign-resume` は、始めるときに残った `PAUSE` を消して進む） | `--dir` |
| `campaign-verify` | 公式の記録と台帳を比べる・区切りの sha256・（`--replay`）始める前の状態から台帳の種で作りなおして同じ状態になるか（`replay.games`＝試合の結果と乱数、`replay`＝最後の状態全体。違えば `diffPaths`）・（`--replay exact`）捨てた試行もふくめて同じ順に作りなおす。読取専用 | `--dir`・`--replay [exact]` |
| `campaign-report` | 試合ごとの結果（何回試して何回目を選んだか・選んだ理由）・満たしていない条件と一番近い値。読取専用 | `--dir` |
| `campaign-cancel` | 取り消す。`keep`＝確定した試合は残し設定を戻す、`initial`＝始める前の状態にもどす | `--dir`・`--restore keep/initial` |

```
node ai-manager.mjs campaign-plan --spec spec.json --probe 30
node ai-manager.mjs campaign-start --spec spec.json --dir camp1 --time-limit-sec 600
node ai-manager.mjs campaign-status --dir camp1
node ai-manager.mjs campaign-resume --dir camp1
node ai-manager.mjs campaign-verify --dir camp1 --replay
node ai-manager.mjs campaign-verify --dir camp1 --replay exact
node ai-manager.mjs campaign-report --dir camp1
```

`spec.json` の例（6試合で4勝以上〈HARD〉・p78 が7安打以上〈HIGH〉・完封勝ち1回以上〈NORMAL〉・p78 が5試合以上で安打〈SOFT〉）：
```json
{ "period": { "games": 6 }, "maxTries": 240, "seed": 4242,
  "conditions": [
    { "id": "e1", "tier": "HARD",   "type": "team",   "stat": "W", "op": "ge", "value": 4 },
    { "id": "e2", "tier": "HIGH",   "type": "batter", "stat": "H", "player": "p78", "op": "ge", "value": 7 },
    { "id": "e3", "tier": "NORMAL", "type": "team",   "stat": "shutoutW", "op": "ge", "value": 1 },
    { "id": "e4", "tier": "SOFT",   "type": "batter", "stat": "hitGames", "player": "p78", "op": "ge", "value": 5 } ] }
```
雨天中止：報告の試合の `date` は実際の日付（ずれた試合の番号は `final.scheduleShifted`。計画の日付は `campaign.json` の台帳の `shifted`・`plannedDate`）。日付の窓（`window.date`）の試合が別の日になった条件は数えません（`reason.code: DATE_MOVED`）。`month`・`until` の期間は、期間の外の試合を採らず、期間が早く終われば終え（`final.periodOver`）、期間内に試合が残れば、くずれうる条件を `unverified` にします（`final.periodGamesLeft`）。くわしくは README。

ほかの例は `samples/campaign-*.json`。条件の JSON のスキーマは `schemas/campaign-1.0.schema.json`（エラーの番号は `x-errors`、結果の種類は `x-result`）。

探索の版（納品130b）：`spec.json` に `"searchVersion": 1` を書くと納品130a と同じ探索、書かなければ（または `2`）新しい探索（出場の見こみ・段ごとの許し幅・もう1回試す値打ちで止める）になります。`searchVersion` の無い古い区切りのフォルダは、`campaign-resume` で 1 として続けます。`campaign-status` の `searchVersion`、`campaign-report` の試合ごとの `how`（`enough`・`wants` など）・`blocked` の `reason: "PLAYER_ABSENT"` の意味は README の「選び方の版 2」。

応答（`campaign-start`・`campaign-step`・`campaign-resume`）の `campaign` には、`status`（`achieved`・`partial`・`unmet`・`budget`・`blocked`・`paused`・`cancelled`・`error`）・`stop`（止めた理由）・`gamesCommitted`・`tries`・`budget`・`elapsedSec`・`memory`（最大 RSS・ヒープ）・`checkpoint`・`conditions`（条件ごとの値・目標・必要な数・余裕・状態）・`final`（終わったとき：`result`〈`achieved`・`achievedHardHigh`・`achievedHard`・`unmet`〉と重みごとの満たした数 `byTier`）が入ります。`budget`・`blocked`・`paused` は区切りから続けられます。

エラー（`error.code`）：`BAD_ARGS`・`BAD_PLAYER`・`AMBIGUOUS`（同じ名前の選手が2人以上）・`BAD_PERIOD`・`BAD_STATE`・`CONTRADICTION`・`IMPOSSIBLE`・`CAMPAIGN_ACTIVE`・`CAMPAIGN_EXISTS`・`CAMPAIGN_DONE`・`NO_CAMPAIGN`・`NO_CHECKPOINT`・`BAD_CHECKPOINT`・`CHECKPOINT_CORRUPT`・`ENGINE_MISMATCH`・`TRIAL_ACTIVE`・`LIVE_ACTIVE`・`ENGINE_ERROR`・`REPLAY_FAILED`・`REPLAY_MISMATCH`・`NOT_SUPPORTED`（古いヘッドレス）。

## できないこと（この版）

- 試合采配で、1球ごとの指示（ゲームの「1球ずつ」の捕手のサイン・配球の指定）はしません。打席ごとの指示です（1球ごとの配球は捕手リードAI 1035 が決めます）。
- 試合采配の `--suggest`（監督AIの案）は、ゲームの承認制と同じく勝率の見こみのための試合の模擬をするので、演出の記録が少し変わることがあります（試合の結果は変わりません。途中再開しても同じになるように、同じ場面で同じ計算をします）。既定では出しません。
- 一球ログ（`replay`）は自分の球団の試合だけです（ゲームと同じ）。
- `canonical` は1日ごとに読み直すので、`continuous` より遅くなります（下の速さ）。O51 から、読み直しても続けても結果は同じです。
- （1.14 で直した）canonical の1日ごとの書き出しで、捕手リードAIの詳細ログの書きこみを待たずに書き出していたため、セーブの中の詳細ログの一覧の印（`ai1035Arc` の `st`）が「保存中」のまま残り、continuous とセーブが1か所だけ違っていました（試合の結果・成績・乱数・ログのファイルは同じ。O52 から）。1.14 から、書き出す前に書きこみを待つので、canonical と continuous のセーブは同じです。

## 投手のくわしい成績（1.13・修正22）
- 投手の成績の行（`report --type player` の `season`、ランキングの `p` など、投手の成績を返すところ）に `opp` を足した。この版のゲームから、1打席ごとに数えた記録で計算する。記録のない年・選手は `null`。
  - `recordedPA`：数えた打席の数（`bf` と同じなら、そのシーズンの全部の打席）。`ab`（被打数）・`h`・`d`（被二塁打）・`t`（被三塁打）・`hr`・`tb`（被塁打）・`bbHbp`・`k`・`sf`（被犠飛）・`sh`（被犠打）・`ibb`（敬遠）・`gdp`（併殺打）
  - `avg`（被打率）・`obp`（被出塁率）・`slg`（被長打率）・`ops`（被OPS）・`babip`
  - `vsL` / `vsR`（対左打者・対右打者。両打ちは投手と反対の打席）：`pa`・`ab`・`h`・`hr`・`bbHbp`・`k`・`tb`・`avg`・`ops`
  - `risp`（得点圏）・`runnersOn`（走者あり）・`basesEmpty`（走者なし）：`ab`・`h`・`avg`。`leadoff`（イニングの先頭打者）：`pa`・`reached`（安打・四球・死球）・`obp`
