PRG-2.3（O57zh4e・headless172e）の D44 の equiv の結果（時刻は commit を見ること）

正式の判定（prg2_equiv_d44.js。道具は試験の前に書いた。判定は変えない）
  PRG2_EQUIV_D44 FAIL strict=FAIL
  strict：20 試合・6,216 行・理由 18,235。記録の文のちがい 57/80。選ぶ文の分け方 d44 1,230・fb 177・carry 48・carry0 0・other 0
  legacy：20 試合・6,036 行・理由 18,152。記録の文のちがい 60/80。選ぶ文の分け方 d44 1,077・fb 270・carry 96・carry0 3・other 0
  1035 の記録の行（試合の行の JSON）のちがいは両モードとも 0（recGameDiff 0）。取りちがえの確かめ（対照にだけ prg2CtrlE0）も合う。

不合格の理由
  (1) 記録の文（mode record）の答えの JSON がちがう：決まりは「JSON 全部でちがい 0」。
      probe_rec.js（1 試合・strict、試験のあとで書いた）で見たら、ちがうのは理由ごとの cand（候補の数）の欄だけだった（O57zh4e 2・対照 1 など）。
      記録の文の cand は、記録の文面を選ぶときの候補の数で、新4 の文面（D44 で足した文面）も候補に入るので、O57zh4e のほうが多くなる。
      文そのもの（意味 ID・文面 ID・文・ok）は同じに見える。20 試合・両モードで確かめる診断は prg2_equiv_d44_diag.js（試験のあとで書いた診断。判定は変えない）。
      道具の決まりを書くとき、cand に新しい文面が数に入ることを見落とした。次の版の equiv では、試験の前に「記録の文は cand を除く中身の欄が同じ・cand は e≧e0」と決める。
  (2) strict の読み方（carry0 を other に数える）：legacy で carry0 が 3（同じ球の 1 つの理由。3 つの段で 1 件ずつ）。
      その行のほかの理由が d44・fb で選び方が変わり、むすんだ意味（S.tan_setup）が同じ行でもう使われたので、規則の文面（R.tan_setup/103）を選んだ。
      近い文と同じ意味を避ける決まり（usedM・usedT）による持ちこしで、新しい文面の意図どおりの変わり方。ただし決まりどおり strict は FAIL と書く。

ファイル
  equiv_d44.json・equiv_d44.log：正式の結果
  ctrl_e0.json：対照 headless172e0 の作り方の記録（prg2_ctrl_e0.py）
  probe_rec.js・probe_rec.out：記録の文のちがいの中身を見た 1 試合の確かめ（試験のあと）
  equiv_d44.json の "sec" が負の数なのは、ヘッドレスが Date.now を決まった時計に置きかえるため（道具の時間の欄は使えない。かかった時間は log の時刻で約 5 分）
