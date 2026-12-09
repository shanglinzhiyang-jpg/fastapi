# PRG-2.5（O57zh4h）組み立ての前の審査 1：辞書/新6・(B) の除外の表・門 版9 で落ちる物

- 審査役：文面を作った本人でない 1 人。ほかの審査役とは相談していない。
- 対象の版：git の commit b8bb0be の時点の物。
  - 辞書/新6/文面_D46.tsv（33 件）と 上書き_D46.tsv（26 行）。
  - 試しの組み立ての出力（`試しの組み立て/` の build.json・上書きの記録.tsv・門_版9で落ちた文面.tsv・門に落ちた文面.tsv。19:41 の物。登録 1,416・意味コード 459）。
  - モジュール 道具/prg2f/tm_O53_99_zzci4r.js（b8bb0be の物）。
- 審査の途中（20:01）に commit 86ecbb7「D46 追記3」が入った。この審査の判定はその前の版に対する物で、追記 3 は全部は読んでいない（末尾の「参考」に、読んだ範囲の気づきだけを書いた）。
- 計画の D46 の節・追記 1・追記 2（CI4_PRG2_PLAN.md 722〜802 行）を読んでから見た。

## 判定：**fix**（直してから組み立てる）

理由：(B) の除外と drop のあと、候補が 1 つも残らない形が残っている。そこでは除外したはずの記録の文（既存の文面の主張そのもの）が画面にもどる（指摘 1）。計画の G3 の線（bad 0）と P5 の (p7)・(p8)・(p11) を外す見こみが強い。

## 数

| 重さ | 数 |
|---|---|
| 重 | 1 |
| 中 | 3 |
| 軽 | 11 |
| g5 の例外の候補 | 0 |

---

## 指摘

### 重 1：(B)・drop の除外で候補が無くなり、除外したはずの記録の文にもどる形が残る（G3 の穴）

- 場所：モジュールの `prg2TplFb`（PRG2_TPL_FB の relFirst・slowPrev・slowTgt・priorDiff・atoms behind）。もどる処理は `prg2Reason` の `if (!cands.length) { … return { ...base, why: 'skip' } }` で、表示の文は記録の文 `orig` のまま。
- 確かめ方：試しの組み立てのヘッドレス `scratchpad/work/try_ctrl/headless172hx`（PRG2_DICT＝prg2-d2.7。R.speed_reverse/311 などの D46 の文面が入っていることを確かめた）を読みこみ、合成した 1 行で `prg2Reason` を呼んだ。行の事実は `prg2Atoms`・`prg2Facts`、cx は手で与えた。試合・乱数・セーブには触らない。台本は末尾の「確かめの台本」。結果：

| 形 | 結果 | もどった記録の文 | かかる P5 の線 |
|---|---|---|---|
| R.pitch_new_reliever_unknown 0-0・relFirst 偽 | FALLBACK(skip)・候補 0 | XPITCH-10-1「交代直後で新しい投手の当日の状態がまだ分からない…」 | p8 |
| 同 0-1・relFirst 偽 | FALLBACK・0 | XPITCH-10-3 | p8 |
| R.tan_prior_count_reverse・要求の球種が priorSame に入る | FALLBACK・0 | TAN-14「…異なるスライダーを使う」 | p11 |
| 同・priorSame 無し | FALLBACK・0 | TAN-14 | p11 |
| R.speed_reverse 0-0（打席の 1 球目） | FALLBACK・0 | SPEED-04-1「遅い球を意識させた後…」 | p7 |
| R.early_swing 3-2・前の球 sh | FALLBACK・0 | REACT-02-1「直前の緩い球に泳いだ…」 | p7 |
| R.slow_again 3-2・前の球 ct | FALLBACK・0 | SPEED-02-1 | p7 |
| R.change_to_break 3-2・前の球 ch が指定の球 | FALLBACK・0 | PAIR-07-1 | p12 |
| R.outside_to_inside 3-2・前の球が指定の球 | FALLBACK・0 | SIDE-02-1「外角が続いている…」 | p6 |
| R.abe_lead 3-2（big） | FALLBACK・0 | ABE-08「…ストライクを先行させる」 | （線なし） |
| R.bat_pinch_hitter 3-2 | FALLBACK・0 | XBAT-09-1「…まだ観測できていない…から入る」 | p9・p10 |
| （対照）R.abe_lead 3-1 | ok（R.abe_lead/102） | — | — |

