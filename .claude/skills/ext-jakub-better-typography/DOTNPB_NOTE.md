# DOTNPB_NOTE（ext-jakub-better-typography）

このフォルダは、外部スキル集 Jakub Krehel skills のうち `better-typography` を、DOT-NPB のプロジェクト用に写したものです。上流の文章は1バイトも変えていません（`cmp` で一致を確認、2026-12-04）。

## 出どころ
- 上流：https://github.com/jakubkrehel/skills （フォルダ `skills/better-typography/`）
- commit：`672ae44ace6aaed65b86cbb1e2fd6fbea0e79578`（2026-11-18、"Merge pull request #68 from jakubkrehel/add-better-motion"）
- ライセンス：MIT（Copyright (c) 2026 Jakub Krehel）。LICENSE を同じフォルダに置いた
- frontmatter の `name` は `better-typography`（上流のまま）。Claude Code では `better-typography` の名前で出る可能性がある

## 入れたもの
- SKILL.md choosing-fonts.md css-cheat-sheet.md details-and-accessibility.md reporting.md spacing-and-sizing.md variable-fonts-and-opentype.md wrapping-and-punctuation.md 
- LICENSE

## 外したもの（理由）
- `agents/openai.yaml`：Codex 用の設定で、Claude Code では使わない
- 上流の README.md・AGENTS.md・CLAUDE.md・opencode.json：スキルの動作に要らない
- 同じスキル集のうち入れなかったもの：`upskill`（`~/.claude/history.jsonl` と会話の記録を読む手順）、`afk`（無人で何時間も動き、ブランチにコミットする）、`explain-interface`、`break`・`state-machine`・`variant`（使い捨てのページをリポジトリに書く。単一 HTML をビルドで作る DOT-NPB と合わない）、`build-design`（Figma 連携）
- このスキル集に実行ファイルはない（Markdown だけ）

## DOT-NPB で使うところ
- 文字の段階を少なく決める、変わる数字は等幅（tabular）、行の高さ、切れた文字に元へ戻る手段。CSS の書き方は Canvas では使わない

## DOT-NPB での使い方（優先順位）
1. DOT-NPB の作業では、`/home/user/fastapi/.claude/skills/dot-npb-design`（統合スキル）が常に優先します。食い違うときは dot-npb-design に従います。
2. ユーザーの規則（機能・シミュレーション・AI・乱数・セーブ・ヘッドレス・サッカー・1035 FINAL の内部処理を変えない、ドット絵の世界観、単一のオフライン HTML）が、このスキルのどの規則よりも優先します。
3. **ウェブ向けの検査・完成の判定を Canvas のゲームにそのまま当てはめないこと。** CSS・Tailwind・React・Motion の書き方、`:focus-visible`・ARIA・`<dialog>`・320px のリフロー・200% ズーム・RTL・翻訳カタログの検査は、DOM の部分（ダイアログなど）にだけ当てはめます。Canvas の画面には、数値と原則を Canvas の描画に翻訳して使います（翻訳は dot-npb-design の references にあります）。
4. 「レビューは読むだけ、直すのは頼まれたとき」「確かめていないことは Not verified と書く」はそのまま守ります（DOT-NPB の「未確認と書く」規則と同じ）。

## 監査の方法
- SKILL.md は全文を読んだ。ほかの .md は全行を走査ツール（`scratchpad/design/phase05/tools/scan_text.py`：URL・シェルコマンド・ホームのパス・秘密情報・注入の文言・フック）で調べ、当たった行を読んだ。Phase 0 の監査：`scratchpad/design/phase0/skill_uiux_jakub.md`
- frontmatter にフック・allowed-tools はない。外部への通信・ファイルの書きこみを指示する文はない（interface-review は `git fetch`・`git show`・`git blame` を使うが、作業ツリーを変える操作は禁止と自分で書いている）。
- 監査日：2026-12-04。報告：`scratchpad/design/phase05/SKILL_ADOPTION.md`
