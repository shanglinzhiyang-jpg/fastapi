# CI4 shadow 評価器のための監査：一球の判断の経路（O57ze7）

- 作成：2026-12-07
- 対象：`scratchpad/out/dot-npb.O57ze7.html`（51,466,211 バイト、139,676 行、sha256 の先頭 ba56ca5c1a65e1b0）
- ほか：仕様 `spec_s1/CATCHER_INTELLIGENCE_4.0_v1.6_Claude.md`（05・07〜12・46 章）、前の監査 `deliveries/CI4/CI4_AUDIT.md`（O57v）、`scratchpad/headless152t/headless-api.js`
- 調べ方：読むだけ（grep・sed・awk）。ゲーム・node・ブラウザ・スクリプトは動かしていない。書いたのはこのファイルだけ。
- 行番号はすべて O57ze7 の行。関数名をいっしょに書く。
- 1035 FINAL の区間：`const AI1035 = Object.freeze(`（26856）から `function simGameGen(`（28593）の前の 28592 まで。O57v と同じ行。
- 印：「推測」＝コードから直接は言えないこと。「未確認」＝確かめていないこと。

---

## 0. 要点

1. CPU の試合（既定の設定）では、一球ごとに `leadAtBat`（29493）の中で次の順に呼ぶ。
   `leadRates` → 種 `lg.ai()` → `leadDecision`（`leadOptions` → `finalRank` → `duelNegotiate` → `finalNegotiate`）→ `leadThrow` → `leadResponse` → `leadCommit` → `hrpPitch` → 逸球の抽選。
2. 投球の前の包む場所：`leadDecision`（28897、区間の外）を包む。o と r はその中の局所変数なので、`finalRank`（27595）か `finalNegotiate`（27669）も包んで受けとる。r は `r.source===o`、`r.st===st` を持つ。
3. 投球の後の包む場所：`leadCommit(st,q,d,ret,policy)`（29088、区間の外）。st・q・d・ret がそろう。投球前のカウントは、元を呼ぶ前に `st.cnt` から写す。
4. 大事な発見：**今の 1035 の判断は真値を読んでいる。** `finalForecast` → `finalFlight` が投手の真の `ps.form[j]`・`ps.drift[j]`・`ps.duel.load[j]`・`ps.duel.rhythm` と、真の対戦モデル `st.model` を使う。shadow がこの計算を「捕手の観測」として流用すると、仕様 05 章の情報境界に反する。
5. 前の監査は `st.heat`（`zoneHot` の値）を「1035 の入力」と書いた。この版では `st.heat` を読むのは `leadResponse`（28941、結果を決める側）と物理のモジュール（137815）だけ。判断の経路は読まない。結果には効くので、真値として扱う。
6. S1 の `zoneHotS1`（138822）が入っている。値は鍵（id・丸めない pow・con・左右）だけで決まる。外から呼んでも値は変わらない。ただし数（`ZS1.calls` など）と消す時期は変わる。shadow は呼ばない。
7. 判断の経路の乱数は、ほぼ一球ごとの種 `seed` から作る局所の流れ。ゲームの流れ（`lg.ai`・`lg.pitch`・`lg.bat`・`lg.rules`）を判断の中で引くのは、duel が無いときの `leadThrow`・`leadResponse` だけ。
8. 再び呼んでも安全な関数は少ない。`leadRates`・`reOf`・`weHome`・`finalWinValues`・`finalWp`・`finalFlight`・`finalScatter`・`leadZone`・`leadObservations` は安全。`finalForecast`・`finalRank`・`finalNegotiate`・`leadOptions`・`duelNegotiate`・`leadDecision`・`leadThrow`・`leadResponse` は呼ばない。

---

## 1. 一球の呼び出しの順と、包む場所

### 1.1 呼び出しの順（CPU の試合・既定の設定）

既定は `AI_DEFAULT`（26857）：`batterBrain:2, pitcherBrain:2, counterLead:2, pitchEngine:1`。このとき `duelFlags`（28334）が b・p・c をすべて真にする。

