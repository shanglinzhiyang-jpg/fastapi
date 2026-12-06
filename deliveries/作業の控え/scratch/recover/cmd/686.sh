kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; cp s3_fault_hl.js ../work/s3/s3_fault_hl.v1.bak; python3 - <<'EOF'
S='/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/harness/s3_fault_hl.js'
B=open(S,encoding='utf8').read()
# 1) HOOKS の名前：表ではなく、対照の回で実際に呼んだ関数から決める
old1="const HOOKNAME = ['朝の処理（プロ野球）', '朝の処理（2回目）', '監督の毎日の処理 kmDaily', 'CPU 球団の編成 cpuFront', 'CPU 球団の外国人 cpuForeign', '二軍の試合 farmSim'];"
new1="""// HOOKS の名前：前の版は決めうちの表（6つ）で、ヘッドレスの HOOKS（5つ：朝の処理・kmDaily・cpuFront・cpuForeign・farmSim）とずれていた（報告の名前がまちがっていた）。
// 対照の回で、エンジンの関数に印をつけて、どの HOOKS がどの関数を呼んだかを数えて決める（対照の回だけ。結果は変えない）
const NAMEJA = { advance: '朝の処理（プロ野球の1日）', kmDaily: '監督の毎日の処理 kmDaily', cpuFront: 'CPU 球団の編成 cpuFront', cpuForeign: 'CPU 球団の外国人 cpuForeign', farmSim: '二軍の試合 farmSim' };
const HOOKNAME = [];
const markFns = H => { H.ev('(() => { ' + Object.keys(NAMEJA).map(n => `${n} = (o => function () { if (!window.__hk) window.__hk = "${n}"; return o.apply(this, arguments); })(${n});`).join(' ') + ' })()'); };"""
assert old1 in B; B=B.replace(old1,new1,1)
old2="function spansOn(H, ctr) { const sp = []; H.HOOKS.forEach((f, i) => { H.HOOKS[i] = function () { const s = ctr.n; try { return f.apply(this, arguments); } finally { sp.push({ hook: i, day: H.G.state && H.G.state.day, from: s + 1, to: ctr.n }); } }; }); return sp; }"
new2="function spansOn(H, ctr) { const sp = []; H.HOOKS.forEach((f, i) => { H.HOOKS[i] = function () { const s = ctr.n; H.w.__hk = null; try { return f.apply(this, arguments); } finally { if (H.w.__hk && HOOKNAME[i] == null) HOOKNAME[i] = NAMEJA[H.w.__hk] || H.w.__hk; sp.push({ hook: i, day: H.G.state && H.G.state.day, from: s + 1, to: ctr.n }); } }; }); return sp; }"
assert old2 in B; B=B.replace(old2,new2,1)
old3="const A0 = arm(C, 0), spans = spansOn(C, A0.ctr);"
new3="C._act(); markFns(C); const A0 = arm(C, 0), spans = spansOn(C, A0.ctr);"
assert old3 in B; B=B.replace(old3,new3,1)
# 2) C-1d：直接の注入（CMDS の各命令で）
old4="""  }
  }
  // C-2：AI DIRECT"""
new4="""  }
  // C-1d：直接の注入（計画の C-1 の印の場所で呼ばれる関数を、元を呼んでから n 回目に1回だけ投げる関数にする。乱数の点では、エンジンの中で黙って受けとめられる所に当たり、[km] daily・[cpu] foreign・[farm] sim の印の場所まで届かなかったため）
  const INJ = [['processDay', '[npb] day'], ['evDispatch', '[npb] ev dispatch'], ['deliverMorning', '[npb] morning'], ['kmDaily', '[km] daily'], ['cpuFront', '[cpu] front'], ['cpuFrontTeam', '[cpu] front'], ['cpuForeign', '[cpu] foreign'], ['farmSim', '[farm] sim'], ['HOOK:last', 'S3 試験のエラー']];
  const inject = (H, fn, n) => { H._act(); H.w.__injF = 0; if (fn === 'HOOK:last') { const i = H.HOOKS.length - 1, o = H.HOOKS[i]; let c = 0; H.HOOKS[i] = function () { const r = o.apply(this, arguments); if (++c === n) { H.HOOKS[i] = o; H.w.__injF = 1; throw new Error('S3 試験のエラー（毎日の処理 HOOKS[' + i + '] のあと）'); } return r; }; return () => { H.HOOKS[i] = o; return H.w.__injF; }; }
    H.ev('(() => { const o = ' + fn + '; let c = 0; ' + fn + ' = function () { const r = o.apply(this, arguments); if (++c === ' + n + ') { ' + fn + ' = o; window.__injF = 1; throw new Error("S3 試験のエラー（' + fn + ' のあと）"); } return r; }; window.__injUndo = () => { ' + fn + ' = o; }; })()'); return () => { try { H.w.__injUndo(); } catch (e) { } return H.w.__injF; }; };
  for (const [fn, tag] of INJ) { const n = CM.nm === '1日' ? 1 : 3, id = `C-1d[${MODE}] ${CM.nm} ${fn}`;
    const H = new DA({ seed: SEED, quiet: true }); await H.run({ command: 'loadSave', args: { path: base } }); const s0 = fin(H); H.errors.length = 0; const undo = inject(H, fn, n);
    const r = await H.run(CMD); const fired = undo(); const s1 = fin(H); const msg = String(r.error && r.error.message || '');
    if (!fired) { rec(id, `${fn} はこの命令の中で ${n} 回呼ばれなかった（注入が届かない）`, null, { ok: r.ok }); continue; }
    const d = eqFin(s0, s1); let resumeDiff = null; if (r.ok === false) { const r2 = await H.run(CMD); const s2 = fin(H); resumeDiff = r2.ok ? eqFin(s2, c1) : ['やりなおしが ok:false：' + (r2.error && r2.error.message)]; }
    const B = new DB({ seed: SEED, quiet: true }); await B.run({ command: 'loadSave', args: { path: base } }); const sb0 = fin(B); const ub = inject(B, fn, n); const rb = await B.run(CMD); const fb = ub(); const b1 = fin(B);
    const pass = r.ok === false && msg.includes(tag) && d.length === 0 && resumeDiff && resumeDiff.length === 0;
    rec(id, `${fn} が${n === 1 ? '' : ' ' + n + ' 回目の'}処理のあとでエラー（印 ${tag}）→ 明示のエラー（印つき）・命令の前と一致（C-1）・やりなおすと対照と同じ（C-3）`, pass, { ok: r.ok, code: r.error && r.error.code, msg: msg.slice(0, 180), diffItems: d, diffKeys: d.length ? diffKeys(s0.st, s1.st) : [], resumeDiff, before: { fired: fb, ok: rb.ok, msg: String(rb.error && rb.error.message || '').slice(0, 120), sameAsStart: eqFin(sb0, b1).length === 0 } });
    if (r.ok === false) { nFatal++; if (pass) nOk++; } }
  }
  // C-2：AI DIRECT"""
assert old4 in B; B=B.replace(old4,new4,1)
open(S,'w',encoding='utf8').write(B)
EOF
node --check s3_fault_hl.js && echo SYNTAX_OK