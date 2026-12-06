kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; ls $S/work/s1/*.md $S/work/s1/*.txt 2>/dev/null | head; cat >> $S/work/s1/NOTES.txt <<'EOF'
## 2026-12-06 16:2x S1 B-4 の結果（work/s1/t/b4.json、heavy.sh hl で実行）
- 比べた版：headless140（O57v＝直す前）・headless141b（S1B）・headless141（S1）。セーブ 11 個（オフの途中 md10・md40、r98 の r46・r47・r48_old、bp4 の old_O57d・phys_d3・shadow_O57e、r98save の old_physics-v1、base_leg、p）。
- 11 個すべて：読みこみ・進める（3日 または オフ→開幕→2日）でエラーなし。乱数・一球の記録（plog）・終わった試合の数が3つの版で同じ。
- 状態のハッシュ：9 個は3つの版で同じ。r47・base_leg（オフ→開幕を通る2つ）は直す前と S1 でちがうが、ドラフトの写し（tm.off.dr の候補の p・later、ilSave）を除いたハッシュは同じ
  ＝S1 の決め（ドラフトの記録を写しにする）どおりのちがいだけ。
EOF
echo ok