| 順 | 関数（行） | すること |
|---|---|---|
| 0 | `simGameGen`（28593） | `leadGame(seed)`（28589）で流れ rules・ai・pitch・bat を作る。`finalStart`（26873）。各段で `baseballRandom=g.rules`（28606） |
| 1 | `leadAtBat`（29493） | 打席の初めに `buildMatchup(...,true)`（29496）で `model`。`leadSetup`（29497） |
| 2 | `leadSetup`（28725） | `st` を作る。`zoneHot`→`heat`（28727）、`leadPitcher`（28688）、`leadMemory`・`leadBattery`（28728）、`duelPrepare`（28736）、`finalSetup`・`finalComparable`（28738）、`st.est`（28739） |
| 3 | 一球の輪（29503） | `const rates=leadRates(model,cnt.b,cnt.s), seed=...Math.floor(lg.ai()*0x7fffffff)`（29504） |
| 4 | （29507〜29508） | `duel.token=seed; duel.snapshot=duelSnapshot(st); ... duel.plan=duelPlan(...)`（打者の狙い。真値） |
| 5 | `finalSnapPolicy(st,'')`（27724）→ `leadDecision(st,policy,seed,rates)`（29529） | CPU の試合は `policy={}` |
| 5a | `leadOptions`（28803） | 候補ごとの `risk`・`land`・`cost`、`first`・`picks` |
| 5b | `finalRank`（27595） | `finalForecast`（26912）→`finalFacts`（27510）→`finalEligible`（27586）→`finalActive`（27575）→（終盤）`finalWinValues`（27030）→ `evaluate`（`finalFeatureValues` 27541）。`o.first`・`o.picks` を上書き（27628） |
| 5c | `duelNegotiate`（28511） | 投手の希望 `duelPitchRank`（28481）、首振り。p が偽なら `leadNegotiate`（28878） |
| 5d | `finalNegotiate`（27669） | 危険の範囲外を拒む・合意の再比較・理由 `finalEvidence`（27643）・`audit` |
| 5e | （28904〜28916） | `d` を作る：`initial`・`agreed`・`source`・`rejects`・`initialRisk` など |
| 6 | 敬遠・手動の球（29530〜29537） | `d={...d, initial:target, agreed:target, source:'M',...}` に置きかえる。`d.audit` は同じものが残る |
| 7 | `leadThrow(st,d,policy)`（29538 → 28918） | 実際の位置 `q={t,j,z,u,v,vel}` |
| 8 | `leadResponse(st,d,q,rates,policy)`（29546 → 28928） | 打者の反応と結果。shadow・physics-v1 のときは bp2 が包む（136563） |
| 9 | `leadCommit(st,q,d,ret,policy)`（29548 → 29088） | カウント、`duelCommit`、`finalPublicContact`・`finalFlightSignal`・`finalCommit`、`leadRatePitch`、`leadLearn` |
| 10 | `hrpPitch(ctx,pid,cid,q,hrc0,bid,{...},r,d)`（29548 → 125478） | 既存の記録の口（zplog・pqcatch・pdb が包む） |
| 11 | 逸球（29553〜29557） | `const x=lg.pitch();loose=...`。あれば `finalRecordLoose`（27018） |

生中継（`ctx.live`）では、`preview`（29510）が方針の鍵ごとに `leadDecision` を何回も呼ぶ。`finalSnapPolicy` が版 `rev` を上げる。最後に使った判断だけが投げられる。

### 1.2 投球の前の包む場所

- **一つの関数で st・o・r・d がそろう場所は無い。** `o` と `rank`（r）は `leadDecision` の局所変数（28898〜28899）。`d` はその中の 28906 で作る。
- 推す組み合わせ：
  - `leadDecision`（28897）を包む。元を呼んだ後に `d` を受けとる。ここで評価と写しを作る。
  - `finalRank`（27595）を包む。返り値 `r` を「進行中の leadDecision の枠」に置く。`r.source` が `o`、`r.st` が `st`。`return {wins,globalMin:f.min,evaluate,f,work,first,min:minimum,best,ref,request,top,ranked,capture,seed,plan,forced:o.override,source:o,st};`（27629）
  - 代わりに `finalNegotiate(st,o,n,r)`（27669）でもよい。st・o・n・r を一度に受ける。すでに CI4 の包みがある（135445、`CI4_AUD`）。
- 注意：
  - `r.f` は `finalNegotiate` が書きかえる（27675・27677・27697〜27700：`altId`・`keptId`・`agreeAlt` など）。交渉の前の値が要るなら、`finalRank` の包みで写す。
  - `o.risk`・`o.land`・`o.cost` は共有の入れ物 `st.g.work`（28815）。`r.work` は `st.g.finalWork`（26927）。次の `leadDecision`（生中継の preview もふくむ）で上書きされる。`leadDecision` の包みで、その場で `subarray(0,len).slice()` などで写す。
  - 1035 が無いとき（`counterLead=1`、`st.duel.g.flags.c` が偽）は `finalRank`・`finalNegotiate` を呼ばない（28899・28903）。そのとき r は無い。o は `st.pitcher.targets` と `st.g.work` から読む。
  - `pitchEngine=0` のとき `leadEnabled`（28321）が偽で、`simGameBody(...,null)`（28595）になる。判断の経路そのものが無い。
  - 元の関数が投げる例外（`AI1035 無効な投球指定`（27600）など）は、包みでのみこまず、そのまま外へ出す。
  - 敬遠・手動の球は `d` が写しに変わる（29532・29536）。判断と投球を結ぶ鍵は `d.audit`（同じ物）か `audit.id` にする。
- `ctx.onDecisionAudit`（27597・27624・27721）と `ctx.onLeadPitch`（26879・27759・28737・28821・29121）は使わない（前の監査 §1.3 と同じ。この版でも同じ行の働き）。

