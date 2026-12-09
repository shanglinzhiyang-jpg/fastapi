# 組み立ての前の審査 4 回目（PRG2・D46 の追記 7）

- 審査役：4 回目の審査役（文面と道具の作り手ではない。1〜3 回目の審査役とも別。ほかの審査役とは相談していない）。
- 対象の版：`git -C /home/user/fastapi log -1 --format=%h` の出力は `d966f95`。
  - 追記 7 の差分は `5d4cd6e..48fc956`（be4dd50・48fc956）。
  - `d966f95` は審査の途中で入った単体の直し（H1 の a.hc の期待を 'guard+last' にした）と、計画の末尾の開示の 3 行。
  - 書き終える前に HEAD は `767c4e9` になった。中身はこの審査の途中のファイル（review_4.md・r_4回目.tsv）を入れただけで、文面・道具・モジュールは `d966f95` と同じ。
- 試しの組み立て：`$S/work/try_h_gate7/tm_O53_99_zzci4r.js`（prg2-d2.7・登録 1,463・意味コード 459）。
  - データの 4 行（PRG2_DICT・PRG2_BUILD・PRG2_NEW_MEANINGS・PRG2_NEW_VARIANTS）のほかは `道具/prg2f/tm_O53_99_zzci4r.js` と同じ（diff で確かめた）。
  - このモジュールは写しのヘッドレス `headless172hx_g7/engine.js` にそのまま入っている。
- `$S`＝`/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad`。
- 確かめの台本と出力は `$S/work/review4/` に置いた。
  - chk4.js・chk4_40.json：40 試合の計画・断りの文・alog・getPitchReasons・9 文面。
  - chk4b.js・chk4b.json：H1 の (a) の写しと、断りの文の行の記録の文面ごとの数。
  - zcount4.py・zcount4.out：gz の数え。
  - 3 回目の審査役の chk3.js・zcount.py を読んで写した。元は変えていない。

## 読んだ物

- 計画 `CI4_PRG2_PLAN.md` §10 D46：追記 6、追記 6 の補足、追記 7、それに `d966f95` で足した 3 行。
- 審査 3 回目：`review_3.md`・`r_3回目.tsv`。
- 追記 7 の差分（`git diff 5d4cd6e 48fc956 -- deliveries/CI4/PRG2`）：
  - 辞書 新6/文面_D46.tsv
  - モジュール tm_O53_99_zzci4r.js
  - 道具 prg2_unit.js・prg2_season.js・prg2_equiv_d46.js・prg2_judge4.py・prg2_ctrl_g0.py・patch_hl_prg2f.py
  - あわせて `d966f95` の diff。
- 試しの組み立て `try_h_gate7`：
  - build/build.json・門に落ちた文面.tsv・門_版9で落ちた文面.tsv。9 文面はどちらにも無い。
  - ヘッドレスの写し headless172hx_g7。
  - 対照の写し headless172hx_g7_0 と ctrl0/ctrl_h0.json。
- 1035 の式：`$S/headless172g/engine.js`。読んだのは次のとおり。
  - FINAL_RULES の high_to_low・pitch_new_reliever_unknown。
  - FinalFacts の引数（first・sparse・ahead・setup・urgent・reliever・prevHigh）。
  - finalSetup（h の key）、finalFeatureValues（probe・low）、FINAL_VALUE、finalEvidence、finalLow、LEAD_ZONES。
  - 打席の計画 `plan.intent`（1688 行）。
  - alog の頁の注（103436 行）と、同じ頁の「打席の計画」の表（103438 行）。
