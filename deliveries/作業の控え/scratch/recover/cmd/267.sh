kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
S=/tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad; mkdir -p $S/work/s2; cat > $S/work/s2/NOTES_94.md <<'EOF'
# #94 未知の物理モードの停止：調べたこと（O57v、2026-12-06。コードはまだ書いていない）
- 判定：`bp2ModeOf`（mods_v/tm_O53_99_zzzcshadow.js。O57v 135619行）。未知の名前は ok:false・err「結果は legacy のまま進む」。
- `bp2Sync`：未知のモードでは `bp2Uninstall`（包みを外す）→ legacy で進む。`BP2`（凍結）が `sync`・`modeOf` を定義の時点で持つので、名前の差しかえでは BP2.sync／BP2.modeOf（ヘッドレスの getPhysicsStatus・ブラウザの取り消し）に届かない → 自分のモジュール zzzcshadow.js の写しを直す（build/ ではない）。
- 版のちがい（physics-v1 の bpModeVer）はすでに「包みの中でインプレーの打球のときに bp4Err を投げる → ヘッドレスは命令を取り消し、ブラウザは bp4tx で取り消し」。未知のモードも同じ道にそろえる案：bp2Sync で未知のモードのときも包む。包みの最初（orig を呼ぶ前）で未知のモードなら bp4Err（理由・選びなおし方）を投げる。
- ブラウザの取り消し（zzzftx.js 19行）は `N.bpMode === 'physics-v1'` のときだけ → 未知のモードも対象にする。
- 既存の試験：BP2-A10（警告・legacy で進む）と P7-C4-mode（参考）は、決まりを変えるので意図した変化。直す前に新しい基準（止まる・状態が変わらない・選びなおすと再開・セーブの値を書きかえない）を書く。
EOF
echo ok