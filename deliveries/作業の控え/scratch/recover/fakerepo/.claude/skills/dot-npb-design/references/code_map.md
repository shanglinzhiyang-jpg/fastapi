# コードの地図（デザインの層が包む所）

- 行番号は `out/dot-npb.O56v.html`（134,918 行）の目安。O56u とは L133251 までは同じ、それより後ろは +44。build/ が新しくなると（例 O56x）ずれる。**名前で grep してから使う**：
  `grep -n -E "^\s*(async )?function NAME\b|^\s*(const|let|var) NAME\s*=|NAME = function" FILE | cut -c1-200`
- 大きなファイル（約 50MB、base64 の長い行がある）なので、grep は必ず `| cut -c1-300`。ファイル全体を表示しない。
- 「上書き」がある関数は、**最後の上書きが実際に動く**（例 `ptLive`）。包むのは最後の上書きのあと（モジュールの名前の順で最後）。

## 1. 守る所（変えない・止めない）
| もの | 場所 | 理由 |
|---|---|---|
| 1035 FINAL の区間 | `const AI1035 = Object.freeze(`（L26856）〜 `function simGameGen(` の手前（L28592） | build.py のガード。バイト単位で同じ |
| head・tail（工場の外） | build.py の assert | 横のキャンバス 1280×720・ズームの禁止・`NPBTitle` はここ |
| モジュールのつなぎ目 | `return { install: soloInstall, beforeSave:`（L134359） | build.py がこの直前にモジュールをつなぐ |
| ゲームの中の旗 | `window.__DS_OFF`（L29463–29464・守備固め）、`__IBB_OFF`・`__PF_OFF`・`__CRIT_OFF`・`__MGR_OFF`・`__INJ_OFF`・`__P5_OFF`・`__P6_OFF`・`__FD_OFF`・`__AW_OFF`・`__LV7_OFF`・`__K23_OFF`・`__PT_OFF`・`__DOT_OFF` | 試合や画面の処理を切りかえる。**デザインの切りかえに同じ名前を使わない**（デザインは `__DSGN_OFF`、O56v で 0 件） |
| 試合を進める描画 | `ptLive` の最後の上書き L84408（`V.t++` L84409）、`lv5Tick` L84399、`lv5Field` L84260 の中の `V.anim`／`V.banner`、`lvDock` L72736 → `lvHints` → `lvMC` L73020 | 同じ順番・同じ条件で必ず呼ぶ |
| 描かずにすませる | `lv5Sig` L84437・`LV5S`（L84183）・`window.__lv5NoSkip`（L84468、開発用） | 動きの状態を指紋に入れる |
| 作戦ボードの題名と項目 | `sc.pick('試合前の作戦ボード', …)` L72422・L73348 | ヘッドレスとブラウザの一致の試験が文字で判定する |
| ラインスコアのデータ | `V.ls = e.ls`（L71301・72577・73212） | 読むだけ |
| イニングのセーブ | `ilsFields(V)`（tm_O53_98_innsave.js） | `V` の新しいキーはセーブに入る |
| 効果音 | `tt.sfx`（エンジン側の `lvPump` L71275・`lvResult`） | 位置を動かさない |
| 早送り | `V.step` が `'inn'`／`'game'`、`LV3_SPEED` L72946 | 演出を出さない |

## 2. 土台（トークン・文字・小さな描画）
| 名前 | 行 | メモ |
|---|---|---|
| `TEAM_ACC` | L31097 | 球団の色 |
| `TABS` | L31098 | 縦のタブ（後から sns・tv・ob が入る） |
| `hexA`・`shade` | L31110・L31111 | 色の計算 |
| `fr` | L31112 | 整数に丸めた fillRect |
| `NPB_FS`・`setF` | L31117・L31118 | 文字の大きさの設定と、文字の設定 |
| `tx`・`tw` | L31124・L31133 | 文字を描く・幅を測る |
| `U_FIT`・`fit` | L31154・L31155 | 省略。書体を変えたら `U_FIT.clear()` |
| `lgrad`・`glow`・`box` | L31170・L31172・L31174 | グラデーション・光・箱 |
| `putImg` | L31190 | 画像（smoothing あり） |
| `NU`・`uLum`・`uInk`・`applyTheme2` | L31281・L31284・L31285・L31286 | トークン・コントラスト |
| `uRRPath`・`uRR`・`uPanel`・`uPill` | L31294・L31295・L31301・L31325 | 角丸・パネル |
| `uBar`・`uSpark`・`uTile`・`uIcon` | L31354・L31376・L31392・L31404 | グラフ・タイル・アイコン |
| 横の場面 | `drawBg2` L31718・`drawTabs2` L31816（場面のメソッド） | 横のタブと背景 |