- 主張の表の下書き `$S/work/d46a7/claims_draft7.tsv`：9 文面の文と線のある種類だけを見た。
- O57zh4g の 8 シーズンの gz（`$S/out/prg2/prg2e/t/h1..h8.games.jsonl.gz`）。PRG2 は表示だけを変えるので、1035 の判断は O57zh4h と同じ。
- 試しの単体のログ `$S/work/try_h_gate7/unit_g7.log`（tasks/*.output は読んでいない）。

## 判定：fix

| | 数 |
|---|---|
| 重 | 0 |
| 中 | 1 |
| 軽 | 3 |
| 指摘の計 | 4 |
| 審査した文面（r_4回目.tsv） | 9（支えあり 7・支えなし 2） |

- 支えなし 2：R.high_to_low/331・/333。
- 支えあり 7：
  - R.pitch_new_reliever_unknown/313〜/318（線のある種類：投手交代）。
  - R.high_to_low/334。
- 3 回目の重 1・中 2・中 3・軽 4〜7 は、どれも直っている（下の表）。
- ただし、中 2 の直しで残った「打ち取りにいく」が、1035 が同じ頁に出す打席の計画と食いちがう（中 1）。
  - 線の外の種類なので重にはしない。
  - 書きかえは 2 本で済むので、直してから組み立てる。

## 指摘

### 中 1　R.high_to_low/331・/333 の「打ち取りにいく」が、1035 の同じ球の計画（意図「布石」）と食いちがう。/333 は字数合わせの水増し

- **場所**
  - 辞書 新6/文面_D46.tsv の R.high_to_low/331（requires ahead）と /333（requires cnt=1-1）。
  - 試しのモジュールの PRG2_NEW_VARIANTS。
- **見方**
  - 目的 low（FINAL_VALUE の `v=>v.low`、finalLow(z)＝z が 6〜8 か 10）は低めの値だけで、打ち取ることを言わない。
    - 1035 の文面 HEIGHT-01 の意味も「高めを見せた後。低めで目線を変える」。
  - 1035 は判断ごとに打席の計画を作る（engine.js 1688 行）。
    - `intent: f.setup && !f.urgent ? '布石' : '決着'`
    - setup＝`s<2&&b<3&&types.length>1`
    - urgent＝`pressure||b>=2||s===2`
    - pressure＝`st.close||bit===7`（終盤の接戦か満塁）
  - だから、0-1 と 1-1 では、接戦・満塁でなく球種が 2 つ以上なら、意図は「布石」になる。
    - 記録の行は plan を持つ。
    - 一球の頁（alog）は、理由のすぐ下の「打席の計画」の表に、同じ球の「意図」と「段階」を出す（103438 行）。
  - chk4.js で、試しの写しのヘッドレス（種 601・G・strict・40 試合・選ぶ形・標準の段）を数えた。
    - /331 が選ばれた行は 56。
      - 0-1 は 23 行。そのうち計画が布石 20 行（REPLAN 14・OBSERVE 5・SETUP 1）。
      - 0-2・1-2 の 33 行は、どれも決着。
    - /333 が選ばれた行は 23。そのうち計画が布石 17 行（REPLAN 15・OBSERVE 1・SETUP 1）。
    - 例：「1ボール1ストライクの平行カウントで、低めを狙って打ち取りにいく。」が、計画「布石/REPLAN」の行に出た。
    - high_to_low の理由の行の全体では、0-1 の 83 行のうち布石 69 行、1-1 の 63 行のうち布石 50 行。
  - O57zh4g の gz 8 シーズン：high_to_low の判断の行は 9,572 行。
    - そのうち 0-1 は 1,920 行、1-1 は 1,113 行。
    - gz には接戦・満塁の欄が無いので、布石の行の数は gz からは出せない。
  - /333 の「打ち取りにいく」は、前の文「{count}の平行カウントで、低めを狙っていく。」が字数の門に落ちたので書き足した語（計画の追記 7）。
    - 前の文は、差し込んだあとの字数が 28 で、標準の段の下限 30 に足りなかった。
    - 字数を満たすために、目的に無い主張を足した。
  - /334 の「勝負を決めにいく」は 2-2（s＝2）だけなので、式で必ず決着になる。40 試合の 17 行も、すべて決着だった。支えありとした。
- **影響**
  - 同じ頁に「低めを狙って打ち取りにいく」と「意図　布石」が並ぶ。1035 の判断と食いちがう理由の文を画面に出すことになる。
  - 線の外の種類なので P5C の線には当たらない。
  - P5 にも、決めにいく語とカウント・計画の照らしは無い（P5(g) は 2 ストライクの「早めに追い込む」の向きだけ）。
- **直し案**
  - /333 は「打ち取りにいく」を取り、主張を足さずに字数を満たす。
    - 例：「{count}の平行カウントで、低めのコースを狙って要求する。」（差し込んで 34 字）
  - /331 はどちらかにする。
    - requires に two を足して 0-2・1-2 だけにする。s＝2 で計画は式で決着になる。
    - または「打ち取りにいく」を取る。例：「ストライクが先行したこの場面で、低めのコースを突いて要求する。」（31 字）
  - どちらも、重複の門と近い文の門は組み立てで確かめる。
  - 同じ形（requires ahead で「打ち取りにいく」）の新6 の文面が、ほかに 7 本ある。
    - R.change_to_break/331・R.slow_again/331・R.fast_to_fork/331・R.fork_to_fast/331・R.slider_to_fast/331・R.curve_to_fast/331・R.inside_to_outside/331
    - この審査の範囲の外で、未審査。計画の意図は規則によらずカウントと接戦・満塁で決まるので、同じ食いちがいがあるかを主張の表で見ること。
  - 道具の足し（厳しくする向き）：季節の道具の P5 に「打ち取り・決めにいく・仕留め」の語と、行の plan.intent（布石）の照らしを足す。

### 軽 2　原因の印 hc の単体の試しが、2 つの形（'guard+last'・slots の 'skip'）だけ

- **場所**：`道具/prg2f/prg2_unit.js` の H1（a.hc・b.hc）。`d966f95` で a.hc の期待を 'guard+last' に直した。
- **見方（作り手の見立てを確かめた）**
  - chk4b.js で H1 の (a) と同じ行を作った（seq_same_pitch_new_height、条件 last、前の行が指定の球 f:1）。
    - 規則の既存の文面 XSEQ-05-1〜3 は、PRG2_SKIP_TPL にどれも無い。
    - 呼ぶと断りの文になった（why 'skip'）。
    - lastForcedOld が 3 増えた：既存の 3 本が、条件で選ぶ守り（guard）で外れた。
    - lastForced が 2 増えた：新しい文面 2 本が、前の球を言う新しい文面の除外（last）で外れた。
    - hc は 'guard+last'。
    - 前の行が指定の球でない形（f:0）では、新しい文面 R.seq_same_pitch_new_height/202 が選ばれた。
  - 印の 'skip' は PRG2_SKIP_TPL の意味で、道（why）の 'skip' とは別の物。(a) では 'skip' の印は付きようがない。
    - だから、作り手の見立て（道の名と印の取りちがえ）は正しい。
    - 期待は 1 つの値との等しさなので、ゆるめではない。
    - なお、XSEQ-05-1〜3 は旗（PRG2_TPL_FB）も持つ。輪の中で守りが先に外すので、'flag' の印は付かない（軽 4）。
  - ただし、単体で試している印の形は次の 2 つだけ。
    - why 'skip' の 'guard+last'。
    - slots の 'skip'。
  - 次の形は、単体にも G3 にも無い。
    - why 'skip' の 'skip'・'flag'・'claim'・'last' だけの形。
    - slots の 'guard'・'flag'。
  - 実際の試合（40 試合）で出た印は 'skip:skip' 133 と 'skip:flag' 65 だけ（下の C）。
- **直し案**
  - H1 に、印ごとの形を足す（試験の前・厳しくする向き）。
    - why 'skip' で PRG2_SKIP_TPL の規則（例：pitch_stamina_vs_quality の XPITCH-09）→ 'skip'。
    - 旗 miss2 の規則（例：command_bad の COMMAND-02）→ 'flag'。
    - 主張の照らしで全部外れる形 → 'claim'。
    - slots で守りの形 → 'guard'。
  - (a) は、印に加えて lastForcedOld と lastForced の増え方（3・2）も見る。印の期待を、数えた原因から決める形にする。

### 軽 3　判定の P5 は、印の無い断りの文（hideBy の「:?」）を不合格にしない。equiv は hc を照らさない

- **場所**
  - `prg2_season.js`：`String(y.hc || '?')` で数える。
  - `prg2_judge4.py`：P5 の hideBy は、合計が hide と同じかだけを見る。
  - `prg2_equiv_d46.js`：hide の原因を FB の表・守りの形で照らす。
- **見方**
  - モジュールでは、断りの文の行には必ず印が付く。
    - why 'skip' の道は skipped＞0 の時だけ。skipped++ の 7 か所（skip・guard・flag が 1 つずつ、claim・last が 2 つずつ）はどれも skc と組みになっている。
    - slots の道は、印が真の時だけ hide を呼ぶ。
  - それでも、判定は「:?」の鍵があっても合格する。
  - equiv は、断りの文の行の hc（skip・flag・guard）と、自分で決めた原因（hf＝FB の表、hg＝守り）が合うかを見ない。
- **直し案**（厳しくする向き。線の数は変えない）
  - 判定の P5 で、hideBy の鍵が「:?」か「:」で終わる物が 1 つでもあれば不合格にする。
  - equiv で、hide の行の x.hc が原因と合うかを見る。hf なら skip か flag をふくみ、hg なら guard をふくむ。合わない数を 0 の条件にする。

### 軽 4　hc の書き方と、hide の関数の形

- **場所**：モジュールの prg2Reason（307・309・319 行）、計画の追記 7 の軽 7、README の節（patch_hl_prg2f.py）。
- **見方**
  - 計画と README は「+ でつなぐ」と書く。実際は次のとおり。
    - slots の道の印は 1 つだけで、skip＞guard＞flag の順に先に当たった物。
    - why 'skip' の道も、既存の文面ごとに先に当たった原因だけ。例：XSEQ-05 は旗もあるが 'guard' だけ。
    - だから hideBy は「先に当たった原因」の数で、原因の全部ではない。
  - hide（307 行）は、後の 319 行で let で宣言する sk を読む。
    - いまは slots の道で必ず真の hc を渡すので、短絡で sk を読まず、動く。
    - 将来 hc なしで hide を前に呼ぶと ReferenceError になる。
- **直し案**
  - 計画・README に「印は道ごとに先に当たった原因（slots は 1 つ）」と書く。
  - `let skipped = 0, sk = null; const skc = …` を hide の前に移す。表示は変わらない。

## 3 回目の指摘の直りぐあい

| 3 回目 | 直りぐあい | 見方 |
|---|---|---|
| 重 1（/313〜/318 の「ゾーンの中」） | 直った | 6 本とも「ゾーンの中」が無い（辞書・試しのモジュール・主張の表の下書きの 9 本の文が同じ）。計画の中 6 の前提も、式のとおり（probe は連続の値）に直っている。6 本は支えあり（r_4回目.tsv） |
| 中 2（/331・/333・/334 の「低めいっぱい」） | 直った（ただし中 1） | 3 本とも「低め」になった。/334 は支えあり。/331・/333 の「打ち取りにいく」は別の食いちがい（中 1） |
| 中 3（alog の注に記録の文と「（記録の文のまま）」） | 直った | prg2AlogOut で、alog に渡す写しだけ orig を断りの文、ok を真にする。40 試合の数は下の B |
| 軽 4（F12 の「記録の文」の語・alog の確かめ） | 直った | F12 に `d.includes('記録の文')` が足された。H1 に alog.expr・alog.hidNote・alog.keep が足された。どれも厳しくする向き |
| 軽 5（季節の道具の hideN・hideRep、skip・lfRec に断りの文） | 直った | agg.rep に hideN・hideRep が入った。skip・slots・lfRec・lfRec2 から hidden を除き、lfHide・lfHide2 に数える。線の数え（recShown・lfNew・lfNew2p）は変わらない |
| 軽 6（equiv の原因の確かめ） | 直った | hide の守りの原因に OLD.has(y.variantId)、guard に !OLD.has(x.variantId)、hideBy（fb・guard）。どれも厳しくする向き |
| 軽 7（計画の書き方） | 直った（書き方の残りは軽 4） | 計画に、SKIP と旗でも断りの文が出ることと、原因の印 hc が書かれた。季節の道具・判定が原因ごとに数える |

## 見たが問題が無かった物

### A. 9 文面（語ごとの支えは r_4回目.tsv）

- **/313〜/318**
  - 「救援の投手」＝条件 reliever（`st.F.pit!==st.F.starter`）。
  - 「打者の反応（対応）を確かめる／見る」＝目的 probe（`clamp((ins?.9:.32)/(1+.14*e[3]),0,1)`）。e は的ごとの打者の反応の見積もりで、e[3] はその観測の数。
  - 「救援の投手に対する打者の」＝条件 sparse（h.n＜5。h の key は [捕手,投手,打者,左右]）。
  - カウントの語は requires と合う。
    - /316 の「この打者への初球」＝first。表示の層の x.n＝1 で、gz の 332,069 行で n＝1 と 0-0 は 1 対 1（ずれ 0）。
    - /317 の「ストライク先行のうちに」＝ahead（s＞b）。
    - /313 の「ボール先行から」＝behind（b＞s）・forbids two（3-2 を除く）。
    - /314 は cnt=1-1、/315 は cnt=2-2、/318 は cnt=3-2。
  - gz の判断の行 6,823 は、どれもちょうど 1 本の新しい文面の requires に合う。
  - 前の球・前の打席を言わない。中央・ゾーンを言わない。未実装の戦術を言わない。日本語は自然の範囲。
    - /313 の「1ボール0ストライクのボール先行から」は少しくどい。
    - /317 の「うちに」は時の形。
