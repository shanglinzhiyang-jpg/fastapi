// CI4 本体B-2a（下書き）：ヘッドレスに読むだけの命令 getCi4Guard を足し、README に strict の節を足す（計画 CI4_BODY_B2a_PLAN.md §1.5）。
// node patch_hl_b2a.js <headlessDir>。直す前の文がちょうど1つずつ無ければ止める（何も書かない）。
const fs = require('fs'), path = require('path');
const dir = path.resolve(process.argv[2]), F = path.join(dir, 'headless-api.js'), RM = path.join(dir, 'README.md');
let s = fs.readFileSync(F, 'utf8'), r = fs.readFileSync(RM, 'utf8');
if (s.includes('getCi4Guard')) { console.log('ALREADY'); process.exit(0); }
const one = (t, a, what) => { if (t.split(a).length !== 2) { console.error('PATCH_FAIL ' + what); process.exit(1); } };
// 1) 方法（getCi4Shadow のうしろ）
const a1 = "  getCi4Shadow(A = {}) {"; one(s, a1, 'getCi4Shadow');
const m1 = "  /* CI4 本体B-2a（読むだけ）：中央の禁止（strict）の集計。本体の CI4G_API が独立した写しを返す（乱数・時計・セーブを変えない） */\n"
  + "  getCi4Guard(A = {}) { this._need(); let C; try { C = this.ev('typeof CI4G_API === \"undefined\" ? null : CI4G_API'); } catch (e) { C = null; } if (!C || typeof C.read !== 'function') throw new HeadlessError('NOT_SUPPORTED', 'このエンジンには CI4 の中央の禁止の集計がない（本体B-2a から）'); const x = C.read(A || {}); if (!x.ok) throw new HeadlessError(x.code || 'BAD_ARGS', x.err); return x; }\n";
s = s.replace(a1, m1 + a1);
// 2) 命令の振り分け
const a2 = "case 'getCi4Shadow': out = this.getCi4Shadow(A); break;"; one(s, a2, 'dispatch');
s = s.replace(a2, a2 + " case 'getCi4Guard': out = this.getCi4Guard(A); break;");
// 3) 読むだけの表
const a3 = "const RO_METHODS = ['getCi4Mode', 'getCi4Shadow', "; one(s, a3, 'RO_METHODS');
s = s.replace(a3, a3 + "'getCi4Guard', ");
// 4) README：setCi4Mode の行と、strict の節
const a4 = "| `setCi4Mode` | `mode`（'legacy' か 'shadow'） |"; one(r, a4, 'README setCi4Mode row');
r = r.replace(a4, "| `setCi4Mode` | `mode`（'legacy'・'shadow'・'strict'。strict は本体B-2a から） |");
const a5 = "誤り：BAD_ARGS（ほかの値）・NOT_NOW（試合采配の途中）・NO_GAME |"; one(r, a5, 'README setCi4Mode errors');
r = r.replace(a5, "誤り：BAD_ARGS（ほかの値）・NOT_NOW（試合采配の途中。strict への・strict からの切りかえは、試合の途中のセーブ〔イニングの頭から再開する記録〕があるときも）・NO_GAME |");
r += `
## CI4 本体B-2a：strict（中央の要求の禁止）
- 計画：CI4_BODY_B2a_PLAN.md。\`setCi4Mode {"mode":"strict"}\` で選ぶ（ブラウザはメニューの「プレーの設定」の「CI4（捕手の新しい評価）のモード」）。セーブのキーは \`ci4Mode\`＝'strict'（legacy はキーを置かない）。**strict のセーブを、strict を知らない古い版で開くと、知らないモードとして1日を始める前に止まる**（その版で legacy にもどせる）。
- strict の試合では、**全12球団の CPU と自分の球団の捕手AIの自動の配球**が、ど真ん中（中央 z=4）を要求・代案・合意しない。全12カウント・全捕手タイプ・全投手・全試合進行方式（自動試合・試合采配・ヘッドレス）で同じ。首振りのあとの再提案・投手の対案・候補が足りないときの代わり・1035 の最終の選びなおしでも中央にもどさない。中央以外の候補が1つも無いときは、中央にせずに誤りで止める。
- **監督の明示の指定は許す**：自分の球団の配球サイン（\`sign\`）・手で決めた1球・ピッチアウト・申告敬遠は、中央を指定すればそのまま投げる（集計は手動として別に数える）。
- **投げた球が中央に入る失投は従来どおり起こる**（制球の処理と物理エンジンの判定は変えていない）。実際に中央に入った球は別に数える。
- 1035 FINAL の凍結の区間の文は変えていない（外から包むだけ）。ガードは乱数を引かない。legacy と shadow の試合は B-2a の前と同じ。
- モードは試合ごとに、その試合の最初の判断のときの値で決まり、試合の途中では変わらない。

| 命令 | 引数 | 答え |
|---|---|---|
| \`getCi4Guard\` | \`mode\`（'all'・'strict'・'other'。既定 'all'。strict＝strict の試合だけ、other＝それ以外の試合だけ） | \`auto\`（自動の配球：判断の数 \`n\`・中央の要求 \`reqCenter\`・合意 \`agrCenter\`・投手の対案 \`altCenter\`・投手が先に出したかった球 \`pitcherTopCenter\`・1035 の監査の要求と最良・CENTER-02・中央の例外の理由・率 \`reqRate\`・\`agrRate\`・実際に中央に入った球 \`actCenter\`/\`actN\`・中央でない合意から中央に入った球 \`offToCenter\`/\`offN\`・ガードが選びなおした数 \`guard\`）・\`manual\`（監督の指定）・\`cls\`（種類ごとの全部の数）・\`byCount\`（12カウント）・\`byStyle\`（捕手タイプ）・\`bySide\`・\`bySit\`（2ストライク・終盤の接戦・最終回の3-0・3ボール）・\`byTeam\`（守備の球団）・\`threeBall\`（3ボールからの四球）・\`modes\`（モードごとの試合の数）・\`games\`・\`kinds\`・\`note\`。読むだけ |

- 集計はメモリだけ（セーブに入らない）。別のセーブを開いても消えない（この起動のあいだの合計）。書く命令が失敗して状態をもどしたとき・\`liveAbort\`・写しにもどしたときは、集計も写しを取った時にもどる。
- 「自動」は監督の明示の指定が無い球。strict の試合で \`auto.reqCenter\`・\`auto.agrCenter\`・\`auto.altCenter\` が 0 でなければ不具合。
`;
fs.writeFileSync(F, s); fs.writeFileSync(RM, r);
console.log('PATCHED ' + F);
