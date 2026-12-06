kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness && python3 - <<'EOF'
p='ci4_memo.js'; s=open(p,encoding='utf-8').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(a[:60],s.count(a)); s=s.replace(a,b)
rep("const days = +(opt('days') || 40); const r = await H.run({ command: 'simulateDays', args: { days } }); R.data.sim = { ok: r.ok !== false, err: r.error || null, days }; R.input = 'new G ' + M + ' ' + days + '日'; }",
    "const games = +(opt('games') || 30); const r = await H.run({ command: 'advanceGames', args: { n: games } }); R.data.sim = { ok: r.ok !== false, err: r.error || null, games }; R.input = 'new G ' + M + ' ' + games + '試合'; }")
rep("// node ci4_memo.js <headlessDir> <out.json> (--save <save.json> | --mode <legacy|shadow|physics-v1> [--days 40] [--seed 31])",
    "// node ci4_memo.js <headlessDir> <out.json> (--save <save.json> | --mode <legacy|shadow|physics-v1> [--games 30] [--seed 31])")
rep("//   M-4 記録がふえたら（1日進めたら）、メモありとなし（正本）が同じ（古い値を使わない）。", "//   M-4 記録がふえたら（1試合進めたら）、メモありとなし（正本）が同じ（古い値を使わない）。")
rep("""  const fp = async () => { const s = await H.run({ command: 'saveText', args: {} }).catch(e => ({ error: String(e) })); let rng = null, clk = null; try { rng = H.w.__rget ? H.w.__rget() : null; } catch (e) { } try { clk = H.w.Date.now(); } catch (e) { }
    return { save: hh(s && (s.text || s.data || s)), rng, clk }; };""",
"""  const fp = async () => ({ save: hh(H.saveText()), rng: String(H._rngState()), clk: String(H.w.__detGet ? H.w.__detGet() : null) });""")
rep("const r = await H.run({ command: 'simulateDays', args: { days: 1 } });", "const r = await H.run({ command: 'advanceGames', args: { n: 1 } });")
rep("C('M-4', '1日進めて記録がふえたあと、", "C('M-4', '1試合進めて記録がふえたあと、")
open(p,'w',encoding='utf-8').write(s); print('OK')
EOF
node --check ci4_memo.js && echo SYNTAX_OK