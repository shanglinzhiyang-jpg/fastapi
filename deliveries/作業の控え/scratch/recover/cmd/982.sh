kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/work/ci4; python3 - <<'EOF'
p='src/aud_ci4.js'; s=open(p,encoding='utf8').read()
old="""function ci4PlogRedraw(box) { const d = box.querySelector(':scope>details[data-ci4="plog"]'); if (d) { const N = d.__ci4N; } try { plogDraw(CI4_UI.lastN, box); } catch (e) { console.error('[ci4] redraw', e); } }"""
new="""// 分け方を変えたら、全試合の欄をまるごと描きなおす（絞り込みを変えたときと同じ道すじ）
function ci4PlogRedraw(box) { try { if (CI4_UI.lastN) plogDraw(CI4_UI.lastN, box); } catch (e) { console.error('[ci4] redraw', e); } }"""
assert old in s; s=s.replace(old,new); open(p,'w',encoding='utf8').write(s)
EOF
M=mods_c1/tm_O53_99_zzci4a.js; grep -c "_ci4trk\|ci4PlogSection" $M; cp $M src/core_ci4.js.bak; cat src/core_ci4.js.bak <(echo) src/trk_ci4.js <(echo) src/aud_ci4.js > $M; node --check $M && echo SYNTAX_OK; wc -lc $M