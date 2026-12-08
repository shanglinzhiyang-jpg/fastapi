// CI4 第2段.2b-2：ヘッドレスの自分の球団のサインの命令の、誤りの文・誤りの種類・README の直し（headless-api.js と README.md を書きかえる。patch_hl2.js の続き）。
// 書いた時刻はファイルの保存の時刻を見ること。計画：work/ci4e/CI4_S2_2b2_PLAN.md §1.1（H1・H2・H3）。
// node patch_hl3.js <headlessDir>
//   H1：getOwnBatterySign の文。生中継（liveStart・liveCommand）は打席の前で止まる（投球の前では止まらない）ので、「試合は1試合単位で進む」だけの説明を正す。誤りの種類は NOT_READY のまま。
//   H2：getOwnSignHistory は _ci4 を通さず同じ形で hlCi4(N,'own') を呼ぶ。本体の NOT_MY_TEAM は NOT_MY_TEAM のまま、own の枝が無い古いエンジンは NOT_AVAILABLE。ほかの誤りは BAD_ARGS（_ci4 と同じ）。
//   H3：README の第2段.2b の表を書きなおす（記録の範囲・確定したサインだけ・試合の途中・いまの自分の球団・team の形・誤りの種類・新しい欄）。
//   _ci4・既存の命令・RO_METHODS・命令の振り分けは変えない。
const fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2]), F = path.join(dir, 'headless-api.js');
let s = fs.readFileSync(F, 'utf8');
if (s.includes('第2段.2b-2')) { console.log('ALREADY'); process.exit(0); }
const need = (cond, what) => { if (!cond) { console.error('PATCH_FAIL ' + what); process.exit(1); } };
const one = (old, nw, what) => { need(s.split(old).length === 2, what); s = s.replace(old, nw); };
// H2
one("  getOwnSignHistory(a = {}) { this._ci4own(a); return this._ci4('own', a); }\n",
  "  /* 第2段.2b-2：_ci4 と同じ形で呼ぶが、本体の NOT_MY_TEAM はそのまま、own の枝が無い古いエンジンは NOT_AVAILABLE にする（前はどちらも BAD_ARGS） */\n" +
  "  getOwnSignHistory(a = {}) { const N = this._ci4own(a); let f; try { f = this.ev('hlCi4'); } catch (e) { f = null; } if (typeof f !== 'function') throw new HeadlessError('NOT_AVAILABLE', 'このエンジンには CI4 の配球の監査がない（CI4 第1段から）'); const r = f(N, 'own', a || {}); if (r && r.error) { if (r.code === 'NOT_MY_TEAM') throw new HeadlessError('NOT_MY_TEAM', r.error); if (r.error === 'unknown own') throw new HeadlessError('NOT_AVAILABLE', 'このエンジンには自分の球団のサインの履歴が無い（CI4 第2段.2b から）'); throw new HeadlessError('BAD_ARGS', r.error); } return { ok: true, ...r }; }\n",
  'getOwnSignHistory');
// H1
one("throw new HeadlessError('NOT_READY', 'ヘッドレスは投球の前で止まれないので未対応（試合は1試合単位で進む）。投球の前のサインは作らず、試合も進めない。確定したサインは getOwnSignHistory で読む'); }",
  "throw new HeadlessError('NOT_READY', '未対応：ヘッドレスは投球の前で止まれない（試合は1試合単位で進み、生中継〔liveStart・liveCommand〕でも止まるのは打席の前だけ）。投球の前のサインは作らず、試合も進めない。確定したサインは getOwnSignHistory で読む'); }",
  'getOwnBatterySign');
fs.writeFileSync(F, s);
// H3
const RM = path.join(dir, 'README.md');
let r = fs.readFileSync(RM, 'utf8');
const head = '\n## CI4 第2段.2b：自分の球団だけのサインの履歴（読むだけ）\n';
need(r.split(head).length === 2, 'README の第2段.2b の節');
const at = r.indexOf(head), rest = r.slice(at + head.length), endRel = rest.search(/\n## /), end = endRel < 0 ? r.length : at + head.length + endRel;
need(endRel < 0, 'README の第2段.2b の節が最後でない（書きかえの範囲を決められない）');
r = r.slice(0, at) + `
## CI4 第2段.2b：自分の球団だけのサインの履歴（読むだけ。第2段.2b-2 で説明を直した）
| 命令 | 引数 | 返すもの |
|---|---|---|
| \`getOwnSignHistory\` | \`team\`（省略可。自分の球団の ID と**同じ文字のときだけ**通る。ちがう球団・小文字・数・空文字などは誤り NOT_MY_TEAM）・\`game\`（試合の key。省略可） | 1035 の詳しい記録のうち、**いまの自分の球団が守った球の行だけ**（要求・投手の案・合意・首振り・理由など、記録のまま・独立した写し）。相手の球団の守備の行・守備の球団が記録に無い行・自分の球団が出ない試合は返さず、数だけ（\`excluded.opponent\`・\`held.noTeam\`・\`excluded.otherGames\`）。自分の球団は監督の操作する球団（\`N.mgr.team\`、無ければ \`N.me.team\`。呼び出し側の申告では決めない） |
| \`getOwnBatterySign\` | \`team\`（同上） | 誤り NOT_READY。ヘッドレスは投球の前で止まれない（試合は1試合単位で進み、生中継 \`liveStart\`・\`liveCommand\` でも止まるのは打席の前だけ）ので、この命令は**未対応**（仕様 CI-311）。この命令の NOT_READY は、いつもこの意味（「まだ作られていない」〔CI-310〕の場合は無い）。サインを作らず、試合も進めない。確定したサインは getOwnSignHistory で読む |

- 記録の範囲：元は \`S.ai1035.recent\`。**全球団で共通の直近3試合**（記録が詳しく残った試合）で、自分の球団の直近3試合ではない。\`N.ai1035Log='all'\`（全試合を詳しく残す）のときなどは、自分の試合が押し出されて 0 試合になることがある。各試合 600 球まで（切れた試合は \`cut: true\`）。
- **確定したサインだけ**（1球に最後の1行）。首振りで消えた最初のサインは行の \`req\` に残る。失効したサインは記録に無いので返さない（対象外）。
- **試合の途中の球は、試合が終わるまで入らない**。生中継の最中に呼ぶと、終わった試合だけが返る。
- 持ち主は「いまの自分の球団」で決める（前の季の試合でも、行の \`team\` がいまの自分の球団なら返す）。
- 答えの欄：\`team\`・\`source\`・\`games\`（試合ごとに key・y・round・day・home・away・score・\`n\`〔返した行の数〕・\`cut\`・\`rows\`）・\`total\`・\`excluded\`・\`held\`。\`game\` を渡したときだけ \`gameAsked\`（渡した値）と \`gameFound\`（recent にその key の試合があったか。自分の球団が出ない試合でも真）。
- 誤り：NOT_MY_TEAM（\`team\` が自分の球団とちがう）・NO_GAME（ゲームを読みこんでいない）・NOT_AVAILABLE（この命令の無い古いエンジン）・NOT_READY（getOwnBatterySign）。
` + r.slice(end);
fs.writeFileSync(RM, r);
console.log('PATCHED ' + F);
