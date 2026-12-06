kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
sed -n 30,140p deliveries/計画/修正版S3_1日の処理の完全な復旧_計画と合格基準.md