### 1.3 投球の後の包む場所

- `leadCommit(st,q,d,ret,policy)`（29088）を包む。元を呼ぶ前に `before=[st.cnt.b,st.cnt.s]` を写す。元を呼んだ後に読む。
  - 元の中で `q.k=k; q.course=...; q.call=d.initial; q.agreed=d.agreed; ...`（29100）。`ret.r` に結果の記号（29091〜29099）。
  - 詳しい記録の試合では `q.final1035`（27765）もできる。
  - `leadCommit` は `throw new Error('solo walk')`（29097）を投げうる。包みは記録せずにそのまま投げる。
- 逸球（WP・PB）は `leadCommit` の後で決まる（29557）。要るなら `finalRecordLoose(st,kind,q)`（27018）を読むだけで包む（推測：これで足りる）。
- `hrpPitch`（125478）は st を受けない。st が要るので、`leadCommit` を推す。

---

## 2. 候補の集合（ch.07）

- 作る場所：`leadPitcher`（28688）。投手ごとに試合で1回。
  - `const types=[...new Set(pitchSet(p))]`（28690）
  - `const targets=types.flatMap((t,j)=>LEAD_ZONES.map((_,z)=>({j,t,z})));`（28692）
- `o.targets` は `st.pitcher.targets` と同じ物（28804・28875 `targets:list`）。書きかえない。
- 形：`{j,t,z}`。j＝その投手の中の球種の番号。t＝球種の記号（`'st','sl','cv','fk','ch','sh','ct','sk'`）。z＝0〜12。番号 `id=j*13+z`。
- 数：球種の数×13。`pitchSet`（37721）は `['st', ...p.pts]`（PT_N にあるものだけ）、無ければ名前の種から 2〜4 の変化球。最大 8×13＝104。
- `LEAD_TI[t]`（28687）は全体の球種番号（0〜7）。j とは別。`leadObservations`（28743）の記憶は `idx[a.j]*13+z` を使う。
- 区画：`LEAD_ZONES`（28312）。0〜8 は 3×3（`leadZone`（28316）：`Math.floor(v*3)*3+Math.floor(u*3)`）。9＝高めのボール、10＝低め、11＝左、12＝右。
- 合法のふるい：
  - `leadOptions`（28864）：`policy.sign` があればその区画だけ、`policy.pitchout` ならボール域だけを順位に入れる。`cost` は全部に計算する。
  - `finalEligible`（27586〜27594）：サイン、ウエスト、0-2 の真ん中（`f.c02`。`approveCenter` が真で q が安全な候補より良いときだけ許す）、高めのフォーク（`approveFork` で同じ）、同じ球の3回目の繰り返し。
  - `finalRank`（27609）：`Q>minimum+AI1035.budget`（0.04点）を外す。`o.override` のときは外さない。
  - 合法が無ければ `throw Error('AI1035 無効な投球指定。…')`（27600）。
  - 交渉：合意が合法でなければ第1候補に戻す（27673）。
  - 敬遠（`intentionalWalk` 29725）：判断はしたうえで `d` を `{t:'st',j:0,z:11か12}` に置きかえる（29531〜29533）。
  - 監督の手動の球 `policy.manualBall`（生中継だけ）：同じく置きかえる（29534〜29537）。
  - サイン・ウエスト・手動は `leadPolicy`（29177）から来る。生中継だけ。CPU の試合は `policy={}`。CPU の監督の方針は `N.ai1035Plan` → `st.g.final.plan[球団]`（27525）→ `finalRank` の `manager`（27604）。
- 未確認：けが・封印などで「使えない球種」を外すふるい。`pitchSet` の外では見つけていない。

---

## 3. 実行の分布（ch.08）

### 3.1 実際の位置の決め方
- `leadThrow`（28918〜28926）：
  - `const flight=finalFlight(st,a.j,policy)`、`scatter=()=>(R()+R()+R()-1.5)*2*sd`（標準偏差は sd）。
  - `u=uv[0]+scatter()+flight.x, v=uv[1]+scatter()+flight.y`。
  - `if(flight.miss&&R()<flight.miss)` なら4つのボール域のどれかへ（`LEAD_ZONES[9+Math.floor(R()*4)]`）。
  - 球速：`num(p.vel,140)+m[0]+(R()+R()-1)*4-fatigue*5+ps.stuff[a.j]*2`。
  - R は duel があれば `duelRandom(st.duel.token^0x6f348c)`、無ければ `st.g.pitch`。
