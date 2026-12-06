kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; python3 - <<'EOF'
p='/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/harness/s1_judge.js'
t=open(p,encoding='utf8').read()
old="""  C('S-3', ST.U, '3モードで同じ種の2回：専用の試験の結果なし。"""
new="""  // S-3 の専用の試験（s1rest.sh、2026-12-06 20:5x に追加：s1_stat.js を headless141・種41・3モードで2回ずつ。リーグの成績と、全試合の配球の記録のハッシュ）
  const s3 = {}; let s3all = true;
  for (const [m, k] of [['legacy', 'legacy'], ['shadow', 'shadow'], ['physics-v1', 'physics']]) { const a = rd(T + `/st3_141_${k}_r1.json`), b = rd(T + `/st3_141_${k}_r2.json`);
    const A = a && a.seeds && a.seeds[0], B2 = b && b.seeds && b.seeds[0];
    if (!A || !B2) { s3all = false; s3[m] = null; continue; }
    s3[m] = { stats: JSON.stringify(A.stats) === JSON.stringify(B2.stats), games: A.nGames === B2.nGames && JSON.stringify(A.games) === JSON.stringify(B2.games), nGames: [A.nGames, B2.nGames], sec: [A.sec, B2.sec] }; }
  if (s3all) C('S-3', Object.values(s3).every(x => x.stats && x.games && x.nGames[0] > 0) ? ST.P : ST.F, '3モードの再現性：S1 の版（headless141）で同じ種（41）の1シーズンを別のプロセスで2回。リーグの成績と、全試合の配球の記録のハッシュが完全に同じ', s3, ['legacy', 'shadow', 'physics'].flatMap(k => [`work/s1/t/st3_141_${k}_r1.json`, `work/s1/t/st3_141_${k}_r2.json`]));
  else C('S-3', ST.U, '3モードで同じ種の2回：専用の試験の結果なし。"""
assert old in t; t=t.replace(old,new,1)
old5="""  C('S-5', ST.U, 'same_hl・state_hash を S1 の版で：結果なし');"""
new5="""  // S-5（s1rest.sh、2026-12-06 20:5x に追加）：same_hl（headless141 と headless140）と、ブラウザとヘッドレスの10日（O57w と headless141・legacy）。描く・描かないは Z-9
  const sh1 = rdt(T + '/same_hl_141_140.log'), eq1 = rd(T + '/eq10_141.json');
  if (!sh1 || !eq1 || !/SAME-ALL (PASS|FAIL)/.test(sh1)) C('S-5', ST.U, 'same_hl・state_hash を S1 の版で：結果なし（same_hl_141_140.log・eq10_141.json）', { same_hl: !!sh1, eq10: !!eq1 }, ['work/s1/t/same_hl_141_140.log', 'work/s1/t/eq10_141.json']);
  else C('S-5', /SAME-ALL PASS/.test(sh1) && eq1.same === true && !(eq1.headlessErrors || []).length && !(eq1.browserErrors || []).length ? ST.P : ST.F, 'S1 の版：same_hl（headless141 と headless140 で 2004年・2011年の1シーズンずつ）が SAME-ALL PASS、ブラウザ O57w とヘッドレス headless141 の10日（legacy）が同じ。描く・描かないの state_hash は Z-9',
    { same_hl: sh1.split('\\n').filter(l => /^\\{|SAME-ALL/.test(l)).map(l => l.slice(0, 200)), eq10: { same: eq1.same, days: eq1.days, diff: (eq1.diff || []).slice(0, 5), mode: eq1.phys && eq1.phys.mode, errors: [(eq1.headlessErrors || []).length, (eq1.browserErrors || []).length] } }, ['work/s1/t/same_hl_141_140.log', 'work/s1/t/eq10_141.json']);"""
assert old5 in t; t=t.replace(old5,new5,1)
open(p,'w',encoding='utf8').write(t); print('ok')
EOF
node --check s1_judge.js && echo CHECK_OK && node s1_judge.js 2>&1 | grep -E "^(PASS|FAIL|INFO|未確認) (B-2|B-6|S-3|S-5)" | cut -c1-200