kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; M=$S/work/s3/mods_s3e/tm_O53_99_zzzzz3day.js; python3 - "$M" <<'EOF'
import sys
p=sys.argv[1]; s=open(p,encoding='utf8').read()
def rep(old,new):
    global s
    assert s.count(old)==1, old[:60]
    s=s.replace(old,new,1)
rep("const DAYTX_VER = 's3-daytx-3'; // 2：独立した審査の指摘 R3〜R5・R8〜R10 の直し（計画 7章）。3：開幕を待つ日の試合の数の比べ（G-4 の試験で見つけた）",
    "const DAYTX_VER = 's3-daytx-4'; // 2：独立した審査の指摘 R3〜R5・R8〜R10 の直し（計画 7章）。3：開幕を待つ日の試合の数の比べ（G-4 の試験で見つけた）。4：S3.1（計画 7.6）原因が物理の反映の失敗なら、前からある物理の失敗の記録 __bp4tx にも残し、題名を「物理エンジンのエラー」にする")
rep("  DAYTX.n++; DAYTX.lastRb = rec; DAYTX.log.push(rec); if (DAYTX.log.length > 20) DAYTX.log.shift();\n",
    "  DAYTX.n++; DAYTX.lastRb = rec; DAYTX.log.push(rec); if (DAYTX.log.length > 20) DAYTX.log.shift();\n"
    "  // S3.1（計画 7.6）：物理の反映の失敗（BP3_COMMIT）で取り消したときは、前からある物理の失敗の記録（__bp4tx：bp4TxDone と同じ形）にも残す。S3 の取り消しが外側で先にもどすので、内側の bp4TxRun は記録しない\n"
    "  if (rec.cause === 'BP3_COMMIT') { try { const r2 = { where: rec.where, at: rec.at, cause: rec.cause, msg: rec.msg, day: rec.day, y: rec.y, done: rec.done, lastDay: rec.lastDay, hmRestored: rec.hmRestored, halt: BP4TXF.depth > 0 }; BP4TXF.n++; BP4TXF.log.push(r2); if (BP4TXF.log.length > 20) BP4TXF.log.shift(); } catch (e) { } }\n")
rep("const daytxNote = rec => '【処理のエラー】\\n' + daytxLines(rec).join('\\n');",
    "const daytxTitle = rec => rec && rec.cause === 'BP3_COMMIT' ? '物理エンジンのエラー' : '処理のエラー'; // S3.1：原因が物理のときは前の版と同じ題名\nconst daytxNote = rec => '【' + daytxTitle(rec) + '】\\n' + daytxLines(rec).join('\\n');")
rep("sc.queue.push({ title: '処理のエラー', text: daytxLines(rec) });", "sc.queue.push({ title: daytxTitle(rec), text: daytxLines(rec) });")
open(p,'w',encoding='utf8').write(s)
EOF
diff $S/work/s3/mods_s3d/tm_O53_99_zzzzz3day.js $M | cut -c1-260; sed -n 78,80p $M | cut -c1-500