- `finalFlight`（26893〜26899）：
  - `fatigue=clamp((st.F.pc-70-(p.sta-50)*.5)/140,0,.5)`
  - `sd=clamp(.145+(quick)-(visit)-(p.ctl-50)*.0015+.12*fatigue-.040*ps.form[j]+(j?.012:0)+(cold)+(flags.p? .012*(ps.duel.load[j]-.4)-.006*ps.duel.rhythm-.004*st.duel.releaseDrill:0),.045,.32)`
  - `miss=1035が有効? clamp(.201+1.6*(st.model.walk-.08)+.08*fatigue,.10,.40):0`
  - `x=direction*(m[1]*.042+ps.drift[j]*.08), y=m[2]*.043+fatigue*.035`

### 3.2 真値と観測
| 区分 | 入力 | どこ |
|---|---|---|
| 真値（隠す） | `ps.form[j]`・`ps.stuff[j]`・`ps.drift[j]`・`ps.mind`・`ps.rng` | `leadPitcher`（28693〜28695）。`leadLearn` が `ps.rng()` で毎球動かす（28982〜28983） |
| 真値（投手の中） | `ps.duel.load[j]`・`ps.duel.rhythm`・`ps.duel.confidence`・`ps.duel.miss` | `duelPrepare`（28378）・`duelCommit`（28561〜28565）。推測：観測した球の履歴から決まる式なので、捕手が作りなおせる |
| 真値（合成） | `st.model.walk`（`miss`）、`st.model` 全体 | `buildMatchup`（29304、返り値 29409） |
| 能力（推測：公開） | `p.ctl`・`p.sta`・`p.vel`、`st.F.pc` | 選手の能力・投球数 |
| 観測・推定（捕手） | `pair.sensed[j]`・`pair.condition[j]`・`pair.samples[j]`・`pair.misses` | `leadBattery`（28722）。`leadLearn` が更新（28984〜28988） |
| 観測（履歴） | `st.finalHistory`（`h.byType`・`h.byZone`・`h.last.dx/dy`）、`st.est`、`st.read` | `finalSetup`（26884）・`finalMark`（26979）・`leadObservations`（28742） |

- 頼まれた文の「leadPitcher の sensed/condition/samples」は、実際は `leadBattery` の `pair`（28722）にある。`leadPitcher` にあるのは真値の form・stuff・drift。
- **1035 の予測は真値の flight を使う**：`finalForecast` の 26935 `const flight=finalFlight(st,j,policy),sc=finalScatter(flight);`。実投球と同じ式・同じ入力。違うのは乱数の実現値だけ。

### 3.3 区画ごとの着弾の確率（今あるもの）
- `finalScatter(f)`（26902〜26910）：狙った区画ごとに、着いた区画と確率の並び `[z',p,...]` を返す。5点の求積（`points=[-1.94,-1.0,0,1.0,1.94]`、重み合計1）。乱数は使わない（26900 の注記）。
- 実際の分布：`D(z'|a)=(1-miss)*sc[a.z](z') + miss*0.25*[z'>=9]`（26947〜26952）。配列としては残らず、`target` に混ぜた形だけ残る。
- `target[k+9]=Σ D(z'|a)×actual[(j,z')+9]`。仕様 08 章の `E[cost|a]=ΣD×E[cost|z']` と同じ形。ただし D は真値から作る。
- shadow での使い方（推測）：観測から sd・x・y を作り（例：`pair.misses`・`pair.sensed`・`h.last.dx/dy`）、`finalScatter({sd,x,y})` を呼べば観測版の D が作れる。`finalScatter` は値が鍵（丸めた sd・x・y）だけで決まるので、呼んでも結果は変わらない（§7）。

### 3.4 `o.risk` の意味
- `leadOptions` の 28836〜28840：
  - `zoneRisk=out?walk:pPlay*(.085+(center?.093:0))*(1+(st.bit&4?.20:0))`
  - `landed=Math.max(.002,riskBase+zoneRisk+.022*predicted+.028*(obs-.33)-.009*feeling)`、`riskBase=.007+model.hr*.40`
  - `aimed=(1-block)*landed+block*(riskBase+.6*(pPlay*.11)+.40*walk+.005)`
  - `land[id]=landed; risk[id]=aimed`
- 意味：一球の「失点の見積もり」。`LEAD_REJECT.risk='合意候補の予測失点'`（28764）。`d.lr=o.reference-o.risk[n.first]`（28908）を `leadV2` の `lr` に足す（29110）。
- 単位：点として扱われている。ただし RE24 で校正した値ではない（推測：1球あたりの手作りの見積もり）。
- `o.cost`：順位の得点（小さいほど良い）。個性の雑音 `temperature*LEAD_GUMBEL[(R()*4096)|0]`（28861、R＝`sRand(seed)`）を含む。`finalRank` の `base[i]` に入る（27611）。
- 1035 の本当の失点の見積もりは `st.g.finalWork.target[i*10+9]`（q）。単位は点（その打席の終わりまでの得点＋RE）。`audit.qRequest`・`qAgreed`・`loss` もこれ。

---

## 4. 打者の反応（ch.09）

