kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; f=$S/work/s3/S3_REPORT_static.md; python3 - "$f" <<'EOF'
import sys
p=sys.argv[1]; t=open(p,encoding='utf-8').read()
a="| R7 | 試合采配のエラーの取り消しで"
b="| L6・BP4-08・U-4a | 始める前の検査で止めたとき（未知のモード・版のちがう physics-v1）は、1日を始めないので、前からある物理の失敗の記録 `__bp4tx` に残らない（止めた数は `__daytx` の「止めた」に入る。理由と選びなおし方はおしらせと窓に出る）。S2 までは試合の最初の1球の前で止まり、`__bp4tx` に残った | 意図した変化として直していない（3.3）。始める前の検査で止めたときも `__bp4tx` に残すかを、**ユーザーに決めてほしい** |\n| R7 | 試合采配のエラーの取り消しで"
assert t.count(a)==1; t=t.replace(a,b)
a="- 古い版（O57z・O57z2）の結果は参考として残し、最終の判定には O57z3・headless146 の結果だけを使った。"
b=a+"\n- **優先の旗による待たせすぎ**：S3 の最終の試験を優先の旗（`HEAVY_PRIO=1`）で先に動かした間、先に並んでいた CI4 の試験（ci4_memo 17:04・ci4_quick 17:29・ci4_k2 17:31 に並んだもの）と S1 の zh_a3 が長く待った（zh_a3 は 7,350 秒待って始まった。CI4 の3本は 19:17 の時点でもまだ始まっていない。メモリの見積もりの上限で大きい試験が1つずつしか動かないことも重なった）。「CI4 の先行開発を必要以上に遅らせない」に反した。→ 19:00 からの試験（診断・S3.1）は優先の旗を使わず、先着順にした。"
assert t.count(a)==1; t=t.replace(a,b)
open(p,'w',encoding='utf-8').write(t); print("ok")
EOF
cat >> $S/out/r101z3/notes.txt <<EOF
- $(date '+%H:%M') S3 の報告の §1・§3 の下書き（work/s3/S3_REPORT_results.md）。新しく気づいたこと：E-2 の「30日のあいだのヒープの最大」は s3_b30 が測っていない（未確認）。B-2 の3日のやりなおしは試験に入っていない（未確認）。E-3 の shadow は測っていない。
- $(date '+%H:%M') laneRF：bp2_api 10/12（BP2-A02・A05 は P4 の版から同じ不合格。P2 のときの試験）・s2_mode 20/0・s2_h1（headless146 合格）・s2_open 7/3（L-1〜L-4・L-7 の直した版は合格。U-4a 不合格：__bp4tx の数が増えない＝始める前の検査で止めるので bp4tx の道を通らない。状態・おしらせは条件どおり。BP4-08 と同じ種類の意図した変化）・p7_c 7/0。
- 計画 7.6 を commit（b16d4ee）。
EOF
echo done