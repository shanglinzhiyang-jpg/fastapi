O57zh4d（PRG-2.2）の生の出力（納品114r で置いた。O57zh4d の P15 の指摘 8(a)）。書いた時刻は git の commit を見ること。
- h1〜h8.games.jsonl.gz：列 A・A2 の 8 シーズン（prg2_season.js 道具の版 D43）の行。1 行が 1 試合 {key, y, round, day, home, away, rowsAll, n, rows, seq}。
  rows は PRG2 の理由のある行だけ：[id, 守備の球団, 打席, 球の番号, 打者の左右, 指定の球, 例外, 要求[球種,区画], 合意, 投手, 理由の並び, 前の状態, 捕手の主の型]。seq は全部の行の [id, 守備の球団, 例外の行は記録の文の並び・ほかは 0]。
- ui_3回目_shots.zip：列 C の ui の 3 回目（判定が読む ui.json の回）の写真。1 回目・2 回目（道具の誤りで FAIL。報告 §7）の写真は scratchpad の out/prg2/prg2c/t/ui_1回目_shots・ui_2回目_shots にあり、ここには入れていない（同じ道具の写真で、合否の材料は ui_1回目.json・ui_2回目.json に残した）。
- G3 の出力は 結果/prg2_O57zh4e/g3/ にある。
- SHA256SUMS.txt：このフォルダのファイルの sha256。
