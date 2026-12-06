kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness && cp s3_b30.js ../work/s3/s3_b30.v1.bak && python3 - <<'EOF'
import re
p='s3_b30.js'; s=open(p,encoding='utf8').read()
old="    return { json: s.json, vol: JSON.stringify(s.vol),"
new="""    // 版2（2026-12-06 15:40）：S3 は hmVolatile の写しに K68_BUF・KMB を足すので、写しの文字を版どうしで比べると形のちがいだけで一致しない。
    //   両方の版で同じ項目（元の4項目＋K68_BUF と KM_BATCH を直接読む）を比べる（vol2）。vol は参考に残す
    let vol2 = null; try { const V0 = window.__tmEval('hmVolatile')() || {}; const ev = n => { try { return window.__tmEval(n); } catch (e) { return undefined; } }; const KB = ev('KM_BATCH');
      vol2 = JSON.stringify({ CR_BUF: V0.CR_BUF, K69_BUF: V0.K69_BUF, HRD_Q: V0.HRD_Q, AWX_G: V0.AWX_G ? [...V0.AWX_G.entries()] : null, K68_BUF: ev('K68_BUF'), KMB: KB && Array.isArray(KB.games) ? { n: KB.games.length, line: KB.line } : null }); } catch (e) { vol2 = 'ERR ' + e.message; }
    return { json: s.json, vol: JSON.stringify(s.vol), vol2,"""
assert old in s; s=s.replace(old,new,1)
old2="const out = { it: items(JSON.parse(r.json), { dropMs: true }), vol: h(r.vol),"
new2="const out = { it: items(JSON.parse(r.json), { dropMs: true }), vol: h(r.vol), vol2: h(r.vol2), vol2Err: /^ERR/.test(r.vol2 || '') ? r.vol2 : null,"
assert old2 in s; s=s.replace(old2,new2,1)
old3="const dif = (a, b) => { const d = sameItems(a.it, b.it); if (a.vol !== b.vol) d.push('エンジンの一時記憶');"
new3="const dif = (a, b) => { const d = sameItems(a.it, b.it); if (a.vol2Err || b.vol2Err || a.vol2 !== b.vol2) d.push('エンジンの一時記憶');"
assert old3 in s; s=s.replace(old3,new3,1)
open(p,'w',encoding='utf8').write(s)
EOF
node --check s3_b30.js && grep -n "Map\b" s3_lib.js | head -3; grep -n "^const h\b\|h = \|function h(" s3_lib.js | head