- 1035 で起こりうるか（engine.js は読むだけで確かめた）：
  - (a) **救援の投手の 2 人目以降の打者の 0-0・0-1・0-2・1-2**：条件 sparse は `h.n<5`。h は「捕手・投手・打者・左右」ごとで（finalSetup 864〜868 行）、h.n は指定でない 1 球ごとに増える（finalMark 963 行）。救援の投手が新しい打者に向かうと h.n＝0 なので、打席の 1〜5 球目は sparse が立つ。計画の見つかった物 1 の「4,696 文のうち 3,579 が最初の打者のあと」はこの形。辞書の側では /102（first,relFirst）・/103（ahead,relFirst）しか 0-0・ahead を覆わない。**数が多い。**
  - (b) **TAN-14 の priorDiff が立たない行の全部**：R.tan_prior_count_reverse には新しい文面が 0 本、anchor の S.tan_samecount も登録 0 本。計画の見つかった物 6 の「前の打席の同じカウントの球が全部同じ球種 136/366」が、そのまま記録の文にもどる。
  - (c) **R.speed_reverse の 0-0**：slowRead は `h.slowSw>=3 && h.slowSw*2>h.sw`。slowSw は打席が変わっても消えない（finalSetup が消すのは count・prior・plan・prev・last・repeat だけ）。同じ試合の 2 打席目より後なら初球でも立つ。代わりの文面 /311〜/314 は ahead・behind・1-1・two で、0-0 が無い。
  - (d) **R.early_swing・R.slow_again の 3-2**：/332 は forbids two、/331・/333・/334 は 3-2 に当たらない。前の球がシュート・カットボール（PT_M[t][0] が −4・−5）か指定の球なら、REACT-02・SPEED-02 は除かれる。
  - (e) R.change_to_break・R.outside_to_inside の 3-2 で前の球が指定の球：3-2 を覆うのは /322（prev の原子あり＝prevClaim）だけで、(C) で除かれる。G3 では badForced（参考で線なし）に入る形だが、P5 は実際の行を数える。まれ。
  - (f) R.abe_lead（条件 big）の 3-2：/102 は forbids two。計画 (B) の「ABE-08：ボール先行（behind）の行で候補にしない」が 3-2 だけ効かない（P5 の線は無いので、試験では見つからない）。
  - (g) R.bat_pinch_hitter・R.pitch_new_reliever_unknown の 3-2：既定（duelLearning あり）では、3-2 になるまでに h.n が 5 以上になり sparse が立たないので起こらない。duelLearning を切ると h.n が増えないので起こりうる（**未確認**：切った設定の試合を回していない）。
- 直し方の案：
  1. 本番の辞書で G3 を回し、bad 0 を確かめてから組み立てる（計画の「組み立ての前に試しの組み立てで U を回し bad 0」）。badForced（指定の球の形）も 0 にするか、0 でない形を報告に書く。
  2. 足りない形を、主張の無い代わりの文面で覆う：救援（first・ahead。relFirst を要さない）、TAN-14（カウントごと）、speed_reverse（first）、early_swing・slow_again・change_to_break・outside_to_inside（cnt=3-2）、abe_lead（cnt=3-2）、念のため bat_pinch_hitter・pitch_new_reliever_unknown（cnt=3-2）。
  3. 覆ったあと、上の表の形を同じ台本で回しなおし、全部 ok を確かめる。
  - 審査の途中で入った commit 86ecbb7（追記 3）の 16 件は、この直しの向きに合う（「参考」を見ること）。

### 中 2：「並行カウント」を新しく 6 件で使っている（D40 で不自然として外した語）

- 対象：R.change_to_break/333・R.outside_to_inside/333・R.early_swing/333・R.slow_again/333・R.bat_pinch_hitter/313・R.speed_reverse/313。
- 理由：O57zh4b の P8 で R.count_22_walk_tradeoff/103 が「並行カウント」の不自然で外された（計画 440 行、上書き_D40.tsv）。登録ずみのほかの文面は「平行カウント」（C.c11/1・R.tan_setup/301・R.seq_tunnel_pair/304 など）。この版で登録される「並行カウント」は、この 6 件だけ（組み立ての出力から作りなおした登録の一覧で数えた）。P8 でまた不自然に数えられやすい。
- 直し方：「平行カウント」にする。

