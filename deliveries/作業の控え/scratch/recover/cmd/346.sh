kill(){ for a in "$@"; do [ "$a" = "-0" ] && return 1; done; echo "[stub] kill $*" >&2; return 0; }
cd /tmp/claude-0/-home-user-fastapi/c34335fd-ad33-5cd1-8ca6-4b153ab66064/scratchpad/recover/fakerepo; cat >> "deliveries/計画/修正版S2_未知のモードの停止_計画と合格基準.md" <<'EOF'

## 6. 追加：ブラウザでセーブを開いたときに物理のモードを反映する（前からの重大な不具合。2026-12-06、コードを書く前に書いた）
### 6.1 見つけたこと
- S2 の U-4（ブラウザ）の試験を作る途中で見つけた。ブラウザでセーブを開く入口（タイトル画面の start → openNPB）は、物理のモードを反映する処理（BP2.sync）を呼ばない。
  反映するのは、物理エンジンの設定で選びなおしたとき（bp2SetMode）と、physics-v1 の失敗で進める前にもどしたとき（bp4TxRestore）だけ。
- そのため、ブラウザで physics-v1 のセーブを開くと、物理の包みが入らず、試合は**だまって legacy の判定で進む**（画面・セーブの表示は physics-v1 のまま）。shadow のセーブは物理の記録が取られない。
- 確かめたこと（試験の道具 s2_probe.js）：O57v（納品93）と O57w（修正版 S1）で、physics-v1 のセーブを開いて1日進めると、包みは入っていない（installed:false）・物理で決めた打球 0 → 0・物理の記録 0。モードの判定は {mode:physics-v1, ok:true}。
- いつから：読みこみで反映しない作りは、shadow が入った O57e（納品85）・physics-v1 が入った O57i（納品86）から O57w まで同じ（反映を呼ぶ所は bp2SetMode・bp4TxRestore だけ）。
- 試験で見のがした理由：ブラウザとヘッドレスの一致の試験（BP7-53・eq10、off_hl_equiv.js）は、ヘッドレス側も openNPB で開くだけで反映を呼ばない作りだった。両方とも legacy で進み、「一致」と出た。物理が実際に決めた数（0 より大きいこと）を確かめていなかった。
- ヘッドレス（loadSave・newSeason）は前から反映している。ヘッドレスの成績・試験（P6.1・XBH・CE・BP など）は物理で進んでいる。影響はブラウザだけ。
### 6.2 直し方
1. openNPB を外から包み（名前の順で最後のモジュール）、元の openNPB を呼ぶ**前**に `BP2.sync(N)` を呼ぶ（元の openNPB は中で、たまった日の試合を advance で進めるので、その前に反映する）。元を呼んだ**あと**にも同じ反映を呼ぶ（初めて開いて N ができたとき。反映は何度呼んでも同じ）。
2. 反映は状態・乱数・時計を変えない（包みの付けはずし・今のモードの名前・追加プレーの一覧だけ）。読みこみの途中の処理（hmLoad・offRecover・offMigrate・tedApply）は物理のモードの項目（bpMode・bpModeVer・bpExtras）を書かない（grep で確かめた。書くのは bp2SetMode と追加プレーの設定だけ）。
3. ヘッドレスも同じモジュールを読むので、loadSave の中の openNPB でも反映が呼ばれる（そのあとの _bpSync と同じ結果。2回になるだけ）。
4. 試験の道具：BP7-53・eq10 に「両方で物理が決めた打球の数が 0 より大きい」ことを足す（今の版で両方 legacy の比べ合いを合格にしない）。
### 6.3 試験と合格の基準
| ID | 試験 | 合格の条件 |
|---|---|---|
| L-1 | ブラウザで physics-v1 のセーブを開く（s2_probe.js） | 開いた直後に包みが入る（installed:true）。1日進めると、物理で決めた打球の数が 0 より大きい |
| L-2 | ブラウザで shadow のセーブを開いて1日 | 包みが入り、物理の記録（BP2_S.n）が 0 より大きい。成績・状態は legacy の判定のまま（shadow の約束） |
| L-3 | ブラウザで legacy のセーブ・物理の項目がない古いセーブを開いて1日 | 包みは入らない。状態のハッシュ・乱数の数が直す前（O57w）と同じ |
| L-4 | 同じページで physics-v1 のセーブのあとに legacy のセーブを開く（タイトルにもどって別のセーブ） | 2つめでは包みが外れ、追加プレーの一覧が空。1つめを開かずに2つめだけ開いた回と同じ結果 |
| L-5 | ブラウザとヘッドレスの一致（BP7-53・eq10 を 6.2 の 4 のとおり直して） | 同じ physics-v1 の状態から同じ日数で、確定した状態が同じ。両方で物理が決めた打球の数が 0 より大きく、同じ |
| L-6 | ヘッドレスに影響がない | S1（headless141）と同じ種・同じ操作で、legacy・shadow・physics-v1 の状態・乱数・成績が同じ（U-5 の same_hl・state_hash・P7-EQ に含める） |
| L-7 | 未知のモードのセーブをブラウザで開く（U-4） | 開いた時点で包みが入り、進めると最初の1球の前で止まって、進める前の状態にもどる（U-4 の条件） |
- 直す前の版（O57w）では L-1・L-2・L-5（物理が決めた数）が不合格になることを先に確かめ、報告に書く（試験が不具合を見つけられることの確認）。
### 6.4 報告に書くこと
- 納品85〜93（と修正版 S1）のブラウザでは、physics-v1・shadow のセーブを開いたあとの試合は legacy の判定で進んでいた。ブラウザでそのまま遊んだセーブの成績は、物理の成績ではない。
- 設定画面で physics-v1 を選んだ直後（同じページの中）は物理で進んでいた。ページを開きなおすと legacy にもどっていた。
- BP7-53・eq10 の「合格」は、物理を試していなかった（両方 legacy）。直したあとの結果に置きかえる。
EOF
git add "deliveries/計画/修正版S2_未知のモードの停止_計画と合格基準.md"; git commit -q -m "S2 plan: add browser physics-mode sync on open (pre-existing defect) criteria L-1..L-7 before coding

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_018JtMvLWoGS1AZgH1D8ZESZ" && git log --oneline -1