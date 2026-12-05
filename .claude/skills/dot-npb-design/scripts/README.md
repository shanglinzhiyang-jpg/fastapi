# dot-npb-design の道具

どれも自分たちで書いた道具（外部のスキルのスクリプトは入れていない）。通信しない。新しい npm の依存は無い（Playwright と Chromium はこの機械に入っているものを使う）。Chromium は 1 つずつ開き、終わったら閉じる（4 CPU の機械なので、2 つ以上を同時に動かさない）。

## 共通の準備
- Node.js 22、Playwright 1.63（`/opt/node-tools/node_modules/playwright`）、Chromium（`PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers`）。
- playwright の場所：①ふつうの `require('playwright')`（`NODE_PATH` を含む）②環境変数 `DOTNPB_PLAYWRIGHT` ③ `/opt/node-tools/node_modules/playwright` の順にさがす。
- セーブ（state.json）：作業場所の `out/r76/pq_state.json`（2005 年・12 試合消化・監督モード・巨人）。
- ファイルはすべて**引数で渡す**。結果は引数の出力先にだけ書く。

## 道具
| 道具 | 使い方 | 何をするか |
|---|---|---|
| `build_variant.sh` | `bash build_variant.sh <NAME> <MODDIR> [1]` | 試作のビルド。`MODDIR` の `tm_*.js` を build/ の写しに足して、`$DOTNPB_ROOT/var/<NAME>/out/dot-npb.<NAME>.html` を作る。`1` でヘッドレス（`var/<NAME>/headless`）も。patches_*.py は入れられない。名前が `tm_<段階>_NN_<小文字英数字>.js` に合わないモジュールは読まれない（警告を出す） |
| `canvas_qa.js` | `node canvas_qa.js <html> <state.json> <out_dir> [--screens home,schedule,card,catcher,live] [--widths 360,390,960x540] [--orient portrait,landscape] [--dpr 1]` | Canvas の描画命令を記録して、文字の切れ・はみ出し・重なり、押せる所、画素、コントラスト、文字の大きさ、重ね塗り、何もしないときを調べる。AI戦略は DOM の検査。出力 `report.json`・`report.md`・写真（問題に枠） |
| `qa_diff.js` | `node qa_diff.js <before/report.json> <after/report.json> [--allow allow.json] [--partial 1]` | 2 つの report を全測定でくらべる。新しい A・B（許可なし）か、after に無い測定があれば終了コード 1 |
| `state_hash.js` | `node state_hash.js <html> <state.json> [日数=6] [描く=1]` | 1 日ごとに乱数の種を入れなおして日をすすめ、成績・順位・能力のハッシュと、1 日に試合が引いた乱数の回数、画面が引いた回数（uiRandPerDay）を出す |
| `same_hl.js` | `node same_hl.js <新しい headless のフォルダ> <古い headless のフォルダ>` | ヘッドレスで 2004 巨人・2011 日本ハムの 1 シーズンを両方で回し、状態と乱数のハッシュをくらべる。`SAME-ALL PASS`／`FAIL` |
| `browser_perf.js` | `node browser_perf.js <html> <state.json> <out.json> [回数=3]` | 起動・セーブの読みこみ・セーブ・1 日・1 フレーム・メモリ・リスナーの数をはかる（中央値） |

## 1 回の確かめの流れ（例）
```
R=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad   # この機械の作業場所
K=/home/user/fastapi/.claude/skills/dot-npb-design/scripts
mkdir -p $R/var_mods/empty $R/var_mods/myds         # myds に tm_O53_99_zzmyds.js を置く
bash $K/build_variant.sh base  $R/var_mods/empty 1  # before（同じ時点の build/ で）
bash $K/build_variant.sh myds  $R/var_mods/myds  1  # after
B=$R/var/base/out/dot-npb.base.html; A=$R/var/myds/out/dot-npb.myds.html; ST=$R/out/r76/pq_state.json
node $K/state_hash.js $B $ST 6 1; node $K/state_hash.js $A $ST 6 1     # H2（描く）
node $K/state_hash.js $B $ST 6 0; node $K/state_hash.js $A $ST 6 0     # H2（描かない）
node $K/same_hl.js $R/var/myds/headless $R/var/base/headless            # H3
node $K/canvas_qa.js $B $ST $R/qa/base --widths 360,390,960x540
node $K/canvas_qa.js $A $ST $R/qa/myds --widths 360,390,960x540
node $K/qa_diff.js $R/qa/base/report.json $R/qa/myds/report.json      # Q3
node $K/browser_perf.js $B $ST $R/perf/base.json 3; node $K/browser_perf.js $A $ST $R/perf/myds.json 3
```

