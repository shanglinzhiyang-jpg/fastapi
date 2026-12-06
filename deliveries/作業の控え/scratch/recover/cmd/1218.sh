kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness && cp -p s3_b30.js bak_v3/s3_b30.js && python3 - <<'EOF'
p='s3_b30.js'; s=open(p,encoding='utf-8').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:60],s.count(a)); s=s.replace(a,b)
rep("    if (window.gc) window.gc(); const heap1 = performance.memory ? performance.memory.usedJSHeapSize : null;\n",
    "    const rngEnd = window.__rget(), drawsEnd = window.__rcnt - c0;   // 版3：乱数は30日の直後に記録（待ちの間の動きを入れない）\n"
    "    if (window.gc) window.gc(); const heap1 = performance.memory ? performance.memory.usedJSHeapSize : null;\n"
    "    // 版3（2026-12-06 測り方の直し M4・M1）：2秒待ち、1035 の記録の保存（保存を始めて10秒以内の 'saving'）が終わるまで最大8秒待ってから gc して測る（E-2 の判定はこの値。基準 +10% は変えない）\n"
    "    const tw = performance.now(); await new Promise(r => setTimeout(r, 2000)); const busy = () => { const A = G.state.npb && G.state.npb.ai1035Arc, now = Date.now(); return A && Array.isArray(A.g) ? A.g.filter(e => e && e.st === 'saving' && now - (+e.at || 0) < 18000).length : 0; };\n"
    "    while (busy() && performance.now() - tw < 8000) await new Promise(r => setTimeout(r, 50)); const left = busy(), waited = Math.round(performance.now() - tw);\n"
    "    if (window.gc) window.gc(); const heap2 = performance.memory ? performance.memory.usedJSHeapSize : null;\n")
rep("return { json: s.json, vol: JSON.stringify(s.vol), vol2, bpm: JSON.stringify(bpm), draws: window.__rcnt - c0, rng: window.__rget(), ms, heap0, heap1, stLen,",
    "return { json: s.json, vol: JSON.stringify(s.vol), vol2, bpm: JSON.stringify(bpm), draws: drawsEnd, rng: rngEnd, ms, heap0, heap1, heap2, left, waited, stLen,")
rep("heap0: r.heap0, heap1: r.heap1, stLen: r.stLen,", "heap0: r.heap0, heap1: r.heap1, heap2: r.heap2, left: r.left, waited: r.waited, stLen: r.stLen,")
rep("const dif = (a, b) => { const d = sameItems(a.it, b.it);", "const dif = (a, b) => { const d = sameItems(a.it, b.it); if (a.left || b.left) d.push('1035の記録の保存が終わらない');")
rep("C(`E-2[${M}]`, `${DAYS} 日のあとのヒープ（gc のあと）が、包みなしより +10% 以内（1日の写しの大きさ＝状態の JSON の長さも記録）`, Y.heap1 != null && Z.heap1 != null && Y.heap1 <= Z.heap1 * 1.10, { heapOnMB: +(Y.heap1 / 1048576).toFixed(1), heapOffMB: +(Z.heap1 / 1048576).toFixed(1), heapBeforeMB: +(X.heap1 / 1048576).toFixed(1), ratio: +(Y.heap1 / Z.heap1).toFixed(3),",
    "C(`E-2[${M}]`, `${DAYS} 日のあとのヒープ（2秒と保存の終わりを待って gc のあと：M4）が、包みなしより +10% 以内（gc 直後の値・1日の写しの大きさ＝状態の JSON の長さも記録）`, Y.heap2 != null && Z.heap2 != null && Y.heap2 <= Z.heap2 * 1.10, { heapOnMB: +(Y.heap2 / 1048576).toFixed(1), heapOffMB: +(Z.heap2 / 1048576).toFixed(1), heapBeforeMB: +(X.heap2 / 1048576).toFixed(1), ratio: +(Y.heap2 / Z.heap2).toFixed(3), atOnce: { on: +(Y.heap1 / 1048576).toFixed(1), off: +(Z.heap1 / 1048576).toFixed(1), before: +(X.heap1 / 1048576).toFixed(1) }, waited: [X.waited, Y.waited, Z.waited], left: [X.left, Y.left, Z.left],")
open(p,'w',encoding='utf-8').write(s); print('OK')
EOF
node --check s3_b30.js && echo SYNTAX_OK; sed -n 1,10p s3_b30.js | cut -c1-200