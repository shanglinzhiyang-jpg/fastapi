kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
cd /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/recover/fakerepo; cat >> "deliveries/計画/修正版S2_未知のモードの停止_計画と合格基準.md" <<'EOF'

## 7. 追加：ヘッドレスの2つのすき間（U-2b・U-2c の不合格で見つけた。2026-12-06、直すコードを書く前に書いた）
### 7.1 見つけたこと（s2_mode.js、headless142 の1回目）
- U-1・U-2a・U-3：4つの値（physics-v9・PHYSICS-V1・空の文字・数 2）で合格。
- **U-2b 不合格（AI DIRECT）**：advance 1日が ok:true を返し、セーブが書きかわった。中身は「試合は 0（done 2→2）なのに日付と lastDay が1日進み、乱数も進んだ」。
  原因：ヘッドレスの命令（run）は、1日の処理の中のエラー（エンジンが「[npb] day …」と記録して先へ進むもの）を見はる仕組みを、書きこみの命令の間だけ入れる。
  AI DIRECT はヘッドレスの1日の処理（_day）を命令の外から直接呼ぶので、見はりがなく、**エラーの日は試合をせずに過ぎ、そのままセーブされる**。
  未知のモードだけでなく、physics-v1 の版のちがい・追加プレーの誤り・ほかのエンジンのエラーでも同じ（前からのすき間。AI DIRECT が入った版から）。
- **U-2c 不合格（試合采配）**：止まり方と状態のもどし方は合格（LIVE_FAILED・状態は前のまま）。ただしエラーの文が「試合の記録に失敗しました」だけで、理由（知らない物理のモード・選びなおし方）がない。
  原因：試合の中のエラーはゲームの側でのみこまれ（ログも出ない）、ヘッドレスは「結果がない」ことしかわからない。
### 7.2 直し方
1. ヘッドレスの1日の処理（_day）と1節の処理（_stepGame の kmPlayOne）で、命令の見はりが入っていないときは、同じ見はり（同じ文の形のエラーだけを拾う）をその間だけ入れる。エラーがあれば、命令と同じ ENGINE_ERROR で止める。
   AI DIRECT はもとから、エラーのときセーブを書かず、常駐のメモリの写しを捨てる（ok:false を返す）。
2. 物理のモジュールで、物理の処理を止めたエラー（bp4Err）の最後の理由を、状態の外の変数に覚える（状態・乱数・セーブには書かない）。試合采配が結果なしで終わったとき、その試合の間に新しい理由があれば、エラーの文に足す。
3. 変えるのはヘッドレスの headless-api.js・headless-live.js（headless142）と、物理のモジュールの最後のもの（ゲームの HTML にも入る。ゲームの画面・試合には使わない）。
### 7.3 試験と合格の基準
| ID | 試験 | 合格の条件 |
|---|---|---|
| U-2b′ | U-2b をそのまま走らせなおす | 4つの値で、AI DIRECT の advance 1日が ok:false・コードあり・文に「知らない物理のモード」、セーブのファイルが変わらない |
| U-2c′ | U-2c をそのまま走らせなおす | 4つの値で、エラーの文に「知らない物理のモード」、状態・乱数・時計が変わらない |
| H-1 | physics-v1 の版のちがいのセーブ（bpModeVer を bp-9.9）を AI DIRECT で1日 | ok:false・文に版のちがいの理由・セーブのファイルが変わらない（前は試合をせずに日が過ぎていたかを、直す前の headless141 でも確かめて報告に書く） |
| H-2 | ふつうのセーブ（legacy・shadow・physics-v1）の AI DIRECT の advance・常駐 | 直す前（headless141）と結果が同じ（BP7-51・r52 系の AI DIRECT の試験・same_hl。r100 に含める） |
| H-3 | 回帰試験 r100 の AI DIRECT の試験 | r99 と同じ結果。ちがったら、見はりが拾ったエラーの中身を報告に書く（これまで黙って過ぎていたエラー） |
EOF
git add "deliveries/計画/修正版S2_未知のモードの停止_計画と合格基準.md"; git commit -q -m "S2 plan: add headless gaps (AI DIRECT swallows engine errors, live error lacks reason) with criteria before coding

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_018JtMvLWoGS1AZgH1D8ZESZ" && git log --oneline -1