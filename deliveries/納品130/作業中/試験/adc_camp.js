// AI DIRECT の campaign-* 命令の動作確認（命令ごとに別のプロセス＝実際の使い方と同じ）と、headless-cli の例（samples/17_campaign.json）
// 使い方: node adc_camp.js <HD> <save> <specDir> <workDir> <out.json>
'use strict';
const { spawnSync } = require('child_process'), fs = require('fs'), path = require('path');
const [HD, SAVE, SPECD, W, OUT] = process.argv.slice(2);
fs.rmSync(W, { recursive: true, force: true }); fs.mkdirSync(W, { recursive: true });
const sv = path.join(W, 'current.json'); fs.copyFileSync(SAVE, sv);
const sp = n => path.join(SPECD, n + '.json');
const mk = (n, o) => { const f = path.join(W, n + '.json'); fs.writeFileSync(f, JSON.stringify(o)); return f; };
const R = []; let n = 0;
const adc = (label, args, expect) => {
  const t0 = Date.now(); const p = spawnSync(process.execPath, ['--max-old-space-size=2096', path.join(HD, 'ai-manager.mjs'), ...args, '--save', sv], { encoding: 'utf8', maxBuffer: 1 << 28, cwd: W });
  let j = null; try { j = JSON.parse(p.stdout); } catch (e) { j = { parseError: String(e.message), raw: String(p.stdout).slice(0, 300), stderr: String(p.stderr).slice(-300) }; }
  const ok = expect(j, p.status); const row = { n: ++n, label, args: args.join(' '), exit: p.status, ms: Date.now() - t0, pass: !!ok, ok: j && j.ok, code: j && j.error && j.error.code, revision: j && j.revision, brief: brief(j) };
  R.push(row); process.stdout.write(JSON.stringify(row) + '\n'); return j;
};
const brief = j => { if (!j) return null; const o = {}; for (const k of ['status', 'result', 'tries', 'gamesCommitted', 'active', 'readOnly']) if (j[k] !== undefined) o[k] = j[k];
  if (j.feasibility) o.feas = j.feasibility.status; const q = j.campaign || j.plan || j.verify || j.report; if (q) { for (const k of ['status', 'tries', 'gamesCommitted', 'cancelled']) if (q[k] !== undefined) o[k] = q[k]; if (q.feasibility) o.feas = q.feasibility.status; if (q.final) o.final = q.final.result; if (q.checks) o.checks = q.checks.map(c => c.name + ':' + c.ok).join(','); } if (j.checks) o.checks = j.checks.map(c => c.name + ':' + c.ok).join(','); if (j.error) o.err = String(j.error.message).slice(0, 120); if (j.result && typeof j.result === 'object') o.res = Object.keys(j.result).slice(0, 8).join(','); return o; };
