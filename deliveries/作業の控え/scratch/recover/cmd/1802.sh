kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; cp s1_judge.js s1_judge.js.bak_2045; python3 - <<'EOF'
p='/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/harness/s1_judge.js'
t=open(p,encoding='utf8').read()
old_b2="""C('B-2[shadow]', ST.U, 'O57v と S1B のオフをまたぐ比べ（shadow）は走らせていない（dr_140 は legacy だけ。dr_141_sh は S1 の版だけ）。参考：B-4 の shadow のセーブ（3日）は3つの版で同じ');
C('B-2[physics-v1]', ST.U, 'O57v と S1B のオフをまたぐ比べ（physics-v1）は走らせていない。参考：B-4 の physics-v1 のセーブ2つ（3日）は3つの版で同じ');"""
new_b2="""// B-2 の shadow・physics-v1（s1rest.sh、2026-12-06 20:5x に追加：同じ s1_dr.js を headless140 と headless141b で、base_sh・base_ph から）
for (const [m, k] of [['shadow', 'sh'], ['physics-v1', 'ph']]) { const v = rd(T + `/dr_140_${k}.json`), b = rd(T + `/dr_141b_${k}.json`);
  if (!v || !b || !v.after || !b.after || !v.afterP || !b.afterP) { C(`B-2[${m}]`, ST.U, `O57v と S1B のオフをまたぐ比べ（${m}）：結果なし（dr_140_${k}.json・dr_141b_${k}.json）`); continue; }
  const pts = { opening: [v.opening.save, b.opening.save], after2d: [v.after.save, b.after.save], openingP: [v.openingP, b.openingP], after2dP: [v.afterP, b.afterP] };
  const okLog = [v, b].every(j => (j.logU || []).every(x => x[0]) && (j.logP || []).every(x => x[0]));
  const ok = okLog && Object.values(pts).every(([x, y]) => eqRun(x, y));
  C(`B-2[${m}]`, ok ? ST.P : ST.F, `O57v と S1B：${m} のシーズンの終わりのセーブ → オフ → 開幕 → 2日で、plog・乱数・時計・ドラフトの記録を除いた state が完全に同じ（常駐と読みなおしの両方）`,
    Object.assign({ commandsOk: okLog }, Object.fromEntries(Object.entries(pts).map(([kk, [x, y]]) => [kk, { state: [x.state, y.state], stateNoDr: [x.stateNoDr, y.stateNoDr], plog: x.plog === y.plog, rng: x.rng === y.rng, clock: x.clock === y.clock }]))), [`work/s1/t/dr_140_${k}.json`, `work/s1/t/dr_141b_${k}.json`]); }"""
