#!/bin/bash
# A3-T9（文の点検。審査 A2-T14 の N7 の後半）。計画 CI4_BODY_A3_PLAN.md の A3-T9 の基準を grep で数え、README・モジュールの文が F1〜F3 の動きと合うかを、決めた文の有無で確かめる。
# bash ci4a3_t9.sh <module.js> <html> <README.md> <本体A の計画.md>　書いた時刻はファイルの保存の時刻を見ること。
M=$1; H=$2; R=$3; P=$4; fail=0; T=$(dirname $0)/../ci4a2/ci4a2_t11.sh
echo "== 0 A2-T11 の点検をこの版で（A-2 の文の直しが残っていること）"; bash $T $M $H $R $P | tail -1 | sed 's/^/  /'; bash $T $M $H $R $P | grep -q '^A2-T11 PASS' || fail=1
sec=$(awk '/CI4 本体 第A段/{f=1} f' $R)
echo "== 1 新しい文だけにある語の数（module・html・README の CI4 の節）"
for w in 別のセーブを開いたとき 作りなおし 試合ID; do printf '  %s\tmod=%s\thtml=%s\treadme=%s\n' "$w" $(grep -c -F "$w" $M) $(grep -c -F "$w" $H) $(echo "$sec" | grep -c -F "$w"); done
echo "== 2 モジュールの文が F1〜F3 の動きを書いている（1 以上）"
for w in '試合の鍵に試合ID を足す' '1球の鍵にも試合ID' '印のあとに reset が入った巻きもどしは記録を消す' 'gid も鍵も同じ'; do c=$(grep -c -F "$w" $M); st=PASS; [ $c -ge 1 ] || { st=FAIL; fail=1; }; printf '  %s\t%s\t%s\n' $st "$w" $c; done
echo "== 3 README の CI4 の節が F1〜F3 の動きと合う"
# F2：1球の鍵は「試合ID＋1035 の判断の番号」。README がそれを書いているか
c=$(echo "$sec" | grep -F '`key`（1球の鍵' | grep -c -F '試合ID'); st=PASS; [ $c -ge 1 ] || { st=FAIL; fail=1; }; printf '  %s\tF2 1球の鍵の説明に試合ID\t%s\t（README の文：%s）\n' $st $c "$(echo "$sec" | grep -o -F '`key`（1球の鍵＝1035 の判断の番号。無い球は試合・打席・球の番号など）' | head -1)"
# F3：写しのあとで別のセーブを開いた（記録を消した）ときは、もどさず空のまま。README の「記録がもどる時」がその例外を書いているか
l=$(echo "$sec" | grep -F '**記録がもどる時**'); c=$(echo "$l" | grep -c -E '別のセーブ|消した'); st=PASS; [ $c -ge 1 ] || { st=FAIL; fail=1; }; printf '  %s\tF3 「記録がもどる時」に、写しのあとで別のセーブを開いたときの例外\t%s\n' $st $c
# F1：作りなおしの見分け（同じ試合＝同じ試合の鍵と同じ試合ID）。README は「同じセーブの中で同じ試合を作りなおしたとき」と書く（F1 は同じ試合の見分けを正しくしただけで、文は動きと合う）
c=$(echo "$sec" | grep -c -F '同じセーブの中で同じ試合を作りなおしたとき'); st=PASS; [ $c -ge 1 ] || { st=FAIL; fail=1; }; printf '  %s\tF1 作りなおしの文\t%s\n' $st $c
echo "== 4 モジュールの記録の note（getCi4Shadow の答え）の言い切り"
c=$(grep -c -F '命令・1日の取り消しでもどる' $M); st=PASS; [ $c -eq 0 ] || st=FAIL; printf '  %s\t「命令・1日の取り消しでもどる」（F3 の例外を書かない言い切り。0 で合格）\t%s\n' $st $c; [ $st = PASS ] || fail=1
[ $fail = 0 ] && echo "A3-T9 PASS" || echo "A3-T9 FAIL"
