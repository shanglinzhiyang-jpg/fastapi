kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
ps -eo pid,etime,rss,args | grep -E 'node |heavy.sh' | grep -v grep | cut -c1-180