### 4.1 `leadRates`（28625〜28634）
- 返り値：`{ball, strike, foul, hbp}`。今のカウントでの一球の結果の確率。`strike` は見逃しと空振りの合計。インプレー＝1−合計。
- 区画別・球種別ではない。カウント別だけ。
- 入力：`model.walk`・`model.k`・`model.hbp` とカウント。`LEAD_TABLE`（28624、`leadCountTable` 28615、基準 `LEAD_BASE` 28614）。2ストライクではファウルに `again=.39` を足す。
- 決定的で副作用なし。乱数・キャッシュは無い。何度呼んでも安全。
- ただし入力の `model` は真値の合成（§8）。

### 4.2 区画・球種ごとの反応（今あるもの）
- `finalForecast`（26924〜26945）の `actual[(13*j+z)*10 + 0..9]`。順は `finalMetric=['ball','called','whiff','foul','hbp','hr','hit','out','loose','q']`（26911）。
  - スイング：`sw=clamp((outside?chase:zoneSwing)+(s-1)*.015,.03,.98)`（26931）。`zoneSwing`・`chase` は `leadOptions`（28805）が `rates` から作る。
  - 空振り：`whiff` を `rates` から逆算し、観測 `obs=e[2]*(.33-e[1])` で補正（26939）。
  - ファウル：`fq=rates.foul/(1-ball-strike-hbp)`（26926）。
  - 本塁打・安打：`st.model.hr`・`babip`、風 `environment.flyCarry`、観測で補正（26940）。
  - 逸球：捕手の `blk`・`rcv`（26929）。
  - 球種の違いは観測 `st.est` を通してだけ入る（`insideRow`・`outsideRow` は全球種で同じ）。
- 枝の和は1になるように作られている（take＋swing＋hp）。逸球 `loose` は別枠で足す。
- 本当の結果を決めるのは `leadResponse`（28928）。こちらは真値 `st.heat`・`ps.stuff`・`x.plan`（打者の狙い）・`reaction` を使う。

---

## 5. 目的関数（ch.10）

- RE の表：`RE_T`（26419。3アウト×8塁の24状態）、`reOf`（26420）。区間の外。試合の成績（WPA・RE24）と共有。
- `re24-2` は表の名前ではなく、1035 の調整の名前（`AI1035.tuning`、26856）。`ctx.ai1035Tuning==='re24-1'` なら旧の調整（26880）。旧は先読みをしない（26954 `if(st.g.final.legacy)return rows;`）。
- 勝利確率：表は無い。式 `weHome`（26428、`weCore` 26423、正規分布の近似 `PhiN`）。終盤の接戦だけ `finalWinValues`（27030）で使う（27605 `st.close?...:null`）。
- `finalRank`（27595〜27630）の得点の中身：
  1. q＝`work.target[i*10+9]`。最小 `minimum` から 0.04 点以内だけ残す（27609）。
  2. `base[i]=o.cost[i]+(wins?.02*(probs[i]-minWP)*winScale+(routeQ?.05*pathDelta:0):.33*pathDelta)`（27611）。`pathDelta=routeQ[i]-routeQ[best]`。
  3. `contribution=Σ 目的の重み×FINAL_VALUE[goal](特徴)`（27618）。目的は `finalActive`（27575）が辞書 `FINAL_RULES` の条件から選ぶ。
  4. 監督の方針 `-.032*planV`（27619〜27620）。
  5. `score=base-contribution-.032*planV`。上位4つ。打ち切り（27624）。
- 終盤の勝利確率は「RE の上限の中での順位づけ」に使う（`tier:'WP（RE24上限内）'`、27717）。まず q（点）で 0.04 点以内に絞る。その中で WP の差を `winScale` で正規化し、係数 .02 で base に足す。q と WP を同じ単位として直接は足さない。
- shadow で新しい RE/WE を作るなら、`RE_T`・`weHome` を読むだけにする。書きかえると成績と 1035 の両方が変わる。

---

## 6. 今ある先読み（ch.11）

- `finalForecast` の `continuation(nb,ns)`（26956〜26970）：
  - 仮のカウントで `leadRates(m,nb,ns)` を作り、今の `rates` との比 `wp・sp・fp・hp・contactRatio` を出す。
  - 今の球の `target` の確率をその比で直し、全候補から一番よい候補 `id` と値 `value` を選ぶ。`delta=value-next(nb*3+ns)`。
  - 0-2 の真ん中と高めのフォークだけ外す（26963）。ほかのふるいは無い。
  - 入力は今の球と同じ（同じ観測・同じ疲れ・同じ真値の flight）。乱数・観測・体力に触れない（26955 の注記）。