const res = j => (j && (j.campaign || j.plan || j.verify || j.report)) || {};
// --- 読むだけ
adc('plan ok (A1)', ['campaign-plan', '--spec', sp('A1')], j => j.ok && res(j).feasibility && res(j).feasibility.status === 'ok');
adc('plan contradiction (D1)', ['campaign-plan', '--spec', sp('D1')], j => j.ok && res(j).feasibility && res(j).feasibility.status === 'contradiction');
adc('alias: campaign --action plan (D3)', ['campaign', '--action', 'plan', '--spec', sp('D3')], j => j.ok && res(j).feasibility && res(j).feasibility.status === 'contradiction');
// --- 誤り
adc('no --spec', ['campaign-plan'], j => !j.ok && j.error.code === 'BAD_ARGS');
adc('bad action', ['campaign', '--action', 'zzz'], j => !j.ok && j.error.code === 'BAD_ARGS');
adc('unknown player', ['campaign-plan', '--spec', mk('badp', { period: { games: 1 }, conditions: [{ id: 'x', tier: 'HARD', type: 'batter', stat: 'HR', player: 'p999999', op: 'eq', value: 0 }] })], j => !j.ok && j.error.code === 'BAD_PLAYER');
adc('ambiguous name', ['campaign-plan', '--spec', mk('amb', { period: { games: 1 }, conditions: [{ id: 'x', tier: 'HARD', type: 'batter', stat: 'HR', player: '吉本 亮', op: 'eq', value: 0 }] })], j => !j.ok && j.error.code === 'AMBIGUOUS');
adc('name lookup ok', ['campaign-plan', '--spec', mk('nm', { period: { games: 1 }, conditions: [{ id: 'x', tier: 'HARD', type: 'batter', stat: 'HR', player: '新庄 剛志', op: 'eq', value: 0 }] })], j => j.ok && res(j).feasibility.status === 'ok');
adc('status: no checkpoint', ['campaign-status', '--dir', path.join(W, 'nothing')], j => !j.ok && j.error.code === 'NO_CHECKPOINT');
adc('start: no --dir', ['campaign-start', '--spec', sp('A1')], j => !j.ok && j.error.code === 'BAD_ARGS');
// --- 1試合のキャンペーン（A4：4番固定）：始める → 状態 → 確かめ（作りなおし）→ 報告
const r0 = adc('verify save before', ['verify'], j => j.ok);
const s1 = adc('start A4 (1 game)', ['campaign-start', '--spec', sp('A4'), '--dir', path.join(W, 'c1'), '--request-id', 'q-1'], j => j.ok && res(j).status === 'achieved');
adc('same request-id again = same result', ['campaign-start', '--spec', sp('A4'), '--dir', path.join(W, 'c1'), '--request-id', 'q-1'], j => j.ok && JSON.stringify(res(j).final) === JSON.stringify(res(s1).final));
adc('status c1', ['campaign-status', '--dir', path.join(W, 'c1')], j => j.ok && res(j).status === 'achieved');
adc('verify c1 --replay', ['campaign-verify', '--dir', path.join(W, 'c1'), '--replay'], j => j.ok && Array.isArray(res(j).checks) && res(j).checks.every(c => c.ok));
adc('report c1', ['campaign-report', '--dir', path.join(W, 'c1')], j => j.ok && res(j).final && res(j).final.result === 'achieved');
adc('verify save after', ['verify'], j => j.ok);
adc('wrong expected-revision', ['campaign-start', '--spec', sp('A1'), '--dir', path.join(W, 'cx'), '--expected-revision', '999'], j => !j.ok && j.error.code === 'REVISION_MISMATCH');
// --- 6試合（E）：2試行で止める → 1試合ずつ進める → 再開して最後まで
adc('start E --tries 2', ['campaign-start', '--spec', sp('E'), '--dir', path.join(W, 'c2'), '--tries', '2'], j => j.ok && ['paused', 'budget'].includes(res(j).status));
adc('step E --games 1', ['campaign-step', '--dir', path.join(W, 'c2'), '--games', '1'], j => j.ok && res(j).gamesCommitted >= 1);
adc('pause (no running process) E', ['campaign-pause', '--dir', path.join(W, 'c2')], j => j.ok);
adc('resume E', ['campaign-resume', '--dir', path.join(W, 'c2')], j => j.ok && ['achieved', 'partial', 'unmet'].includes(res(j).status));
adc('verify E --replay', ['campaign-verify', '--dir', path.join(W, 'c2'), '--replay'], j => j.ok && res(j).checks.every(c => c.ok));
adc('step after done = CAMPAIGN_DONE', ['campaign-step', '--dir', path.join(W, 'c2')], j => !j.ok && j.error.code === 'CAMPAIGN_DONE');
// --- 取り消し
adc('start E2 --tries 1', ['campaign-start', '--spec', sp('E'), '--dir', path.join(W, 'c3'), '--tries', '1'], j => j.ok && ['paused', 'budget'].includes(res(j).status));
adc('cancel', ['campaign-cancel', '--dir', path.join(W, 'c3')], j => j.ok);
adc('status after cancel', ['campaign-status', '--dir', path.join(W, 'c3')], j => j.ok && res(j).status === 'cancelled');
adc('verify save end', ['verify'], j => j.ok);
// --- headless-cli の例
const W2 = path.join(W, 'cli'); fs.mkdirSync(W2); fs.copyFileSync(SAVE, path.join(W2, 'kurose2000.json'));
const t0 = Date.now(); const p = spawnSync(process.execPath, ['--max-old-space-size=2096', path.join(HD, 'headless-cli.mjs'), 'run', '--input', path.join(HD, 'samples', '17_campaign.json')], { encoding: 'utf8', cwd: W2, maxBuffer: 1 << 28 });
let cj = null; try { cj = JSON.parse(p.stdout); } catch (e) { cj = { parseError: e.message, raw: String(p.stdout).slice(0, 300), stderr: String(p.stderr).slice(-300) }; }
const cliRow = { label: 'headless-cli samples/17_campaign.json', exit: p.status, ms: Date.now() - t0, ok: cj.ok, steps: (cj.results || []).map(r => [r.ok, r.error && r.error.code, r.feasibility && r.feasibility.status, r.status, r.checks && r.checks.every(c => c.ok), r.final && r.final.result]) };
cliRow.pass = cj.ok === true && cliRow.steps.length === 4 && cliRow.steps.every(s => s[0]); R.push(cliRow); process.stdout.write(JSON.stringify(cliRow) + '\n');
const out = { rows: R, pass: R.every(r => r.pass), passCount: R.filter(r => r.pass).length, total: R.length };
fs.writeFileSync(OUT, JSON.stringify(out, null, 1)); process.stdout.write('DONE ' + JSON.stringify({ pass: out.pass, passCount: out.passCount, total: out.total }) + '\n'); process.exit(0);
