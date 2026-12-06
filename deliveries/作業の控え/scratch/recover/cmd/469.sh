kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cat >> $S/work/s1/NOTES_S1_RUNS.md <<'EOF'

## zh_old（直す前の版 headless140、記録だけ。2026-12-06 終了 EXIT 0）
- 3モード × Z-12（every7・every997・day・prewarm-fwd・prewarm-rev・prewarm-old）。sameAsOn（キャッシュありの回と同じ）：true 15・false 3。
- false の3つは、3モードとも prewarm-old（能力が変わる前の値で先にキャッシュを作った回）。legacy state 94ffd4ee856b8dc4（キャッシュあり 6a157d8bcc2e96ae）・rng 843128125（1353287149）、shadow a0ec2005e7b93756（ae3efb5caf711167）、physics-v1 fd9365d39ca1a4dd（13b6085d8d9fea3a、rng は同じ）。
- → 直す前の版では、キャッシュのキーが結果を決めきらず、画面などが先に作った値で試合の結果が変わる（S1 で直した不具合の再現）。全部消す（every7・every997・day）・作る順（fwd・rev）では変わらなかった。
EOF
echo ok