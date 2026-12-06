kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
git log --oneline -5 && git show --stat HEAD~0 | head -30 && ls deliveries | head -50