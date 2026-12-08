// CI4 第2段.2b：ヘッドレスに読むだけの命令を2つ足す（headless-api.js を書きかえる。work/ci4/patch_hl.js の続き）。書いた時刻はファイルの保存の時刻を見ること。
// node patch_hl2.js <headlessDir>
//   getOwnSignHistory：本体の hlCi4(N,'own') が、自分の球団が守った球の行だけを独立した写しで返す（計画 CI4_S2_2b_PLAN.md §1.2）。
//   getOwnBatterySign：ヘッドレスは投球の前で止まれないので、いつも NOT_READY（未対応）。サインを作らない・試合を進めない（§1.3、仕様 第126章・CI-310・311）。
//   どちらも、引数 team が自分の球団（_myTeam）とちがうときは NOT_MY_TEAM。RO_METHODS に入れる（乱数・時計・演出の乱数を変えない。変わったら roChanged に数える）。
//   既存の命令・_ci4 は変えない。足すだけ。
const fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2]), F = path.join(dir, 'headless-api.js');
let s = fs.readFileSync(F, 'utf8');
if (s.includes('getOwnSignHistory')) { console.log('ALREADY'); process.exit(0); }
const need = (cond, what) => { if (!cond) { console.error('PATCH_FAIL ' + what); process.exit(1); } };
need(s.includes('getBatteryTable(a = {}) { return this._ci4(\'battery\', a); }'), 'CI4 第1段の命令が無い（patch_hl.js が先）');
// 1) 方法
const anchor = "  getGameHighlights(filter = {}) {";
need(s.split(anchor).length === 2, 'anchor getGameHighlights');
const meth = `  /* CI4 第2段.2b（読むだけ）：自分の球団だけのサインの履歴（候補9）。自分の球団は _myTeam(N)（呼び出し側の申告で決めない：仕様 第126章） */
  _ci4own(a) { const N = this._need(), my = this._myTeam(N); if (a && a.team != null && a.team !== my) throw new HeadlessError('NOT_MY_TEAM', 'サインを読めるのは自分の球団だけ'); return N; }
  getOwnSignHistory(a = {}) { this._ci4own(a); return this._ci4('own', a); }
  getOwnBatterySign(a = {}) { this._ci4own(a); throw new HeadlessError('NOT_READY', 'ヘッドレスは投球の前で止まれないので未対応（試合は1試合単位で進む）。投球の前のサインは作らず、試合も進めない。確定したサインは getOwnSignHistory で読む'); }
`;
s = s.replace(anchor, meth + anchor);
// 2) 命令の振り分け
const dflt = "        default: throw new HeadlessError('BAD_COMMAND'";
need(s.split(dflt).length === 2, 'default case');
s = s.replace(dflt, "        case 'getOwnSignHistory': out = this.getOwnSignHistory(A); break; case 'getOwnBatterySign': out = this.getOwnBatterySign(A); break;\n" + dflt);
// 3) 読むだけの表
const ro = "const RO_METHODS = [";
need(s.split(ro).length === 2, 'RO_METHODS');
s = s.replace(ro, ro + "'getOwnSignHistory', 'getOwnBatterySign', ");
fs.writeFileSync(F, s);
// 4) README に命令を足す（表の行）
const RM = path.join(dir, 'README.md');
if (fs.existsSync(RM)) { let r = fs.readFileSync(RM, 'utf8'); if (!r.includes('getOwnSignHistory')) {
  r += `
## CI4 第2段.2b：自分の球団だけのサインの履歴（読むだけ）
| 命令 | 引数 | 返すもの |
|---|---|---|
| \`getOwnSignHistory\` | \`team\`（省略可。自分の球団とちがうと誤り NOT_MY_TEAM）・\`game\`（試合の key。省略可） | 1035 の詳しい記録（直近3試合）のうち、自分の球団の試合で**自分の球団が守った球の行だけ**（要求・投手の案・合意・首振り・理由など、記録のまま・独立した写し）。相手の球団の守備の行・守備の球団が記録に無い行・自分の球団が出ない試合は返さず、数だけ（excluded・held）。自分の球団は監督の操作する球団（呼び出し側の申告では決めない） |
| \`getOwnBatterySign\` | \`team\`（同上） | いつも誤り NOT_READY（ヘッドレスは投球の前で止まれないので未対応）。サインを作らず、試合も進めない。確定したサインは getOwnSignHistory で読む |
`;
  fs.writeFileSync(RM, r); } }
console.log('PATCHED ' + F);
