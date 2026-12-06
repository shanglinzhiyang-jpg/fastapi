kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; f=$S/work/s3/S3_REPORT_results.md; python3 - "$f" <<'EOF'
import sys
p=sys.argv[1]; t=open(p,encoding='utf-8').read()
def rep(a,b):
    global t
    assert t.count(a)==1, a[:40]
    t=t.replace(a,b)
rep("| A 始める前の検査 | A-1（操作4つ×5種＝20＋4）・A-2（22）・A-3 ブラウザ（3） | A-1x「プロ野球を開く（残りの日あり）」5 | A-3 ヘッドレス（順番待ち）・A-4（実行中） |",
    "| A 始める前の検査 | A-1（操作4つ×5種＝20＋4）・A-2（22）・A-3 ブラウザ（3）・A-4 の U-4b・U-4c | A-1x「プロ野球を開く（残りの日あり）」5・A-4 の U-4a | A-3 ヘッドレス（順番待ち） |")
rep("| A-4 | **実行中** | S2 の U-4a・U-4b・U-4c（`s2_open`）を S3 の版でもう一度。結果を待っている |",
    "| A-4 | **一部不合格** | S2 の U-4a・U-4b・U-4c（`s2_open`、O57z3）。U-4b（止まった日に乱数 0 回）・U-4c（legacy を選びなおすと進み、土台の legacy と同じ）は合格。**U-4a は不合格**：止まったこと・日付と成績が同じ・N のハッシュが同じ・bpMode が書きかわらない・おしらせに理由と選びなおし方がある、は満たした。満たさなかったのは「前からある物理の失敗の記録 `__bp4tx` の数が増え、その文に理由がある」（原因は 3.3）。同じ試験の L-1〜L-4・L-7（S2 の不具合1の直し）は S3 の版で合格 |")
rep("| BP4-08（回帰） |",
    "| A-4 の U-4a | `__bp4tx` の数が増えない（0→0）・その文が空 | S2 は未知のモードを「最初の1球の前」で止め、その失敗を `__bp4tx` に記録した。S3 は1日を始める前に止める（計画 2.1）ので、その記録の道を通らない。止めた数は `__daytx` の「止めた」に入り、理由と選びなおし方はおしらせと窓に出る。状態は一致 | 意図した変化（BP4-08 と同じ種類） | ゲームは直さない。始める前の検査で止めたときも `__bp4tx` に記録を残すか（S3.1 で物理の失敗の取り消しにしたのと同じ考え）を、ユーザーに確かめる |\n| BP4-08（回帰） |")
rep("- A-3 のヘッドレス（順番待ち）・A-4（実行中）。", "- A-3 のヘッドレス（順番待ち）。")
rep("回帰の残り（mode_restore・p61_years・s2_open）は**実行中** |", "S2 の試験 s2_mode（20 合格・0 不合格）・s2_h1（headless146 で合格）・p7_c（7/0）・p7_b（9/0）・p7_d（4/0）・p7_e4（2/0）。回帰の残り（mode_restore・p61_years）は**実行中** |")
rep("- 回帰の残り（mode_restore・p61_years・s2_open）と診断 p7_eqfx（実行中）。", "- 回帰の残り（mode_restore・p61_years）と診断 p7_eqfx（実行中）。")
open(p,'w',encoding='utf-8').write(t); print("ok")
EOF