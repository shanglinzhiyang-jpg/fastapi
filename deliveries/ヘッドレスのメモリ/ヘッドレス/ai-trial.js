'use strict';
// =============================================================================================
//  DOT-NPB　AI DIRECT COMMAND：試行（納品129）
//  ・trial --games N [--rng fresh|derive|same|種] [--max-tries N] [--win|--lose] [--min-margin N] [--min-runs N] [--max-against N] [--min-wins N] [--no-loss] [--last]
//      いまの状態の写しを1つ取り、条件を満たすまで自分の試合を N 試合ずつ試す（ヘッドレスの trial と同じ関数）。
//      満たした試行で確定してセーブを更新する（ほかの更新のコマンドと同じ：ロック・revision・request-id・expected-revision）。
//      満たさなければ写しの状態にもどし、セーブは変えない（revision もそのまま）。
//  試合の計算・AI の判断・乱数の使い方・セーブの形は変えない。乱数の入れかえは試合采配の --rng と同じ方法。
// =============================================================================================
const ms = () => Number(process.hrtime.bigint() / 1000000n);
module.exports = function install(AiDirect, X) {
  const { AdcError, HELP } = X, P = AiDirect.prototype;
  const num = v => (Number.isFinite(+v) ? +v : 0), flag = v => v === true || v === 'true' || v === 'on';
  const _iw = P.isWrite; P.isWrite = function (cmd, a) { if (cmd === 'trial') return true; return _iw ? _iw.call(this, cmd, a) : false; };
  P.c_trial = async function (a, t) {
    let ts = ms(); const H = this.open(this.save); t.load += ms() - ts; H._need();
    if (typeof H.trial !== 'function') throw new AdcError('NOT_SUPPORTED', 'このヘッドレスには試行の命令がありません（納品129 以降のヘッドレスが必要）');
    if (a.dryRun) throw new AdcError('BAD_ARGS', '--dry-run は使えません（条件を満たさなければセーブは変わりません）');
    const cond = {}; if (flag(a.win)) cond.win = true; if (flag(a.lose)) cond.win = false;
    for (const [k, o] of [['minMargin', 'minMargin'], ['minRuns', 'minRunsFor'], ['maxAgainst', 'maxRunsAgainst'], ['minWins', 'minWins']]) if (a[k] != null) cond[o] = num(a[k]);
    if (flag(a.noLoss)) cond.noLoss = true; if (flag(a.last)) cond.last = true;
    if (!Object.keys(cond).length || (Object.keys(cond).length === 1 && cond.last)) throw new AdcError('BAD_ARGS', '条件がありません（--win・--min-margin N・--min-runs N・--max-against N・--min-wins N・--no-loss のどれか）');
    ts = ms(); const r = await H.trial({ games: a.games != null ? num(a.games) : 1, rng: a.rng != null ? (a.rng === true ? 'fresh' : String(a.rng)) : 'fresh', maxTries: a.maxTries != null ? num(a.maxTries) : 20, cond }); t.simulate += ms() - ts;
    const out = { met: r.met, tries: r.tries, condition: cond, snapshotBytes: r.snapshotBytes, date: r.date };
    if (!r.met) { out.restored = true; out.last = r.last || null; out.note = '条件を満たす試行がなかったので、試行の前の状態にもどした（セーブは変えていない）'; return out; }
    out.committedTry = r.committed; out.games = r.games;
    return this.finish(H, 'trial', a, out, t);
  };
  HELP.commands.trial = '--games N（自分の試合。既定1） [--rng fresh|derive|same|種] [--max-tries N（既定20）] 条件：[--win|--lose] [--min-margin N] [--min-runs N] [--max-against N] [--min-wins N] [--no-loss] [--last]：条件を満たすまで写しから試し、満たした試行で確定（セーブ更新）。満たさなければ元のまま（納品129）';
};
