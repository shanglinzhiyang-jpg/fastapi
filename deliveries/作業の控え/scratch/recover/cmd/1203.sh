kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/work/ci4/src && python3 - <<'EOF'
p='memo_ci4.js'; s=open(p,encoding='utf-8').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n, (a[:60], s.count(a)); s=s.replace(a,b)
rep("// C3：消すのは時間だけ。上限 CI4_MEMO.max 件（全部の合計）を超えたら全部消す（いちばん単純な方式）。recent の鍵の値は1組だけ持つ（新しい鍵が来たら入れかえる）。",
    "// C3：消すのは時間だけ。上限 CI4_MEMO.max 件（全部の合計）を超えたら全部消す（いちばん単純な方式）。recent の鍵の値は、検査と反復でそれぞれ1組だけ持つ（新しい鍵が来たら入れかえる）。")
rep("byC: new WeakMap(), rec: null };", "byC: new WeakMap(), rec: { audit: null, repeat: null } };")
rep("function ci4MemoPurge() { CI4_MEMO.byC = new WeakMap(); CI4_MEMO.rec = null; CI4_MEMO.n = 0; CI4_MEMO.purge++; }",
    "function ci4MemoPurge() { CI4_MEMO.byC = new WeakMap(); CI4_MEMO.rec = { audit: null, repeat: null }; CI4_MEMO.n = 0; CI4_MEMO.purge++; }")
rep("rec: CI4_MEMO.rec ? CI4_MEMO.rec.m.size : 0, recKeyLen: CI4_MEMO.rec ? CI4_MEMO.rec.key.length : 0 }; }",
    "rec: Object.fromEntries(Object.entries(CI4_MEMO.rec).map(([k, r]) => [k, r ? { n: r.m.size, keyLen: r.key.length } : null])) }; }")
rep("""const ci4MemoRec = (key, sub, calc) => {
  if (ci4MemoOff() || key == null || sub == null) { CI4_MEMO.skip++; return calc(); }
  if (CI4_MEMO.rec && CI4_MEMO.rec.key === key && CI4_MEMO.rec.m.has(sub)) { CI4_MEMO.hit++; return CI4_MEMO.rec.m.get(sub); }
  const v = ci4Freeze(calc()); CI4_MEMO.miss++;
  if (!CI4_MEMO.rec || CI4_MEMO.rec.key !== key) { if (CI4_MEMO.rec) CI4_MEMO.n -= CI4_MEMO.rec.m.size; CI4_MEMO.rec = { key, m: new Map() }; }
  if (CI4_MEMO.n + 1 > CI4_MEMO.max) { ci4MemoPurge(); CI4_MEMO.rec = { key, m: new Map() }; }
  CI4_MEMO.rec.m.set(sub, v); CI4_MEMO.n++; return v;
};""", """const ci4MemoRec = (slot, key, sub, calc) => {
  if (ci4MemoOff() || key == null || sub == null) { CI4_MEMO.skip++; return calc(); }
  let r = CI4_MEMO.rec[slot]; if (r && r.key === key && r.m.has(sub)) { CI4_MEMO.hit++; return r.m.get(sub); }
  const v = ci4Freeze(calc()); CI4_MEMO.miss++;
  if (!r || r.key !== key) { if (r) CI4_MEMO.n -= r.m.size; r = CI4_MEMO.rec[slot] = { key, m: new Map() }; }
  if (CI4_MEMO.n + 1 > CI4_MEMO.max) { ci4MemoPurge(); r = CI4_MEMO.rec[slot] = { key, m: new Map() }; }
  r.m.set(sub, v); CI4_MEMO.n++; return v;
};""")
rep("return ci4MemoRec(ci4MemoRecKey(N, rec), 'audit\\u0004' + ko,", "return ci4MemoRec('audit', ci4MemoRecKey(N, rec), 'audit\\u0004' + ko,")
rep("return ci4MemoRec(rj == null ? null : 'R\\u0003' + rj, 'repeat\\u0004' + ko,", "return ci4MemoRec('repeat', rj, 'repeat\\u0004' + ko,")
open(p,'w',encoding='utf-8').write(s); print('OK')
EOF
grep -n "ci4MemoRec(" memo_ci4.js | cut -c1-160