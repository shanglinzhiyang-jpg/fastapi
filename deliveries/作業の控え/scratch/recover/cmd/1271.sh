kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
pgrep -af 'final.sh' | cut -c1-100; pgrep -af 'heavy.sh' | cut -c1-140