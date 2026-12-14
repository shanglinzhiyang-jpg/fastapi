import json,sys,re
D=sys.argv[1]
def rep(s,a,b):
    assert s.count(a)==1,(a[:60],s.count(a)); return s.replace(a,b)
# README
p=D+'/README.md'; s=open(p,encoding='utf-8').read()
s=rep(s,"`searchVersion`（探索の版。`2`＝新しいキャンペーンの既定〈納品130b〉・`1`＝納品130a と同じ探索。",
 "`searchVersion`（探索の版。`2`＝新しいキャンペーンの既定〈納品130b〉・`1`＝納品130a と同じ探索・`3`＝納品131 の第3世代・`4`＝納品132 の探索方式自動選択〈ASC〉。")
V4="""### 選び方の版 4（`searchVersion: 4`・納品132・探索方式自動選択 ASC）
版 3（既定の部品：見本の重み・先読み・選手の状態）に、`injWait`（版 3 の 5）を既定で入れ、試合ごとの状態から探索のしかた（モード）を選ぶ層を足したものです。ASC の 5 つの部品（下の 2〜6：`modes`・`defer`・`dep`・`laGate`・`stage`）は、納品132 の調整用の比べで採用の決め方に届かなかった（どの部品も、切ったほうが HARD+HIGH を満たした組が多かった）ので、既定では使いません。既定の版 4 の判断は版 3＋`injWait` と同じで、危険度・モードの名前・説明の記録が足されます。試合のエンジン・試合の結果・個人成績・選手の能力・乱数・セーブの形式には触りません（触るのは、どの試行を採るか・いつ止めるか・先読みをするかだけ）。新しいキャンペーンの既定は版 2 のままです（版 4 を既定にするかは納品132 の報告の判定による）。版 1〜3 の処理は変えていません（同じ条件・同じ種で同じ結果）。再開したキャンペーンは始めたときの版と `searchOptions` のままです。

部品（`"searchOptions": { "asc": { "laGate": true } }` のように一つずつ入れ切りできる。書かないものは既定：2〜6 の `asc` の部品は `false`〈採らなかった〉、7 の `injWait` は `true`。`asc` は版 4 だけで、ほかの版で書くと `BAD_ARGS`。`asc` を全部 `false`・`"injWait": false` にすると版 3 と同じ結果）：
1. 危険度（試合の始めに条件ごと）：`SAFE`（見こみ 0.9 以上か満たした）・`WATCH`（0.6 以上か、まだ見こみが無い）・`RISK`・`CRITICAL`・`IMPOSSIBLE`（破った）。見こみが低いだけでは `CRITICAL` にしません（数の余裕〈残りの試合で取れる最大 − 必要な量〉が 1 以下か、予算が足りない〈残りの試合 1 つあたり 2 回より少ない〉ときだけ。見本の試合が少ない〈違う試合が 3 より少ない、または 10 より少なく残りの試合がその 3 倍より多い〉ときは「確かさが低い」として `CRITICAL` にしない）。けが（休む見こみ）や日程で、期間の残りに出られる試合が 0 と見こむ条件は「状態で止まっている」（`stateBlocked`）として、数学的に不可能（`IMPOSSIBLE`）と分けます。見本から見た確率が低いだけのときは `stateBlocked` にしません（低い確率・予算が足りない・数学的に不可能・状態で止まっている、を分けて持ちます）。率の条件は通算の分子と分母で判定します（版 2 と同じ）。
2. モード（`modes`）：試合の始めに `STANDARD`（版 3 と同じ探し方）・`ECONOMY`（HARD・HIGH が全部 `SAFE` か不可能で、NORMAL・SOFT だけが残る：割り当ての回数に届き、HARD・HIGH の「もう1回試す値打ち」が線より小さければ確定する）・`ENDGAME`（残りの試合が max(3, 期間の 1 割) 以下：先の試合に残す必要が小さいので、確定の規則は版 3 のまま）を選びます。試合の途中で `INTENSIVE`（HARD・HIGH の条件のために上限まで続ける規則が動いた）・`LOOKAHEAD`（先読みをした）・`STATE_GUARD`（`injWait` でけがの試行の確定を保留した）に変わります。1 試合で変わるのは 3 回まで（こえた分は数だけ。行ったり来たりしない）。`modes: false` のときは、モードの名前は記録しますが、`ENDGAME`・`ECONOMY` を選ばず、`ECONOMY` の確定もしません。
3. 続ける規則の見なおし（`defer`）：版 2 の 6・8（HARD・HIGH の率・連続・見こみ 0.5 未満の条件は、EI が小さくても上限まで探す）を、条件ごとに見なおします。次のときはその条件のためには続けません：試合の前からもう満たせない（`impossible`）・この候補でも見こみ 0.9 以上（`safe`）・見本の試合が少なく見こみが確かでない数の条件（`lowConf`）・この試合がどうしても要るのでない（期間の残りがある・連続でない・率で残り 2 試合以上・数の余裕が 2 以上）うえに、この試合ではほしい出来事が前の試合の割合の半分より出にくい（`rare`。先の試合に回す）。どうしても要る試合（期間の最後・連続・余裕 1 以下）は見なおしません（見こみだけで必要な条件をあきらめない）。外した理由は台帳の `asc.dfr` に残します。
4. 依存（`dep`）：同じ期間・自分のチームの条件で、ある出来事が起きると必ず起きる・必ず守られる関係（完封負け ⇒ 負け・その試合の得点・本塁打・打点なし、完封勝ち ⇒ 勝ち・失点なし、逆転・サヨナラ・大差の勝ち ⇒ 勝ち、セーブ ⇒ チームの勝ち など。型と期間だけから決め、相関は使わない）があるとき、先の試合で選べる回数を条件の数で分けるときに、ふくまれる側の条件を数えません（独立とみて選ぶ力を少なく見すぎるのを直す）。期間や選手の違う条件はまとめません。
5. 先読みの門（`laGate`）：版 3 の先読みの理由（連続・けが・日程・起用）のうち、達成が変わりうるものだけで先読みします。その条件がもう満たせない・候補のどれでも見こみが 0.9 以上か 0（`settled`）・けがの選手が候補で同じか、条件の選手でない（`injury:noDiff`）ときはしません。同じ理由の先読みが 3 回続けて決定を変えなかったら、そのキャンペーンではその理由の先読みをやめます（`noValue`。決定を変えたら数えなおす）。予算・メモリが足りないときもしません。やめた理由はキャンペーンと試合ごとに数えます。
6. 先読みの段（`stage`）：先読みの数（M）が 4 以上のとき、まず候補ごとに半分（ceil(M/2)）を作り、一番よい候補がもとの一番よい候補なら、そこで止めます（残りの半分は作らない）。変わりそうなときだけ残りを作って全部で比べます。作った試合はすべて予算と `tries` に入ります。深さ 2・3 は版 3 と同じく既定では使いません。
7. `injWait`（版 3 の 5）：版 4 では既定で使います（`"injWait": false` で切れる）。保留した回数・保留した候補の数・保留した条件の選手がけがをしていない試行に決まった回数（`improved`）・保留のあとに使った試行（`extra`）・保留した候補のほうがよかったのに別の候補で決まった回数（`worse`）を数えます。

説明の記録（メモリを使わない）：台帳の試合ごとに `asc`（`m`：確定したときのモード・`m0`：始めのモード・`p`：変わる前のモード・`why`：モードの理由・`sw`：試合の中の変化〈試行の番号/前/後/理由〉・`la`：先読み〈`run:理由/作った試合/変えたか/段`〉かやめた理由〈`skip:…`〉・`b`：残りの試行の予算・`cw`：確定の理由〈`how:理由`。`ei`・`cap`・`defer`・`econ` など〉・`dfr`：3 で外した条件と理由・`risk`：条件ごとの危険度〈`id:記号見こみ`。記号 S・W・R・C・I、`~`＝確かさが低い、`!`＝状態で止まっている〉・`iw`：injWait）を残します。`campaign-report` の試合の行には `mode`・`modeBefore`・`reason`・`lookahead`・`budgetLeft`・`commitReason`・`risk` が、レポートには `asc`（`summary` と、表 `table`：試合番号・探索モード・変更前・理由・先読み・残り試行予算・候補確定理由・試行）が入ります。モードの変化の履歴は最新の 400 件まで（`modeChangesTotal` に全部の数）。説明に出すのは判断に使った値だけです（後から理由を作らない）。

"""
s=rep(s,"どの組み合わせにも入る土台：連続記録の「ほしい」", V4+"どの組み合わせにも入る土台：連続記録の「ほしい」")
s=rep(s,"台帳の試合には `la`（その試合で先読みをしたか）が入ります。",
 "台帳の試合には `la`（その試合で先読みをしたか）が入ります。版 4 のときは、あわせて `asc`（`mode`：いまのモード・`modeReason`・`switches`：モードの変化の数・`modeEngineGames`：モードごとのエンジンの試合の数〈`COMMIT`＝確定のときの作りなおし〉・`lookahead`〈`runs`・`changed`・`skipped`：やめた理由ごとの数・`noChangeStreak`〉・`injWait`〈`holds`・`cands`・`improved`・`extra`・`worse`〉・`risk`：条件ごとの危険度〈`level`・`phi`・`effGames`：見本の違う試合の数・`lowConfidence`・`slack`・`budgetShort`・`stateBlocked`〉・`recentModeChanges`・`modeChangesTotal`）が入ります。")
