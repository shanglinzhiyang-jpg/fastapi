// CI4 本体 第A段：ヘッドレスに CI4 のモードと shadow の命令を足す（計画 CI4_BODY_A_PLAN.md §1 A4・§6.5）。書いた時刻はファイルの保存の時刻を見ること。
// node patch_hl6.js <headlessDir>（headless152t を雛形に組み立てた新しいヘッドレスに当てる）。置きかえる前の文が1か所だけあることを確かめる。
const fs = require('fs'), path = require('path');
const D = path.resolve(process.argv[2]), AP = path.join(D, 'headless-api.js'), RM = path.join(D, 'README.md');
let a = fs.readFileSync(AP, 'utf8'), r = fs.readFileSync(RM, 'utf8');
if (a.includes('setCi4Mode')) { console.log('ALREADY'); process.exit(0); }
const need = (c, w) => { if (!c) { console.error('PATCH_FAIL ' + w); process.exit(1); } };
const one = (s, x, y, w) => { need(s.split(x).length === 2, w); return s.replace(x, y); };
// 1) 書く命令の一覧
a = one(a, "'scenarioRevenge', 'setPhysicsMode']);", "'scenarioRevenge', 'setPhysicsMode', 'setCi4Mode']);", 'WRITE_CMDS');
// 2) 命令の本体（getOwnBatterySign の行のあと）
const at = a.indexOf('  getOwnBatterySign(a = {}) {'); need(at >= 0, 'getOwnBatterySign'); const eol = a.indexOf('\n', at); need(eol > at, 'eol');
const M = [
  "  /* CI4 本体 第A段〜：CI4 のモード（legacy・shadow）と shadow の記録（新しい捕手の評価を裏で計算した記録。メモリだけでセーブに入らない） */",
  "  _ci4sh() { let C; try { C = this.ev('typeof CI4SH_API === \"undefined\" ? null : CI4SH_API'); } catch (e) { C = null; } if (!C || typeof C.setMode !== 'function') throw new HeadlessError('NOT_SUPPORTED', 'このエンジンには CI4 の shadow がない（CI4 本体 第A段から）'); return C; }",
  "  setCi4Mode(A = {}) { const N = this._need(); const C = this._ci4sh(); if (this._live) throw new HeadlessError('NOT_NOW', '試合采配の途中は CI4 のモードを変えられない（試合の境目で変える。liveAbort か試合を終えてから）'); const r = C.setMode(N, A.mode); if (!r.ok) throw new HeadlessError(r.code || 'BAD_ARGS', r.err); return r; }",
  "  getCi4Mode() { const N = this._need(); const C = this._ci4sh(); return { ok: true, ...C.status(N) }; }",
  "  getCi4Shadow(A = {}) { this._need(); const C = this._ci4sh(); const r = C.read(A || {}); if (!r.ok) throw new HeadlessError(r.code || 'BAD_ARGS', r.err); return r; }"
].join('\n');
a = a.slice(0, eol + 1) + M + '\n' + a.slice(eol + 1);
// 3) run の振り分け
a = one(a, "case 'getOwnBatterySign': out = this.getOwnBatterySign(A); break;", "case 'getOwnBatterySign': out = this.getOwnBatterySign(A); break;\n        case 'setCi4Mode': out = this.setCi4Mode(A); break; case 'getCi4Mode': out = this.getCi4Mode(); break; case 'getCi4Shadow': out = this.getCi4Shadow(A); break;", 'run');
// 4) 読むだけの命令（乱数・時計を前の値にもどす）
a = one(a, "const RO_METHODS = ['getOwnSignHistory', ", "const RO_METHODS = ['getCi4Mode', 'getCi4Shadow', 'getOwnSignHistory', ", 'RO_METHODS');
// 5) 読みこみ：知らない CI4 のモードなら警告に足す
a = one(a, "{ const m = this._bpSync(); if (m && !m.ok) warnings.push(m.err); }", "{ const m = this._bpSync(); if (m && !m.ok) warnings.push(m.err); }\n    { try { const C = this.ev('typeof CI4SH_API === \"undefined\" ? null : CI4SH_API'), N = this._N(); if (C && N) { const m = C.modeOf(N); if (!m.ok) warnings.push(m.err); } } catch (e) { } } /* CI4 本体 第A段：知らない CI4 のモードは警告（進めると1日の前で止まる） */", 'loadSave');
fs.writeFileSync(AP, a);
// 6) README の節（最後に足す）
need(!r.includes('## CI4 本体 第A段'), 'readme dup');
r = r.replace(/\s*$/, '\n') + `
## CI4 本体 第A段：CI4 のモード（legacy・shadow）と shadow の記録
- 計画：CI4_BODY_A_PLAN.md（§6 に作り方の細部）。**legacy（いまの捕手リードAI 1035 FINAL）と shadow のどちらでも、試合の結果・乱数・成績・セーブの公式の部分・1035 の判断と記録は同じ**。shadow は、1球ごとに 1035 が決めたあとで、新しい評価（CIShadow v0）を裏で計算して記録するだけ。
- セーブのキーは \`ci4Mode\` の1つ（legacy のときは置かない）。**キーが無い古いセーブは legacy**。知らない値（'ci4-x'・数など。のちの段のモード名 ci4-strategy・ci4-battery・ci4-physics もこの版では知らない値）は、1日を始める前に止まる（日付・練習・試合・成績・乱数は進めない）。読みこみの警告にも出る。
- モードは試合ごとに、その試合の最初の球のときの値で決まり、試合の途中では変わらない。

| 命令 | 引数 | 答え |
|---|---|---|
| \`setCi4Mode\` | \`mode\`（'legacy' か 'shadow'） | \`before\`・\`mode\`・\`model\`（'ci4s-v0'）・\`note\`。モードが変わると shadow の記録を消す。誤り：BAD_ARGS（ほかの値）・NOT_NOW（試合采配の途中）・NO_GAME |
| \`getCi4Mode\` | なし | \`mode\`・\`modeOk\`・\`modeError\`・\`inSave\`・\`modes\`・\`later\`（のちの段のモード）・\`model\`・\`records\`・\`games\`。読むだけ |
| \`getCi4Shadow\` | \`limit\`（1〜500、既定 50）・\`offset\`（古い方から数える。無いときは新しい方の \`limit\` 件） | \`summary\`（件数・1035 の要求と同じ割合・球種だけ・区画だけ同じ割合・差の分布・深さ2で最良が変わった割合・計算の時間の中央と99%点〔µs〕）・\`records\`（1球の記録）・\`recentGames\`（直近20試合の要約）。読むだけ |

- 1球の記録の主な欄：\`best\`（shadow の最良。深さ2）・\`best1\`（深さ1の最良）・\`req\`（1035 の要求〔判断の監査の第1候補〕。無い球は null）・\`ini\`（最初のサイン）・\`agr\`（合意）・\`act\`（実投球）・\`res\`（結果）・\`end\`（打席の終わりの記号）。候補の \`c\` は「値−その場面の RE」（期待失点の変化。小さいほど捕手によい）。\`dq\`＝1035 の要求の値−shadow の最良の値（同じ shadow の型で比べた差。0 以上）。\`react\`（見逃しのボール・見逃しのストライク・空振り・ファウル・死球・インプレーの確率。和が1）。\`exec\`（最良の候補の実行の分布の要約）。\`exc:'MANUAL'\`（申告敬遠・手動の球。一致の割合から外す）。
- shadow が使う入力は、公開の値（カウント・走者・登録の球種・能力・投球数）と観測（捕手の感じた制球・打者の観測・今季の成績）だけ。投手のその日の本当の状態・打者の本当の得意不得意・次の乱数は使わない。**値は校正していない（第A段は数を出すだけで、どちらがよいかは言わない）**。
- 記録はメモリだけ（最大 20,000 球。古いものから捨て、捨てた数を \`dropped\` に数える）。セーブ・読みこみで消える。
`;
fs.writeFileSync(RM, r);
console.log('PATCH_HL6_OK');
