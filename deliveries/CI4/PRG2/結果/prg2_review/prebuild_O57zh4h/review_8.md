# 組み立ての前の審査 8 回目（PRG2・D46 の追記 11）

- 審査役：8 回目の審査役。文面と道具を作った本人ではなく、1〜7 回目の審査役とも別。ほかの審査役とは相談していない。
- 対象の版：`git -C /home/user/fastapi log -1 --format=%h` の出力は、審査を始めた時 `8b4f0d0`（D46 の追記 11）。審査の途中で `ba840d9`（単体の道具の足し。辞書・モジュール・G3 の台本は 8b4f0d0 と同じ）が入ったと知らせを受け、その差分も見た（下の B）。
- `$S`＝`/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad`。
- 確かめに使った台本と出力は `$S/work/review8/` にある。どれも読むだけで、辞書・道具・モジュールは変えていない。走っていた試し（chain11）は止めず、同じ物を回しなおしていない。
- （書いている途中。数は試しの書き出しを待って埋める）

## 読んだ物

- 計画 `CI4_PRG2_PLAN.md` §10 D46 の追記 10・追記 11（末尾。ba840d9 で足された 1 項目もふくむ）。
- 審査 7 回目 `review_7.md`・`r_7回目.tsv`。前の判定を見るため `r_2回目.tsv`〜`r_6回目.tsv` の該当の行。
- 追記 11 の差分 `git diff 1010ebf 8b4f0d0 -- deliveries/CI4/PRG2`（辞書 5 ファイルの 36 行・prg2_g3.js・計画）と、`git diff 8b4f0d0 ba840d9`（prg2_unit.js 1 行・計画 1 項目）。
- 試しの組み立て `$S/work/try_h_gate11/`（build・試しのモジュール・chain11.sh・unit_g11・season11・equiv11・chk6_g11_40・chk7_g11_*）。tasks/*.output は読んでいない。
- 1035 の式（`$S/headless172g/engine.js`。読むだけ）：FINAL_RULES（1029 行）、FinalFacts（1488 行。c01＝0-1・c02＝0-2・power・contact・grounder・goodFrame・umpSide など）、finalFacts（1489 行）、finalFeatureValues（1520 行）、FINAL_VALUE、finalActive（1554 行）、finalEvidence（1622 行）、打席の計画（1688 行）、finalMark（959 行。h.last を書く所）。
- モジュール（`道具/prg2f/tm_O53_99_zzci4r.js`）の prg2Index・prg2Atoms・prg2RowSlots・prg2Reason（add・can(V)・nA の扱い・hide の印）・PRG2_PREV_WORDS・PRG2_CLAIM。
- O57zh4g の gz 8 シーズン（`$S/out/prg2/prg2e/t/h1..h8.games.jsonl.gz`）。

## 判定

## 指摘

## 7 回目の指摘の直りぐあい

## 見たが問題が無かった物

## 試しの結果

## 薄めてはいけないもの

## 未確認