### 中 3：R.outside_to_inside/322 が版7(23) と同じ形を語尾だけで通っている

- 対象：R.outside_to_inside/322「3ボールになっても、内角を選んで攻める。前の球は外角に投げている。」（prevOuter,three）
- 理由：終わりの文が前の球の事実だけで、判断の文とつながっていない。これは版7(23) が落とす形（O57zh4b の P15 の指摘 5）で、同じ規則の /21「…前の球は外角だった。」はこれで落ち、上書きでも外している。/322 は語尾が「だった。」でなく「投げている。」なので `TAIL_RX = 前の球は[^。]*だった。$` に当たらないだけ。短文の表示（最初の文だけ）では前の球の事実が消え、requires の prevOuter は文に出ないまま絞りにだけ使われる。
- 直し方：一文にまとめる。例：「前の球は外角だったので、3ボールになっても内角へ切り替えて攻める。」（prevOuter,three のまま。g6 の語「前の球」と原子 prevOuter はそろう）

### 中 4：門 (g6) の語の表と PRG2_PREV_WORDS が「意識させた（あと）」の形を持たず、前の球の原子の無い前の球の主張が 4 件登録される

- 対象：R.inside_to_outside/21「追い込んだ場面で、内角を意識させたあとなので…」（two）、R.inside_to_outside/24「…内角を意識させたあとの外角で…」（behind）、R.fast_to_fork/22「…直球を意識させてあるので…」（two）、R.fast_to_change/21「追い込んで直球に合わせる意識を持たせたところで…」（two）。
- 理由：どれも前の球（条件 prevInner・lastFast）を主張する。計画の見つかった物 7（R.slider_to_fast/22・R.high_to_low/21：前の球の主張なのに requires が two だけ）と同じ形。D46 の追記 2 で SPEED-04「遅い球を意識させた後」を前の球の主張と決めたのとも合わない。prevClaim に入らないので、(C) でも前の球が指定の球の行で外れない。P5 (p12) の P12A は「意識させたあと」を拾うので、前の球が指定の球の行に出れば数に入る（まれ）。
- 直し方：PREV6_RX と PRG2_PREV_WORDS に「意識させた」「意識させて(ある|おいた|いる)」「意識を持たせた」を足す（commit 86ecbb7 で足されている。そのあと 4 件が落ちて記録の文にもどる形が無いかを G3 で見る）。

### 軽 5：(C) の PRG2_LAST_CONDS が、h.cycle・h.repeat を読む条件（cycle・repeated）を持たない

- 対象：S.tan_cycle/1〜3（anchor tan_repeat_break_cycle：条件 cycle、目的 same）、S.tan_deceive/3（anchor tan_deception：条件 repeated、目的 change）。
- 理由：どれも前の球の原子を持つ（prevClaim）が、規則の条件が LAST_CONDS に無いので lastDep が偽になり、前の球が指定の球の行でも候補に残る。「あえて{pitch}を続ける」「同じ球種を待つ…」は 1035 の l（指定でない、もっと前の球）と比べた主張で、表示の前の球（指定の球）とずれうる。prg2_lastconds.py は l・v を字で読む式だけを拾っていた。ほかに、目的が l を読み（same・change など）条件が LAST_CONDS に無い規則にむすんだ prevClaim の文面を掃いたが、この 4 件だけだった。
- 直し方：cycle・repeated を LAST_CONDS に足す（commit 86ecbb7 で足されている）。

### 軽 6：R.speed_reverse/311 と /314 が 0-2・1-2 で重なる

- 理由：/311 は ahead で forbids が無く、/314 は two。計画 D46 が「ahead の文面で同じ意味の two の文面と 0-2・1-2 で重なる 4 組」として直した形を、新しく 1 組作っている。
- 直し方：/311 に forbids two。

### 軽 7：上書き_D46 の R.change_to_break/311 に forbids two と drop の 2 行がある

- 理由：drop が勝つので forbids two は効かない（上書きの記録でも「上書き：drop」）。/22 も drop なので、計画の「4 組」のうち効いているのは 3 組（R.ump_unknown/104・R.power_hitter/105・R.early_plan/301）。
- 直し方：forbids の行を消すか、報告に「4 組のうち 1 組は両方とも外したので 3 組」と書く。