- **/334**
  - 「勝負を決めにいく」は、2-2 で計画の意図が式で必ず決着になる。40 試合の 17 行も、すべて決着。
- **/331・/333 の残りの語**
  - 「ストライクが先行したこの場面で」・「{count}の平行カウントで」は requires と合う。
  - 「低めを突いて／狙って」は目的 low と合う。z＝10 をふくむが、「突く」は縁を言い切らない。

### B. 中 3 の直し（prg2AlogOut）

- engine.js の alog の頁の注の式（103436 行）を写して当てた（chk4.js・40 試合）。
  - `${y.text !== y.orig ? `・記録の文：${y.orig}` : ''}${y.ok ? '' : '（記録の文のまま）'}`
  - 断りの文の行 198 本の写しで、注の記録の文の部分は 198 本とも空。文は断りの文、orig＝文、ok＝真。
  - ほかの理由 37,172 本は、prg2AlogOut が同じ物（同じ参照）を返した。
  - prg2AlogRow を一球の頁と同じ形で呼んだ（断りの文のある行 198 行）。
    - 断りの文 198 本：注が空。
    - 同じ行のほかの理由 433 本：文・orig・ok・文面は prg2Game の結果と同じ。
  - prg2Game の結果の orig は、198 本とも記録の文のまま（ok は偽）。prg2Reason・球跡タブの結果は変わらない。
