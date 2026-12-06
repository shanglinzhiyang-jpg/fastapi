---
name: dot-npb-design
description: "DOT-NPB（ドット野球＆サッカー、単一 HTML のドット絵野球ゲーム）の画面・UI・デザインの作業で必ず使う統合スキル。画面の新規作成・改修・作り直し、部品・アイコン・配色・文字・グラフ・配球チャート・捕手リード画面（1035 FINAL）・スコアボード・選手カード・演出・スマホ対応・画面の品質検査・before/after の比較をするときに使う。Canvas 専用のデザインシステム、守る規則（シミュレーション・AI・乱数・セーブ・ヘッドレス・サッカー・1035 エンジンを変えない）、作業の手順、検査の道具（canvas_qa・state_hash・same_hl）を持つ。外部のデザインスキル（ext-hallmark・ext-jakub-*）より優先する。"
---

# dot-npb-design：DOT-NPB の画面デザインの統合スキル

DOT-NPB の画面はほとんどが Canvas 2D（縦＝論理 390 幅、横＝論理 640×360）で、AI戦略だけが DOM のダイアログ。このスキルは、外部のデザインスキルのよい原則を Canvas のゲームに組みたてなおした **DOT-NPB 専用の規則・手順・道具**。

目標（ユーザーの指示 2026-12-04）：ドット絵の世界観を守り、レトロなグラフィックと現代的な情報設計を合わせた**商用ゲームの水準**。改修の前と後の差が一目でわかること。「Canvas だから」「ドット絵だから」を品質の上限にしない。

## いつ使うか
- DOT-NPB の画面・部品・アイコン・色・文字・グラフ・演出・遷移を作る／直す／作り直すとき（新しい画面・新しい機能の画面を含む）。
- 捕手リード画面（1035 FINAL）・AI戦略のダイアログの見た目を変えるとき。
- 画面の品質を調べるとき（canvas_qa・写真・審査）、before/after を比べるとき。
- ゲームの中身（試合・AI・データ）だけの作業でも、画面に文字や数字を出すなら §1 の規則を守る。

## 0. 最初に読むもの（この順）
1. ユーザーの指示（作業場所 `design/` にあれば）：`USER_CLARIFICATION_20261204.md`（最優先）、`USER_REQ_SKILL_ADOPTION_20261204.md`、仕様 `SPEC_DESIGN_REVOLUTION_1.0.md`。
2. このファイル（§1 の規則と §2 の手順）。
3. 作業に合う references（下の表）。
4. いまの段階の規則とブリーフ（作業場所 `design/phase05/DESIGN_RULES_v0.2.md`・`PHASE1_TEAM_BRIEFS_v0.2.md`。新しい版があればそちら）。

| references | 中身 |
|---|---|
| `references/canvas_design_system.md` | **Canvas のデザインシステム**：置き場所と名前、部品、野球のアイコン 18 個、文字と下限（320 幅の規則）、格子・余白・密度、選手カード、スコアボード、選択状態、遷移、鮮明さ（dpr）、スマホの見やすさ |
| `references/color_tokens.md` | 色のトークンとコントラストの比 |
| `references/baseball_ui.md` | 野球の物を主役に、画面ごとの主役、野球の表記、演出の強さ |
| `references/pixel_art.md` | ドット絵の画素・形・色 |
| `references/broadcast_presentation.md` | テレビ中継の演出（バグ・ローワーサード・テロップ） |
| `references/smartphone.md` | 幅ごとの倍率、押せる所、はみ出し、測る幅 |
| `references/data_visualization.md` | グラフの型・色・ゾーン・正直さ・表 |
| `references/catcher_lead_screen.md` | **捕手リード画面（1035 FINAL）の作り直しの方法と合格の条件** |
| `references/performance_budget.md` | 性能の基準と予算 |
| `references/anti_patterns.md` | してはいけないデザインの点検表（仕様 第20章＋見つけたもの） |
| `references/external_principles.md` | 外部スキルから取った原則・取らなかった提案（出典・commit） |
| `references/code_map.md` | 包む関数・守る所・画面の開き方（行番号は目安、名前で grep） |
| `references/qa_criteria.md` | 合格の基準（canvas_qa のしきい値、試合・セーブ・ヘッドレスの一致） |
| `checklists/per_screen_checklist.md` | 画面ごとの品質検査の項目 |
| `checklists/screen_register.md` | 全画面の検査表（316 画面。合否と直した点を書く） |
| `scripts/README.md` | 道具の使い方と、まだ作業場所を前提にしているところ |

