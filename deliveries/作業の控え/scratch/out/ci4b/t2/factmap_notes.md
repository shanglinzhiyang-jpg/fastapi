# B-T2 の下調べ：検査の事実の式と 1035 の式の「ちがう 29」の中身（ビルドの前。HTML は O57zd1、モジュールは work/ci4b/mods_d2）
- 書いた時刻：ファイルの保存の時刻を見ること。道具：`work/ci4b/factmap.py`。出力：`factmap_d2_pre_build.txt`。ビルドのあと O57zd2 の HTML でもう一度回す。
- B-1 の4つ：`abort`・`missedSetup`・`priorOutside` は 1035 と同じ式になった（「同じ 77」に入る）。`investigated` は「記録で決まらない」（undefined）。
- ほかの 28 は、1035 の途中の変数の定義（`new FinalFacts(` の前の行）と、検査の `ci4Facts` の途中の変数を読んで、中身が同じと確かめた：
  - 途中の変数の名前だけがちがう：`first`（両方 n===0）、`reached`（両方 `!!l&&l.ok&&l.hyp==='布石'&&s===2`）、`close`（両方 `inn>=7&&|diff|<=2`）、`attack`・`caution`（両方 `h.mode===…`）、`runnerChanged`（両方 `!!forecast&&(forecast.bit!==bit||forecast.outs!==outs)`）、`lowAvoid`・`highChase`（`lowObs`＝`h.byZone[10]`＝検査の `bz10`、`highObs`＝`h.byZone[9]`＝`bz9`）、`countSample`（`count`＝`h.count[b*3+s]`＝検査の `cnt`）、`velocityLoss`（`bt`＝`h.byType[l.t]`）。
  - `st.` が付くかどうかだけ：`big`・`behind`・`early`・`tieLate`・`oneLead`・`walkoff`・`tying`（`finalPop` と検査の `ci4Pop` は同じ数え方）。
  - 真偽にそろえる `!!` だけ：`hardFoul`・`hardContact`・`softContact`・`speedAdapt`・`variedSuccess`。
  - 記録の場所のちがい：`newPitcher`・`knownWish`（1035 の `st.g.final.lastArm`・`publicP` を、検査は記録の試合の情報 `G` から読む）、`abs`（記録に `flags` が無い試合は undefined＝数えない）。
  - 記録で決まらないときに数えない：`foulPull`・`foulOppo`・`foulUnknown`（古い記録で打球の向きの印 `fl` が無いときは undefined。あるときは 1035 と同じ）。
- 中身がちがうものは新しく見つからなかった。