- 枝：`ballBranch`・`strikeBranch`・`foulBranch`（26971）。2ストライク前はファウル＝ストライクの枝。`rows.continuations` に置く。
- `routeQ[i]=q_i+P(ボール)×ball.delta+P(ストライク)×strike.delta+P(ファウル)×foul.delta`（26975）。深さ2の近似（次の一球は貪欲に1つ選ぶ）。
- `plan.routes`（27712）：`[path.b, path.s, LEAD_TI[a.t]*13+a.z, finalRound(path.value)]` を3つ。`plan.value=routeQ[選んだ候補]`、`plan.end`＝`finalNextId`（27631）。
- `leadOptions` にも一手先の手作りの項がある（`nextValue`、28852〜28853。Lv5 以上）。

---

## 7. 乱数とキャッシュ（ch.46）

### 7.1 流れ
| 流れ | 作る場所 | 判断の経路での使い方 |
|---|---|---|
| `RND`（26371）＝`baseballRandom||baseRandom` | `baseRandom=Math.random`（26369） | 試合の段の中は `g.rules`（28606）。判断の関数は呼ばない |
| `ri`・`pick`・`chance`・`gauss`（26375〜26379） | RND を使う | 判断の経路では使わない |
| `g.rules/ai/pitch/bat` | `leadGame`（28589） | `lg.ai()`＝一球の種（29504）。`st.g.pitch`＝duel が無いときの投球（28919）と逸球（29557）。`st.g.bat`＝duel が無いときの反応（28929） |
| `sRand(seed)` | `leadOptions`（28804） | 候補ごとの雑音（局所。種から毎回作る） |
| `sRand(seed^0x3bd04d)` | `leadDecision`（28902）→`leadNegotiate` | p が偽のときの交渉 |
| `duelRandom(seed^…)`（28330） | `duelPlan`（0x10f229）・`duelPitchRank`（0x28e54b）・`duelNegotiate`（0x3bd04d）・`leadThrow`（token^0x6f348c）・`leadResponse`（token^0x1b28a9）・`duelPerceive`（0x3277ab）・`duelReact`（0x4592ba）・`finalFlightSignal`（0x41bb2fc） | 局所。`token===seed`（29507） |
| `ps.rng` | `leadPitcher`（28690：`sRand(g.seed^hashStr(p.id))`） | `leadLearn` で毎球2回（28982〜28983） |
| `sRand(hashStr('pair'+key))` | `leadBattery`（28718） | 組の初めだけ |
| `sRand(hashStr('film|…'))` | `leadSetup`（28730） | 打席ごとに作りなおす |
| `sRand(hashStr(id)+77)` | `zs1Calc`（138807） | 打者の得意・苦手 |

- `finalRank`・`finalForecast`・`finalFacts`・`finalNegotiate`・`finalEvidence` は乱数を使わない（引数の `seed` は `audit.seed` に写すだけ）。
- shadow は `RND`・`Math.random`・`lg.*`・`ps.rng` を呼ばない。`seed`・`st.duel.token` から流れを作らない（未来の乱数になる）。

### 7.2 関数ごとの安全さ
| 関数（行） | 乱数 | 状態の変更 | 再び呼ぶ |
|---|---|---|---|
| `leadRates`（28625） | なし | なし | 安全 |
| `reOf`・`weHome`・`weCore`（26420・26428・26423） | なし | なし | 安全 |
| `finalWinValues`・`finalWp`（27030・27040） | なし | なし | 安全 |
| `finalFlight`（26893） | なし | なし（新しい物を返す） | 安全（ただし真値を読む） |
| `finalScatter`（26902） | なし | `finalScatterCache`（384件で全部消す）。値は鍵だけで決まる | 安全（中身と消す時期だけ変わる） |
| `leadZone`・`LEAD_ZONES`・`leadObservations`（28316・28312・28742） | なし | なし | 安全 |
| `finalFacts`・`finalFeatureValues`（27510・27541） | なし | なし | 読む入れ物 `st.g.finalWork` がその球の間だけ正しい |
| `finalForecast`（26912） | なし | `st.g.finalWork` の actual・target・wide・continuations・routeQ を上書き | 呼ばない |
| `finalRank`（27595） | なし | `work.legal`・`cost`・`features`・`wp`・`base`、`o.first`・`o.picks` | 呼ばない |
| `r.evaluate`（27616） | なし | `work.cost`・`features` に書く | 呼ばない |
| `finalNegotiate`（27669） | なし | `n`・`r.f` を書きかえる。`onDecisionAudit` | 呼ばない |
| `leadOptions`（28803） | 局所 | `st.g.work` を上書き | 呼ばない |
| `duelNegotiate`・`duelPitchRank`（28511・28481） | 局所 | `x.g.pitchScores` を上書き | 呼ばない |
| `leadDecision`（28897） | 局所 | `st.g.final.calls.catcher++`・`pitcher++`（28900〜28901）→ `res.ai1035.calls`（27771） | 呼ばない |
| `leadThrow`（28918） | duel なしで `st.g.pitch` | — | 呼ばない |
| `leadResponse`（28928） | duel なしで `st.g.bat`。`x.seen`・`x.reaction`・`calls` を書く | — | 呼ばない |
| `leadCommit`・`finalCommit`・`duelCommit`・`leadLearn`・`finalSetup` | あり／— | 学習・記録 | 呼ばない |

