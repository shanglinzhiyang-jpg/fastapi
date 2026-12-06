kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; python3 - <<'EOF'
p='s2_probe.js'; s=open(p).read()
s=s.replace("console.log(JSON.stringify({ before, after }));", """const d1 = await p.evaluate(() => { const G = window.__game, N = G.state.npb; const s0 = (() => { try { return window.__tmEval('BP4').summary(); } catch (e) { return { err: String(e) }; } })(); if (N.mgr && N.mgr.hold) N.mgr.hold = 0; const done0 = N.S.done; G.soloNextDay(); G.morningNotes = []; const s1 = (() => { try { return window.__tmEval('BP4').summary(); } catch (e) { return { err: String(e) }; } })(); return { done0, done1: N.S.done, inst: window.__bp2.installed(), dec0: s0.decided, dec1: s1.decided, bp2n: window.__tmEval('BP2_S').n }; });
  console.log(JSON.stringify({ before, after, d1 }));""")
open(p,'w').write(s)
EOF
timeout 900 node s2_probe.js ../out/dot-npb.O57w.html ../out/r98/p61/three/s0.browser.json; timeout 900 node s2_probe.js ../out/dot-npb.O57v.html ../out/r98/p61/three/s0.browser.json