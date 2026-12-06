kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/work/ci4 && python3 - <<'EOF'
src=open('src/trk_dot_O57z.js',encoding='utf8').read()
def rep(old,new,cnt=1):
    global src
    assert src.count(old)==cnt, (old[:80], src.count(old))
    src=src.replace(old,new)
rep("// ---- 球跡タブ：大きなコース図（矢印つき）と配球 ----\nif (typeof lv4TrkTab === 'function') {\n  const _trk9 = lv4TrkTab;",
"// ---- C2：球跡タブの配球の段（元：試合采配「球跡タブ：大きなコース図と配球」の包み。文字の段のほかは同じ。元の包みを写したもの）----\nif (typeof lv4TrkTab === 'function') {\n  const _ci4trk = lv4TrkTab;")
rep("if (typeof window !== 'undefined' && window.__DOT_OFF) return _trk9.apply(this, arguments);",
    "if ((typeof window !== 'undefined' && window.__DOT_OFF) || CI4_OFF()) return _ci4trk.apply(this, arguments);")
rep("} catch (er) { console.error('[live] dot trk', er); return _trk9.apply(this, arguments); }",
    "} catch (er) { console.error('[ci4] trk', er); return _ci4trk.apply(this, arguments); }")
rep("const detail=V.N && V.N.gopt && V.N.gopt.leadDetail===2;",
    "const detail=V.N && V.N.gopt && V.N.gopt.leadDetail===2;\n      const ci4Hand=bt?leadSide(bt,V.ctx.P((e||V.last||{}).pid)||{}):'R', ci4L=shown?ci4LeadRows(d, d?null:(last&&last.final1035)||null, last, ci4Hand):null;")
# key: add rows
import re
i=src.index("const key = `"); j=src.index("`;",i)
src=src[:j]+"|${ci4L?JSON.stringify(ci4L.rows)+ci4L.why.length:''}"+src[j:]
rep("if(shown&&d?.pitcherTop){ly=Math.max(ly,ry)+8;K.text(K.fit('投手の候補　'",
    "if(shown&&d?.pitcherTop){ly=Math.max(ly,ry)+8;K.text(K.fit((ci4L?'投手の第1希望　':'投手の候補　')")
rep("line((d?'次球':'直近')+'の要求　'+(PT_N[shown.initial.t]||shown.initial.t)+'・'+lvCourse(shown.initial.z,hand),P.warn);\n          line('合意　'+(PT_N[shown.agreed.t]||shown.agreed.t)+'・'+lvCourse(shown.agreed.z,hand)+'　首振り'+shown.rejects+'回');",
    "if(ci4L){line((d?'次球の':'直近の')+ci4L.rows[0].label+'　'+ci4L.rows[0].v,P.warn);for(const r of ci4L.rows.slice(1))line(r.label+'　'+r.v,r.k==='actual'?P.ink:null);}\n          else{line((d?'次球':'直近')+'の要求　'+(PT_N[shown.initial.t]||shown.initial.t)+'・'+lvCourse(shown.initial.z,hand),P.warn);\n          line('合意　'+(PT_N[shown.agreed.t]||shown.agreed.t)+'・'+lvCourse(shown.agreed.z,hand)+'　首振り'+shown.rejects+'回');}")
old="{const why=shown.audit?shown.audit.reason||[]:null,ref=shown.refusal?'　首振り　'+LEAD_REJECT[shown.refusal]:'';"
assert src.count(old)==1
src=src.replace(old,"if(ci4L&&ci4L.hasAudit){const ref=ci4L.refusal&&LEAD_REJECT[ci4L.refusal]?'　首振り　'+LEAD_REJECT[ci4L.refusal]:'';if(!ci4L.why.length)line('判断根拠の記録なし'+ref,P.t2);else ci4L.why.forEach((r,i)=>line((r.phase==='agreement'?'合意：':'要求：')+r.text+(i===ci4L.why.length-1?ref:''),P.t2));}\n          else "+old)
rep("破線は要求／実線は合意","破線は最初のサイン／実線は合意")
open('src/trk_ci4.js','w',encoding='utf8').write(src)
print(len(src))
EOF
node --check src/trk_ci4.js && echo SYNTAX_OK