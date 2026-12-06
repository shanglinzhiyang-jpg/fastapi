kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; python3 - <<'EOF'
p='s3_x.js'; t=open(p,encoding='utf-8').read()
a="""  const ST = { 'physics-v1': variant(physJ, N => { delete N.bpExtras; }), shadow: variant(physJ, N => { N.bpMode = 'shadow'; N.bpModeVer = 'bp-1.0-p2'; delete N.bpExtras; }), legacy: variant(physJ, N => { delete N.bpMode; delete N.bpModeVer; delete N.bpExtras; }) };
  const Kof"""
b="""  const Kof"""
assert t.count(a)==1; t=t.replace(a,b)
a="""  const B = await boot(html); await ARM(B); const p = B.p;
"""
b="""  const B = await boot(html); await ARM(B); const p = B.p;
  const ver = await p.evaluate(() => window.__tmEval('BP2_VER').model); R.ver = ver;   // s3_browser と同じ作り方（shadow の版はページから読む）
  const ST = { 'physics-v1': variant(physJ, N => { delete N.bpExtras; }), shadow: variant(physJ, N => { N.bpMode = 'shadow'; N.bpModeVer = ver; delete N.bpExtras; }), legacy: variant(physJ, N => { delete N.bpMode; delete N.bpModeVer; delete N.bpExtras; }) };
"""
assert t.count(a)==1; t=t.replace(a,b)
open(p,'w',encoding='utf-8').write(t)
EOF
node --check s3_x.js && echo OK