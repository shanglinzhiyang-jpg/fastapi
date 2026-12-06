kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; cat > $S/work/s3/S3_REPORT_s12.md <<'EOF'
## 8. この版に入っている S1・S2 の直しと、その試験の状態
S3 の版は S2 の版の上に、S2 の版は S1 の版の上に作った。そのため、この版には S1・S2 の直しも入っている。
| 修正版 | 直したこと | この版での試験の状態 |
|---|---|---|
| S1 | 保存・再開の再現性（`zoneHot` のキャッシュのキー、ドラフトの記録を写しにする） | **試験が続いている（未完了）**。S1 の報告は試験が終わってから別に出す。これまでの記録は `結果/S1/` |
| S2 不具合1 | ブラウザでセーブを開いたとき、物理のモードの包みが入らない（physics-v1・shadow のセーブが legacy で進んだ） | S3 の版 O57z3 で s2_open の L-1・L-2・L-4・L-7 が合格（直す前の O57w では L-1・L-2 が不合格＝試験が不具合を見つけられる）。L-3（legacy・古いセーブは変わらない）も合格 |
| S2 不具合2 | ヘッドレスの AI DIRECT：版のちがう physics-v1 のセーブで、試合をせずに日が過ぎてセーブされた | s2_h1：headless146 で合格（明示のエラー・セーブのファイルが変わらない）。直す前の headless141 では不合格（再現） |
| S2 モード | ヘッドレスのモードの決まり（U-1〜U-3） | s2_mode：20 合格・0 不合格（headless146） |
| S2 U-4 | 未知のモードで止める | U-4b・U-4c は合格、U-4a は不合格（3.3。意図した変化） |
| モードの復元の再発防止 | ブラウザとヘッドレスで、legacy・shadow・physics-v1 のモードが開きなおしで正しくもどること | **実行中**（mode_restore を S1 の版 O57w と S3 の版 O57z3 で。順番待ち） |
EOF
cat > $S/work/s3/assemble.sh <<'EOF'
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; W=$S/work/s3
python3 - "$W" <<'PY'
import sys,re
W=sys.argv[1]
r=open(W+'/S3_REPORT_results.md',encoding='utf-8').read()
st=open(W+'/S3_REPORT_static.md',encoding='utf-8').read()
s31=open(W+'/S3_REPORT_s31.md',encoding='utf-8').read()
s12=open(W+'/S3_REPORT_s12.md',encoding='utf-8').read()
i3=r.index('## 3. 試験の結果')
head, sec3 = r[:i3], r[i3:]
i4=st.index('## 4. ')
sec2, rest = st[:i4], st[i4:]
out=head+sec2+'\n'+sec3+'\n'+rest+'\n'+s31+'\n'+s12
open(W+'/S3_REPORT.md','w',encoding='utf-8').write(out)
print('wrote', len(out), 'placeholders', len(re.findall(r'__S31_[0-9A-Z_]+v?__', out)))
PY
EOF
bash $S/work/s3/assemble.sh; grep -n '^## ' $S/work/s3/S3_REPORT.md