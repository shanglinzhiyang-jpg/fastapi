# 納品133：版 5（searchVersion 5）の説明書き（README・AI_DIRECT_COMMAND・スキーマ）。headless181 のフォルダに当てる。
# 版 5 の部品の既定（ASCD5）は、当てたあとの headless-campaign.js から読む（採用の決め方の結果を、書きうつしの間違いなく書くため）。
import json, sys, re
D = sys.argv[1]
def rep(s, a, b):
    assert s.count(a) == 1, (a[:60], s.count(a)); return s.replace(a, b)
src = open(D + '/headless-campaign.js', encoding='utf-8').read()
m = re.search(r"const ASCD5 = \{ laGate: (true|false), defer: (true|false), dep: (true|false), modes: (true|false), stage: (true|false) \}", src)
assert m, 'ASCD5 が見つからない'
K = ['laGate', 'defer', 'dep', 'modes', 'stage']; d5 = {k: m.group(i + 1) == 'true' for i, k in enumerate(K)}
on = [k for k in K if d5[k]]; off = [k for k in K if not d5[k]]
jp = lambda xs: '・'.join('`' + x + '`' for x in xs) if xs else 'なし'
DEF = f"既定で使う部品：{jp(on)}。既定で使わない部品：{jp(off)}（納品133 の採用の決め方〈設計と合格基準 5.〉の結果）。"
DEFS = f"既定で使う部品は {', '.join(on) if on else 'なし'}、使わない部品は {', '.join(off) if off else 'なし'}（納品133 の調整用の比べの結果）"
# README
p = D + '/README.md'; s = open(p, encoding='utf-8').read()
s = rep(s, "・`4`＝納品132 の探索方式自動選択〈ASC〉。", "・`4`＝納品132 の探索方式自動選択〈ASC〉・`5`＝納品133 の ASC の直し。")
V5 = f"""### 選び方の版 5（`searchVersion: 5`・納品133・ASC の直し）
版 4（版 3＋`injWait`＋ASC の層）の土台をそのまま使い、納品132 の調べで見つけた ASC の部品の失敗のもとを直したものです。{DEF}版 5 で変えたのは、下の 1〜3 の規則と 4 の説明の記録だけで、ほかの部品（`modes`・`stage`・`injWait`）と危険度の決め方は版 4 と同じです。試合のエンジン・試合の結果・個人成績・選手の能力・乱数・セーブの形式には触りません（触るのは、どの試行を採るか・いつ止めるか・先読みをするかだけ）。新しいキャンペーンの既定は版 2 のままです（版 5 を既定にするかは納品133 の報告の判定による）。版 1〜4 の処理は変えていません（同じ条件・同じ種で同じ結果）。再開したキャンペーンは始めたときの版と `searchOptions` のままです。`searchOptions.asc` は版 4・5 で使えます（書かないものは、版 4 は全部 `false`、版 5 は上の既定）。

1. 続ける規則の見なおし（`defer`）の順番と条件：
   - まず、もう満たせない条件（`impossible`）は版 4 と同じく外します。
   - 次に、この試合がどうしても要る条件（期間の最後・連続・率で残り 1 試合以下・数の余裕 1 以下・順位）は**外しません**（版 4 は「見こみ 0.9 以上」を先に見ていたので、連続の条件を外して 39/40 で終わった組があった）。
   - 見こみ 0.9 以上で外す（`safe`）のは、見本の試合が少なくて確かさが低い（版 4 の `lowConf`）のでなく、しかも数の条件か、率の条件でいまの通算の値が目標の範囲の中にあるときだけです（範囲の外にいる率の条件は外さない。版 4 は ERA が範囲より下にいるのに外して 1.19 で終わった組があった）。
   - 確かさが低いことだけを理由には外しません（版 4 の `lowConf` で外すのをやめる。確かさが低いときは見こみが当てにならないので、続ける）。
   - この試合ではほしい出来事が出にくく先の試合に回せる（`rare`）は版 4 と同じです。
   - 外さなかった理由は台帳の `asc.kp`（`id:need`＝この試合が要る・`id:safeLowConf`＝見こみは高いが確かさが低い・`id:offTarget`＝見こみは高いが率がいま範囲の外・`id:lowConf`＝確かさが低い・`id:keep`＝見こみが 0.9 より低い）に、外した理由は版 4 と同じく `asc.dfr` に残します。
2. 依存（`dep`）の割合：版 4 は、ほかの条件の出来事で必ず一緒に満たす条件（完封負け ⇒ 負け・セーブ ⇒ チームの勝ち など。型と期間だけから決める関係は版 4 と同じ）を、先の試合で選べる回数を分ける数から丸ごと引いていました。版 5 は、ふくまれる側の条件 i が満たすのに要る試合の数のうち、ふくむ側の条件 j で要る試合の数が受けもつ割合（0〜1。j の要る数 ÷ i の要る数、1 まで）だけ引きます（版 4 は、セーブ 4 以上があると「負け 6 以下」を数えず、選ぶ力を多く見こんで早く止め、負けがついた組があった）。引いたあとの数は台帳の `asc.dep` に残します。
3. 先読みの門（`laGate`）の「連続」の理由：版 4 は、候補で連続の長さが違うと先読みをしていました。版 5 は、一番よい候補が、その連続の条件でほかのどの候補より不利でない（「ほしい」連続：届いた回数が多いか同じで、いまの長さが長いか同じ。「避けたい」連続：その逆）ときは、先の試合で連続のためにほかの候補が有利になることはないので、連続を理由に先読みしません（記録は `asc.la` の `skip:streak:bestAhead`）。条件の型と候補の状態だけで決め、特定のセーブ・種・球団・試合番号は見ません（納品133 の調べ〈調べ_133-1 §6〉：開発用の B 2002 の組で、直す前の版 5 の試作は先読みが 7 回〈135 試合ぶん〉あって E が 1,276、直したあとは先読み 0 回で E が 431。`stage` を切った切り分けでは、先読みの 63 試合がどれも理由「連続」で、決定を変えていなかった）。
4. 説明の記録：版 4 は、続ける規則の条件が見なおしの前から空のとき、前の判断の見なおしの記録が残り、確定の理由が `defer` になることがありました。版 5 は判断のたびに `asc.dfr`・`asc.kp` を消してから作りなおします（判断は変えない）。

"""
s = rep(s, "どの組み合わせにも入る土台：連続記録の「ほしい」", V5 + "どの組み合わせにも入る土台：連続記録の「ほしい」")
s = rep(s, "`recentModeChanges`・`modeChangesTotal`）が入ります。",
        "`recentModeChanges`・`modeChangesTotal`）が入ります。版 5 も同じです（試合ごとの台帳の `asc` に、版 5 では `kp`〈続ける規則で外さなかった条件と理由〉と `dep`〈依存で引いたあとの、選ぶ力を分ける数〉が足されます）。")