- alog のモジュールは変わっていない。
  - 写しの engine.js と土台 headless172g の engine.js の差は、110760〜111207 行（zzci4r の区域）だけ（diff の塊は 29）。
  - 103436 行は同じ。
  - `$S/work/d46a7/tm_O37_10_alog.js` は、注を置きかえる版（prg2AlogNote）。prg2AlogNote は写しの engine.js にも、`道具/prg2f` の .js・.py にも無い（「その道具は使っていない」と合う）。
  - P1 の「モジュールの差は zzci4a・zzci4r だけ」に当たる差は無い。

### C. 原因の印 hc

- **どの道でどの印が付くか**
  - why 'skip' の道（候補 0）：既存の文面の輪で skip（PRG2_SKIP_TPL）→ guard（条件で選ぶ守り）→ flag（旗）の順。文面ごとに先に当たった 1 つ。
  - 新しい文面と既存の文面の照らしで last・claim。
  - slots の道：skip＞guard＞flag の 1 つ。
  - 記録に固定（record）の形では、どの印も付かず、断りの文にもならない。
- **40 試合の数**
  - 断りの文は 198（理由 37,370 のうち）。
  - 印は 'skip:skip' 133・'skip:flag' 65。
  - 規則ごと：pitch_stamina_vs_quality（XPITCH-09）skip 84、command_bad（COMMAND-02）flag 65、power_repeat（POWER-05）skip 29、prior_take（HISTORY-03）skip 15、yan_adjust（YAN-10）skip 5。
