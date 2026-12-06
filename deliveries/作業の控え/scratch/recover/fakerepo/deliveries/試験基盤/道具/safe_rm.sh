#!/bin/bash
# 片づけ用の消す道具：試験の入力の台帳（inputs/MANIFEST.json）にあるものを含むフォルダ・ファイルは消さない（2026-12-06 の誤削除の再発防止）
# 使い方：bash safe_rm.sh <path...>   （台帳のものを含むときは何も消さずに止まる）
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad
[ $# -ge 1 ] || { echo "使い方：safe_rm.sh <path...>" >&2; exit 2; }
P=$(node -e 'for (const e of require(process.argv[1]).entries) console.log(e.path)' $S/inputs/MANIFEST.json) || { echo "safe_rm: 台帳が読めないので消さない" >&2; exit 3; }
for t in "$@"; do
  a=$(realpath -m "$t"); case "$a" in $S/*) ;; *) echo "safe_rm: 作業場所の外は消さない：$t" >&2; exit 4 ;; esac
  r=${a#$S/}
  while IFS= read -r p; do [ -z "$p" ] && continue
    if [ "$p" = "$r" ] || [[ "$p" == "$r"/* ]]; then echo "safe_rm: 試験の入力を含むので消さない：$t（$p）" >&2; exit 5; fi
  done <<< "$P"
done
rm -rf -- "$@" && echo "safe_rm: 消した：$*"
