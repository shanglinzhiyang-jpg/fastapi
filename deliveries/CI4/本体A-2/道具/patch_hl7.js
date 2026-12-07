// CI4 本体A-2：ヘッドレスの命令ごとの写し（_snapAll）に CI4 の shadow の記録の印を足し、もどすとき（_restoreAll）に記録ももどす（計画 CI4_BODY_A2_PLAN.md の M3）。
// README の「CI4 本体 第A段」の節を、記録の消える・もどる時（M2〜M4）と、要約の新しい欄（M5・M6）に合わせる（M9）。書いた時刻はファイルの保存の時刻を見ること。
// node patch_hl7.js <headlessDir>（headless152u を雛形に組み立てた新しいヘッドレスに当てる）。置きかえる前の文が1か所だけあることを確かめる。
const fs = require('fs'), path = require('path');
const D = path.resolve(process.argv[2]), AP = path.join(D, 'headless-api.js'), RM = path.join(D, 'README.md');
let a = fs.readFileSync(AP, 'utf8'), r = fs.readFileSync(RM, 'utf8');
if (a.includes('C.mark()')) { console.log('ALREADY'); process.exit(0); }
const need = (c, w) => { if (!c) { console.error('PATCH_FAIL ' + w); process.exit(1); } };
const one = (s, x, y, w) => { need(s.split(x).length === 2, w); return s.replace(x, y); };
const CI4 = 'typeof CI4SH_API === \\"undefined\\" ? null : CI4SH_API';
// 1) 写し：物理の印（bpm）のあとに CI4 の印（ci4m）
a = one(a, "if (B && typeof B.mark === 'function') bpm = B.mark(); } catch (e) { bpm = null; } return { st, rng, clk, meta: this.meta, hm, vol, bpm }; }",
  "if (B && typeof B.mark === 'function') bpm = B.mark(); } catch (e) { bpm = null; } let ci4m = null; try { const C = this.ev(\"" + CI4 + "\"); if (C && typeof C.mark === 'function') ci4m = C.mark(); } catch (e) { ci4m = null; } return { st, rng, clk, meta: this.meta, hm, vol, bpm, ci4m }; } /* CI4 本体A-2：shadow の記録の印（記録の時計・要約の写し） */", '_snapAll');
// 2) もどす：物理の記録をもどしたあと、CI4 の記録をもどし、もどしたセーブにつなぐ（印が無い・別のエンジンの印なら記録を消してつなぐ）
a = one(a, "this.errors.push('restore physics log ' + e); } } this._bpSync(); }",
  "this.errors.push('restore physics log ' + e); } } { try { const C = this.ev(\"" + CI4 + "\"); if (C && typeof C.rollback === 'function') C.rollback(snap.ci4m || null, this._N()); } catch (e) { this.errors.push('restore ci4 shadow ' + e); } } this._bpSync(); } /* CI4 本体A-2：shadow の記録も命令の前にもどす */", '_restoreAll');
fs.writeFileSync(AP, a);
// 3) README の CI4 本体 第A段の節
r = one(r, "| `getCi4Mode` | なし | `mode`・`modeOk`・`modeError`・`inSave`・`modes`・`later`（のちの段のモード）・`model`・`records`・`games`。読むだけ |",
  "| `getCi4Mode` | なし | `mode`・`modeOk`・`modeError`・`inSave`・`modes`・`later`（のちの段のモード）・`model`・`configHash`・`records`（いまの記録の数）・`games`（記録した shadow の試合の数）。読むだけ |", 'readme getCi4Mode');