### 7.3 キャッシュ・共有の入れ物
- `finalScatterCache`（26901）：鍵＝丸めた sd・x・y、値はその鍵だけから作る。384件で全部消す（26909）。
- `ZS1_MAP`（138804、S1 の `zoneHotS1`）：鍵＝id・pow・con・左右。値は鍵だけ。3000件で全部消す（`ZS1.mode='clear'`）。数 `ZS1.calls/hit/miss/purge/peak`（138803）。`st.heat` はキャッシュの配列そのもの。書きかえると壊れる。
- 共有の入れ物：`st.g.work`（28815）、`st.g.finalWork`（26927）、`x.g.pitchScores`（28359）。
- 試合の中の Map（遅れて作る）：`g.pitchers`・`g.pairs`・`g.notes`・`g.hitters`・`g.groups`（28591）、`g.final.history`（26877・26885）、`g.duel.profiles`・`readers`・`pub`（28358）。shadow は `leadPitcher`・`leadBattery`・`leadMemory`・`leadProfile`・`finalSetup` を呼ばない。

---

## 8. 情報境界（ch.05）

### 8.1 shadow が読まない（真値・未来）
| もの | 場所 | 理由 |
|---|---|---|
| `st.pitcher.form/stuff/drift/mind/rng` | `leadPitcher`（28693〜28695） | 投手の当日の真の状態 |
| `st.pitcher.signature` | 28694 | 真の決め球。1035 は c が真のとき `st.duel.publicSignature` を使う（28827） |
| `st.pitcher.duel.load/rhythm/confidence/miss` | 28378・28561〜28565 | 投手の中の状態（推測：履歴から作りなおせる） |
| `st.heat` | `leadSetup`（28727） | 打者の真の得意・苦手。`leadResponse` だけが読む |
| `st.model` と引数 `rates` | `buildMatchup`（29304〜29410） | 真の対戦の合成。試合の調子 `gform`（`p4Adj`、29196・29324）、球審 `UMP_CUR`（29336）、チームの気分（29345）などを含む |
| `seed`（`leadDecision` の引数）・`st.duel.token` | 29504・29507 | 投球・反応の乱数の元 |
| `st.g.seed`・`st.g.rules/ai/pitch/bat`・`ctx.pitchSeed` | 28589〜28596 | 乱数 |
| `st.duel.plan`（投球の前にある）・`seen`・`reaction`・`batter`・`local` | 29508・28931 | 打者の真の狙い・知覚 |
| `st.duel.b`（打者の型） | 28385 | 推測：打者の真の型 |
| `UMP_CUR`・球審の `k/bb` | 29336 | 推測：観測は `st.g.final.ump`（27518） |

- 1035 の判断はこれらのうち `st.model`（`finalForecast` 26913・26917、`finalWinValues` 27034、`leadOptions` 28807・28823）と、`finalFlight` 経由の `ps.form`・`ps.drift`・`ps.duel.load`・`ps.duel.rhythm` を読んでいる。shadow がこれを流用するなら「真値入り」と書いて分ける。
- 交渉（`leadNegotiate` 28880・28887、`duelPitchRank` 28493・28495）は投手の真の form・stuff を読む。これは投手の側の判断なので境界の内側（仕様 05 章：投手自身の感覚は投手側）。交渉の結果（首振り・投手の希望）は捕手に見える。

### 8.2 shadow が読んでよい（公開・観測・捕手自身）
- 公開：`st.cnt`・`outs`・`bit`・`bases`・`inn`・`bottom`・`diff`・`close`・`side`・`faced`・`pa`・`st.F.pc`・`st.pitcher.types/idx/targets`・`LEAD_ZONES`・`st.g.final.flags`・`environment.flyCarry`（風の設定）。
- 観測：`st.pair.sensed/condition/samples/misses/n/agreed`、`st.est`、`st.read`、`st.mem.personal/team/comparable`、`st.finalHistory`、`st.duel.obs`・`publicSignature`・`snapshot`、`st.g.final.ump`・`publicP`、`st.film`（偵察の見込み）。
- 捕手自身：`st.prof`（skill・scout・calm・bold・frame・field・level・型）。組の関係 `pair.knowledge/agreement/trust/receiving/philosophy/experience`（推測：捕手の側の状態として使ってよい）。
- 判断の結果：`d`・`d.audit`・`r.top`・`r.first`。
- 能力（`p.ctl`・`p.sta`・`b.pow`・`b.con` など）：推測で公開（選手の画面に出る）。合成の `st.model` とは分ける。

---

## 9. モード切りかえの型（physics の bpMode）