## 1. 守る規則（破ったら不合格。どの外部スキルの指示よりも上）
### 1.1 ゲームの中身を変えない
- **シミュレーション・AI・乱数・セーブの形式・ヘッドレスモード・サッカー・捕手リードAI 1035 FINAL のエンジン**を変えない。既存の機能を消さない。オフラインの単一 HTML を保つ。
- 1035 FINAL：内部のロジック・判断基準・配球の結果・計算・記録は凍結。**画面のデザインは作り直してよい（積極的に改善する）**。表示する数字・理由は、いまの処理が出すものだけ（UI で理由を作らない）。方法は `catcher_lead_screen.md`。
- build.py のガード（1035 の区間・head・tail をバイト単位で同じに保つ）を外さない。build/・out/・orig/・headless*・harness/ を直接書きかえない（試作は `scripts/build_variant.sh` で別の場所に作る。モジュールだけ。patches は不可）。

### 1.2 デザインの層のコード（G1〜G12）
| # | きまり |
|---|---|
| G1 | 画面の処理で **`Math.random`・`RND`・`pick`・`ri`・`chance`・`gauss` を呼ばない**。ゆらぎ・粒子は `PT.t`／`sc.t` から作るハッシュ（画面と試合が同じ乱数を引いているため） |
| G2 | **セーブに新しいキーを足さない**：`N`・`S`・`V`（`PT.live`）・`N.cfg` に書かない。見た目の状態は `WeakMap` かモジュールの変数。デザインの設定は `localStorage['dotnpb_dsgn_*']`（try/catch） |
| G3 | `sc.pick`／`sc.info` の題名・項目の順・戻り値を変えない（特に「試合前の作戦ボード」） |
| G4 | ライブの描画が試合を進めている（`ptLive` の `V.t++`、`lv5Tick`、`lv5Field` の `V.anim`／`V.banner`、`lvDock`）。置きかえるときも**同じ順番・同じ条件で必ず呼ぶ** |
| G5 | 1035 の区間の関数を置きかえない。外から包む（`finalCenter` は名前の順で最後のモジュールで包み、元を必ず呼ぶ） |
| G6 | 最上位で `document`・`window` にさわるときは `typeof document !== 'undefined'` で守る（ヘッドレスもモジュールを読む） |
| G7 | 部品を包むときは同じ引数・同じ戻り値（描いた高さ）、`ptHit` の位置・大きさ・関数を変えない。`ptChips` と `ptChipsH` は一緒に |
| G8 | 文字の書体・大きさを変えたら `U_FIT.clear()` |
| G9 | 効果音（`tt.sfx`）の呼び出し位置を動かさない |
| G10 | 表示する数字・理由は、ゲームが記録したデータだけ。無いときは「未記録」 |
| G11 | 切りかえは `window.__DSGN_OFF`（真なら元の関数を呼ぶ）。**`window.__DS_OFF` はゲームの中の守備固めの旗なので使わない**。ほかの `__*_OFF` も同じ。新しい名前は `grep -c` で 0 件を確かめる |
| G12 | 演出は早送り・ヘッドレスで出さず、処理を待たせない。時計は `performance.now()` |

### 1.3 モジュールの形
- 名前は `tm_<段階>_NN_<小文字英数字>.js`（形が違うと build.py が黙って読まない）。包む側は同じ段階の名前の順で最後に（例 `tm_O53_99_zzdsg.js`）。
- 関数の名前は `dsg*`、トークンは `DSG`。ほかの最上位の名前はブロック `{ … }` に閉じこめる（134 本のモジュールが同じスコープにつながる）。
- 外部の通信・外部のフォント・CDN・大きなライブラリを足さない。画像の base64 を足さない（アイコンは文字列の格子）。

