kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; cp s3_review_hl.js $S/work/s3/s3_review_hl.v1.bak; python3 - <<'EOF'
p='/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/harness/s3_review_hl.js'
s=open(p,encoding='utf-8').read()
n=0
def rep(a,b):
    global s,n
    assert s.count(a)==1,(a[:80],s.count(a)); s=s.replace(a,b); n+=1
rep("""  // ---- G-1：試合采配の最後の1日のエラー ----
  { const C = await load(DA, base);""","""  // ---- G-1：試合采配の最後の1日のエラー ----
  // 版2（試験の直し）：base の日は自分の試合のあとにもう1節残っていて（pend 2）、試合のあとの1日の処理（_liveEnd の _day）が動かず、注入が届かなかった。
  //   自分の試合がその日の最後の節（pend 1）になる所まで、直した版の試合采配（自動）で進めて、その状態を G-1 の始まりにする（8 試合まで）。
  let g1base = base, g1find = [];
  for (let t = 0; t < 8; t++) { const H = await load(DA, g1base); const a = await H.run({ command: 'liveStart', args: { notify: 'start' } }); const pd = H._live ? H._live.pend : null; g1find.push({ t, ok: a.ok, done: !!a.done, pend: pd });
    if (a.ok && !a.done && pd === 1) break; if (a.ok && !a.done) await H.run({ command: 'liveCommand', args: { command: { auto: 'both' } } }); else if (!a.ok) break;
    const f = path.join(wdir, 'g1_' + t + '.json'); const x = await H.run({ command: 'exportSave', args: { path: f } }); if (!x.ok) break; g1base = f; }
  rec(`G-1[${MODE}] 始まりの状態`, '自分の試合がその日の最後の節（pend 1）になる所を探した', null, { find: g1find, base: path.basename(g1base) });
  { const base = g1base; const C = await load(DA, base);""")
old6="""      const H = await load(D, base); const s0 = fin(H); H._act(); H.w.__injF = 0;
      H.ev('(() => { const ok = kmPlayOne; let inK = 0; kmPlayOne = function () { inK++; try { return ok.apply(this, arguments); } finally { inK--; } }; const rule = [/./, () => { if (inK > 0 && !window.__injF) { window.__injF = 1; throw new Error("S3 試験のエラー（kmPlayOne の中の evDispatch）"); } return null; }]; EV_RULES.unshift(rule); window.__injU = () => { kmPlayOne = ok; const i = EV_RULES.indexOf(rule); if (i >= 0) EV_RULES.splice(i, 1); }; })()');
      const r = await H.run(CMD); H._act(); try { H.w.__injU(); } catch (e) { } const fired = H.w.__injF; const s1 = fin(H), d = eqFin(s0, s1);"""
new6="""      // 版2（試験の直し）：evDispatch は見出し（【…】）のある知らせがある日だけ規則を見る。1回では届かなかったので、届くまで（40回まで）くりかえす
      const H = await load(D, base); let s0 = null, r = null, fired = 0, tries = 0;
      for (tries = 0; tries < 40 && !fired; tries++) { s0 = fin(H); H._act(); H.w.__injF = 0;
        H.ev('(() => { const ok = kmPlayOne; let inK = 0; kmPlayOne = function () { inK++; try { return ok.apply(this, arguments); } finally { inK--; } }; const rule = [/./, () => { if (inK > 0 && !window.__injF) { window.__injF = 1; throw new Error("S3 試験のエラー（kmPlayOne の中の evDispatch）"); } return null; }]; EV_RULES.unshift(rule); window.__injU = () => { kmPlayOne = ok; const i = EV_RULES.indexOf(rule); if (i >= 0) EV_RULES.splice(i, 1); }; })()');
        r = await H.run(CMD); H._act(); try { H.w.__injU(); } catch (e) { } fired = H.w.__injF; if (!fired && !r.ok) break; }
      const s1 = fin(H), d = eqFin(s0, s1);"""
rep(old6,new6)
rep("""'kmPlayOne の中で evDispatch が見出しのある知らせを配らなかった（注入が届かない。監督モードで N.me が無いと evDispatch はすぐ返す）', null, { ok: r.ok, me: !!(H._N() && H._N().me) });""",
    """'kmPlayOne の中で evDispatch が見出しのある知らせを配らなかった（40回まで。注入が届かない。監督モードで N.me が無いと evDispatch はすぐ返す）', null, { ok: r.ok, err: em(r), tries, me: !!(H._N() && H._N().me) });""")
rep("""nm === '直した版' ? pass : null, { r: em(r), evd, diffItems: d });""","""nm === '直した版' ? pass : null, { r: em(r), evd, tries, diffItems: d });""")
open(p,'w',encoding='utf-8').write(s); print('edits',n)
EOF
node --check s3_review_hl.js && echo OK