// CI4 第1段：ヘッドレスに読むだけの命令を5つ足す（headless-api.js を書きかえる。元の雛形は S3 のもの）
// node patch_hl.js <headlessDir>
//   getLeadDictionary（C1）・getReasonAudit（C6）・getCenterStats（C3）・getCountTable（C5）・getBatteryTable（C4）
//   すべて RO_METHODS に入れる（乱数・時計・演出の乱数を変えない。変わったら roChanged に数える）。本体の hlCi4 が独立した写しを返す。
const fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2]), F = path.join(dir, 'headless-api.js');
let s = fs.readFileSync(F, 'utf8');
if (s.includes('getLeadDictionary')) { console.log('ALREADY'); process.exit(0); }
const need = (cond, what) => { if (!cond) { console.error('PATCH_FAIL ' + what); process.exit(1); } };
// 1) 方法
const anchor = "  getGameHighlights(filter = {}) {";
need(s.includes(anchor), 'anchor getGameHighlights');
const meth = `  /* CI4 第1段（読むだけ）：配球の記録と理由の監査。本体の hlCi4 が独立した写しを返す（記録・セーブ・乱数を変えない） */
  _ci4(what, a) { const N = this._need(); let f; try { f = this.ev('hlCi4'); } catch (e) { f = null; } if (typeof f !== 'function') throw new HeadlessError('NOT_AVAILABLE', 'このエンジンには CI4 の配球の監査がない（CI4 第1段から）'); const r = f(N, what, a || {}); if (r && r.error) throw new HeadlessError('BAD_ARGS', r.error); return { ok: true, ...r }; }
  getLeadDictionary(a = {}) { return this._ci4('dict', a); }
  getReasonAudit(a = {}) { return this._ci4('audit', a); }
  getCenterStats(a = {}) { return this._ci4('center', a); }
  getCountTable(a = {}) { return this._ci4('count', a); }
  getBatteryTable(a = {}) { return this._ci4('battery', a); }
`;
s = s.replace(anchor, meth + anchor);
// 2) 命令の振り分け
const dflt = "        default: throw new HeadlessError('BAD_COMMAND'";
need(s.split(dflt).length === 2, 'default case');
s = s.replace(dflt, "        case 'getLeadDictionary': out = this.getLeadDictionary(A); break; case 'getReasonAudit': out = this.getReasonAudit(A); break; case 'getCenterStats': out = this.getCenterStats(A); break; case 'getCountTable': out = this.getCountTable(A); break; case 'getBatteryTable': out = this.getBatteryTable(A); break;\n" + dflt);
// 3) 読むだけの表
const ro = "const RO_METHODS = [";
need(s.split(ro).length === 2, 'RO_METHODS');
s = s.replace(ro, ro + "'getLeadDictionary', 'getReasonAudit', 'getCenterStats', 'getCountTable', 'getBatteryTable', ");
fs.writeFileSync(F, s);
// 4) README に命令を足す（表の行）
const RM = path.join(dir, 'README.md');
if (fs.existsSync(RM)) { let r = fs.readFileSync(RM, 'utf8'); if (!r.includes('getLeadDictionary')) {
  r += `
## CI4 第1段：配球の記録と理由の監査（読むだけ）
| 命令 | 引数 | 返すもの |
|---|---|---|
| \`getLeadDictionary\` | \`team\`（文面の反復を守備球団で絞る。省略可） | 理由の辞書の静的な数（規則・文面・群・条件・型・差し込み・重複）、今季の発火（使われた規則・文面・まだ使われない規則）、文面の反復（直近8球・同じ打席・同じ試合。理由1件が単位） |
| \`getReasonAudit\` | \`team\`・\`detail\`（真なら印の付いた球をすべて。既定は50件まで） | 理由の構造の検査（段階と主体・差し込み・同じ群・比べた候補・記録で決まる条件）。各検査の対象・通らない・記録で決まらない・例 |
| \`getCenterStats\` | \`year\`・\`team\`・\`catcher\`・\`pitcher\`・\`by\`（all・team・c・p・count） | 中央の要求・実投球・逆球（中央以外の要求→中央）・中央の要求→外れ・3ボールからの四球。率・分子・分母・95%の幅（Wilson）・形成中 |
| \`getCountTable\` | \`year\`・\`team\`・\`catcher\`・\`pitcher\` | 12カウントの要求の球種・高中低・内外・ゾーン内・中央・実投球のゾーン内・結果の種類 |
| \`getBatteryTable\` | \`kind\`（C 捕手・P 投手・X 捕手×投手・T 守備球団）・\`year\` | 首振り率・首振りなし（組）・合意区画どおり・要求どおり・要求の区画どおり。定義と分母・形成中 |

- 5つとも読むだけの命令（何回実行しても乱数・時計・演出の乱数・セーブを変えない）。
- 範囲：getLeadDictionary の反復と getReasonAudit は捕手リードAIの詳細な記録（直近3試合・各600球まで）。getCenterStats・getCountTable・要求の達成は全試合の一球の記録（N.plog）。首振り・合意は捕手リードAIの年の集計。
- 物理エンジンのモードは一球の記録に無いので、モード別には分けない。自分の球団の試合で監督が指定した球（手動・作戦）は一球の記録では区別できず、「要求」に混ざることがある。
`;
  fs.writeFileSync(RM, r); } }
console.log('PATCHED ' + F);
