# 組み立ての前の審査 9 回目（PRG2・D46 の追記 12）

（書いている途中。判定はまだ。試しの数は終わってから書く）

- 審査役：9 回目の審査役。文面と道具を作った本人ではなく、1〜8 回目の審査役とも別。ほかの審査役とは相談していない。
- 対象の版：`git -C /home/user/fastapi log -1 --format=%h` の出力は、審査を始めた時 `d511d4b`（D46 の追記 12）。
- 審査を始めた時刻（`date -u`）：Thu Dec 10 02:17:12 UTC 2026。
- `$S`＝`/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad`。
- 確かめに使った台本と出力は `$S/work/review9/` にある（mask9.js・cand9.py・nr9.js・ana9.py・stylprobe8_g12.json・data_g12.json）。どれも読むだけで、辞書・道具・モジュールは変えていない。走っていた試し（chain12）は止めず、同じ物を回しなおしていない。

## 読んだ物

- 計画 `CI4_PRG2_PLAN.md` §10 D46 の追記 11・追記 12（末尾）。
- 審査 8 回目 `review_8.md`・`r_8回目.tsv`。
- 追記 12 の差分 `git diff 6666813 d511d4b -- deliveries/CI4/PRG2`（辞書 新2/文面_OR.tsv の 2 行・prg2_g3.js・prg2_unit.js・計画）と、追記 11 のあとの道具の足し `ba840d9`（prg2_unit.js）。
- モジュール `道具/prg2f/tm_O53_99_zzci4r.js` の prg2Index（newR・anchor・prevClaim）・prg2Reason（lab・add・can(V)・L2・nR・nA・hide の印）。試しのモジュール（try_h_gate12）とはコードの行が同じ（ちがうのはデータの行だけ）。
- 試しの組み立て `$S/work/try_h_gate12/`（build/build.json・門に落ちた文面.tsv・門_版9で落ちた文面.tsv・tm_O53_99_zzci4r.js・chain12.sh・試しの書き出し）と、追記 11 の `$S/work/try_h_gate11/`（くらべの元）。
- 8 回目の台本（`$S/work/review8/` の fam8.py・ana8.py・cand8.py・sim8.py・stylprobe8.js・same8.py・extract8.py・eng_stub8.js）と 7 回目の `chk7.js`・`final_rules_line.js`。追記 12 の読むだけの確かめ `$S/work/d46a12/probe12.js`（回して、計画の数と合うのを見た）。
- 1035 の式（`$S/headless172g/engine.js`。読むだけ）：FINAL_RULES の ump_side（UMPIRE-02）・recv_ump_high（XRECV-07）・fork_to_fast（PAIR-02）、finalFeatureValues の high（finalHigh：z＝9 か 0〜2）・edge（ゾーンの中で z≠4）・umpEdge（左右の列か左右のボール）、umpHigh の名前（「球審が高めの際をストライクにしやすい」）。
- 門 `道具/prg2f/prg2_gate5.py` の (g5)・(g6)（PREV6_RX）と `道具/prg2_build.py` の atom_expressed（軽 3 の (b) の理由を照らすため）。
- tasks/*.output は読んでいない。

## 下書き（途中の控え）

- A：2 本の文は辞書（新2/文面_OR.tsv）と試しのモジュール（try_h_gate12）で同じ。g11 とのモジュールのデータの差は、この 2 本の text だけ（意味・requires・forbids・ほかの 426 本は同じ。`data_g12.json` と g11 の写しを照らした）。build.json と門に落ちた文面の 2 つの表は g11 と同じ物（cmp で同じ）。
- 字数（prg2_lib.filled）：R.ump_side/21 41・R.recv_ump_high/21 50（門 30 以上）。ほかの新しい文面 427 本（意味をこえて）との Jaccard の最大 0.364（R.ump_side/25）・0.247（R.recv_frame_low/101）、1035 の文面との最大 0.35（UMPIRE-02-3〜5）・0.115（XRECV-04-1・-2）。重複の種類（exact・slot・order・jaccard 0.75）に当たる物なし（cand9.py）。
- 主張の印（prg2ClaimMask）0・前の球の語 なし・prevClaim でない・中央の語（/中央|真ん中/）なし（mask9.js）。
- B：canG はモジュールの can(V)（rc.atoms＝A・L2＝{...rc.slots, ...lab}・rc.slots＝RS）と同じ式。nRG＝X.newR.get('R.'+code) はモジュールの nR（base.meaningId＝'R.'+code）と同じ。
- B：G3 の 82 規則で、規則にむすぶ意味の文面に RS の差し込みを要る物は 0（stylprobe8 を g12 で回しなおし、g11 と同じ）。規則の新しい文面（X.newR）のうち主張の印がある物は 13 本で、どれも requires（前の球の原子）があり、5 本は forbids もある。RS の差し込みを要る物は 0（nr9.js）。
