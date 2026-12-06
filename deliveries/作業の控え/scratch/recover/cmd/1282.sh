kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
cd /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/recover/fakerepo; git commit -q -m "Test infra: heavy.sh v2.5 (first-come order so big tests are not starved; priority flag for the S3 final tests); doc adds timeout-inside-queue, detached launch and exit rules

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_018JtMvLWoGS1AZgH1D8ZESZ" && for i in 1 2 3 4; do git push -q -u origin claude/new-session-z3bet9 && break || sleep $((i*2)); done; git log --oneline | head -2