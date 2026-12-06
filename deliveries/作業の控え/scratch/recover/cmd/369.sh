kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; cp bp2_api.js bp2_api.js.s2bak; cp p7_c.js p7_c.js.s2bak; python3 - <<'EOF'
p='bp2_api.js'; s=open(p).read()
old="""    await adv(Hu, 3); await adv(Hb, 3);
    T('BP2-A10',"""
new="""    if (process.env.BP_UNKNOWN === 'stop') { // 修正版 S2（計画 U-6。走らせる前に書きかえた）：未知のモードは明示のエラーで止まり、選びなおすと再開できる
      const u0 = st(Hu); const a = await Hu.run({ command: 'advanceGames', args: { n: 3 } }); const u1 = st(Hu);
      const sm = await Hu.run({ command: 'setPhysicsMode', args: { mode: 'legacy' } }); await adv(Hu, 3); await adv(Hb, 3);
      T('BP2-A10', '知らないモード（physics-v9）が入ったセーブ（修正版 S2）：読みこめて警告（止まる・選びなおし方）、modeOk:false・記録しない・セーブの値は書きかえない。進めると明示のエラーで止まり状態は前のまま。legacy を選びなおして3日進めると、もとのセーブを3日進めた回と同じ',
        !!(ld.ok && ld.warnings.some(w => /知らない物理のモード/.test(w) && /止まる/.test(w) && /選びなおす/.test(w)) && s.modeOk === false && s.recording === false && s.decides === false && a.ok === false && a.error && a.error.code && /知らない物理のモード/.test(String(a.error.message)) && u0 === u1 && sm.ok && st(Hu) === st(Hb)),
        { warnings: ld.warnings, mode: s.mode, modeOk: s.modeOk, recording: s.recording, decides: s.decides, adv: a.ok ? 'ok' : { code: a.error && a.error.code, msg: String(a.error && a.error.message).slice(0, 160) }, unchanged: u0 === u1, reselect: sm.ok, same: st(Hu) === st(Hb) });
    } else {
    await adv(Hu, 3); await adv(Hb, 3);
    T('BP2-A10',"""
assert old in s; s=s.replace(old,new,1)
old2="same: st(Hu) === st(Hb) }); }\n  // A11"
assert old2 in s; s=s.replace(old2,"same: st(Hu) === st(Hb) }); } }\n  // A11",1)
open(p,'w').write(s)
p='p7_c.js'; s=open(p).read()
old="['未知のモードの名前（physics-v9）', j => { npb(j).bpMode = 'physics-v9'; }, false],"
new="['未知のモードの名前（physics-v9）', j => { npb(j).bpMode = 'physics-v9'; }, process.env.BP_UNKNOWN === 'stop' ? 'mode' : false], // 修正版 S2（BP_UNKNOWN=stop）：C4 と同じ明示のエラーで止まる（計画 U-6）"
assert old in s; s=s.replace(old,new,1)
old="      if (strict) { row.ok ="
new="      if (strict === 'mode') { row.okMode = !!(l.ok && (l.warnings || []).some(w => /知らない物理のモード/.test(w)) && s.modeOk === false && /知らない物理のモード/.test(String(s.modeError || '')) && s.decides === false && a.ok === false && a.error && a.error.code && /知らない物理のモード/.test(String(a.error.message)) && unchanged && re.ok && a2.ok); }\n      else if (strict) { row.ok ="
assert old in s; s=s.replace(old,new,1)
old="    rec('P7-C4-mode', '参考（記録だけ・合否なし）：未知のモードの名前（physics-v9）のセーブ。P3 からの決まりでは、読みこみで警告し、状態は modeOk:false、試合は legacy の判定で進む', null, rows.filter(r => !('ok' in r)));"
new="""    if (process.env.BP_UNKNOWN === 'stop') { const mr = rows.filter(r => 'okMode' in r); rec('P7-C4-mode', '未知のモードの名前（physics-v9）のセーブ（修正版 S2）：読みこめて警告・modeOk:false（理由つき）・物理で決めない。進めると明示のエラー（コードと理由）で止まり、状態・乱数・時計は命令の前のまま。physics-v1 を選びなおすと進められる', mr.length > 0 && mr.every(r => r.okMode), mr); }
    else rec('P7-C4-mode', '参考（記録だけ・合否なし）：未知のモードの名前（physics-v9）のセーブ。P3 からの決まりでは、読みこみで警告し、状態は modeOk:false、試合は legacy の判定で進む', null, rows.filter(r => !('ok' in r)));"""
assert old in s; s=s.replace(old,new,1)
open(p,'w').write(s)
EOF
node --check bp2_api.js && node --check p7_c.js && echo ok