### 軽 8：2-2 の文面が「{count}の勝負どころで…勝負する」の型

- 対象：R.change_to_break/334・R.outside_to_inside/334・R.bat_pinch_hitter/314（「勝負」が 2 回）、R.early_swing/334・R.slow_again/334（同じ型）。
- 理由：「勝負どころ」は試合の山場を言う語で、序盤の大差の 2-2 にも出る。同じ文に「勝負」が重なる（D44 で「軌道の違う」「異なる軌道」の重ねが不自然とされた形に近い）。
- 直し方：「{count}と追い込んだこの場面で」「{count}から」など。

### 軽 9：R.ish_pressure_no_assume/302 で「場面」が重なる

- 文：「追い込んだ場面で、緊迫した場面だけを理由に…」。直し方：「追い込んではいるが、緊迫した状況だけを理由に投手の不調と決めつけず、…」。

### 軽 10：R.change_to_break/322 の「前の球のチェンジアップのあとは」がぎこちない

- 直し方：「前の球はチェンジアップだったが、3ボールになっても変化球で攻める。」（prevType=ch,three のまま）

### 軽 11：R.pitch_new_reliever_unknown/313〜/315 の「救援の投手の状態を確かめるため」

- 理由：relFirst でない行（救援の投手の 2 人目以降の打者。20 球目より後もありうる）で出る。「交代直後」「今日の状態がまだ」は言っていないが、「確かめるため」は状態がまだ分からないことを含む（観測の主張の弱い形）。条件 sparse は「この打者への球数が少ない」で、投手の状態ではない。/315 は「状態を確かめるため…で勝負する」で、確かめることと勝負することの向きが合わない。
- 直し方：「救援の投手が制球しやすい{pitch}を…」の形にそろえる（commit 86ecbb7 の /316〜/318 はこの形）。

### 軽 12：(g7) は newPitcher を持つ文面も落とすが、事実の上では支えがある

- 対象：F.reliever_obs/3（req newPitcher）、O.reliever_new/3・/4（意味の req newPitcher）、R.pitch_new_reliever_unknown/1（req newPitcher）。
- 理由：表示の newPitcher（同じ守備の球団の直前の行と投手がちがう）が立つ行では、relFirst も立つ。prg2Cx の f.p は直前の行の投手なので f.p≠x.p。x.p＝先発 p0 になるのは、交代した先発が戻る形だけ。newPitcher の方が relFirst より狭いので、「まだ」の主張は支えられている。どれも版8 でも登録されていないので、登録数は変わらない。門をゆるめるかは計画の線で決めること（事実だけを書く）。

### 軽 13：(g6) の語の門の誤検出

- R.sat_probe_value_limit/1（版8 で登録）と S.sat_settle/2（版8 で登録なし）は「観察を続けても」の「続けて」で落ちる。前の球の主張ではない。/1 は計画の追記 1 に書いてあるが、S.sat_settle/2 も同じ形なので報告にいっしょに書くとよい。

### 軽 14：(g6) の語の表に「見せたので」「見せたから」が無い

- P5 (p12) の P12A は「たので」「たから」を拾う。いま登録に効く文面は無い（R.change_to_break/23「緩い球を見せたので」は版4(13) で落ちる）。次に足す文面のために、語の表を P12A にそろえるとよい。

### 軽 15（気づき・主張の表で見る物）：前の球を主張する既存の文面で、条件つきの除外の無い物

- PAIR-02「フォークを見せた後」・PAIR-04「横の変化を見せた後」・PAIR-05「緩いカーブを見せた後」・HEIGHT-01「高めを見せた後」など。1035 は指定の球のあと h.last を書きかえないので、前の球が指定の球の行では、表示の前の球と食いちがいうる。P5 (p12) は記録の文もふくめて数え、指定の球の前の球で合わなければ bad に入れる。O57zh4g の P15 は R.high_to_low/21・R.slider_to_fast/22 の表示 2,225 文で「前の球が指定の球の行 0」と書いているので、まれと見こむ（**未確認**）。4 つ目（主張の表）で見る。

---

## 1 の見る点ごとのまとめ（辞書/新6）

