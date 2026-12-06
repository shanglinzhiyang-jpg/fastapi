kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cd $S/work/s3; python3 - <<'EOF'
p='S3_REPORT_results.md'; s=open(p,encoding='utf-8').read()
old=[l for l in s.split('\n') if l.startswith('| P7-EQ-phys（回帰 p7_a2）')][0]
new="| P7-EQ-phys（回帰 p7_a2） | 土台の版（headless141）と P7 の版で、打球の記録が `play.fx` を除いても同じでない | 試験の前提の誤り：P7-EQ-phys は「土台の版には P7 で足した欄 `play.fx` が無い」前提で、P7 の版の記録だけから `fx` を除いて比べる。r101f の土台 headless141 は P7 のあとの版なので `fx` があり、片方だけ除くと全部ちがって見える。診断 p7_eqfx（`結果/r101f/attr/p7_eqfx.json`）：headless146 と headless141、physics-v1・種 41・3日で、打球の記録 1,470 件どうし、両方とも 1,470 件に `fx` があり、**そのままで1件もちがわない**（両方から `fx` を除いても 0） | ゲームの不具合ではない（S3 は打球の記録を変えていない） | 試験の道具を、土台にも `fx` があるときは両方そのまま比べるように直す（基準は変えない。次の回帰の版で） |"
s=s.replace(old,new)
s=s.replace("- 回帰の残り（mode_restore・p61_years）と診断 p7_eqfx（実行中）。","- 回帰の残り（mode_restore・p61_years）。（診断 p7_eqfx は 20:20 に終わった。3.3 の P7-EQ-phys の行）")
open(p,'w',encoding='utf-8').write(s)
EOF
grep -n "p7_eqfx" S3_REPORT_results.md | cut -c1-120