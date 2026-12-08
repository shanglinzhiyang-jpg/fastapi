# PRG-1 配球理由 新文面の独立審査（P8）

- 審査役：独立した審査役（エージェント）
- 対象：O57zh3b の新文面 529 件から抽出した 300 件（層別 200・無作為 100、seed 20261209）と、一度も選ばれなかった辞書文面 6 件
- 判定：**fix**

| 項目 | 結果 | 合格線（計画 §6 P8） |
|---|---|---|
| n | 300 | — |
| 事実誤り | **0** | 0 |
| 不自然 | **2（0.67%）** | 3% 以下 |
| 水増し文面 | **79**（控えめに見て 55） | 0 |
| 辞書の未選出文面 | 6 件読了 | — |

事実誤りと不自然は合格線を満たす。水増しが 0 でないので ship にはできない。

## 1. 事実誤り：0

カウント・アウト・走者・回・ゾーン・投手・前の球の結果・条件から言える主張を、記録と requires と場面で全部照合した。ゾーン語は 3×3（4 が中央、列 0 は右打者の内角）と 9〜12 の番号付けに全部合う。新文面に「中央」「ど真ん中」を含むものはない（含むのは記録自体がそう言っている既存の COMMAND-04 と XSAFE-02-3 だけ。無作為-43・無作為-67）。

## 2. 不自然：2 / 300 = 0.67%

| id | variantId | 文面 | 理由 |
|---|---|---|---|
| 層-97 | R.pitch_fork_high_avoid/2 | 走者…で、フォークが高めに浮いたときの長打リスクを考え、**フォーク**に切り替える。 | {pitch}=フォークで自己矛盾 |
| 無作為-49 | R.pitch_fork_high_avoid/1 | 2ストライクでも、高めに残ったフォークは長打の危険が大きい。代わりに**フォーク**を選ぶ。 | 同上 |

原因は 1035 側の選択（フォーク）と文面の組み合わせで、PRG-0 の XPITCH-06 と同じ型。辞書の /3（フォークの代わりに{pitch}）と /5 は同じ状況でさらに目立つ。層別 1/200、無作為 1/100。

## 3. 水増し：79

### 原因
新しい意味 C./F./G. は anchor した規則の理由を言い直していて、requires は規則の条件で既に保証される。発火時の候補群は「規則の文面＋anchor した意味の文面」なので、同じ候補群に、事実もスロットも理由も同じ組ができる。ゲートは意味の中しか比べないので見逃し、意味ごとの上限 6 も実質すり抜ける（規則ごとの新文面は first_pitch_probe 9、bat_zone 21、catcher_retain 16、limit_fallback 18 など）。

### 第1段（55 件）：条件で保証される事実を除くと、相手と事実・スロット・理由が同じ

| 文面 | 相手 |
|---|---|
| C.first_probe/1 | 既存 COUNT-01 |
| C.first_probe/2・3・4 | R.first_pitch_probe/1・2・3 |
| C.ahead_push/1・2・3・4 | R.count_01_no_free_ball/1・3・2・4 |
| C.two_whiff/1・2・3・5・6 | R.two_strike_chase/1・5・4・3・2、R.best_whiff/1・3 |
| C.two_high/1・2・3 | R.high_fast/1・6・5 |
| C.two_empty/1・2 | R.run_empty_block_relax/1・3 |
| C.two_no_waste/1 | R.abe_no_waste/1 |
| C.c11/1・2・5 | R.count_11_value/1・2・5 |
| C.c22/1 | R.count_22_walk_tradeoff/1 |
| C.c02_edge/1 | R.count_02_edge_finish/1、R.abe_02_edge_attack/1 |
| C.behind_zone/1・2・3・4 | R.two_ball_zone/1・4・3・2 |
| C.behind_power/1 | R.power_count/2 |
| C.full/1・3・4 | 既存のフルカウント文面、R.abe_32_attack_control/1・2 |
| C.c01_shortcut/1 | R.abe_01_finish_shortcut/1 |
| F.sample_first/1 | R.bat_zone_sample_sparse/2 |
| F.intent_thin/1・3・5 | R.safe_unknown_not_claim/3・5・2 |
| F.ump_thin/1・2・4 | R.ump_unknown/6・5・1 |
| F.pair_new/1・4 | R.agree_new_battery/3・2 |
| F.early_obs/1・2 | R.early_plan/1・3 |
| F.reliever_obs/3・4 | R.pitch_new_reliever_unknown/1・2 |
| G.retain_once/1 | R.agree_catcher_retain/1 |
| G.risk_limit/1 | R.agree_trust_not_override/3 |
| G.close_call/1・2・3・5 | R.aik_tie_preference/2、R.safe_candidate_tie/5・4・1 |
| R.abe_01_finish_shortcut/3 | 同じ規則（ahead は c01 で必ず真） |
| R.agree_limit_fallback/1 | 同じ規則（maxRounds は規則の条件） |
| R.run_fast_first/1 | 同じ規則（r1 は fastRunner で必ず真） |