- **印の照らし（198 本とも合った）**
  - 必要な条件：skip なら規則か記録の文面が SKIP、guard・last なら規則が前の球を読む、flag なら旗がある。
  - 逆の条件：記録の文面 T が SKIP なら skip がある。そうでなければ guard・flag・claim のどれかがある。
- **判断・記録・乱数・セーブに触れないか**
  - hc は prg2Reason の返す表示の物と、getPitchReasons の書き出しにしか無い。
  - モジュールに乱数・状態の書きこみは無い（localStorage は表示の設定だけ）。
  - getPitchReasons では、断りの文 198 本とも hc が空でない文字・full＝断りの文・orig＝記録の文。ほかの 37,172 本は hc＝null。

### D. 道具の直し（どれもゆるめでない）

- **単体**
  - F12 は条件が 1 つ増えた。
  - H1 は 22 項目。a.hc の期待の直しは正しい（軽 2）。
- **季節の道具**
  - recShown は前と同じ式（hidden でなく、ok でなく、why 'skip'）。
  - 線の lfNew・lfNew2p は、isNew を先に見るので変わらない。
  - skip・slots・lfRec・lfRec2 は、報告だけの数（判定の線ではない。prg2_judge4.py 89 行の注のとおり）。
- **equiv**：上の表のとおり。
- **判定**：P5 に、lfHide・lfHide2・hideBy・agg.rep.hideN が無い時と、hideBy の合計≠hide の時の不合格が足された。
- **対照**
  - 写しの engine.js と対照の engine.js の差は、zzci4r の区域の置きかえ 15 か所。
  - 外したのは、PRG2_HIDE_TEXT・oldForced・hide・slots の断りの文・輪の守り・候補なしの断りの文・lastDep を last に・lastForced2・prevClaim。
  - PRG2_SKIP_TPL の追記 4 の 11 本と追記 6 の 7 本（skipTplRemoved 18）、PRG2_TPL_FB の追記 4 の項目も外した。
  - 追記 6 と同じ物を外している。
  - skc の呼び出しと prg2AlogOut は対照に残るが、断りの文が無いので表示に効かない。