open(p, 'w', encoding='utf-8').write(s)
# AI_DIRECT_COMMAND
p = D + '/AI_DIRECT_COMMAND.md'; s = open(p, encoding='utf-8').read()
a = "の意味は README の「選び方の版 4」。"
s = rep(s, a, a + f"\n\n探索の版 5（納品133）：`spec.json` に `\"searchVersion\": 5` を書くと、版 4 の ASC の部品の失敗のもと（続ける規則の見なおしで、この試合が要る連続の条件や、範囲の外にいる率の条件を外していた・確かさが低いだけで外していた・依存でふくまれる条件を丸ごと数えなかった・一番よい候補が連続で不利でないのに連続を理由に先読みしていた）を直した探索になります。{DEFS}。`\"searchOptions\": {{ \"asc\": {{ \"stage\": false }} }}` のように一つずつ入れ切りできます。新しいキャンペーンの既定は版 2 のままです。台帳の `asc.kp`・`asc.dep` の意味は README の「選び方の版 5」。")
open(p, 'w', encoding='utf-8').write(s)
# スキーマ
p = D + '/schemas/campaign-1.0.schema.json'; J = json.load(open(p, encoding='utf-8'))
sv = J['properties']['searchVersion']; sv['enum'] = [1, 2, 3, 4, 5]
sv['description'] = rep(sv['description'], "1＝納品130a と同じ探索。", f"5＝版 4 の ASC の部品の失敗のもと（続ける規則の見なおしの順番と条件・依存の数え方・先読みの門の連続の理由）を直したもの（納品133。{DEFS}）。1＝納品130a と同じ探索。")
so = J['properties']['searchOptions']
so['description'] = rep(so['description'], "版 3・4 だけ（ほかの版で書くと BAD_ARGS）。版 3・4 の部品", "版 3・4・5 だけ（ほかの版で書くと BAD_ARGS）。版 3・4・5 の部品")
iw = so['properties']['injWait']; iw['description'] = rep(iw['description'], "版 4 の既定は true）", "版 4・5 の既定は true）")
asc = so['properties']['asc']
asc['description'] = rep(asc['description'], "版 4 だけ（ほかの版で書くと BAD_ARGS）。", "版 4・5 だけ（ほかの版で書くと BAD_ARGS）。")
asc['description'] = rep(asc['description'], "書かないものは false（納品132 の調整用の比べで採らなかった）。", f"書かないものは、版 4 は false（納品132 の調整用の比べで採らなかった）、版 5 は {', '.join(k + '=' + ('true' if d5[k] else 'false') for k in K)}（納品133 の調整用の比べの結果）。")
for k in K: asc['properties'][k].pop('default', None); asc['properties'][k]['description'] += f"（既定：版 4 は false、版 5 は {'true' if d5[k] else 'false'}）"
asc['properties']['defer']['description'] += "。版 5 は、この試合がどうしても要る条件を先に見て外さず、確かさが低いだけでは外さず、見こみ 0.9 以上で外すのは数の条件か、いまの値が範囲の中にある率の条件だけ"
asc['properties']['laGate']['description'] += "。版 5 は、一番よい候補がその連続の条件でほかのどの候補より不利でないときは、連続を理由に先読みしない（記録は skip:streak:bestAhead）"
asc['properties']['dep']['description'] += "。版 5 は丸ごと数えないのでなく、ふくむ側の条件の要る数が受けもつ割合だけ引く"
J['x-result']['progress.asc'] = J['x-result']['progress.asc'].replace("版 4（納品132）：", "版 4（納品132）・版 5（納品133）：", 1)
J['x-result']['report.asc'] = J['x-result']['report.asc'].replace("版 4（納品132）：", "版 4（納品132）・版 5（納品133）：", 1)
J['x-result']['ledger.asc.v5'] = "版 5（納品133）：台帳の試合ごとの asc に、kp（続ける規則の見なおしで外さなかった条件と理由：need・safeLowConf・offTarget・lowConf・keep）と dep（依存で引いたあとの、選ぶ力を分ける数）が足される"
open(p, 'w', encoding='utf-8').write(json.dumps(J, ensure_ascii=False, indent=2) + '\n')
print('ok docs v5', d5)
