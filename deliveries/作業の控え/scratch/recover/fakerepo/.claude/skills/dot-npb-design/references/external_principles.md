# 外部スキルから取った原則・取らなかった提案（出典つき）

監査（Phase 0・0.5）の結果：Hallmark と Jakub Krehel の 9 スキルは、文章だけをプロジェクトの `.claude/skills/ext-*` に導入（スクリプトは入れていない）。Taste・UI/UX Pro Max・Diagram Design・Archify・Frontend Slides は参考資料だけ。Scroll World・AI Website Cloner は不採用。

| スキル | 上流・commit | ライセンス | 扱い |
|---|---|---|---|
| Hallmark | github.com/Nutlope/hallmark `04977e15f3dfd6ee4b74c887dac3eb52665d6c92`（v2.0.0） | MIT | `ext-hallmark`（文章だけ） |
| Jakub Krehel skills | github.com/jakubkrehel/skills `672ae44ace6aaed65b86cbb1e2fd6fbea0e79578` | MIT | `ext-jakub-*` 9 個 |
| Taste Skill | github.com/Leonxlnx/taste-skill `952435f63acece7d2fcb4b4d3c1786c1c43603e0`（2.5.1） | MIT | 参考だけ（SKILL.md に Stop フック、通信する道具） |
| UI/UX Pro Max | github.com/nextlevelbuilder/ui-ux-pro-max-skill `0cc7527f7ab6308c7049d548f4e12e4ab58c09bb` | MIT ほか | 参考だけ |
| Diagram Design | github.com/cathrynlavery/diagram-design `8a6398c954b61fd98e0a7cfbd4f384ec10e1b7d6` | MIT | 参考だけ |
| Archify | github.com/tt-a1i/archify `3dccf81688933b5a019b2487c806ccf2c54e840b` | Apache-2.0＋MIT | 参考だけ |
| Frontend Slides | github.com/zarazhangrui/frontend-slides `9906a34d640d2111f724544cbc50f7f130569ae1` | MIT | 参考だけ |
| Scroll World | github.com/oso95/scroll-world `71cc36d3bb150248ae36a2c552f9cbf88802a79c` | MIT | 不採用 |
| AI Website Cloner | github.com/JCodesMore/ai-website-cloner-template `14085f8ba2a15b5e7f509c78dfc4017dbbfced6d` | MIT | 不採用 |

**優先順位**：ユーザーの規則 ＞ この dot-npb-design ＞ ext-* の各スキル。ext-* を使うときは、同じフォルダの `DOTNPB_NOTE.md` を先に読む（自動では読まれない）。ext-* のウェブ向けの検査・完成の判定（sloplint・stamp・`:focus-visible`・320px のリフロー・200% ズームなど）を Canvas の画面に当てはめない。DOM の部分（AI戦略のダイアログ）にだけ当てはめる。

## 1. 取った原則（1 つの原則は 1 つの出典に決める）
| 原則 | 出典 | DOT-NPB での形 |
|---|---|---|
| 画面ごとに主役を 1 つ | Hallmark アプリ画面（signature） | `baseball_ui.md` §2 |
| 本物を見せる（野球の物） | Taste（翻訳） | スコアボード・選手カード・打順表 |
| 密度こそがデザイン、カードより表 | Hallmark アプリ画面 | 成績は表 |
| 色は信号、アクセントは 5% | Hallmark craft §2・gate 23 | `color_tokens.md` |
| 1 つの色に 1 つの意味、意味のトークン | Jakub better-colors | `NU`・`DSG` |
| 色だけで状態を示さない | Archify DESIGN.md | ○●△・文字・形 |
| 面の段、箱は 2 段まで | Hallmark craft §3・gate 4 | パネルの入れ子 |
| 影は 1 つ、意味のない光を使わない | Hallmark gate 29 | `glow` は見せ場だけ |
| 文字の段階を固定 | Hallmark アプリ画面 | `canvas_design_system.md` §4.2 |
| 変わる数字は幅をそろえる | Jakub better-typography | `NPBSans`／`dsgNum` |
| 省略したら全文に届く手段 | Jakub better-typography | `fit` の切り詰めはタップで全文 |
| 動きは見る頻度で決める、跳ね返り 0 | Jakub better-motion | `canvas_design_system.md` §9 |
| 入れ子の角丸（外＝内＋余白） | Jakub better-ui | 外 12・内 8 |
| 情報量の上限（強調 1〜2・棒 8・折れ線 5・レーダー 5 軸） | Diagram Design layout-budget | `data_visualization.md` |
| AI の判断は「結論→理由 4 つまで→詳細」、証拠のある主張だけ | Archify explainer | `catcher_lead_screen.md` |
| 改修で中身・配線・言葉を消さない | Hallmark redesign | 消えた操作・数字＝0 |
| データの 4 つの状態（読みこみ中・空・エラー・満） | Hallmark アプリ画面 | 空＝何が入るか＋次の操作 |
| 確認より取り消し、ボタンは動詞＋対象 | Jakub better-writing | 「監督生活を終える／続ける」 |
| 見せ場は 1 画面に 1〜2、入場は一度だけ | Taste motion・moments | 本塁打・優勝 |
| 1 枚 1 メッセージ、入らなければ縮めず分ける | Frontend Slides | テロップ・表 |
| つなぎ目は同じ絵、カメラは逆戻りしない | Scroll World（考え方だけ） | タイトル・優勝 |
| 同じ状態・同じ幅で並べて比べる | AI Website Cloner（手順だけ） | before/after の撮影 |
| 独立した審査（ship／fix／rebuild、指摘 8 件まで、「薄めてはいけないもの」1 行） | Hallmark review-finish | 審査の手順 |
| カーソルはフェードせず点く・固い影・押すと沈む | Hallmark テーマ Arcade | `canvas_design_system.md` §8 |
| 当たり判定 24 の下限・44 の目安 | Jakub better-accessibility | `smartphone.md` |