- **1035 FINAL の区間**：写しの engine.js で変わっていない（差は zzci4r の区域だけ）。

### E. 3 回目の「未確認」のうち、いま確かめた物

- 書きかえた 9 文面の、O57zh4g の判断の行の数（gz 8 シーズン。表示の数ではなく、規則の理由があり requires に合う行の数）。
  - /316 2,043・/317 2,461・/313 1,309・/314 682・/315 325・/318 3（この規則の判断の行は 6,823）。
  - /331 4,376（うち 0-1 1,920）・/333 1,113・/334 1,255（high_to_low の判断の行は 9,572）。
- 実際の試合での断りの文の数（試しの写し・40 試合）は、198 本（理由 37,370 本のうち）。
- 試しの写しの 40 試合で、選ぶ形・標準の段に出た数。
  - /317 109・/313 55・/316 54・/314 30・/315 12・/318 0。
  - /331 56・/333 23・/334 17。

## 試しの単体（try_h_gate7・unit_g7.log・unit_g7.json）

- 終わった。最後の行は `PRG2_UNIT 44/45 FAIL H1_hide_text_d46`。
- 回った prg2_unit.js は `d966f95` の前の物で、H1 の a.hc の期待が 'skip' のまま。
- 結果の数（unit_g7.json から写した）：
  - F12_tiers：PASS（n 957・bad 0・hid 4）。
  - H1_hide_text_d46：FAIL（22 項目のうち 21 が合格）。
    - 落ちたのは a.hc だけ（出た印 'guard+last'）。
    - alog の 3 項目（alog.expr・alog.hidNote・alog.keep）は合格。
    - 期待の直しは正しい（軽 2）。直した期待での 22/22 は未確認。
  - H2_cond_guard_d46：PASS（規則 105・形 565/565・断りの文 255・新しい文面が選ばれた 0）。
  - G1_claim_guard：PASS（n 2,138・bad 0・lfHide 2）。
  - F46D_last_depth_d46：PASS。
  - G3_fallback_sweep：PASS。
    - calls 272,906,632・skip 0・slots 0・断りの文 83,040,576・recShown 0・bad 0・badForced 0。
    - 参考の selBad 3,174,680（線なし。合成の形の既存の文面の「見せた後」の語）は、追記 6 の 1 回目（unit_g6_run1）と同じ数。
  - ほかの 39 項目：PASS。

## 薄めてはいけないもの

候補が全部外れた行で記録の文を出さない（recShown＝0）ことと、線のある種類の文面に式で保証されない語を足さないこと。それに、字数の門を通すために、1035 の計画や目的に無い主張の語（打ち取る・決めにいく）を足さないこと。

## 未確認

- 本番の組み立ての凍った区域の sha（まだ組み立てていない）。
- 直した期待で H1 が 22/22 になること。
  - 終わった単体（44/45）は、`d966f95` の前の prg2_unit.js を読んでいた。
  - 印の値 'guard+last' は chk4b.js で確かめた。
- 実際の試合で、印 guard・claim・last と slots の道が出るか。40 試合では出なかった。
- 書きかえた 9 文面が、O57zh4h の 8 シーズンで出る数（表示の数）。
  - gz の数は判断の行の数。
  - 40 試合の数は 1 つの種だけ。
  - /318 は 40 試合で出ていない。
- 中 1 と同じ形の新6 の 7 本（ahead で「打ち取りにいく」）の支え。この審査の範囲の外。
- 0-1・1-1 の high_to_low の行のうち、計画が布石の行の 8 シーズンの数。gz に接戦・満塁の欄が無い。
- prg2_claims_merge2.py の中身。9 文面の文と線のある種類が、主張の表の下書きと合うことだけを見た。