## 作業場所の形をまだ前提にしているところ（正直に）
| 道具 | 前提 |
|---|---|
| `build_variant.sh` | `DOTNPB_ROOT`（既定はこの機械の作業場所 `/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad`）の下に `build/build.py`・`orig/`・ヘッドレスの雛形（既定 `headless107`、`DOTNPB_HL_SRC` で変える）があること。出力は `$DOTNPB_ROOT/var/<NAME>/`。build.py の `ROOT = os.path.dirname(HERE)` の 1 行を書きかえて動かす（build.py の形が変わると動かない）。段階の名前は `DOTNPB_TARGET`（既定 O53＝build.py の PHASES の最後） |
| `canvas_qa.js` | ゲームの中の名前（`window.__game`・`__tmEval('openNPB')`・`TABS`・`PT.hits`・`finalCenter`・`kmLiveRound`・`lvStep`・`window.__lv5NoSkip`）を使って画面を開く。名前が変わったら `runViewport` を直す。新しい画面を測るときは `runViewport` に開き方を 1 行足す |
| `state_hash.js`・`browser_perf.js` | `window.__game`・`__tmEval('openNPB')`・`G.soloNextDay`・`G.save` を使う。画面の大きさは 390×844 で固定 |
| `same_hl.js` | headless のフォルダに `headless-api.js`（`DotHeadless`・`_N()`・`_rngState()`・`newSeason`・`finishSeason`）があること |
| 全部 | セーブ `pq_state.json` は作業場所の `out/r76/` にある（作業場所は消えることがある。消えたら、同じ形のセーブを作りなおして基準のハッシュも取りなおす） |

## もとの道具との関係
| この写し | もと（作業場所） | 変えたところ |
|---|---|---|
| `canvas_qa.js` | `design/tools/canvas_qa.js`（sha256 `dc11aa99…`） | playwright のさがし方だけ（作業場所のパスを消した） |
| `state_hash.js` | `design/tools/state_hash.js`（`a3a364e5…`） | playwright のさがし方だけ |
| `browser_perf.js` | `design/perf/browser_perf.js`（`e88ca630…`） | playwright のさがし方だけ |
| `same_hl.js` | `work/ob8/same_hl.js`（`4d53bb9c…`） | 変えていない |
| `build_variant.sh` | `tools/build_variant.sh`（`fbb0045e…`） | 場所を環境変数で、ヘッドレスの雛形を 106→107（engine.js は作りなおすので結果は同じ。ほかのファイルは 106 と 107 で同じ）、名前の形の警告、NAME の文字の制限 |
| `qa_diff.js` | `design/phase05/cqa_dbg/diff.js`（home だけ） | 全画面・許可の一覧・終了コードに書きなおした |

## 動作の確認（2026-12-04）
- `build_variant.sh skilltest <空のフォルダ>`：21 秒でビルド。中身は out/dot-npb.O56x.html と同じ（sha256 `6aea1171…`。build/ がそのとき O56x の状態だったため）。
- `canvas_qa.js`（この写し）で上の版の home・390×844：A0/B1/C16/D4（O56v の結果と同じ件数）。`qa_diff.js` で O56v とくらべて増減なし。O56v と欠陥の試作（qa_defect）をくらべると新しい B を 8 件見つけて FAIL。
- `state_hash.js`（この写し）で上の版・6 日・描かない：`5274c56a92df0068`、simRandPerDay は O56v と同じ。
- `browser_perf.js`・`same_hl.js` の写しは、文法の確認（`node --check`）だけ（**未実行**）。

## 実行の記録（Phase 0.5 の独立検証 D2、2026-12-05）
- `build_variant.sh P1base <空のフォルダ> 1`：O56x と sha256 が同じ HTML（6aea1171…）とヘッドレスができた（終了コード 0）。
- `same_hl.js var/P1base/headless headless109`：`SAME-ALL PASS`（2004 巨人・2011 日本ハム 0d4d8ccb68e2d2af／144）。
- `browser_perf.js`（P1base・3回）：起動 2,634 ms・セーブの読みこみ 121 ms・セーブ 319 ms・1日 2,380 ms・1フレーム 33.3 ms・ヒープ 117.1→227.7 MB・エラーなし。改修前の基準（O56v）とほぼ同じ。
