kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/harness; python3 - <<'EOF'
p='off_hl_equiv.js'; s=open(p).read()
s=s.replace("// ヘッドレス版とブラウザ版（通常の画面）の一致：同じセーブ・同じ乱数・同じ采配で、N日進めた結果がまったく同じか\n",
"// ヘッドレス版とブラウザ版（通常の画面）の一致：同じセーブ・同じ乱数・同じ采配で、N日進めた結果がまったく同じか\n// 修正版 S2（2026-12-06）：それぞれ本当の読みこみの道すじで開く（ブラウザは openNPB だけ、ヘッドレスは loadSave と同じく openNPB のあとで物理のモードを反映 _bpSync）。\n//   物理が実際に決めた打球の数（BP4 decided）と包みの有無を両方で出し、physics-v1 の状態では「両方 0 より大きく同じ」を physOk とする（前は両方 legacy の比べ合いでも一致と出た）\n",1)
old_b="  await B.p.evaluate(() => window.__TM_DET_RESET());\n  const tb = Date.now(); await days(B.p, n); const msB = Date.now() - tb;\n  const b = await B.p.evaluate(s => eval(s), SNAP); await B.b.close();"
new_b="  await B.p.evaluate(() => window.__TM_DET_RESET());\n  const PH = `(()=>{ let dec=null; try { dec = window.__tmEval('BP4').summary().decided; } catch (e) { dec = null; } let inst=null; try { inst = window.__bp2.installed(); } catch (e) { inst = null; } return { inst, dec }; })()`;\n  const pb0 = await B.p.evaluate(s => eval(s), PH);\n  const tb = Date.now(); await days(B.p, n); const msB = Date.now() - tb;\n  const b = await B.p.evaluate(s => eval(s), SNAP); const pb1 = await B.p.evaluate(s => eval(s), PH); await B.b.close();"
assert old_b in s; s=s.replace(old_b,new_b,1)
old_h="H.API.openNPB(H.G); H.resetRng();\n  const th = Date.now(); for (let i = 0; i < n; i++) H._day(); const msH = Date.now() - th;"
new_h="H.API.openNPB(H.G); if (typeof H._bpSync === 'function') H._bpSync(); H.resetRng();\n  const PHH = () => { let dec = null, inst = null; try { dec = H.ev('BP4').summary().decided; } catch (e) { dec = null; } try { inst = H.ev('BP2').installed(); } catch (e) { inst = null; } return { inst, dec }; };\n  const ph0 = PHH();\n  const th = Date.now(); for (let i = 0; i < n; i++) H._day(); const msH = Date.now() - th; const ph1 = PHH();"
assert old_h in s; s=s.replace(old_h,new_h,1)
old_r="const R = { days: n, seed, msBrowser: msB, msHeadless: msH, same: diff.length === 0, diff,"
new_r="let mode = null; try { const J = JSON.parse(j); mode = (J.state || J).npb.bpMode || 'legacy'; } catch (e) { mode = '?'; }\n  const decB = pb1.dec != null && pb0.dec != null ? pb1.dec - pb0.dec : null, decH = ph1.dec != null && ph0.dec != null ? ph1.dec - ph0.dec : null;\n  const phys = { mode, browser: { inst: pb0.inst, decided: decB }, headless: { inst: ph0.inst, decided: decH } };\n  const physOk = mode !== 'physics-v1' ? null : !!(decB > 0 && decH > 0 && decB === decH);\n  const R = { days: n, seed, msBrowser: msB, msHeadless: msH, same: diff.length === 0, diff, phys, physOk,"
assert old_r in s; s=s.replace(old_r,new_r,1)
open(p,'w').write(s)
p='bp7_three.js'; s=open(p).read()
old="!!(E && E.same), E && { same: E.same, diff: E.diff,"
new="!!(E && E.same && E.physOk === true), E && { same: E.same, physOk: E.physOk, phys: E.phys, diff: E.diff,"
assert old in s; s=s.replace(old,new,1)
s=s.replace("ヘッドレスで、同じ physics-v1 の状態から ${DAYS} 日の確定した状態（順位・打撃・投球・試合の記録・本塁打・打席）が同じ`","ヘッドレスで、同じ physics-v1 の状態から ${DAYS} 日の確定した状態（順位・打撃・投球・試合の記録・本塁打・打席）が同じ。修正版 S2：両方で物理が決めた打球の数が 0 より大きく同じ（物理を本当に試す）`",1)
open(p,'w').write(s)
EOF
node --check off_hl_equiv.js && node --check bp7_three.js && echo ok; grep -n "physOk" off_hl_equiv.js bp7_three.js | cut -c1-160