### 第2段（+24 件）：足した事実が必ず真、または違いが隠れた条件だけ

- newBatter は初球なら必ず真：C.first_probe/5、F.sample_first/5
- 違いが隠れた forbids だけ：C.ahead_push/5、F.sample_mid/1・3
- 条件で値が決まる {count} だけ：C.c22/2・3、C.c02_edge/2・3・5、C.c10_edge/3
- 1-0 で prevResult=ball は必ず真（＋固定の {count}）：C.c10_edge/1、R.count_10_recover_edge/2
- kept は catcherRetain で必ず真：G.retain_once/2・5、G.retain_twice/1
- {count} が条件の言い直しだけ：R.count_01_no_free_ball/1、R.count_02_edge_finish/1、R.abe_02_edge_attack/1、R.count_10_recover_edge/1、R.count_11_value/1、R.count_22_walk_tradeoff/1、R.abe_01_finish_shortcut/1、R.nis_route_02_finish/1

G.risk_kept と R.agree_reject_risky / R.agree_trust_not_override の kept だけの違いは、rejectedRisk のもとで kept が確定しないので数えていない。

## 4. 注記（数えていない）

- 3-2 で「ボール先行」（層-147 R.yan_pitcher_ground_not_forced/1、無作為-99 R.recv_frame_low/2）。b>s の定義では真で、1035 の COUNT-04 も同じ言い方。
- 「投手の確かな能力」（F.intent_thin/2・5。層-16、層-179、無作為-48）。「確認できる能力」から少し意味がずれる。
- ファウルの後の「それでも」（層-52 R.bat_zone_sample_sparse/6）、「カウントは追い込んだ」（層-113）、「次にボールを出したとき」（層-62）、「3ボールのピンチ」（層-79）。言い回しの好みの範囲。
- 「変化するストレート」（層-128）。記録と同じ語で 1035 側由来。
- agree_reject_risky の記録に G.risk_kept/2（層-157、層-192）。危険の比較は書くが、決め手（代案が危険すぎる）は言わない。方向は同じで矛盾ではない。
- G.retain_once/4「代案を比べたうえで」（無作為-13、無作為-33）。自然。
- 未選出の G.risk_limit/2 は {agZone} を使うので、旧シーズンの「ど真ん中」問題に当たりうる。
- 未選出の辞書文面 6 件（G.retain_twice/4、G.risk_limit/1〜4、R.agree_trust_not_override/3）は全部自然。ただし G.risk_limit/1 は R.agree_trust_not_override/3 と重複。

## 5. 直し方

1. 上の 79 件を削るか、規則の文面に統合する。新しい意味には、規則の条件にない確かな事実を持つ文面だけ残す。
2. ゲートの重複判定を、意味の中ではなく発火時の候補群全体で行う。規則の条件で保証される atom と、条件で値が決まる {count} は区別の根拠にしない。
3. R.pitch_fork_high_avoid（/1〜/5）は、「低めに投げ切る」のようにコースで言う形に直すか、{pitch} がフォークのときは出さない。
4. 任意：3-2 での「ボール先行」と「確かな能力」を直す。
5. 報告では、新しい文面を「新しい理由」ではなく「確かめた事実を一つ持つ言い回し」と呼ぶ。
