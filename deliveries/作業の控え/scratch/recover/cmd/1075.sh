kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/work/s3; rm -rf mods_s3d; cp -r mods_s3c mods_s3d; F=mods_s3d/tm_O53_99_zzzzz3day.js
python3 - $F <<'EOF'
import sys
f=sys.argv[1]; s=open(f,encoding='utf-8').read()
old="    if (g.state.day === day0 && (S1 ? S1.done : null) === done0) {"
new="    if (g.state.day === day0 && daytxDone(S1) === daytxDone(S0done)) {"
assert s.count(old)==1
s=s.replace(old,new)
old2="  const preP = hold ? bp4TxSnap(g) : null, c0 = DAYTX.n + BP4TXF.n, s0 = DAYTX.stop, n0 = DAYTX.n, done0 = S0 ? S0.done : null, day0 = g.state.day, cal0 = daytxCal(g);"
new2="  const preP = hold ? bp4TxSnap(g) : null, c0 = DAYTX.n + BP4TXF.n, s0 = DAYTX.stop, n0 = DAYTX.n, S0done = { done: S0 ? S0.done : 0 }, day0 = g.state.day, cal0 = daytxCal(g);"
assert s.count(old2)==1
s=s.replace(old2,new2)
old3="// 「次の日へ・1週間・1か月」：自動の練習・監督の1試合より前に検査する"
new3="""// 版3（G-4 の試験で見つけた不具合）：終わった試合の数は、S が無い（開幕の前）・done が無いときを 0 とみなして比べる。
//   版2は「S が無い（null）」と「開幕の朝の処理で作られた S の done 0」を別のものとして比べ、開幕の日の監督の1試合のエラーで押す前にもどさなかった。
const daytxDone = S => { const v = S ? Number(S.done) : 0; return Number.isFinite(v) ? v : 0; };
// 「次の日へ・1週間・1か月」：自動の練習・監督の1試合より前に検査する"""
assert s.count(old3)==1
s=s.replace(old3,new3)
old4="const DAYTX_VER = 's3-daytx-2'; // 2：独立した審査の指摘 R3〜R5・R8〜R10 の直し（計画 7章）"
new4="const DAYTX_VER = 's3-daytx-3'; // 2：独立した審査の指摘 R3〜R5・R8〜R10 の直し（計画 7章）。3：開幕を待つ日の試合の数の比べ（G-4 の試験で見つけた）"
assert s.count(old4)==1
s=s.replace(old4,new4)
open(f,'w',encoding='utf-8').write(s)
EOF
node --check $F && echo ok; diff ../s3/mods_s3c/tm_O53_99_zzzzz3day.js $F 2>/dev/null | head; diff mods_s3c/tm_O53_99_zzzzz3day.js $F | head -20