- 一覧：`BP_MODES`（136145）と `BP2_MODES`（136396）＝`Object.freeze(['legacy','shadow','physics-v1'])`。乱数の流れの名前 `BP_STREAMS`（136146）。`bpRng`（136167）は知らない流れで throw。
- 保存：`N.bpMode`（legacy のときは項目を置かない）、`N.bpModeVer`、`N.bpExtras`（136608）。
- 読む：`bp2ModeOf(N)`（136592）→ `{mode, ok, unknown, err}`。項目が無ければ legacy。
- 書く：`bp2SetMode(N,mode,extras)`（136601）。知らないモードは書く前に `{ok:false}`（136603）。変わったときだけ記録を消す（136610）。最後に `bp2Sync`。
- 包みの付けはずし：`bp2Sync(N)`（136600）。shadow・physics-v1・知らないモードのときだけ `leadResponse` を包む（`bp2Install` 136560）。legacy では元の関数のまま（136394 の注記）。
- 知らないモードで止める：
  - 包みの中で最初の1球の前に throw（136564〜136565、`bp2UnknownMsg` 136591）。
  - 1日を始める前の検査 `daytxCheck`（138895）で、日付・練習・乱数を変えずに止める（S3、138875〜138880）。
  - physics-v1 と知らないモードは失敗の日をもどす（`bp4TxOn` 137617）。
- 読みこみ時の反映：`openNPB` の包み（138857〜）が `BP2.sync` を呼ぶ。
- 試合ごとの固定：はっきり「試合の初めに写す」処理は見つけていない。包みは毎球 `N.bpMode` を読む（136567）。変えられるのはメニュー（138729〜138731）とヘッドレスの命令だけ。未確認：試合の途中（生中継・ヘッドレスの試合中の判断）で `setPhysicsMode` を呼べるか。
- 外への口：`BP2`（136657）＝`modeOf・setMode・sync・installed・summary` など。
- ヘッドレス（`headless152t/headless-api.js`）：
  - `WRITE_CMDS` に `setPhysicsMode`（14 行）。
  - `_bp2()`（314）、`_bpSync()`（315）、`setPhysicsMode(A)`（316：失敗は `HeadlessError('BAD_ARGS'|'NOT_SUPPORTED')`）、`getPhysicsStatus()`（317：mode・modeOk・modeError・inSave・saveVer・modes など）。
  - 新しいペナントで `_bpSync()`（126）、読みこみで `_bpSync()` して警告（154）。`run` の case（444）。
  - HTML の中にヘッドレスの命令の本体は無い。AI DIRECT の `physics --set`（137583 の文）の場所は未確認。
- CI4 の shadow に写す形（推測）：`N.ci4Mode`（legacy は置かない）＋版、凍結の一覧、`ci4ModeOf`・`ci4SetMode`・`ci4Sync`（shadow のときだけ包む）、知らないモードは 1日の前と最初の1球の前で止める、ヘッドレスに `setCi4Mode`（WRITE_CMDS）と `getCi4Status`（読むだけ）。

---

## 10. 危険と未確認

- 危険：
  1. 1035 の予測は真値を読む（§3.2・§8.1）。shadow が `finalWork.target`・`actual`・`routeQ` をそのまま「捕手の評価」とすると情報境界に反する。比較の基準として使い、観測版とは別の名前にする。
  2. 共有の入れ物は次の判断で上書きされる。写さずに後で読むと、別の球の値になる。
  3. 生中継では `leadDecision` が一球に何回も走る。最後の判断と投球を `d.audit`（または `audit.id`）で結ぶ。
  4. 包みの中の例外は外に出さない。元の例外はそのまま出す。
  5. 包みの順：`finalNegotiate`・`finalEvidence` はすでに CI4 が包む（135445・135458）。`leadResponse` は bp2 が包む（モードで付けはずし）。shadow は `leadResponse` を包まない。
  6. `leadDecision` を包んで元を2回呼ぶと `calls` の数が変わる（記録に入る）。
  7. `st.heat` は `ZS1_MAP` の配列そのもの。読むだけでも境界に反し、書けばキャッシュが壊れる。
  8. ブラウザでは `Math.random` が `baseRandom`（26369）。試合の外の `RND` はこれ。shadow は呼ばない。
- 未確認：
  1. 能力（ctl・pow・con など）が仕様の「公開」に当たるか（推測で公開）。
  2. `buildMatchup` の中の隠れた要素の全部（`p4Adj` の `gform` の中身、球審、気分）。
  3. 使えない球種のふるい（けが・封印）。
  4. 試合の途中で物理のモードを変えられる道。
  5. ヘッドレスで `Math.random` が決まった流れに置きかわるか（この HTML の中では置きかえを見つけていない）。
  6. `ctx.P` に副作用が無いこと（`finalFacts` 27516 が呼ぶ）。
  7. `finalScatter` の求積と `leadThrow` の実際のばらつきの一致の精度（式の形は同じ。数で確かめていない）。
  8. CPU の試合で `policy` が空以外になる道（コードでは生中継だけ）。
