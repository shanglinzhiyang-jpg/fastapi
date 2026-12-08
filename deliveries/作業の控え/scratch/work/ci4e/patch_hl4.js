// CI4 第2段.2b-3：getOwnBatterySign の誤りの文と README の第2段.2b の節の直し（計画 work/ci4e/CI4_S2_2b3_PLAN.md の K1・K2・K3・K4・K5・K6）。書いた時刻はファイルの保存の時刻を見ること。
// node patch_hl4.js <headlessDir>（headless152q を雛形に組み立てた headless152r に当てる）。_ci4・ほかの命令・RO_METHODS・振り分けは変えない。
const fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2]), F = path.join(dir, 'headless-api.js'), RM = path.join(dir, 'README.md');
let s = fs.readFileSync(F, 'utf8');
if (s.includes('第2段.2b-3')) { console.log('ALREADY'); process.exit(0); }
const need = (cond, what) => { if (!cond) { console.error('PATCH_FAIL ' + what); process.exit(1); } };
const OLD = "  getOwnBatterySign(a = {}) { this._ci4own(a); throw new HeadlessError('NOT_READY', '未対応：ヘッドレスは投球の前で止まれない（試合は1試合単位で進み、生中継〔liveStart・liveCommand〕でも止まるのは打席の前だけ）。投球の前のサインは作らず、試合も進めない。確定したサインは getOwnSignHistory で読む'); }\n";
need(s.split(OLD).length === 2, 'K3');
s = s.replace(OLD, "  /* 第2段.2b-3：文を直した（打席の前は初球の前でもあるので、止まれないのは「1球ごとの、サインが決まったあと・投げる前」と書く） */\n" +
  "  getOwnBatterySign(a = {}) { this._ci4own(a); throw new HeadlessError('NOT_READY', '未対応：ヘッドレスは、1球ごとの「サインが決まったあと・投げる前」では止まれない（試合は1試合単位で進み、生中継〔liveStart・liveCommand〕でも止まるのは打席の前だけで、そのときは次の球のサインはまだ作られていない）。投球の前のサインは作らず、試合も進めない。確定したサインは getOwnSignHistory で読む'); }\n");
fs.writeFileSync(F, s);
let r = fs.readFileSync(RM, 'utf8'); const H = '## CI4 第2段.2b：'; const at = r.lastIndexOf(H); need(at >= 0 && r.indexOf('\n## ', at + 1) < 0, 'README section (last)');
r = r.slice(0, at) + `## CI4 第2段.2b：自分の球団だけのサインの履歴（読むだけ。第2段.2b-2・2b-3 で説明を直した）
| 命令 | 引数 | 返すもの |
|---|---|---|
| \`getOwnSignHistory\` | \`team\`（省略可。自分の球団の ID と**同じ文字のときだけ**通る。ちがう球団・小文字・数・空文字などは誤り NOT_MY_TEAM）・\`game\`（省略可。試合の key の文字。JSON の引数で渡す。ほかの値は、どの試合にも当たらない） | 1035 の詳しい記録のうち、**いまの自分の球団が守った球の行だけ**（要求・投手の案・合意・首振り・理由など、記録のまま・独立した写し）。相手の球団の守備の行・守備の球団が記録に無い行・自分の球団が出ない試合は返さず、数だけ（\`excluded.opponent\`・\`held.noTeam\`・\`excluded.otherGames\`）。自分の球団は監督の操作する球団（\`N.mgr.team\`、無ければ \`N.me.team\`。呼び出し側の申告では決めない） |
| \`getOwnBatterySign\` | \`team\`（同上） | 誤り NOT_READY。ヘッドレスは、1球ごとの「サインが決まったあと・投げる前」では止まれない（試合は1試合単位で進み、生中継 \`liveStart\`・\`liveCommand\` でも止まるのは打席の前だけで、そのときは次の球のサインはまだ作られていない）。この命令は**いつも未対応（CI-311）として扱う**（「まだ作られていない」〔CI-310〕の答えは返さない）。サインを作らず、試合も進めない。確定したサインは getOwnSignHistory で読む |

- 記録の範囲：元は \`S.ai1035.recent\`。**記録が詳しく残った試合の直近3つ**（列は全球団で1つ）。**ふつうは自分の球団の試合だけが詳しく残る**ので、ふつうは自分の球団の直近3試合になる。\`N.ai1035Log='all'\`（全試合を詳しく残す）のときなどはほかの球団の試合も詳しく残り、自分の試合が押し出されて 0 試合になることがある。監督の球団（\`N.mgr.team\`）と \`N.me.team\` がちがうセーブでは、\`N.me.team\` の球団の試合も詳しく残る。各試合 600 球まで（\`cut\`：600 球の上限で切れた試合は true、切れていなければ false、行が 600 以上で記録に試合の球の数が無い古い記録は null〔分からない〕）。
- **確定したサインだけ**（1球に最後の1行）。首振りで消えた最初のサインそのものは記録に無い。行の \`req\` は捕手リードAIの要求（第1候補）で、最初のサインと同じとはかぎらない。失効したサインは記録に無いので返さない（対象外）。
- **試合の途中の球は、試合が終わるまで入らない**。生中継の最中に呼ぶと、終わった試合だけが返る。
- 持ち主は「いまの自分の球団」で決める（前の季の試合でも、行の \`team\` がいまの自分の球団なら返す）。自分の球団が無い状態では誤りにせず、\`team:null\`・試合 0 で返す。
- key の無い試合も、自分の球団が出ていれば返す（その試合の答えには \`key\` の欄が無い。\`game\` を渡したときは当たらない）。
- 答えの欄：\`v\`（答えの形の版）・\`team\`・\`source\`・\`games\`（試合ごとに key・y・round・day・home・away・score・\`n\`〔返した行の数〕・\`cut\`・\`rows\`）・\`total\`・\`excluded\`・\`held\`。\`game\` を渡したときだけ \`gameAsked\`（渡した値）と \`gameFound\`（recent にその key の試合があったか。自分の球団が出ない試合でも真）。
- 誤り：NOT_MY_TEAM（\`team\` が自分の球団とちがう）・NO_GAME（ゲームを読みこんでいない）・NOT_AVAILABLE（この命令の無い古いエンジン）・NOT_READY（getOwnBatterySign。いつも）。
`;
fs.writeFileSync(RM, r); console.log('PATCH_HL4_OK');
