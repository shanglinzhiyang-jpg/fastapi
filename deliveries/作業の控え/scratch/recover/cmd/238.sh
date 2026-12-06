kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
cd /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/recover/fakerepo; git add "deliveries/計画/物理_正式版への移行_計画と合格基準.md" "deliveries/計画/S1_計画と合格基準.md"; git commit -q -m "計画：物理 physics-v1 の正式版への移行条件（PR-A〜PR-G）と、修正版 S1 の計画と合格基準

正式版の基準は、研究開発版のコード・試験を1つも作る前に確定した。
既存の CE・XBH・BP・P7 の基準は文言も幅もそのまま使い、緩めない。
legacy との互換性と実際の NPB との再現性は別々に判定し、矛盾したらユーザーに判断を求める。
基準をすべて満たすまで physics-v1 は「試験版」のまま。安定版と研究開発版を分ける。
S1 の計画は試験の前（10:57 UTC）に確定したもので、中身は変えていない。

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_018JtMvLWoGS1AZgH1D8ZESZ"; for i in 1 2 3 4; do git push -q -u origin claude/new-session-z3bet9 && break || sleep $((2**i)); done; git log --oneline -1