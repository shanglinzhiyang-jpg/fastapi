kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; M=$S/work/s3/mods_s3b/tm_O53_99_zzzzz3day.js; python3 - "$M" <<'PY'
import sys
p=sys.argv[1]; s=open(p,encoding='utf-8').read()
a="// ・もどせないもの：ブラウザの乱数（Math.random）。"
assert s.count(a)==1
s=s.replace(a,"// 4) 版2（独立した審査のあと。計画 7章）：写しに記事の候補 K68_BUF・監督のまとめの試合 KM_BATCH を足す（R3・R5）。開幕を待つ日は押す前の状態までもどす（R4）。\n//    evDispatch が投げたら印（R8）。取り消したときの文に進んだ日数（R9）。閉じ忘れの取り消しを閉じる（R10）。ヘッドレスの試合采配の直し（R1・R2）は headless-live.js。\n"+a)
open(p,'w',encoding='utf-8').write(s)
PY
node --check $M && echo OK
mkdir -p $S/headless144 && cd $S/headless143 && tar cf - --exclude=engine.js --exclude=.ok --exclude='*.pre_s3' . | (cd $S/headless144 && tar xf -) && cp $S/headless144/headless-live.js $S/headless144/headless-live.js.pre_s3b && ls $S/headless144 | wc -l