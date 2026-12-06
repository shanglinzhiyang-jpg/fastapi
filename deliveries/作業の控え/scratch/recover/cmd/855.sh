kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; cp s3_review_br.js $S/work/s3/s3_review_br.v1.bak; python3 - <<'EOF'
p='/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/harness/s3_review_br.js'
s=open(p,encoding='utf-8').read()
n=0
def rep(a,b):
    global s,n
    assert s.count(a)==1,(a[:80],s.count(a)); s=s.replace(a,b); n+=1
rep("return { day: G.state.day, lastDay: N.lastDay, done: S.done,","return { day: G.state.day, lastDay: N.lastDay, done: S ? S.done : null,")
# G-3: cases; error run first, then control pressing the same number of calendar days
old_start="      for (const n of [2, 3]) {\n        await E(B, j => window.__g.open(j), ST); const ctl = await E(B, d => window.__g.press('g3', d, true), n); await B.p.waitForTimeout(600); const repC = await E(B, () => window.__g.rep()), arcC = await E(B, () => window.__g.arc());\n        await E(B, j => window.__g.open(j), ST); const c0 = await E(B, () => window.__g.cnt()); await E(B, x => window.__g.inject(x[0], x[1]), ['HOOK:last', n]);\n        const r = await E(B, () => window.__g.press('g3', 7, true)); const fired = await E(B, () => window.__g.injEnd()); await B.p.waitForTimeout(600); const c1 = await E(B, () => window.__g.cnt()), repE = await E(B, () => window.__g.rep()), arcE = await E(B, () => window.__g.arc());"
new_start="""      // 版2（試験の直し）：ホストの1日（soloNextDay）はカレンダーで3日ぶん。1週間で押すとホストの1日は2回だけなので、「3回目」のエラーは1週間では起きない
      //   （前の版の試験は 3 回目に入れて、一度も投げずに終わった）。ホストの1日の何回目かで入れ、対照は「エラーの回で進んだカレンダーの日数」を1回で押す。
      for (const [fn, n, days] of [['HOOK:last', 2, 7], ['HOOK:last', 3, 30], ['processDay', 2, 7]]) {
        await E(B, j => window.__g.open(j), ST); const cal0 = await E(B, () => window.__g.cal()), rep0 = await E(B, () => window.__g.rep()); const c0 = await E(B, () => window.__g.cnt()); await E(B, x => window.__g.inject(x[0], x[1]), [fn, n]);
        const r = await E(B, d => window.__g.press('g3', d, true), days); const fired = await E(B, () => window.__g.injEnd()); await B.p.waitForTimeout(600); const c1 = await E(B, () => window.__g.cnt()), repE = await E(B, () => window.__g.rep()), arcE = await E(B, () => window.__g.arc()); const pDays = Math.round((await E(B, () => window.__g.cal())) - cal0);
        let ctl = { queue: [] }, repC = rep0, arcC = null; await E(B, j => window.__g.open(j), ST);
        if (pDays > 0) { ctl = await E(B, d => window.__g.press('g3', d, true), pDays); await B.p.waitForTimeout(600); repC = await E(B, () => window.__g.rep()); }
        arcC = await E(B, () => window.__g.arc());"""
rep(old_start,new_start)
rep("C(`G-3${tag} ${n}日目`, `監督の1週間の ${n} 日目の毎日の処理（最後の HOOKS）でエラー → まとめ（N.mgr.rep）とまとめの窓が、終わった ${n - 1} 日の分だけ（同じ日数で止めた対照と同じ）`, fixed ? (fired === 1 && rb >= 1 && same && sumE === sumC) : null, { fired,",
    "C(`G-3${tag} ${fn}#${n}／${days}日`, `監督の${days === 7 ? '1週間' : '1か月'}で、ホストの1日の ${n} 回目の${fn === 'processDay' ? '1日の処理（processDay）' : '毎日の処理（最後の HOOKS）'}でエラー → まとめ（N.mgr.rep）とまとめの窓が、終わった日の分だけ（エラーの回と同じカレンダーの日数で止めた対照と同じ）`, fixed ? (fired === 1 && rb >= 1 && same && sumE === sumC) : null, { fired, pDays,")