- 事実：
  - 代わりの文面 31 件の差し込み・語は、規則の目的で支えられている（engine.js の finalFeatureValues と finalEvidence〔value>0 の目的だけ理由に出す〕を読んで確かめた）：breaking＝ストレートでない（「変化球の{pitch}」）、inner＝finalInner（「内角」）、slow＝PT_M[t][0]≦−8（「緩い球」「球速の遅い球」）、fast＝st（「速い球」）、wield＝制球×（直球 1・ほか .85）（「無理なく投げ切れる」「実行できる球」）、weapon（「得意球」）。
  - speed_reverse の「遅い球に手を出すことが多い」は条件 slowRead（遅い球の振りが 3 回以上で振りの半分より多い。slowSw の遅い球の定義も PT_M≦−8）と合う。ただし数えるのは「この試合・同じ捕手・投手・打者・左右」の分で、「この打者は」はやや広い言い方（軽。直さなくてよい）。
  - 「救援の投手」は条件 reliever（先発でない）、「緊迫した場面」は pressure（終盤の接戦か満塁）、「終盤の接戦」は原子 close（と late）で支えられる。
  - requires の原子が文の語と合わない物は無い。
- 不自然：中 2・中 3・軽 8〜11。
- 水増し：代わりの文面は、条件から決まらないカウントの原子を足している。計画どおり「代わりの文面」として、新しい意味・事実とは別に数えるなら定義の外。early_swing と slow_again の代わりの文面はほとんど同じことを言うが、規則がちがう（どちらも条件 earlySlow・目的 slow）。finalEvidence は同じ目的の理由を 1 球に 2 つ出さないので、同じ球には並ばない。
- 照らしの抜け：前の球を言う新しい文面（/322 の 2 件）は prev の原子を持ち、(C) の対象。前の打席・投手交代・代打・続いている・まだ分からない、を言う新しい文面は、この 33 件には無い（軽 11 は含意だけ）。抜けは重 1（記録の文にもどる形）・中 4・軽 5。
- 上書き：drop 5・requires 4・forbids 5・先に落とす drop 8・「ピンチ」の drop 4 は、理由と上書きの記録が合う。R.slider_to_fast/22・R.high_to_low/21 は requires を足したあと「印だけの水増し」で落ちる（追記 1 のとおり）。そのあと slider_to_fast は /24、high_to_low は既存の HEIGHT-01 が残るので、記録の文にもどる形は無い。R.pitch_new_reliever_unknown/102・/103 に relFirst を足したことが、重 1 (a) の穴の原因。

## 2 の見る点ごとのまとめ（(B) の除外の表とコード）

- 計画 (B) の文とコードは合う。
  - XPITCH-10-1〜3：relFirst。
  - XBAT-09-1・-2：firstPitch＝pN が 0 で、原子 first がある。XBAT-09-3 は PRG2_SKIP_TPL で全部の行で外れている。
  - SIDE-02-1〜5：outer2＝pH・pH2 がどちらも外角（PRG2_ZN の inner と outer は重ならない）で、pF・pF2 がどちらも偽。
  - REACT-02：slowPrev＝prg2Slow(pT) かつ pF でない。
  - SPEED-02：slowPrev と slowTgt。slowTgt は要求の段は rT、合意の段は aT。
  - SPEED-04：slowPrev（追記 2）。
  - TAN-14：priorDiff＝priorSame があり、空でなく、要求の球種が入らない。
  - ABE-08：atoms behind。
  - 照らせない時（facts が無い）は全部外す。
- 判断の時点で無い事実を読んでいないか：
  - prg2Facts が読むのは、この行の x.req・x.ag・x.before と、前の行の写し（pv・pv2）だけ。
  - prg2Cx は M.pf・M.bh を読む。どちらも前の行のあとの prg2CxPush で作られ、この行の分はこの行を処理したあとに足される。前の行の x.actual だけを使う。
  - この行の実投球・結果・あとの行は読んでいない。
  - relFirst の pa は、1035 の `pa=rd&&rd.pa||++lg.pa`（engine.js 3474 行あたり）で、試合ごとに一意の打席の番号。f.pa===x.pa の比べ方は正しい。
- 照らしの強さ：
  - relFirst は「救援の投手の最初の打者の打席の全部」で、「交代直後」には十分。
  - outer2 は「前の 2 球が外角」で、「続いている」には足りる。
  - REACT-02 の「泳いだ」は、条件 earlySlow（l.motion＝early。motion は振った時だけ付く。finalPublicContact）で支えられる。前の球が指定の球でなければ l＝表示の前の球。
  - priorSame は 1035 の h（捕手・投手・打者・左右）より、捕手と左右の分だけ広い。同じ試合で捕手が代わって戻る形を除けば同じ打席を指す。
  - ゆるすぎる所は見つからなかった。問題は、除外のあとに候補が残らない形（重 1）。
