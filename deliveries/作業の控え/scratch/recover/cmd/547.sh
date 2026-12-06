kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; python3 - <<'EOF'
p='s3_lib.js'; s=open(p).read()
s=s.replace("function items(st) {\n  const N = st.npb || {}, S = N.S || {}, X = {};",
"// opt.dropMs：エンジンの記憶（__hm）の中の、壁時計で計った時間の欄（キー ms）を比べない（ブラウザの時計は止められない：計画 L3。ヘッドレスは時計を固定するので使わない）\nconst dropMsKeys = o => JSON.parse(JSON.stringify(o === undefined ? null : o, (k, v) => (k === 'ms' && typeof v === 'number' ? undefined : v)));\nfunction items(st, opt) {\n  if (opt && opt.dropMs && st && st.npb && st.npb.__hm) st = { ...st, npb: { ...st.npb, __hm: dropMsKeys(st.npb.__hm) } };\n  const N = st.npb || {}, S = N.S || {}, X = {};")
s=s.replace("module.exports = { h, items, diffKeys, sameItems };","module.exports = { h, items, diffKeys, sameItems, dropMsKeys };")
open(p,'w').write(s)
p='s3_browser.js'; s=open(p).read()
s=s.replace("const cmp = (a, b) => { const A = { it: items(JSON.parse(a.json)),","const IT = j => items(JSON.parse(j), { dropMs: true });\nconst cmp = (a, b) => { const A = { it: IT(a.json),")
s=s.replace(", B = { it: items(JSON.parse(b.json)),",", B = { it: IT(b.json),")
s=s.replace("const lite = s => ({ it: items(JSON.parse(s.json)),","const lite = s => ({ it: IT(s.json),")
# rng after seed
s=s.replace("day(seed, K) { const G = window.__game; window.__reseed(seed); window.__rthrow","day(seed, K) { const G = window.__game; window.__reseed(seed); const rs = window.__rget(); window.__rthrow")
s=s.replace("return { draws: window.__rcnt - c0, threwAt: window.__rthrew ? window.__rthrew - c0 : 0, thrown, notes:","return { rngSeed: rs, rngEnd: window.__rget(), draws: window.__rcnt - c0, threwAt: window.__rthrew ? window.__rthrew - c0 : 0, thrown, notes:")
s=s.replace("async week(seed, K, days) { const G = window.__game, N = G.state.npb; window.__reseed(seed); window.__rthrow","async week(seed, K, days) { const G = window.__game, N = G.state.npb; window.__reseed(seed); const rs = window.__rget(); window.__rthrow")
s=s.replace("window.__rthrow = 0; return { draws: window.__rcnt - c0, threwAt:","window.__rthrow = 0; return { rngSeed: rs, rngEnd: window.__rget(), draws: window.__rcnt - c0, threwAt:")
s=s.replace("d.length === 0 && r.draws === 0 && s1.rng === s0.rng && i1.stop","d.length === 0 && r.draws === 0 && r.rngEnd === r.rngSeed && i1.stop")
s=s.replace("{ diff: d, draws: r.draws, rng: [s0.rng, s1.rng],","{ diff: d, draws: r.draws, rng: [r.rngSeed, r.rngEnd],")
open(p,'w').write(s)
p='s3_fault_hl.js'; s=open(p).read()
old="return { x, f0, f1: h(fs.readFileSync(fd)) }; };"
new="const j = JSON.parse(fs.readFileSync(fd, 'utf8')), stt = j.state || j; if (stt.npb) delete stt.npb.ilSave; return { x, f0, f1: h(fs.readFileSync(fd)), it: items(stt), rng: j.meta && j.meta.rng }; };"
assert old in s; s=s.replace(old,new)
old="rec(`C-2[${MODE}] K=${p.K}`, `AI DIRECT の advance 1日：${p.name}の途中でエラー（エンジンの中で受けとめる点）→ S2 の版と同じファイル`, a.x.ok === b.x.ok && a.f1 === b.f1, { ok: a.x.ok, beforeOk: b.x.ok, sameFile: a.f1 === b.f1 }); }"
new="const dI = sameItems(a.it, b.it); if (a.rng !== b.rng) dI.push('乱数'); rec(`C-2[${MODE}] K=${p.K}`, `AI DIRECT の advance 1日：${p.name}の途中でエラー（エンジンの中で受けとめる点）→ S2 の版の AI DIRECT と同じ状態・乱数（ファイルの版の表示などは比べない）`, a.x.ok === b.x.ok && dI.length === 0, { ok: a.x.ok, beforeOk: b.x.ok, diffItems: dI, sameFileBytes: a.f1 === b.f1 }); }"
assert old in s; s=s.replace(old,new)
open(p,'w').write(s)
EOF
node --check s3_lib.js && node --check s3_browser.js && node --check s3_fault_hl.js && echo OK; cat $S/work/s3/t/fhl_all.log