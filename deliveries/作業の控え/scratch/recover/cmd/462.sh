kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
cd /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/recover/fakerepo/deliveries/計画; cat >> 修正版S2_未知のモードの停止_計画と合格基準.md <<'EOF'

## 8. 追加：モードの復元の再発防止試験（ユーザーの指示 2026-12-06。試験を書く前に書いた）
> ブラウザとヘッドレスのモード復元について、legacy・shadow・physics-v1の全モードを対象に再発防止試験を追加する。

6章の不具合（ブラウザで開くと物理のモードが入らない）は、BP7-53・eq10 が両方 legacy のまま「合格」していたので、納品85から93まで見つからなかった。同じことを二度と起こさないために、3つのモードすべてで「開く・保存する・開きなおす・続ける」を毎回の回帰試験で確かめる試験 `mode_restore.js` を足す（ブラウザ1つ・ヘッドレス）。r100 から毎回の回帰試験の決まった項目にする。

| ID | 試験 | 合格の条件 |
|---|---|---|
| M-1 | ヘッドレス：3モードそれぞれ、新しいシーズン → モードを選ぶ → 2日 → 保存 → 別のヘッドレスで読みこむ | getPhysicsStatus の mode が同じ・modeOk true・包み（BP2.installed）が legacy は外れ、shadow・physics-v1 は入る。読みこんでから3日進めた結果が、保存しないで5日続けた回と同じ（状態・乱数・時計） |
| M-2 | ブラウザ：M-1 の2日目のセーブを、本物の読みこみの道すじ（ホストの start）で開いて1日 | 3モードとも包みの状態が M-1 と同じ。physics-v1 は物理が決めた打球が 0 より大きい。shadow は物理の候補の記録が 0 より大きく、状態は legacy と同じ |
| M-3 | ブラウザ：M-2 のあとでゲームの保存（G.save）→ ページを開きなおして同じセーブを開き、1日 | モードと包みの状態が保存の前と同じ。同じ乱数の列で、保存しないで続けた回と状態のハッシュが同じ |
| M-4 | ブラウザ：同じページで、ちがうモードのセーブを続けて開く（physics-v1→legacy・shadow→legacy・legacy→physics-v1・legacy→shadow） | あとで開いたセーブのモードだけが効く（前のセーブの包み・追加の処理が残らない）。あとのセーブだけを開いた回と状態のハッシュが同じ |
| M-5 | ブラウザとヘッドレスで同じセーブを1日（3モード） | legacy・shadow は状態が同じ。physics-v1 は物理が決めた打球の数が両方 0 より大きく同じ（BP7-53 の physOk と同じ条件） |
| M-6 | 直す前の版（O57w）で M-2〜M-5 | physics-v1・shadow の項目が不合格になる（試験が不具合を見つけられることの確認。報告に書く。合否の数には入れない） |
EOF
cd /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/recover/fakerepo && git add deliveries/計画/ && git commit -q -m "S3 plan (whole-day recovery, pre-check) and S2 mode-restore recurrence tests: criteria before code

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_018JtMvLWoGS1AZgH1D8ZESZ" && for i in 1 2 3 4; do git push -q -u origin claude/new-session-z3bet9 && break || sleep $((i*2)); done; git log --oneline -1