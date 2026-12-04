# DOTNPB_NOTE（ext-hallmark）

このフォルダは、外部スキル Hallmark の一部を、DOT-NPB のプロジェクト用に写したものです。上流の文章（SKILL.md・references・LICENSE）は1バイトも変えていません（`cmp` で一致を確認、2026-12-04）。ただし 2026-12-04 の独立検証（D1）を受けて、SKILL.md の frontmatter に `disable-model-invocation: true` の1行だけを足した（`version: 2.0.0` の次の行）。自動で選ばれて、このコピーにない scripts を動かそうとするのを防ぐため。名前で呼んだときだけ使う。

## 出どころ
- 上流：https://github.com/Nutlope/hallmark
- commit：`04977e15f3dfd6ee4b74c887dac3eb52665d6c92`（2026-11-11）。SKILL.md の版は v2.0.0
- ユーザーのフォーク https://github.com/shanglinzhiyang-jpg/hallmark も同じ commit（中身は同一）
- ライセンス：MIT（Copyright (c) 2026 Hallmark contributors）。LICENSE を同じフォルダに置いた
- frontmatter の `name` は `hallmark`（上流のまま）。Claude Code では `hallmark` の名前で出る可能性がある

## 入れたもの
- `SKILL.md`
- `references/*.md`（23本。comp.md を除く全部）
- `references/genres/*.md`（4本）
- `references/themes/arcade.md`・`references/themes/sport.md`（野球・ゲームに近い2つだけ）

## 外したもの（理由）
- `scripts/`（sloplint.mjs・sloplint-render.mjs・theme.mjs・capture.mjs・picture.mjs・imagegen.mjs・install.mjs・install-hook.mjs・lint-hook.mjs・refcheck など）：実行するコードは入れない方針。imagegen.mjs は Together AI に送信する。install*.mjs は `~/.claude` などに書きこむ。sloplint は canvas の中を読めず、日本語の語数を数えられない（`t.split(/\s+/).filter((w) => /[A-Za-z]{2,}/.test(w))`）
- `references/comp.md`：TOGETHER_API_KEY があるときの画像生成の手順。外部送信が前提で、DOT-NPB では使わない
- `references/themes/` の残り（約100ファイル、jpg を含む）と `references/macrostructures/`（21本）：ウェブの宣伝ページ用。容量も大きい
- `agents/openai.yaml`（Codex 用の設定）、上流の `eval/`・`site/`・`docs/`・`package.json`
- このため SKILL.md が書いている `node <skill-dir>/scripts/...` の手順は、このコピーでは動きません（ファイルがない）。動かそうとしないこと

## DOT-NPB での使い方（優先順位）
1. DOT-NPB の作業では、`/home/user/fastapi/.claude/skills/dot-npb-design`（統合スキル）が常に優先します。このスキルと食い違うときは dot-npb-design に従います。
2. ユーザーの規則（機能・シミュレーション・AI・乱数・セーブ・ヘッドレス・サッカー・1035 FINAL の内部処理を変えない、ドット絵の世界観、単一のオフライン HTML）が、このスキルのどの規則よりも優先します。
3. **ウェブ向けの検査・完成の判定を Canvas のゲームにそのまま当てはめないこと。** 例：ヒーロー・約80語・1280×800 の折り目・コンテナ幅・CSS 先頭のスタンプ・tokens.css・Google Fonts / Fontshare の読みこみ・写真・ゲート80（手描きのイラスト禁止）・Arcade テーマの「ピクセルのキャラクターを描かない」・ゲート54/63/67/19（英語の組版の規則）・sloplint の PASS。
4. 使ってよいもの：Floor の考え方（作った数字を出さない、状態の網羅、コントラスト、当たり判定、reduced-motion）、アプリ画面の規則（flow.md § App screens）、data-viz.md、interaction-and-states.md、redesign.md の「中身と配線を残す」契約、review-finish.md の独立した審査の手順。DOM のダイアログ（AI戦略など）の CSS には、そのまま当てはめてよい。
5. SKILL.md の説明文のとおり、既存のデザインには、名前を呼ばれたときだけ使います（`/hallmark audit <path>` など）。

## 監査の方法
- SKILL.md は全文を読んだ。references は全行を走査ツール（`scratchpad/design/phase05/tools/scan_text.py`：URL・シェルコマンド・ホームのパス・秘密情報・注入の文言・フック）で調べ、当たった行を前後とともに読んだ。gates・craft・flow・redesign・data-viz・layout・responsive などは Phase 0 で読み済み（`scratchpad/design/phase0/skill_hallmark_taste.md`）。
- フック・allowed-tools は frontmatter にない。注入の文言は見つからなかった。
- 監査日：2026-12-04。報告：`scratchpad/design/phase05/SKILL_ADOPTION.md`

## 上流との差（2026-12-04）
- SKILL.md：frontmatter に `disable-model-invocation: true` を1行足した。ほかは上流と同じ。
- references/flow.md などに書かれている `npm i -g puppeteer-core` などのグローバルな導入は、ユーザーの規則で禁止。勧めない・実行しない。
