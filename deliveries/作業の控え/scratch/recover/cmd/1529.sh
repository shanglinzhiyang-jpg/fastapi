kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; F=$S/out/r101f; cd $S/harness; python3 - <<'EOF'
import re
p='/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/harness/s3_a1xdiag.js'
s=open(p,encoding='utf8').read()
old="    const op = await OPENM(jp); const sp = await p.evaluate(() => window.__s3.snap());\n"
new=old+"""    // 版2：物理の窓を、画面をタップして閉じる（本物の操作）。そのあと、難易度の窓が出て scen.busy が付くか・セーブの中身が残りの日の無い回と同じになるか
    const dis = []; for (let i = 0; i < 6; i++) { const m = await p.evaluate(() => { const sc = window.__game.ui ? window.__game.ui() : null; return sc && sc.modal ? { kind: sc.modal.kind, title: sc.modal.title } : null; }); dis.push(m); if (!m || m.title !== '物理エンジンの設定') break; await p.mouse.click(195, 700); await p.waitForTimeout(600); }
    const spD = await p.evaluate(() => window.__s3.snap()); const busyD = await p.evaluate(() => { const N = window.__game.state.npb; return N && N.mgr && N.mgr.scen ? N.mgr.scen.busy : 'none'; });
    const oD = JSON.parse(spD.json); if (oD.npb) oD.npb.lastDay = JSON.parse(sn.json).npb.lastDay; const spDN = { ...spD, json: JSON.stringify(oD) };
"""
assert old in s; s=s.replace(old,new,1)
old2="pendVsNoPend: { items: cmp(sn, spN), paths: _dp(part(sn), part(spN), 40), all: _dp(NJ(sn.json), NJ(spN.json), 40) } };"
new2="pendVsNoPend: { items: cmp(sn, spN), paths: _dp(part(sn), part(spN), 40), all: _dp(NJ(sn.json), NJ(spN.json), 40) }, afterDismiss: { modals: dis, busy: busyD, items: cmp(sn, spDN), all: _dp(NJ(sn.json), NJ(spDN.json), 40) } };"
assert old2 in s; s=s.replace(old2,new2,1)
s=s.replace("s3_wkdiag.js の頭（s3_browser 版5 の道具）をそのまま使う。","s3_wkdiag.js の頭（s3_browser 版5 の道具）をそのまま使う。版2（19:0x）：物理の窓をタップで閉じたあとも記録。",1)
open(p,'w',encoding='utf8').write(s)
EOF
T=$(date +%H:%M); sed -i "s/版2（19:0x）/版2（${T}）/" s3_a1xdiag.js; node --check s3_a1xdiag.js && echo OK; sed -i "s|attr/s3_a1xdiag.json > |attr/s3_a1xdiag2.json > |; s|attr/s3_a1xdiag.log|attr/s3_a1xdiag2.log|; s|EXIT s3_a1xdiag |EXIT s3_a1xdiag2 |" $F/laneA1X.sh; sed -i "2s|.*|# A-1x「プロ野球を開く（残りの日あり）」の診断（判定なし）。版1 18:55、版2 ${T}（物理の窓を閉じたあとも記録）。HEAVY_PRIO=1。|" $F/laneA1X.sh; cat $F/laneA1X.sh | tail -2 | cut -c1-200; cd $F && setsid nohup bash laneA1X.sh > laneA1X2.out 2>&1 < /dev/null & sleep 1