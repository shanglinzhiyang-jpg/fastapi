#!/bin/bash
# 復旧後（2026-12-06 23時）：S3 の報告の自動の表を、新しく測った結果の JSON だけから作る（判定は各試験の JSON の st のまま。s3_tables.js）。
# 2026-12-07 06:18 r102 の mode_restore を t_final に足した。
# 前の回の S3_REPORT_results.md・S3_REPORT_s31.md・S3_REPORT_s12.md の数字は使わない（消えた回の値）。
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; F=$S/out/r101f; G=$S/out/s31; W=$S/work/s3; mkdir -p $W/rep
cd $S/harness
node s3_tables.js $W/rep/t_final.md \
  "A ヘッドレスの日次（s3_hl_a）=$F/s3_hl_a.json" "A-3h 選びなおし（s3_hl_a3）=$F/s3_hl_a3.json" \
  "B・G ブラウザ（s3_browser）=$F/s3_browser.json" "レビューの指摘・ブラウザ（review_br）=$F/review_br.json" \
  "G-9（s3_g9）=$F/s3_g9.json" "B 30日（s3_b30）=$F/s3_b30.json" "写真（s3_shots）=$F/s3_shots.json" "何もしない間の乱数（s3_idle2）=$F/s3_idle2.json" \
  "レビューの指摘・ヘッドレス legacy=$F/rhl_legacy.json" "レビューの指摘・ヘッドレス shadow=$F/rhl_shadow.json" "レビューの指摘・ヘッドレス physics-v1=$F/rhl_physics-v1.json" \
  "故障を入れる・ヘッドレス legacy=$F/fhl_legacy.json" "故障を入れる・ヘッドレス shadow=$F/fhl_shadow.json" "故障を入れる・ヘッドレス physics-v1=$F/fhl_physics-v1.json" \
  "E-3（s3_e3）=$F/s3_e3.json" "bp4 の記録（s3_bp4rec）=$F/attr/s3_bp4rec.json" \
  "モードの復元 O57w（直す前）=$F/attr/mode_restore_O57w.json" "モードの復元 O57x（S2）=$F/attr/mode_restore_O57x.json" \
  "モードの復元 O57z3（r102）=$S/out/r102/mode_restore.json"
node s3_tables.js $W/rep/t_attr.md \
  "A-1x 診断=$F/attr/s3_a1xdiag2.json" "B-4 診断=$F/attr/s3_b4diag.json" "E-2 診断=$F/attr/s3_e2diag.json" "G-4 診断=$F/attr/s3_g4diag.json" \
  "1週間の診断=$F/attr/s3_wkdiag.json" "P7-EQ の診断=$F/attr/p7_eqfx.json" "A-3h 診断=$F/attr/s3_a3hdiag.json" \
  "bp4_commit headless142=$F/attr/bp4_commit_142.json" "bp4_commit headless141=$F/attr/bp4_commit_141.json" "bp4_ui O57x=$F/attr/bp4_ui_O57x.json" "bp4_ui O57w=$F/attr/bp4_ui_O57w.json"
node s3_tables.js $W/rep/t_s31.md \
  "S3.1（s3_31）=$G/s3_31.json" "bp4_ui O57z4=$G/bp4_ui.json" "bp4_tx headless147=$G/bp4_tx.json" "bp4_commit headless147=$G/bp4_commit.json" \
  "s3_x=$G/s3_x.json" "s3_x6=$G/s3_x6.json" "E-3 shadow=$G/s3_e3_shadow.json"
# 比べの結果（JSON でないもの）
{ echo "## 同じ動きの比べ（same_hl の SAME-ALL の行）"; for f in $F/same_hl.log $G/same_hl.log; do printf -- "- %s：" "${f#$S/}"; grep -aE "SAME-ALL|^EXIT" "$f" 2>/dev/null | tr '\n' ' ' || true; [ -f "$f" ] || printf "未確認（結果なし）"; echo; done
  echo; echo "## 何もしない間の乱数（s3_idle2）"; node -e 'const r=JSON.parse(require("fs").readFileSync(process.argv[1],"utf8"));for(const[m,v]of Object.entries(r.runs||{}))console.log("- "+m+"：1日の乱数 "+v.day.draws+"／何もしない間 "+v.idle.map(i=>i.tag+" "+i.n).join("・")+"／ページのエラー "+(v.errs||[]).length)' $F/s3_idle2.json 2>/dev/null || echo "- 未確認（結果なし）"
  echo; echo "## D-1（ふつうに遊んでエラーの印が出ないか）"; for m in legacy shadow physics-v1; do for f in $W/t/d1_$m.json $F/d1_after_$m.json; do printf -- "- %s：" "${f#$S/}"; [ -f "$f" ] && node -e 'const r=JSON.parse(require("fs").readFileSync(process.argv[1],"utf8"));const st=r.steps||[];const e=st.reduce((a,x)=>a+(x.errs||0),0),f=st.reduce((a,x)=>a+(x.fatal||0),0),l=st[st.length-1]||{};console.log(r.hdir+" "+r.mode+" seed "+r.seed+"："+st.length+" 区切り・エラーの印 "+e+"・止まった "+f+"・最後 "+l.label+" "+l.y+"年 "+l.done+"試合")' "$f" || echo "未確認（結果なし）"; done; done; } > $W/rep/t_misc.md
ls -la $W/rep