- (C) は計画の条件の表を全部ふくむ（コードの 52 条件は計画の列挙の上位集合）。抜けは軽 5（cycle・repeated）。

## 3 のまとめ（門 版9 で落ちる文面）

- **g5（119 件）**：例外の候補 **0 件**（`g5_例外の候補.tsv` は見出しだけ）。
  - 門の理由に書かれた「条件→原子」を、ci4Facts・finalFacts の式で 1 つずつ確かめた。
    - カウントの原子 ahead・behind・two・three・first・cnt=b-s は、条件 ahead・ballsAhead・two・three・first・c01〜c32・full から決まる。
    - prevResult=ball は c10 から決まる（1-0 は打席でボールが 1 球だけ）。
    - dpPossible←dp、r1←fastRunner、r3←third、late・tie←tieLate、big←big、maxRounds←maxRounds。
    - prevMissed は miss・lastWild・verticalMiss・missedSetup から決まる（どれも miss をふくむ。表示の prevMissed も実投球のコース≠合意のコースで同じ定義）。
    - prevType=st←lastFast、prevResult=foul←foul・foulKnown・foulUnknown、prevHigh・prevLow・prevInner・prevOuter←同名の条件。前の球が指定の球の行は (C) が外すので、表示される行では表示の前の球＝1035 の l。
    - newBatter←first。1035 の pa は続きの打席で番号を引きつぐ（rd.pa）ので、初球で打者が前の行と同じになる形は見つからなかった（**未確認**だが、足した事実と言えるほどの差ではない）。
  - 落ちた物の多くは、条件から決まる原子と {outs}・{inning}・{runners} の差し込みだけの文面。計画では「差し込みと条件の言い直しだけ」は水増し（O57zh4 の P8・版4）なので、差し込みを足した事実には数えなかった。
  - 119 件はどれも版8 でも登録されていない（build.json の gate9）ので、例外の表に入れても登録数は変わらない。
- **g6（23 件）**：
  - 事実の上で前の球の主張でない物（誤検出）は R.sat_probe_value_limit/1・S.sat_settle/2 の 2 件（軽 13）。
  - ほかの 21 件は、前の球の主張で、前の球の原子が無い。正しく落ちている。
- **g7（8 件）**：
  - F.reliever_obs/1・/5、R.pitch_new_reliever_unknown/2（first だけ）、R.bat_pinch_hitter/1（two）は正しく落ちている。
  - newPitcher を持つ 4 件（軽 12）は、事実の上では支えがある。

---

## 見た物

- 計画 CI4_PRG2_PLAN.md の D46・追記 1・追記 2（722〜802 行）、D40・D44・D45 の関係する行（水増し・並行カウント・差し込み）。
- 辞書/新6/文面_D46.tsv・上書き_D46.tsv（b8bb0be の物）、上書きの記録.tsv、門_版9で落ちた文面.tsv（g5 の 119・g6 の 23・g7 の 8 を全部）、門に落ちた文面.tsv（新6 の 33 件が全部登録されること、関係する文面の落ちた理由）、build.json。
- 登録の一覧を、新〜新6 の意味・文面・上書きの表と、門に落ちた文面.tsv から作りなおした（381 件。build.json の added.variants と一致）。規則ごとのカウントの覆い方は、この一覧で数えた。
- 下書きの手引き_PRG2.md と PRG-1 の下書きの手引き（原子の表・差し込み）、prg2_gate5.py（PREV6_RX・OBS7・REL7）、prg2_gate3.py（TAIL_RX）、prg2_build5.py の上書きの当て方、prg2_g3.js の頭書きと掃く形、prg2_season.js の D46_SRC（p6〜p12 の語）。
- 1035の条件の式.txt・規則の条件.tsv・既存の文面.tsv。engine.js（headless172g。読むだけ）の finalFacts・finalFeatureValues・finalEvidence・finalSetup・finalMark・finalCommit・finalPublicContact・phNew の扱い・pa の作り方。
- モジュール tm_O53_99_zzci4r.js の PRG2_TPL_FB・prg2TplFb・prg2Atoms・prg2Facts・prg2Cx・prg2CxPush・prg2Game・prg2Reason・prg2LiveWhy・PRG2_LAST_CONDS・PRG2_PREV_WORDS・prevClaim・PRG2_SKIP_TPL。
- 試しの組み立てのヘッドレス headless172hx で、合成した 1 行の prg2Reason を 13 形だけ呼んだ（重 1 の表）。

