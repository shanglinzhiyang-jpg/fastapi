# CI4 第2段.2b-5 の計画：自分の球団のサインの履歴の README の書き足し（第2段.2b-4 の審査 J-T11 の軽い指摘 1〜4）

- 書いた時刻：ファイルの保存の時刻を見ること（手で時刻を書かない）。**試験の前に書いた。基準は試験のあとで変えない。** 試験の前の訂正は §4、結果を見たあとの追加は §5。
- もと：**headless158**（本体A-5。第3段.2 の headless157 に、liveRestoreInning の記録の直しを足した版）。新しい版：**headless159**。HTML は変えない（O57zg2 のまま）。
  - 版は一列につなぐ（headless157〔第3段.2〕→ headless158〔本体A-5〕→ headless159〔2.2b-5〕）。本体A-5 の試験で直しが要るときは、headless159 の上の別の版で直す。
- 守ること：**変えるのは headless の README.md の「CI4 第2段.2b」の節の文だけ。** コード（engine.js・headless-*.js）・HTML・1035 の判断と記録・乱数・セーブ・既存の命令の答えは変えない。
- 審査の返事：`deliveries/CI4/第2段.2b4/審査_2b4/U-2_J-T11_O57ze7.md`（結論 ship・軽 4）。

## 0. 文の中身をコードで確かめたこと（headless158 の engine.js。行番号は headless158 の物）
| # | 確かめたこと | 場所 |
|---|---|---|
| C1 | 1035 の記録の `forced` は ibb・manualBall・manual・sign・pitchout・aim・hitRun・`duel.bunt`・`source==='M'` のどれかで真 | `finalCommit`（1706 行） |
| C2 | `exception` が 'MANAGER' になるのは `o.override` のときだけで、`override` は `policy.sign!=null \|\| policy.pitchout`（配球サインかウエスト） | 1692 行・2855 行 |
| C3 | 行の `source` は override なら 'M'、投手の案なら 'P'、ほかは 'C' | 2873 行あたり（`finalNegotiate` の前の答え） |
| C4 | 配球サインは `z === policy.sign` の候補だけ、ウエストは `z >= 9`（外す球）の候補だけを使う | 2484・2843 行（`out = z>=9` は 2476 行） |
| C5 | 敬遠（ibb）と監督の1球（manualBall）の行は `source:'M'`・`exception:'MANUAL'`・req＝最初のサイン | 3511・3515 行、CI4 の行を作る所 |
| C6 | 配球の方針 `policy.plan`（low・zone・waste・brk）は候補の重みを変えるだけで、C1 の forced に入らない。生中継では `liveCommand` の `plan`（headless-live.js 11 行の PLANS）、ブラウザでは「配球：低めに集める」など（LV_PLAN）。`liveStart` の `plan` は先発の降板ライン・攻撃方針・勝ちパターン | 2481・2828 行、headless-live.js |
| C7 | 下調べ（判定には使わない。headless157・同じセーブ・15 試合分・指示なし）：自分の球団の行 5804 のうち forced 真は 34（MANUAL 12・source C で exception 無し 22）、MANAGER 0、`plan` だけで forced になる行 0 | `$S/out/b2b5/probe_forced15.json` |

## 1. 直すこと（J-T11 の指摘の番号）
| # | 直すこと | 指摘 |
|---|---|---|
| L1 | `req` の文に、監督の作戦の球（配球サイン・ウエスト。`exception:'MANAGER'`・`source:'M'`）の `req` は**指示の範囲の中の第1候補**だと足す。`forced` が真になる3つの場合（監督の作戦の球・相手のバントとスクイズの球・敬遠と手動の球）と、配球の方針（`liveCommand` の `plan`）は `forced` を真にしないことを書く。手動かどうかは `exception` で見分ける | 軽1 |
| L2 | 「申告敬遠」を「敬遠（申告敬遠の命令でも、ゲームが自動で決めた敬遠でも、投げた球の数だけ `exception:'MANUAL'` の行が残る）」にする | 軽2 |
| L3 | `cut` の null の条件を「有限の数でない（NaN・Infinity も）」にし、「行」は両球団の行の合計（`n` ではない）と書く | 軽3 |
| L4 | NOT_READY を「NO_GAME・NOT_MY_TEAM にならないときはいつも（`team` を省いたとき・null・自分の球団が無いセーブでも）」にし、表の行の言い方もそろえる。節の見出しに 2b-5 を足す | 軽4 |
| — | 道具：`道具/fix_readme_2b5.py`（5 か所。どれも README にちょうど1か所でなければ止まる） | — |

### 1.1 直さないで、見つけたこととして報告するもの（次の版の候補）
- F1：ブラウザの記録の画面（`ci4LeadRows` の記録の行。O57zg2）は、`forced` が真なら `exception` が 'MANUAL' でないかぎり見出しを「捕手の要求（作戦・手動の指示のあとの記録）」にする。相手のバント・スクイズの球（監督の指示は無い）にもこの見出しが付く。画面の言葉の正確さの問題（HTML の変更が要るので、この版では直さない）。
- F2：ヘッドレスの `liveCommand` の `pitchout` は、ブラウザの「ウエスト」と違って、1塁か2塁の走者・2アウト未満の条件を確かめない（ブラウザは押せない）。前からある違い（この版では直さない）。