assert old_b2 in t; t=t.replace(old_b2,new_b2)
old_b6="""C('B-6', ST.U, 'ドラフトの画面・命令（指名の一覧・交渉・ドラフト通信簿・AI DIRECT COMMAND の draft）：結果のファイルが無い（試験を走らせていない）');"""
new_b6="""// B-6（s1_b6.js、2026-12-06 20:5x に作った道具。基準は計画の B-6 のまま）
{ const B6 = { v: rd(T + '/b6_140.json'), b: rd(T + '/b6_141b.json'), s: rd(T + '/b6_141.json') }, src = ['work/s1/t/b6_140.json', 'work/s1/t/b6_141b.json', 'work/s1/t/b6_141.json'];
  const done = j => j && !j.err && Array.isArray(j.U) && Array.isArray(j.P) && j.U.length > 2 && j.U.length === j.P.length;
  if (!done(B6.v) || !done(B6.b)) C('B-6', ST.U, 'ドラフトの画面・命令：結果なし、または途中で止まった（b6_140.json・b6_141b.json）', { v: B6.v && (B6.v.err || (B6.v.U || []).length), b: B6.b && (B6.b.err || (B6.b.U || []).length) }, src);
  else {
    const J = x => JSON.stringify(x === undefined ? null : x);
    const cmdBody = c => { if (!c) return null; const o = JSON.parse(JSON.stringify(c)); delete o.revision; return o; };
    const viewOf = r => ({ tab: r.tab, list: r.list, cmd: cmdBody(r.cmd), sdraft: r.sdraft });
    const keys = ['tab', 'list', 'cmd', 'sdraft'];
    // (1) 読むだけ・エラーなし・命令が ok で readOnly
    const ro = {}; for (const [k, j] of Object.entries(B6)) if (done(j)) ro[k] = { readChanged: [...j.U, ...j.P].filter(r => r.readChanged).map(r => r.tag), errs: [...j.U, ...j.P].filter(r => r.tabErr || r.listErr || r.sdraftErr || !r.cmdOk || !r.cmdReadOnly).map(r => r.tag) };
    const roOk = Object.values(ro).every(x => !x.readChanged.length && !x.errs.length);
    // (2) 止まった日が同じ（版どうし・常駐と読みなおし）
    const days = j => j.U.map(r => r.date).join(','), daysP = j => j.P.map(r => r.date).join(',');
    const sameDays = days(B6.v) === days(B6.b) && days(B6.b) === daysP(B6.b) && days(B6.v) === daysP(B6.v);
    // (3) 命令の戻り値＝一覧の関数の値（命令が足す phase・list・readOnly と、命令が消す ok を除く）
    const cmdEqList = j => j.U.concat(j.P).every(r => { if (!r.list || !r.list.ok) return true; const c = r.cmd || {}; return Object.keys(r.list).filter(k => k !== 'ok').every(k => J(c[k]) === J(r.list[k])); });
    // (4) S1B：常駐と読みなおしで、表示・戻り値が同じ（記録の時点の値）
    const uvp = j => { const d = []; j.U.forEach((r, i) => { const p = j.P[i]; for (const k of keys) if (J(viewOf(r)[k]) !== J(viewOf(p)[k])) d.push(r.tag + ':' + k); }); return d; };
    const uvpB = uvp(B6.b), uvpV = uvp(B6.v);
    // (5) O57v と S1B（常駐）：同じ。ちがう所は、O57v の常駐と読みなおしがちがう所（共有のせいで常駐だけ値が変わった所）で、S1B が読みなおしの値と同じこと
    const vb = [], unexplained = []; B6.v.U.forEach((r, i) => { const b = B6.b.U[i], vp = B6.v.P[i], bp = B6.b.P[i]; for (const k of keys) { const a = J(viewOf(r)[k]), c = J(viewOf(b)[k]); if (a === c) continue; vb.push(r.tag + ':' + k); const expl = J(viewOf(vp)[k]) !== a && c === J(viewOf(bp)[k]); if (!expl) unexplained.push(r.tag + ':' + k); } });
    // (6) S1（headless141）と S1B：同じ（参考）
    const sb = done(B6.s) ? B6.s.U.map((r, i) => keys.filter(k => J(viewOf(r)[k]) !== J(viewOf(B6.b.U[i])[k])).map(k => r.tag + ':' + k)).flat() : null;
    // 試した範囲：記録が画面・命令に出ていて（その年の候補あり）、入団した選手がいる止まり
    const cov = j => j.U.filter(r => r.nCands > 0 && r.joined > 0).map(r => ({ tag: r.tag, date: r.date, stage: r.stage, joined: r.joined, shared: r.shared }));
    const covV = cov(B6.v), covB = cov(B6.b);
    const ok = roOk && sameDays && cmdEqList(B6.v) && cmdEqList(B6.b) && uvpB.length === 0 && unexplained.length === 0;
    C('B-6', ok ? ST.P : ST.F, 'ドラフトの画面（オフのドラフトのタブ offDrTab のブロック）・ヘッドレスの一覧 hlOffList(draft)・AI DIRECT COMMAND の draft（一覧）の戻り値・元の方式のドラフトの記録：オフを7日ずつ止めて、(a) 読むだけ・エラーなし、(b) S1B は常駐と読みなおしで同じ（記録の時点の値）、(c) O57v（常駐）とのちがいは、O57v で常駐と読みなおしがちがう所だけ',
      { stops: B6.v.U.length, sameDays, readOnly: ro, cmdEqualsList: { v: cmdEqList(B6.v), b: cmdEqList(B6.b) }, S1B_UvsP: uvpB.slice(0, 10), O57v_UvsP: uvpV.slice(0, 10), O57vVsS1B: vb.slice(0, 10), unexplained: unexplained.slice(0, 10), S1vsS1B: sb && sb.slice(0, 10), covered: { O57v: covV.length, S1B: covB.length, ex: covB.slice(0, 4) } }, src);
    if (!covB.length) C('B-6 範囲', ST.U, 'その年の候補の記録があり、入団した選手がいる止まりが無かった（記録と選手の共有が画面に出うる期間を試せていない）', { stopsU: B6.b.U.map(r => [r.tag, r.date, r.stage, r.nCands, r.joined]) }, src);
    else C('B-6 範囲', ST.I, '記録と選手の共有が画面に出うる期間（その年の候補の記録があり、入団した選手がいる）を試した止まりの数。O57v ではその間の記録の p が選手と同じオブジェクト（shared）', { O57v: covV.map(r => [r.tag, r.date, r.stage, r.joined, r.shared]), S1B: covB.map(r => [r.tag, r.date, r.stage, r.joined, r.shared]) }, src);
  }
  C('B-6 ドラ1通信簿', ST.I, 'ドラ1ルーキーの通信簿（p6Rookie）は、ドラフトの記録ではなく選手（N.L.players の p.dr・成績）だけを読む（コードを読んで確かめた。O57w の p6Rookie）。S1B は選手のオブジェクトを変えないので、表示は B-2 の「ドラフトの記録を除いた state が同じ」から同じになる。6月・シーズンの終わりの表示そのものは走らせていない', null, null);
  C('B-6 交渉・調査・ボードの命令', ST.I, 'draft の操作（--investigate・--board・--negotiate）の戻り値は、S1B の包み（tm_O53_99_zzzzs1dr.js）が元の関数を先に呼び、戻り値をそのまま返す（コードを読んで確かめた）。操作の命令そのものを O57v と S1B で走らせて比べてはいない', null, 'work/s1/mods_s1/tm_O53_99_zzzzs1dr.js'); }"""
assert old_b6 in t; t=t.replace(old_b6,new_b6)
open(p,'w',encoding='utf8').write(t)
print('ok')
EOF
node --check s1_judge.js && echo CHECK_OK