open(p,'w',encoding='utf-8').write(s)
# AI_DIRECT_COMMAND
p=D+'/AI_DIRECT_COMMAND.md'; s=open(p,encoding='utf-8').read()
a="くわしくは README の「選び方の版 3」。"
s=rep(s,a,a+"\n\n探索の版 4（納品132）：`spec.json` に `\"searchVersion\": 4` を書くと、版 3 に、試合ごとの状態から探し方（モード：`STANDARD`・`ECONOMY`・`INTENSIVE`・`LOOKAHEAD`・`STATE_GUARD`・`ENDGAME`）を選ぶ層（探索方式自動選択 ASC）を足した探索になります。条件ごとの危険度（`SAFE`・`WATCH`・`RISK`・`CRITICAL`・`IMPOSSIBLE`）、続ける規則の見なおし、条件どうしの依存、先読みの門と段、`injWait`（版 4 では既定で使う）からなります。`asc` の部品（`laGate`・`defer`・`dep`・`modes`・`stage`）は、納品132 の調整用の比べで採らなかったので既定では使いません。`\"searchOptions\": { \"asc\": { \"laGate\": true } }` のように一つずつ入れられます（`asc` は版 4 だけ。ほかの版で書くと `BAD_ARGS`）。新しいキャンペーンの既定は版 2 のままです。`campaign-status` の `asc`（いまのモード・モードごとのエンジンの試合の数・先読みをした／やめた理由の数・injWait の数・条件ごとの危険度）、`campaign-report` の試合ごとの `mode`・`modeBefore`・`reason`・`lookahead`・`budgetLeft`・`commitReason`・`risk` と `asc.table` の意味は README の「選び方の版 4」。")
open(p,'w',encoding='utf-8').write(s)
# schema
p=D+'/schemas/campaign-1.0.schema.json'; J=json.load(open(p,encoding='utf-8'))
sv=J['properties']['searchVersion']; sv['enum']=[1,2,3,4]
sv['description']=sv['description'].replace("1＝納品130a と同じ探索。","4＝版 3 に、試合ごとの状態から探し方（モード）を選ぶ層（探索方式自動選択 ASC：危険度・続ける規則の見なおし・依存・先読みの門と段）を足し、injWait を既定で使うもの（納品132。ASC の部品は調整用の比べで採らなかったので既定では切ってあり、searchOptions.asc で一つずつ入れられる）。1＝納品130a と同じ探索。")
so=J['properties']['searchOptions']; so['description']=so['description'].replace("版 3 だけ（ほかの版で書くと BAD_ARGS）。版 3 の部品","版 3・4 だけ（ほかの版で書くと BAD_ARGS）。版 3・4 の部品")
iw=so['properties']['injWait']; iw['description']=iw['description'].replace("（納品131 の最終評価のあとで見つけた直し。既定は false）","（納品131 の最終評価のあとで見つけた直し。版 3 の既定は false、版 4 の既定は true）")
so['properties']['asc']={"type":"object","description":"版 4 だけ（ほかの版で書くと BAD_ARGS）。探索方式自動選択（ASC）の部品を一つずつ入れ切りする。書かないものは false（納品132 の調整用の比べで採らなかった）。全部 false と injWait false で版 3 と同じ結果","additionalProperties":False,"properties":{
 "laGate":{"type":"boolean","default":False,"description":"先読みの門：達成が変わりうるときだけ先読みする（満たした・満たせない・候補で同じ・同じ理由の先読みが 3 回続けて決定を変えなかった・予算やメモリが足りない、ではしない）"},
 "defer":{"type":"boolean","default":False,"description":"続ける規則の見なおし：HARD・HIGH の率・連続・見こみの低い条件のために上限まで探す規則を、もう満たせない・見こみ 0.9 以上・確かさが低い・この試合では出にくく先の試合に回せる条件には使わない（どうしても要る試合では見なおさない）"},
 "dep":{"type":"boolean","default":False,"description":"依存：同じ期間・自分のチームの条件で、ある出来事が起きると必ず起きる関係（完封負け ⇒ 負け・本塁打なし など）にある条件を、先の試合で選べる回数を分けるときに数えない"},
 "modes":{"type":"boolean","default":False,"description":"モード：ENDGAME（残りが少ない）・ECONOMY（HARD・HIGH が全部安全で、割り当てに届き値打ちが小さければ確定）を選ぶ"},
 "stage":{"type":"boolean","default":False,"description":"先読みの段：まず半分を作り、決定が変わりそうなときだけ残りを作る"}}}
so['properties']['asc'].pop('additionalProperties',None) # コードは知らないキーを読まない（エラーにしない）ので、スキーマでも縛らない
J['x-result']['progress.asc']="版 4（納品132）：いまのモード（mode）・理由（modeReason）・モードの変化の数（switches）・モードごとのエンジンの試合の数（modeEngineGames。COMMIT＝確定のときの作りなおし）・先読み（runs・changed・skipped＝やめた理由ごとの数・noChangeStreak）・injWait（holds・cands・improved・extra・worse）・条件ごとの危険度（risk：level・phi・effGames・lowConfidence・slack・budgetShort・stateBlocked）・最近のモードの変化（recentModeChanges）と全部の数（modeChangesTotal）"
J['x-result']['report.asc']="版 4（納品132）：summary（progress.asc と同じ）と table（試合ごとの 試合番号・探索モード・変更前・理由・先読み・残り試行予算・候補確定理由・試行）。games の行には mode・modeBefore・reason・lookahead・budgetLeft・commitReason・risk"
open(p,'w',encoding='utf-8').write(json.dumps(J,ensure_ascii=False,indent=2)+'\n')
print('ok')