## 2. 試験と合格の基準（headless159。比べる相手は headless158）
| 番号 | 試験 | 合格の基準 |
|---|---|---|
| B5-T1 | 組み立て | headless159 と headless158 で、ちがうファイルは README.md だけ（ほかはバイト単位で同じ）。README の差は「## CI4 第2段.2b：」の節の中だけで、変わった行は 5 行（`fix_readme_2b5.py` が `FIX_2B5_OK 5`） |
| B5-T2 | README の言葉 | 節に「'MANAGER'」「指示の範囲の中の第1候補」「相手のバント・スクイズの球」「`forced` を真にせず」「`liveCommand` の `plan`」「`exception` で見分ける」「ゲームが自動で決めた敬遠」「投げた球の数だけ」「有限の数でない」「両球団の行の合計」「NaN・Infinity」「NO_GAME・NOT_MY_TEAM にならないときはいつも」「`team` を省いたとき」「2b-5 で説明を直した」「NO_GAME・NOT_MY_TEAM にならないときは**いつも未対応」がある。「`team` が自分の球団と合うときはいつも」「数の型でない〔無い・文字など」「**申告敬遠・手動の球（」「先に NO_GAME・NOT_MY_TEAM が返ることがある」が無い（`ci4_own5.js`） |
| B5-T3a | ウエストの行（L1） | 同じセーブ（pq_state.json・2 試合進めた所・種 31）で生中継を始め、2 打席目以降で自分の球団が守り・1塁か2塁に走者・2アウト未満の最初の打席で `pitchout:true`。終わった試合の答えで：その打席に `exception:'MANAGER'` の行が1つ以上、MANAGER の行はその打席だけ、どれも `source:'M'`・`forced` 真・`req` のコースが 9〜12。指示なしの同じ実行（none）に MANAGER の行が無い。場面に来なければ「未確認」 |
| B5-T3b | 配球の方針の行（L1） | 同じ条件で、2 打席目以降で自分の球団が守る最初の打席に `plan:'waste'`、次に守る打席で `plan:null`。その打席に行が1つ以上、試合に MANAGER の行が無い、その打席の `forced` 真の行は MANUAL か `source` C・P だけ |
| B5-T3c | 敬遠の命令の行（L2） | 同じ条件で、2 打席目以降で自分の球団が守る最初の打席に `ibb:true`。その打席に MANUAL の行が1つ以上、試合の MANUAL の行はどれも `source:'M'`・`forced` 真・`req` と `ag` が同じ・`reject` 0・`reason` 空・`risk` null、その打席の MANUAL の行は `n` が続き、打席の最後の球まで |
| B5-T3d | 指示なしの行（L1・L2） | 別に開いた実行で、指示なしで1試合ずつ 15 回進め、新しく入った自分の球団の試合の行を集める。(i) `source:'M'` の行は MANAGER か MANUAL だけ、(ii) MANAGER の行は `source:'M'`・`forced` 真、(iii) MANUAL の行は B5-T3c と同じ形、(iv) MANUAL の行は打席ごとに `n` が続き打席の最後の球まで、(v) MANAGER・MANUAL でない `forced` 真の行は `source` C・P。(i)〜(v) のどれかが破れたら不合格。全部守られていて MANUAL の行が 0 なら「未確認」（ゲームが自動で決めた敬遠が起きなかった）、1つ以上なら合格 |
| B5-T3e | 相手のバント・スクイズの行（数だけ） | B5-T3d の行のうち、MANAGER・MANUAL でない `forced` 真の行の数と例を出す（合否に入れない。行からバントの球だと直接は見分けられないので、C1 のコードの確かめで代える） |
| B5-T4 | 非干渉 | same_hl（159 と 158）SAME-ALL PASS。ci4_quick の答えを 158 と比べて（比べない欄は ms だけ）ちがう所 0 |
| B5-T5 | 前の試験の回しなおし | `ci4_own2.js`・`ci4_own3.js`・`ci4_own4.js`・`ci4_own5.js` を 159 と 158 で回し、合否がちがう所は次だけ：(a) own4 の J-T4 が 159 で FAIL になり、足りない言葉がちょうど「先に NO_GAME・NOT_MY_TEAM が返ることがある」「数の型」の2つ（L3・L4 で消す言葉。試験の前に README に当てて確かめた）、(b) own5 の B5-T2 が 158 で FAIL。own3 の I-T6 は 158 と 159 のどちらでも、足りない言葉が「`v`（答えの形の版）」の1つだけ（2.2b-4 からそのまま）。own5 の B5-T3a〜e は 158 と 159 で合否と値（`v`）が同じ。ほかの合否は同じ |
| B5-T6 | 回帰 | コードと HTML が変わらないので、ゲーム全体の回帰試験は第3段.2（O57zg2）の S32-T10 の結果をそのまま使う（この版で新しく回さない）。CI4 の道具（fix2・memo）を 159 で回し、本体A-5 の列の 158 の出力と合否がちがう所 0 |
| B5-T7 | 独立した審査 | J-T11 と別の審査役に、差・README の節・§0 のコードの確かめ・試験の出力・J-T11 の返事を渡す。基準1〜6（J-T11 と同じ）で指摘「重大」「中」0 件、結論 ship |

## 3. 進め方
1. headless158 を写して headless159 を作り、`fix_readme_2b5.py` を当てる。
2. 試験の列 `道具/b5_lane.sh`（heavy.sh で順に。出力は `$S/out/b2b5/a`）を回す。判定は `道具/judge_b5.py`。
3. 報告を書き、B5-T7 を頼む。納品。

## 4. 試験の前の訂正
（まだ無い）

## 5. 試験の結果を見たあとの追加
- B5-T1〜T6 は合格（報告 §2）。B5-T6 の memo は、1回目の判定のとき比べる相手の `memo_158`（本体A-5 の列が作る）がまだ無く UNVERIFIED、作られたあとに同じ道具で回しなおして PASS（報告 §3）。