## 2. 取らなかった提案（理由）
| 出どころ | 提案 | 理由 |
|---|---|---|
| 全スキル | インストーラ（`npx skills add -g`・install.sh）・検査の道具（sloplint・consistency.mjs・self_check.py） | Canvas の中を読めない・日本語を数えられない・通信やテレメトリ（skills CLI は skills.sh へ送る）・ホームへの書きこみ・全文を監査していない |
| 全スキル | Google Fonts・CDN・外部の写真 | オフラインの単一 HTML |
| Hallmark | テーマ Arcade の「ピクセルのキャラクターを描かない」・gate 80 | ドット絵が素材そのもの |
| Hallmark | Sport の「トロフィーを描かない」 | 順位＝トロフィーは野球ゲームの慣習 |
| Hallmark | gate 63・19・54・67 の文字どおりの適用、約 80 語の予算、ヒーロー・折り目 | 英語の組版・宣伝ページの型。日本語の中黒は正規の約物 |
| Hallmark | CSS 先頭のスタンプ・`.hallmark/log.json`・テーマを配る | 成果物に関係ない・世界観は 1 つ |
| Taste | 紫の全面禁止 | 既存の `NU.purple` の意味を壊す |
| Taste | リンクのあるカードを全部 2px 持ち上げる | Hallmark gate 11 と対立。Canvas はホバーより押下 |
| Taste | 入場の動き・見せ場を必須に | 管理画面は状態だけ動かす |
| Taste | 13px 未満を一切置かない | 密な成績表で現実的でない。CSS の下限 11（320 の注記 10）で代える |
| Taste | 決定を `Math.random` で配る | 世界観の統一と逆。UI の乱数禁止 |
| Taste | Stop フックの GATE: PASS を完成の条件に | フックを入れない |
| UI/UX Pro Max | 製品別の配色（Gaming のネオン・Sports の赤）・Tailwind/React の出力 | 紺金とドット絵の世界・形式が合わない |
| UI/UX Pro Max | spring・back.out・elastic.out | 跳ね返り 0 を採る |
| UI/UX Pro Max | トーストを 3〜5 秒で消す | Jakub の「5 秒以上・操作とエラーは残す」 |
| UI/UX Pro Max | `npm install -g`・`uipro init` | グローバルの導入。npm 版は commit とずれている |
| UI/UX Pro Max／Jakub | ズームを禁止しない | head で変えられない。ゲームの例外 |
| Jakub | blur で開閉 | ドット絵の輪郭がつぶれる・重い |
| Jakub | oklch への移行 | 16 進数のまま（Jakub 自身「プロジェクトの表記に合わせる」） |
| Jakub | `upskill`・`afk`・`break`・`state-machine`・`variant`・`explain-interface` | 会話の記録を読む・無人でコミット・使い捨てのページ・外部 URL |
| Jakub | CSS/React/Motion のレシピ、320px のリフロー・200% ズーム・RTL | Canvas には数値だけ翻訳。DOM のダイアログにだけ |
| Diagram Design | 紙の配色・セリフ体・影の禁止・SVG＋Google Fonts | 夜の球場の世界と別物。「意味のない発光を使わない」の意図だけ採る |
| Archify | 別の HTML のビューア・`npx -y skills@latest add` | ゲームに組みこめない・更新確認の通信 |
| Frontend Slides | 16:9 固定・Vercel 公開・PDF 書き出し・毎回ちがう見た目 | 縦画面が主・1 つのデザインシステム |
| Scroll World | AI 動画・スクロールの乗っ取り | 有料の外部サービス・単一ファイルに入らない |
| AI Website Cloner | 他サイトの 1:1 の複製 | コピー禁止 |

出典の詳細：作業場所の `design/phase0/skill_*.md`・`design/phase05/SKILL_ADOPTION.md`（作業場所は消えることがある）。