rep("if (n === 2) C(`G-9${tag}`,","if (fn === 'HOOK:last' && n === 2) C(`G-9${tag}`,")
# G-7 week: processDay #2 (inside the 2nd host day of the week)
rep("await E(B, x => window.__g.inject(x[0], x[1]), ['HOOK:last', 3]); const r = await E(B, () => window.__g.press('g7', 7, true));",
    "await E(B, x => window.__g.inject(x[0], x[1]), ['processDay', 2]); const r = await E(B, () => window.__g.press('g7', 7, true));")
rep("C(`G-7${tag} 1週間`, '1週間の3日目のエラーのあとの画面の文：進んだ日数（カレンダーの差）と取り消し',",
    "C(`G-7${tag} 1週間`, '1週間の途中（ホストの1日の2回目＝カレンダーの4〜6日目）のエラーのあとの画面の文：進んだ日数（カレンダーの差）と取り消し',")
# G-6b: retry over days until a headline notice reaches evDispatch inside kmPlayOne
old6="""      { await E(B, j => window.__g.open(j), ST); const tp = await E(B, () => window.__g.toPend('two'));
        if (!tp) C(`G-6b${tag}`, '2節以上残っている朝が見つからない（試験できない）', null, {});
        else { const s0 = await E(B, () => window.__g.snap()), c0 = await E(B, () => window.__g.cnt()), me = (await E(B, () => window.__g.st())).me; await E(B, () => window.__g.injEvd());
          const r = await E(B, () => { const G = window.__game, sc = window.__g.mkSc(); let ok = null; try { ok = window.__tmEval('kmPlayOne')(sc, G, G.state.npb); } catch (e) { ok = 'throw ' + e.message; } return { ok, said: sc.said }; });
          const fired = await E(B, () => window.__g.injEnd()); const s1 = await E(B, () => window.__g.snap()), c1 = await E(B, () => window.__g.cnt()), d = cmp(s0, s1);"""
new6="""      // 版2（試験の直し）：evDispatch は見出し（【…】）のある知らせがある日だけ規則を見る。1回だけでは届かなかったので、届くまで（40回まで）「次の試合へ」をくりかえす
      { await E(B, j => window.__g.open(j), ST); let tp = null, s0 = null, c0 = null, me = null, r = null, fired = 0, tries = 0;
        for (tries = 0; tries < 40 && !fired; tries++) { tp = await E(B, () => window.__g.toPend('two')); if (!tp) break;
          s0 = await E(B, () => window.__g.snap()); c0 = await E(B, () => window.__g.cnt()); me = (await E(B, () => window.__g.st())).me; await E(B, () => window.__g.injEvd());
          r = await E(B, () => { const G = window.__game, sc = window.__g.mkSc(); let ok = null; try { ok = window.__tmEval('kmPlayOne')(sc, G, G.state.npb); } catch (e) { ok = 'throw ' + e.message; } return { ok, said: sc.said }; });
          fired = await E(B, () => window.__g.injEnd()); }
        if (!tp && !fired) C(`G-6b${tag}`, '2節以上残っている朝が見つからない（試験できない）', null, { tries });
        else { const s1 = await E(B, () => window.__g.snap()), c1 = await E(B, () => window.__g.cnt()), d = cmp(s0, s1);"""
rep(old6,new6)
rep("if (!fired) C(`G-6b${tag}`, 'kmPlayOne の中で evDispatch が見出しのある知らせを配らなかった（注入が届かない）', null, { me, r });",
    "if (!fired) C(`G-6b${tag}`, 'kmPlayOne の中で evDispatch が見出しのある知らせを配らなかった（40回まで。注入が届かない）', null, { me, r, tries });")
rep("fixed ? d.length === 0 && c1.n - c0.n >= 1 && c1.evd - c0.evd >= 1 : null, { me, r, cnt:","fixed ? d.length === 0 && c1.n - c0.n >= 1 && c1.evd - c0.evd >= 1 : null, { me, r, tries, cnt:")
open(p,'w',encoding='utf-8').write(s); print('edits',n)
EOF
node --check s3_review_br.js && echo OK