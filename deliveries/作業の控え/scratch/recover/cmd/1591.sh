kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; F=$S/out/r101f; T=$(date '+%Y-%m-%d %H:%M'); python3 - "$S/harness/s3_bp4rec.js" "$S/harness/s3_31.js" "$T" <<'EOF'
import sys
src,dst,T=sys.argv[1],sys.argv[2],sys.argv[3]
s=open(src,encoding='utf8').read()
head=f"""// 修正版 S3.1 の S31-2（計画 7.6.3。コードの前に書いた基準のまま）。{T}。s3_bp4rec.js（S3 の診断）を元に、判定をつけた。
// ブラウザ physics-v1：物理の反映の失敗（BP4.inject('commit')）と、物理でないエラー（farmSim を「元を呼んでから1回だけ投げる」関数にする：[farm] sim）を、
// ホストの1日（G.soloNextDay）と「次の日へ ▶ 1週間」（soloNext 7）で起こす。
// 物理：__daytx の取り消し＋1・__bp4tx の数＋1（原因 BP3_COMMIT）・題名「物理エンジンのエラー」・状態が始める前と同じ。物理でない：__bp4tx の数は変わらない・題名「処理のエラー」・状態が同じ。
// node s3_31.js <html> <physics-v1 の状態.json> <out.json>
"""
# replace header comment lines (first 5 lines)
lines=s.split('\n')
body='\n'.join(lines[5:])
body=body.replace("const R = { html: path.basename(html), runs: [] }, put = () => fs.writeFileSync(outF, JSON.stringify(R, null, 1));",
 "const R = { html: path.basename(html), runs: [], checks: [] }, put = () => fs.writeFileSync(outF, JSON.stringify(R, null, 1));")
body=body.replace("for (const how of ['ホストの1日（G.soloNextDay）', '次の日へ ▶ 1週間（soloNext 7）']) {",
 "for (const cause of ['物理（BP3_COMMIT）', '物理でない（[farm] sim）']) for (const how of ['ホストの1日（G.soloNextDay）', '次の日へ ▶ 1週間（soloNext 7）']) {")
body=body.replace("}, [physJ, how]);", "}, [physJ, how, cause]);")
body=body.replace("const v = await p.evaluate(async ([j, how]) => {", "const v = await p.evaluate(async ([j, how, cause]) => {")
body=body.replace("window.__tmEval('BP4').inject('commit'); window.__reseed('day');",
 "if (cause.startsWith('物理（')) window.__tmEval('BP4').inject('commit'); else window.__tmEval('(() => { const o = farmSim; let c = 0; farmSim = function () { const r = o.apply(this, arguments); if (++c === 1) { farmSim = o; throw new Error(\"S3.1 試験のエラー（farmSim のあと）\"); } return r; }; window.__s31undo = () => { farmSim = o; }; })()'); window.__reseed('day');")
body=body.replace("const post = cap(), d1 = window.__daytx.info(), t1 = window.__bp4tx.info(), consumed = window.__tmEval('BP4_S').inject === null;",
 "try { window.__s31undo && window.__s31undo(); } catch (e) { } try { window.__tmEval('BP4').inject(null); } catch (e) { }\n      const post = cap(), d1 = window.__daytx.info(), t1 = window.__bp4tx.info(), consumed = window.__tmEval('BP4_S').inject === null;")
body=body.replace("return { how, consumed,", "return { how, cause, ver: window.__daytx.info().ver, consumed,")
body=body.replace("v.errs = errs.slice(0, 3); R.runs.push(v); put(); console.log(JSON.stringify(v).slice(0, 1500)); await b.close();",
 """v.errs = errs.slice(0, 3); R.runs.push(v);
    const phys = cause.startsWith('物理（'), titles = (v.queue || []).map(q => q.title).concat((v.morning || []).map(t => (/^【(.+?)】/.exec(t) || [])[1]).filter(Boolean)), want = phys ? '物理エンジンのエラー' : '処理のエラー', last = v.daytx.last || {};
    const ok = v.same && v.daytx.n[1] === v.daytx.n[0] + 1 && last.kind === 'rollback' && (phys ? last.cause === 'BP3_COMMIT' : last.cause === '[farm] sim') && titles.length === 1 && titles[0] === want
      && (phys ? (v.bp4tx.n[1] === v.bp4tx.n[0] + 1 && v.bp4tx.log.length === 1 && v.bp4tx.log[0].cause === 'BP3_COMMIT') : v.bp4tx.n[1] === v.bp4tx.n[0]);
    R.checks.push({ id: `S31-2[${cause}・${how}]`, d: `physics-v1・${how}で${cause}のエラー：__daytx の取り消し＋1、${phys ? '__bp4tx の数＋1（原因 BP3_COMMIT）、題名「物理エンジンのエラー」' : '__bp4tx の数は変わらない、題名「処理のエラー」'}、状態が始める前と同じ`, st: ok ? 'PASS' : 'FAIL', v: { ver: v.ver, same: v.same, day: v.day, daytx: v.daytx.n, cause: last.cause, bp4tx: v.bp4tx.n, bp4cause: (v.bp4tx.log[0] || {}).cause || null, titles, said: v.said } });
    console.log(ok ? 'PASS' : 'FAIL', cause, how, JSON.stringify(v).slice(0, 900)); put(); await b.close();""")
body=body.replace("console.log('DONE'); process.exit(0);", "const nf = R.checks.filter(c => c.st === 'FAIL').length; console.log(`SUMMARY pass ${R.checks.length - nf} fail ${nf}`); put(); process.exit(0);")
open(dst,'w',encoding='utf8').write(head+body)
EOF
node --check $S/harness/s3_31.js && echo OK; grep -c "S31-2\|__s31undo\|cause" $S/harness/s3_31.js