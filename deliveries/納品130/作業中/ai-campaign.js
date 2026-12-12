'use strict';
// =============================================================================================
//  DOT-NPB　AI DIRECT COMMAND：複数条件同時達成AI（キャンペーン・納品130）
//  ヘッドレスの campaignPlan / campaignStart / … と同じ関数を、AI DIRECT のコマンドとして使えるようにする。
//   campaign-plan    --spec FILE [--probe N]                              読むだけ：できるかどうか・予算の見込み
//   campaign-start   --spec FILE --dir DIR [--overwrite] [--tries N] [--games N] [--time-limit-sec S] [--max-tries N]
//   campaign-step    --dir DIR [--tries N] [--games N] [--time-limit-sec S] [--add-tries N]
//   campaign-resume  --dir DIR [--max-tries N] [--add-tries N] [--time-limit-sec S] [--force]
//   campaign-status  --dir DIR                                            読むだけ（区切りのファイルから）
//   campaign-pause   --dir DIR                                            別のプロセスで動いているキャンペーンに止めるよう頼む（PAUSE ファイル）
//   campaign-verify  --dir DIR [--replay [exact]]                         読むだけ：公式の記録と台帳・区切りの sha256・（--replay）種から作りなおし（exact：捨てた試行もふくめて探索と同じ順に）
//   campaign-report  --dir DIR                                            読むだけ
//   campaign-cancel  --dir DIR [--restore keep|initial]
//  キャンペーンの状態は区切りのフォルダ（--dir）に置く。AI DIRECT はコマンドごとに別のプロセスなので、続きは必ず区切りから読む。
//  確定した試合はセーブに書く（ほかの更新のコマンドと同じ：ロック・revision・request-id・expected-revision）。
//  試合の計算・AI の判断・乱数の使い方・セーブの形は変えない。
// =============================================================================================
const fs = require('fs'), path = require('path');
const ms = () => Number(process.hrtime.bigint() / 1000000n);
module.exports = function install(AiDirect, X) {
  const { AdcError, HELP } = X, P = AiDirect.prototype;
  const num = v => (Number.isFinite(+v) ? +v : undefined), flag = v => v === true || v === 'true' || v === 'on';
  const WRITES = new Set(['campaign-start', 'campaign-step', 'campaign-resume', 'campaign-cancel']);
  const ACTS = ["plan", "start", "step", "resume", "status", "pause", "verify", "report", "cancel"];
  const _iw = P.isWrite; P.isWrite = function (cmd, a) { if (WRITES.has(cmd)) return true; if (cmd === "campaign" && a && WRITES.has("campaign-" + a.action)) return true; return _iw ? _iw.call(this, cmd, a) : false; };
  /* ヘッドレスのエラー（code・detail）を AI DIRECT のエラーにする */
  const wrap = async f => { try { return await f(); } catch (e) { if (e instanceof AdcError) throw e; throw new AdcError(e.code || 'CAMPAIGN_ERROR', String(e.message || e), e.detail || undefined); } };
  const need = H => { if (typeof H.campaignStart !== 'function') throw new AdcError('NOT_SUPPORTED', 'このヘッドレスにはキャンペーンの命令がありません（納品130 以降のヘッドレスが必要）'); };
  const spec = a => { if (!a.spec) throw new AdcError('BAD_ARGS', '--spec FILE（条件の JSON）がいります'); let s; try { s = JSON.parse(fs.readFileSync(String(a.spec), 'utf8')); } catch (e) { throw new AdcError('BAD_ARGS', `--spec を読めない：${e.message}`); } if (!s || typeof s !== 'object') throw new AdcError('BAD_ARGS', '--spec は JSON のオブジェクト'); return s; };
  const dirOf = a => { if (!a.dir) throw new AdcError('BAD_ARGS', '--dir DIR（区切りのフォルダ）がいります'); return path.resolve(String(a.dir)); };
  const lim = a => { const o = {}; if (a.tries != null) o.tries = num(a.tries); if (a.games != null) o.games = num(a.games); if (a.timeLimitSec != null) o.timeLimitSec = num(a.timeLimitSec); if (a.addTries != null) o.addTries = num(a.addTries); if (a.maxTries != null) o.maxTries = num(a.maxTries); return o; };
  const open = (self, t) => { const ts = ms(); const H = self.open(self.save); t.load += ms() - ts; H._need(); need(H); return H; };
  /* 区切りから読むだけ（セーブは変えない） */
  /*   読むだけのコマンドは、常駐の形でも、使いまわしのエンジンを使わない（区切りの状態を読みこむので、使いまわしの中身を変えないため） */
  const peek = async (self, a, t, write) => { let H; if (write) H = open(self, t); else { const ts = ms(); const meta = self.metaOf(self.save); H = self.fresh(meta.seed); H.loadSave(self.save); t.load += ms() - ts; H._need(); need(H); }
    const dir = dirOf(a); await wrap(() => H.campaignResume({ dir, run: false, force: flag(a.force) })); return H; };

  P['c_campaign-plan'] = async function (a, t) { const H = open(this, t); const s = spec(a); if (a.probe != null) s.probe = num(a.probe); const ts = ms(); const r = await wrap(() => H.campaignPlan(s)); t.simulate += ms() - ts; return { plan: r, readOnly: true }; };
  P['c_campaign-start'] = async function (a, t) {
    const H = open(this, t); const s = spec(a); const dir = dirOf(a); const L = lim(a); if (L.maxTries != null) s.maxTries = L.maxTries;
    const ts = ms(); const r = await wrap(() => H.campaignStart({ ...s, dir, overwrite: flag(a.overwrite), tries: L.tries, games: L.games, timeLimitSec: L.timeLimitSec, signals: true })); t.simulate += ms() - ts;
    return this.finish(H, 'campaign-start', a, { campaign: r }, t);
  };
  P['c_campaign-resume'] = async function (a, t) {
    const H = open(this, t); const dir = dirOf(a); const L = lim(a);
    const ts = ms(); const r = await wrap(() => H.campaignResume({ dir, force: flag(a.force), maxTries: L.maxTries, addTries: L.addTries, timeLimitSec: L.timeLimitSec, games: L.games, tries: L.tries })); t.simulate += ms() - ts;
    return this.finish(H, 'campaign-resume', a, { campaign: r }, t);
  };
  P['c_campaign-step'] = async function (a, t) {
    const H = await peek(this, a, t, true); const L = lim(a);
    const ts = ms(); const r = await wrap(() => H.campaignStep({ tries: L.tries, games: L.games, timeLimitSec: L.timeLimitSec, addTries: L.addTries })); t.simulate += ms() - ts;
    return this.finish(H, 'campaign-step', a, { campaign: r }, t);
  };
  P['c_campaign-status'] = async function (a, t) {
    const dir = dirOf(a); let C; try { C = JSON.parse(fs.readFileSync(path.join(dir, 'campaign.json'), 'utf8')); } catch (e) { throw new AdcError('NO_CHECKPOINT', `${dir}/campaign.json を読めない：${e.message}`); }
    const sched = C.sched || []; const out = { id: C.id, status: C.status, gamesCommitted: C.gi, period: { games: C.G, from: sched[0] && sched[0].date, to: sched[C.G - 1] && sched[C.G - 1].date }, tries: C.used && C.used.tries, budget: C.spec && C.spec.maxTries, stop: C.stop || null, checkpoint: C.ckpt || null, final: C.final || null, blocked: C.blocked || null, pauseRequested: fs.existsSync(path.join(dir, 'PAUSE')) };
    return { campaign: out, readOnly: true };
  };
  P['c_campaign-pause'] = async function (a) {
    const dir = dirOf(a); if (!fs.existsSync(path.join(dir, 'campaign.json'))) throw new AdcError('NO_CHECKPOINT', `${dir} にキャンペーンがない`);
    fs.writeFileSync(path.join(dir, 'PAUSE'), new Date().toISOString()); return { campaign: { requested: true, note: '動いているキャンペーンは、次の試行の区切りで止まって区切りを書く。動いていなければ何もしない（次の campaign-start／step／resume は、始めるときに残った PAUSE ファイルを消して進む）' }, readOnly: true };
  };
  P['c_campaign-verify'] = async function (a, t) { const H = await peek(this, a, t); const ts = ms(); const r = await wrap(() => H.campaignVerify({ replay: String(a.replay) === 'exact' ? 'exact' : flag(a.replay) })); t.simulate += ms() - ts; return { verify: r, readOnly: true }; };
  P['c_campaign-report'] = async function (a, t) { const H = await peek(this, a, t); const r = await wrap(() => H.campaignReport({})); return { report: r.report, readOnly: true }; };
  P['c_campaign-cancel'] = async function (a, t) {
    const H = await peek(this, a, t, true); const restore = a.restore ? String(a.restore) : 'keep'; if (!['keep', 'initial'].includes(restore)) throw new AdcError('BAD_ARGS', '--restore は keep か initial');
    const r = await wrap(() => H.campaignCancel({ restore })); return this.finish(H, 'campaign-cancel', a, { campaign: r }, t);
  };
  /* 設計書の形（campaign --action plan|start|…）でも同じコマンドを使える */
  P.c_campaign = async function (a, t) { const act = String(a.action || ""); if (!ACTS.includes(act)) throw new AdcError("BAD_ARGS", "--action は " + ACTS.join("・") + "（campaign-plan などと同じ）"); return this["c_campaign-" + act](a, t); };
  const D = '（納品130・複数条件同時達成AI。条件の書き方は schemas/campaign-1.0.schema.json と AI_DIRECT_COMMAND.md）';
  HELP.commands.campaign = '--action plan|start|step|resume|status|pause|verify|report|cancel ＋ それぞれの指定：campaign-<action> と同じ';
  HELP.commands['campaign-plan'] = '--spec FILE [--probe N]：条件ができるかどうか（矛盾・不可能・確率の見込み）と予算の見込み。セーブは変えない' + D;
  HELP.commands['campaign-start'] = '--spec FILE --dir DIR [--overwrite] [--tries N] [--games N] [--time-limit-sec S] [--max-tries N]：始める。確定した試合はセーブに書く';
  HELP.commands['campaign-step'] = '--dir DIR [--tries N] [--games N] [--time-limit-sec S] [--add-tries N]：区切りから少しだけ進める';
  HELP.commands['campaign-resume'] = '--dir DIR [--max-tries N] [--add-tries N] [--time-limit-sec S] [--force]：区切りから続ける';
  HELP.commands['campaign-status'] = '--dir DIR：区切りのファイルから状態を返す（読むだけ）';
  HELP.commands['campaign-pause'] = '--dir DIR：動いているキャンペーンに、次の試行の区切りで止まるよう頼む';
  HELP.commands['campaign-verify'] = '--dir DIR [--replay [exact]]：公式の記録と台帳を比べる・区切りの sha256・（--replay）始める前の状態から種で作りなおす（exact：捨てた試行もふくめて探索と同じ順に走らせる。時間は探索と同じくらい）（読むだけ）';
  HELP.commands['campaign-report'] = '--dir DIR：試合ごとの結果・条件・未達の理由（読むだけ）';
  HELP.commands['campaign-cancel'] = '--dir DIR [--restore keep|initial]：取り消す。keep＝確定した試合は残し設定をもどす、initial＝始める前の状態にもどす';
};