## 3. 縦の骨組みと部品
| 名前 | 行 |
|---|---|
| `PT_W`（const 390）・`PT` | L44976・L44977 |
| `ptWant`・`ptLayout`（`s = cw / PT_W` L45004） | L44984・L45000 付近 |
| `PT.hits` の初期化・`ptHit` | L45019・L45103 |
| `ptTip`・`ptTipFx`（480 フレームで消える L45031）・`ptPressFx` | L45029・L45030・L45041 |
| `ptPanel`・`ptSec`・`ptRow`・`ptChips`・`ptSeg`・`ptTabsU`・`ptTable` | L45130・L45139・L45148・L45167・L45182・L45200・L45212 |
| `ptKV`・`ptTiles`・`ptBtn`・`ptClose`・`ptLay` | L45236・L45247・L45301・L45308・L45313 |
| `PT_NAV`・`ptScene`・`PT.anim`（3＋18 フレーム） | L45311・L45317・L45334 |
| `ptStadiumBg`・`ptPageTitle`・`ptHeader`・`ptStatusBar`・`ptTicker` | L45345・L45356・L45365・L45376・L45399 |
| `ptNavItems`・`ptNav`・`ptToast`・`ptMore`（到達不能） | L45411・L45429・L45459・L45465 |
| `ptModal`（背景のタップで閉じるのは pick だけ L45494）・`ptInfo`・`ptPick` | L45490・L45498・L45510 |
| `ptCard`・`ptChipsH`・`ptCardPage`（包み L134065） | L45540・L45566・L45568 |
| AI戦略の代わりのボタン | L45909 |
| `ptRich`・`ptTeamV2`・`phCard`・`phSec`・`phScore`・`ptHomeV2`・`prRadar` | L47160・L48116・L48180・L48181・L48188・L48207・L48376 |

## 4. 監督モード・画面
| 名前 | 行 |
|---|---|
| `kmHome`（元 L67547、`kmHome = kmHome2` L68160、本体 `kmHome2` L68082） | 包み：`k13Card` 版 L71103・k16Card L72261・cbCard L77877・DH L134286 |
| `kmPRow`・`kmGameDetail`・`kmPage`・`kmRadar` | L67787・L68410・L68449・L68498 |
| `scDraw`・`scPage`（日程） | L69897・L69988 |
| `kmLiveRound`（試合の入口） | L71681 |
| `kmTeamStats3` | L76365 |
| `soloFab`（浮くボタン） | L119718 |
| `fsYearView`（二軍の年度別） | L132349 |
| `DH_DATE_FREE` | L134119 |

## 5. ライブ（縦）
| 名前 | 行 |
|---|---|
| `ptLive`（定義 L71483、上書き L72785・L73368・L73655・**L84408**） | 最後の上書きが動く |
| `lvPump` | L71275 |
| `lvDock`・`lvMC` | L72736・L73020 |
| `lv4TrkTab`（定義 L73577、ドット絵版の包み L85100） | 球跡タブ |
| `LV5S`・`lv5Lay`・`lv5Header`・`lv5Board`・`lv5Field`・`lv5Ticker`・`lv5Wp`・`lv5VsTab`・`lv5Tick`・`lv5Sig` | L84183・L84187・L84206・L84229・L84260・L84307・L84318・L84336・L84399・L84437 |
| `dotKit` | L84878 |
| `window.__DOT_OFF` の包み | L85002・L85065・L85101 |

## 6. AI戦略（DOM）・捕手リード
`catcher_lead_screen.md` §1。

## 7. 画面の開き方（撮影・検査で使う）
| 画面 | 開き方 |
|---|---|
| セーブ | `G=window.__game; G.state=JSON.parse(j); G.stack=[]; G.morningNotes=[]; window.__tmEval('openNPB')(G)` |
| 縦のタブ | `const sc=G.stack[G.stack.length-1]; sc.modal=null; sc.setTab(window.__tmEval('TABS').findIndex(t=>t.id==='home'))`（`ptTab='home'` ではない） |
| 日程 | 縦 `ptNavItems` の `@sched`、横 `scPage(sc,N)` |
| 選手カード | `sc.card` |
| 捕手リード | `finalCenter(sc, N)` → カード「捕手リード」→ 一覧の先頭（`.aiui-pcard`） |
| 試合 | `kmLiveRound(sc,G,N)` → 作戦ボード（題名で見つけ、「この設定で試合開始」）→ `lvStep(V,'inn')` を 2 回。タブは `V.tab='vs'`・`'trk'` |

これらは canvas_qa.js の `runViewport` と、作業場所の `design/phase0/cap_baseline.js`・`design/phase05/cap_before2.js` にある。