## 見なかった物・回さなかった物

- 4 つ目（主張の表）。あとで送られる。
- G3・U（単体の試験）・シーズン・ブラウザ・equiv・P5 は回していない。重 1 の数（何行もどるか）は**未確認**。形があることだけを確かめた。
- 生中継の投げる前の道（prg2LiveWhy・CI4_PRE の写し）で relFirst・priorSame が同じ値になるかは、コードを読んだだけ（**未確認**）。
- duelLearning を切った設定の挙動（重 1 (g)）は**未確認**。
- 審査の途中で入った commit 86ecbb7（追記 3：前の球の語の追加・条件 54・条件 last の規則・代わりの文面 16 件・上書き 7 行・r_既存.tsv）は全部は読んでいない。判定の対象の外。

## 参考：commit 86ecbb7（追記 3）を読んだ範囲の気づき（判定の外・審査ではない）

- 代わりの文面 16 件は、重 1 の (a)〜(g) の形（救援 first・ahead・3-2、TAN-14 のカウントごと、speed_reverse の first、各規則の 3-2、abe_lead の 3-2）を覆う向きで、中 4・軽 5・軽 11 の直しも入っている。組み立ての前に、追記 3 の辞書で改めて審査（本書の重 1 の表の形を回しなおすこともふくむ）と G3 を通すこと。
- R.tan_prior_count_reverse/314 にも「並行カウント」がある（中 2 と同じ）。
- R.tan_prior_count_reverse/311〜/316 は「前の打席にもあった」と言う前の打席の主張で、支えは 1035 の条件 priorCount だけ（requires に照らしの原子が無い）。1035 の h.count は指定でない球だけを数え、表示の priorSame は全部の実投球を数える。キーも 1035 の方が狭い（捕手・左右をふくむ）。なので priorCount が立てば表示の priorSame も空でないはずだが、主張の表には「支える物＝条件 priorCount」と書き、可能なら単体の試験で照らすこと。
- R.pitch_new_reliever_unknown/102・/103 を外すのは、計画 D46 の「requires に relFirst を足す」と食いちがうので、計画の追記に理由を書くこと（上書きの why には書いてある）。

## 確かめの台本（scratchpad/rev1/gap.js の写し。`node gap.js <headlessDir>` で回した）

