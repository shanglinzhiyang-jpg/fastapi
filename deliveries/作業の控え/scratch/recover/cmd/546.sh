kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/work/s3/mods_s3; cp tm_O53_99_zzzzz3day.js $S/work/s3/zzzzz3day.v1.bak; python3 - <<'EOF'
p='tm_O53_99_zzzzz3day.js'; s=open(p).read()
old="  try { if (typeof bp4Err === 'function') bp4Err(chk.msg); } catch (e) { } // 理由を BP_LASTERR に残す（ヘッドレスの試合采配の失敗の文が読む）"
new="  try { if (typeof BP_LASTERR !== 'undefined' && BP_LASTERR) { BP_LASTERR.n++; BP_LASTERR.msg = ('BP3_COMMIT：' + chk.msg).slice(0, 400); } } catch (e) { } // 理由を BP_LASTERR に残す（ヘッドレスの試合采配の失敗の文が読む）。物理エンジンの数（BP4_S の err）は増やさない＝物理の記録を変えない"
assert old in s; s=s.replace(old,new)
old2="""  if (!daytxOff()) { const chk = daytxCheck(g); if (chk) { daytxStop(g, '「次の日へ」の処理', chk, sc); return; } }
  return _n.apply(this, arguments);
}; }"""
new2="""  if (daytxOff()) return _n.apply(this, arguments);
  { const chk = daytxCheck(g); if (chk) { daytxStop(g, '「次の日へ」の処理', chk, sc); return; } }
  const n0 = DAYTX.n, r = await _n.apply(this, arguments);
  // その日を取り消したとき、「〜日すすんだ・〜の朝になった」のままにしない（監督の1試合は daytxQueue が言う）
  try { const L = DAYTX.log[DAYTX.log.length - 1]; if (DAYTX.n > n0 && L && L.kind === 'rollback' && L.where === '1日の処理' && sc && sc.say) { const d = dateOf(g, g.state.day); sc.say(`処理のエラーで止めた（${d.month}月${d.dom}日。エラーの日は取り消した）`, daytxBad()); } } catch (e) { }
  return r;
}; }"""
assert old2 in s; s=s.replace(old2,new2)
open(p,'w').write(s)
EOF
diff $S/work/s3/zzzzz3day.v1.bak tm_O53_99_zzzzz3day.js | head -30; grep -n "^function dateOf\|const dateOf\|dateOf = " $S/out/dot-npb.O57y.html | head -3