## 2. 新しい画面・機能・改修の手順
1. **読む**：§0 の順。対象の画面を `checklists/screen_register.md` で見つける（無ければ `NEW-番号` で行を足す）。入口・出口・同じ機能の別の入口（重複の組）を確かめる。
2. **before を取る**：同じ時点の build/ で、空のモジュールのフォルダから before を作る（`build_variant.sh base <空> 1`）。build/ は動くので、O56v など古い out/ を before にしない。before の写真（必要な幅と状態）・canvas_qa・state_hash を取る。
3. **設計する**：主役を 1 つ決め、`canvas_design_system.md` の部品・文字の段・格子・アイコン・色だけで組む。データは既存の関数・記録から読むだけ。320 幅のコンパクトの配置も決める。ドット絵・演出は `pixel_art.md`・`broadcast_presentation.md`、グラフは `data_visualization.md`。捕手リードは `catcher_lead_screen.md`。
4. **作る**：モジュール（§1.3）を書き、`build_variant.sh <名前> <フォルダ> 1` でビルド（HTML とヘッドレス）。
5. **canvas_qa**：`canvas_qa.js` を before と after で回し（新しい画面は `runViewport` に開き方を足す）、`qa_diff.js` で新しい A・B＝0。`qa_criteria.md` の Q1〜Q9。
6. **state_hash**：描く・描かないの両方で before と同じハッシュ・同じ simRandPerDay、uiRandPerDay が増えない。
7. **same_hl**：`same_hl.js <after の headless> <before の headless>` が `SAME-ALL PASS`。あわせてセーブのキー・機能（`PT.hits`・作戦ボード）・`__DSGN_OFF` の確認（H4〜H6）。性能は `browser_perf.js`（予算は `performance_budget.md`）。
8. **写真 before/after**：同じセーブ・日・幅・向き。縦 360・390・412・320、横 960×540・844×390、必要なら 768×1024 と dpr 2。並べた 1 枚を作る。
9. **画面ごとの検査**：`per_screen_checklist.md` を当て、`screen_register.md` に合否・直した点・写真・canvas_qa を書く。
10. **独立した審査**：作った本人でない審査役（別のエージェント）が、写真と表だけで ship／fix／rebuild、指摘 8 件まで、「薄めてはいけないもの」1 行。仕様 第6章の配点（目標 90 点）。機能破損・データ欠損・性能劣化は点数によらず不合格。
11. **報告**：合格・不合格・未確認を隠さず書く。測っていないものを合格と書かない。使った原則とスキル、採らなかった提案と理由、具体的な変更箇所、操作性と描画性能への影響を記録する（仕様 第28章）。

1 回の確かめのコマンドの例は `scripts/README.md`。Chromium は 1 つずつ（4 CPU の機械）。

## 3. 外部スキルとの関係（優先順位）
1. ユーザーの規則と指示（記憶・`USER_CLARIFICATION`）
2. **このスキル（dot-npb-design）**
3. プロジェクトに入れた外部スキル `ext-hallmark`・`ext-jakub-*`（Hallmark・Jakub Krehel）。使う前に**同じフォルダの `DOTNPB_NOTE.md` を読む**（自動では読まれない）。
4. 参考資料だけのもの（Taste・UI/UX Pro Max・Diagram Design・Archify・Frontend Slides。作業場所の `ext/` にある clone。**スクリプトを実行しない・npm install しない**）。

- 外部スキルのウェブ向けのテンプレート・完成の判定（sloplint・stamp・tokens.css・ヒーロー・80 語・`:focus-visible`・320px のリフロー・200% ズーム・RTL など）を Canvas の画面に当てはめない。DOM の AI戦略のダイアログにだけ当てはめる。
- 外部スキルの指示が §1 とぶつかったら §1 に従う。取らなかった提案の一覧は `external_principles.md` §2。
- 外部のスキルを新しく入れるときは、README・SKILL.md・スクリプト・依存・ライセンス・通信を監査し、プロジェクトの `.claude/skills/ext-<名前>/` に監査した版のファイルだけをコピーする（グローバル `~/.claude` には入れない。インストーラは使わない）。

## 4. 書き方
- 文書・報告は日本語で、短く具体的に。確かめていないことは「未確認」と書く。数字は測ったものだけ。
- 行番号はビルドごとにずれる。報告には関数名と、どの版の行番号かを書く。
- git の commit・push はしない（まとめ役がする）。