```js
// 審査役の小さな確かめ：試しの組み立て headless172hx の zzci4r の prg2Reason を、合成した 1 行で呼ぶ（試合・乱数・セーブに触らない）
const { DotHeadless } = require(process.argv[2] + '/headless-api.js');
const H = new DotHeadless({ seed: 1, quiet: true });
const cases = [
  // [名前, 規則, 既存の文面, {pitch}, 行, 前の球, 前の前の球, cx]
  ['reliever 0-0 relFirst偽', 'pitch_new_reliever_unknown', 'XPITCH-10-1', 'ストレート', { n: 1, before: [0, 0], req: ['st', 3] }, null, null, { relFirst: false, priorSame: null }],
  ['reliever 0-1 relFirst偽', 'pitch_new_reliever_unknown', 'XPITCH-10-3', 'ストレート', { n: 2, before: [0, 1], req: ['st', 3] }, { t: 'st', z: 5, k: 'strike', az: 5, f: 0 }, null, { relFirst: false, priorSame: null }],
  ['reliever 3-2 relFirst偽', 'pitch_new_reliever_unknown', 'XPITCH-10-1', 'ストレート', { n: 6, before: [3, 2], req: ['st', 3] }, { t: 'st', z: 5, k: 'ball', az: 5, f: 0 }, { t: 'sl', z: 11, k: 'ball', az: 11, f: 0 }, { relFirst: false, priorSame: null }],
  ['early_swing 3-2 前sh', 'early_swing', 'REACT-02-1', null, { n: 6, before: [3, 2], req: ['cv', 7] }, { t: 'sh', z: 5, k: 'foul', az: 5, f: 0 }, { t: 'st', z: 3, k: 'ball', az: 3, f: 0 }, { relFirst: false, priorSame: null }],
  ['slow_again 3-2 前ct', 'slow_again', 'SPEED-02-1', null, { n: 6, before: [3, 2], req: ['cv', 7] }, { t: 'ct', z: 5, k: 'foul', az: 5, f: 0 }, { t: 'st', z: 3, k: 'ball', az: 3, f: 0 }, { relFirst: false, priorSame: null }],
  ['speed_reverse 0-0', 'speed_reverse', 'SPEED-04-1', null, { n: 1, before: [0, 0], req: ['st', 3] }, null, null, { relFirst: false, priorSame: null }],
  ['bat_pinch_hitter 3-2', 'bat_pinch_hitter', 'XBAT-09-1', 'スライダー', { n: 6, before: [3, 2], req: ['sl', 7] }, { t: 'st', z: 5, k: 'foul', az: 5, f: 0 }, { t: 'st', z: 3, k: 'ball', az: 3, f: 0 }, { relFirst: false, priorSame: null }],
  ['TAN-14 req∈priorSame', 'tan_prior_count_reverse', 'TAN-14', 'スライダー', { n: 2, before: [0, 1], req: ['sl', 7], style: [2] }, { t: 'st', z: 5, k: 'strike', az: 5, f: 0 }, null, { relFirst: false, priorSame: ['sl'] }],
  ['TAN-14 priorSame無し', 'tan_prior_count_reverse', 'TAN-14', 'スライダー', { n: 2, before: [0, 1], req: ['sl', 7], style: [2] }, { t: 'st', z: 5, k: 'strike', az: 5, f: 0 }, null, { relFirst: false, priorSame: null }],
  ['change_to_break 3-2 前ch指定', 'change_to_break', 'PAIR-07-1', 'フォーク', { n: 6, before: [3, 2], req: ['fk', 7] }, { t: 'ch', z: 7, k: 'ball', az: 7, f: 1 }, null, { relFirst: false, priorSame: null }],
  ['outside_to_inside 3-2 前外角指定', 'outside_to_inside', 'SIDE-02-1', null, { n: 6, before: [3, 2], req: ['st', 3] }, { t: 'st', z: 5, k: 'ball', az: 5, f: 1 }, { t: 'st', z: 5, k: 'ball', az: 5, f: 0 }, { relFirst: false, priorSame: null }],
  ['ABE-08 behind 3-1', 'abe_lead', 'ABE-08', null, { n: 6, before: [3, 1], req: ['st', 3], diff: 4, style: [1] }, { t: 'st', z: 5, k: 'ball', az: 5, f: 0 }, null, { relFirst: false, priorSame: null }],
  ['ABE-08 behind 3-2', 'abe_lead', 'ABE-08', null, { n: 6, before: [3, 2], req: ['st', 3], diff: 4, style: [1] }, { t: 'st', z: 5, k: 'ball', az: 5, f: 0 }, null, { relFirst: false, priorSame: null }],
];
const src = `(() => { const C = ${JSON.stringify(cases)}, out = [];
  for (const [nm, code, tid, pitch, x0, pv, pv2, cx] of C) {
    const X = prg2Index(), T = X.tpl.get(tid); if (!T) { out.push([nm, 'NO TPL']); continue; }
    const x = Object.assign({ id: 'R1', team: 'G', p: 2, b: 3, pa: 5, side: 'R', mask: 0, outs: 0, inn: 1, diff: 0, ag: null, reject: null }, x0);
    const lab = pitch ? { pitch } : {}; const orig = prg2Fill(T.text, lab);
    const A = prg2Atoms(x, pv, pv2, { b: x.b, p: x.p }, cx), F = prg2Facts(x, pv, pv2, cx), RS = prg2RowSlots(x);
    const o = prg2Reason({ code, template: tid, text: orig, phase: 'request' }, 'R1', { has: () => false }, 'select', { atoms: A, slots: RS, facts: F, usedT: new Set(), usedM: new Set() });
    out.push([nm, o.ok ? 'ok' : 'FALLBACK(' + o.why + ')', o.variantId, o.cand, o.text]); }
  return JSON.stringify(out); })()`;
const r = H.ev(src); for (const row of JSON.parse(r)) console.log(row.join(' | '));
process.exit(0);
```
