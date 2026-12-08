// CI4 第2段.2b-4：README の第2段.2b の節の直し（計画 work/ci4g/CI4_S2_2b4_PLAN.md の L1・L2・L4）。headless-api.js は変えない。書いた時刻はファイルの保存の時刻を見ること。
// node patch_hl5.js <headlessDir>（headless152s を雛形に組み立てた headless152t に当てる）。置きかえる前の文が節の中に1か所だけあることを確かめる。
const fs = require('fs'), path = require('path');
const RM = path.join(path.resolve(process.argv[2]), 'README.md');
let r = fs.readFileSync(RM, 'utf8');
if (r.includes('第2段.2b-4')) { console.log('ALREADY'); process.exit(0); }
const H = '## CI4 第2段.2b：', at = r.lastIndexOf(H);
const need = (c, w) => { if (!c) { console.error('PATCH_FAIL ' + w); process.exit(1); } };
need(at >= 0 && r.indexOf('\n## ', at + 1) < 0, 'section (last)');
let sec = r.slice(at);
const one = (a, b, w) => { need(sec.split(a).length === 2, w); sec = sec.replace(a, b); };
one('## CI4 第2段.2b：自分の球団だけのサインの履歴（読むだけ。第2段.2b-2・2b-3 で説明を直した）',
    '## CI4 第2段.2b：自分の球団だけのサインの履歴（読むだけ。第2段.2b-2・2b-3・2b-4 で説明を直した）', 'L0 title');
one('首振りで消えた最初のサインそのものは記録に無い。行の `req` は捕手リードAIの要求（第1候補）で、最初のサインと同じとはかぎらない。',
    '行の `req` は、判断の監査がある球では捕手リードAIの要求（第1候補）で、最初のサインと同じとはかぎらない。**申告敬遠・手動の球（`exception:\'MANUAL\'`）と、判断の監査が無い球（`risk` が null で `exception` が \'MANUAL\' でない行）では、`req` はその球の最初のサイン**（手動の球では指示した球で、`ag` と同じ・`reject` 0・`reason` は空）。首振りで消えた最初のサインの専用の欄は記録に無い。', 'L1 req');
one('`v`（答えの形の版）', '`v`（CI4 の命令で共通の値。この節の答えの形を変えたとき〔第2段.2b-2 の欄・2b-3 の `cut` の null〕も変えていないので、答えの形の見分けには使えない）', 'L2 v');
one('NOT_READY（getOwnBatterySign。いつも）', 'NOT_READY（getOwnBatterySign。ゲームを読みこんでいて `team` が自分の球団と合うときはいつも。先に NO_GAME・NOT_MY_TEAM が返ることがある）', 'L2 NOT_READY');
one('行が 600 以上で記録に試合の球の数が無い古い記録は null〔分からない〕', '行が 600 以上で、記録の試合の球の数 `pitches` が数の型でない〔無い・文字など。古い記録〕ときは null〔分からない〕', 'L4 cut');
r = r.slice(0, at) + sec; fs.writeFileSync(RM, r); console.log('PATCH_HL5_OK');