r = one(r, "| `getCi4Shadow` | `limit`（1〜500、既定 50）・`offset`（古い方から数える。無いときは新しい方の `limit` 件） | `summary`（件数・1035 の要求と同じ割合・球種だけ・区画だけ同じ割合・差の分布・深さ2で最良が変わった割合・計算の時間の中央と99%点〔µs〕）・`records`（1球の記録）・`recentGames`（直近20試合の要約）。読むだけ |",
  "| `getCi4Shadow` | `limit`（1〜500、既定 50）・`offset`（古い方から数える。無いときは新しい方の `limit` 件） | `summary`（件数・1035 の要求と同じ割合・球種だけ・区画だけ同じ割合・差の分布・深さ2で最良が変わった割合・計算の時間の中央と99%点〔µs〕・`configHash`・`coverage`・監督の指示の球 `cons`）・`records`（1球の記録）・`recentGames`（いまの記録の中の直近20試合の要約）。読むだけ |", 'readme getCi4Shadow');
r = one(r, "`exc:'MANUAL'`（申告敬遠・手動の球。一致の割合から外す）。",
  "`exc:'MANUAL'`（申告敬遠・手動の球。一致の割合から外す）。`cons:1`（監督の指示の球＝配球サイン・ウエスト・敬遠など。1035 は指示の中で選び、shadow は全部の候補から選ぶので、**一致の割合・差の分布から外し**、`summary.cons`・`consReqN`・`consSameReq` に別に数える）。`kind`（試合の種類）・`key`（1球の鍵＝1035 の判断の番号。無い球は試合・打席・球の番号など）。", 'readme cons');
r = one(r, "- shadow が使う入力は、公開の値（カウント・走者・登録の球種・能力・投球数）と観測（捕手の感じた制球・打者の観測・今季の成績）だけ。投手のその日の本当の状態・打者の本当の得意不得意・次の乱数は使わない。",
  "- shadow が使う入力は、公開の値（カウント・走者・登録の球種・能力・投球数）と観測（捕手の感じた制球・打者の観測・今季の成績）だけ。投手のその日の本当の状態・打者の本当の得意不得意・次の乱数は使わない。能力は素の選手の値（自分の選手〔プロの選手モード〕の球でも、その日の調子や隠れた補正を足さない値）。", 'readme ability');
r = one(r, "- 記録はメモリだけ（最大 20,000 球。古いものから捨て、捨てた数を `dropped` に数える）。セーブ・読みこみで消える。",
  [
    "- 記録はメモリだけ（最大 20,000 球。古いものから捨て、捨てた数を `dropped` に数える。要約は捨てた球もふくむ）。セーブ（書き出し）では消えない。",
    "- **記録が消える時**：別のセーブを開いたとき（`loadSave`・`newSeason`・ブラウザでセーブを開く。同じセーブを開きなおしただけでは消えない）、モードを変えたとき（`setCi4Mode`）、`reset` のとき。",
    "- **記録がもどる時**：書く命令が失敗して状態をもどしたとき・`liveAbort`・試合采配の失敗で試合の前にもどしたとき・`liveResume`／`liveRestoreInning` で写しにもどしたときは、記録と要約も写しを取った時にもどる（ブラウザの1日の取り消しも同じ）。新しいエンジンで `liveResume` したときは、前のエンジンの記録は持ちこさない（記録は空から）。",
    "- **作りなおし**：同じセーブの中で同じ試合を作りなおしたとき（ブラウザの試合采配のイニングの頭からの作りなおし・途中保存からの再開）は、その試合の前の記録を消して、作りなおした試合の球で記録しなおす（`coverage.rebuilt`・`rebuiltDrop`）。同じ1球の鍵の記録が来たら新しい方にする（`coverage.dupKey`）。",
    "- `coverage`：`evaluated`（計算して記録した球）・`noN`（試合の文脈にセーブが無い試合〔二軍・国際大会など〕の球。計算しない。読みこんでいるセーブが shadow のときに数える）・`noNKind`（その種類ごと）・`byKind`（試合の種類ごとの計算した球）・`manual`・`cons`・`rebuilt`・`rebuiltDrop`・`dupKey`。`configHash` は shadow の型の設定（リーグの値・重み・版）の hash。"
  ].join('\n'), 'readme records');
fs.writeFileSync(RM, r);
console.log('PATCHED', AP, RM);
