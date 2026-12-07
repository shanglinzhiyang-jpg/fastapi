'use strict';
// =============================================================================================
//  DOT-NPB　AI DIRECT COMMAND：物理エンジン（試験版）の設定と参照（物理 P7・B1）
//  ・physics：いまのモード・版・extras・記録の状態を読む（読むだけ）
//    physics --set legacy|shadow|physics-v1 [--extras bunt,doubleoff|none]：モードと追加プレーを選ぶ（セーブに入る更新。
//      --mode は全部のコマンドで「進め方」（canonical・continuous）の意味なので、物理のモードは --set で選ぶ。
//      ロック・リビジョン・マニフェストの確定・同じ request-id の再送・expected-revision の扱いは、ほかの更新のコマンドと同じ）
//    physics --trace on|off：打球ごとの記録（メモリだけ・セーブに入らない）を残すか。常駐（ai-server）だけ
//  ・report --type physics [--part status,summary,fielding,coverage,ledger|all] [--year Y] [--since-day D]
//      状態（getPhysicsStatus）・集計（getPhysicsSummary）・守備の物理（getFieldingPhysics）・対応の表（getPhysicsCoverage）・
//      係数の台帳（getPhysicsCalibration）。どれもヘッドレスの読むだけの命令をそのまま呼ぶ（値を作らない）
//  物理の結果・係数・乱数には触れない（モードの切りかえはヘッドレスの setPhysicsMode と同じ関数）。
// =============================================================================================
const ms = () => Number(process.hrtime.bigint() / 1000000n);
module.exports = function install(AiDirect, X) {
  const { AdcError, HELP } = X, P = AiDirect.prototype;
  const MODES = ['legacy', 'shadow', 'physics-v1'], PARTS = ['status', 'summary', 'fielding', 'coverage', 'ledger'];
  const need = H => { if (typeof H.setPhysicsMode !== 'function' || typeof H.getPhysicsStatus !== 'function') throw new AdcError('NOT_SUPPORTED', 'このヘッドレスには物理エンジンの切りかえがありません（P3 以降のゲームから作ったヘッドレスが必要）'); };
  const onOff = (v, what) => { if (v === true || v === 'on' || v === 'true') return true; if (v === 'off' || v === 'false' || v === false) return false; throw new AdcError('BAD_ARGS', `${what} は on か off`); };
  const extrasOf = v => { if (v == null) return undefined; if (v === true) throw new AdcError('BAD_ARGS', '--extras は bunt,doubleoff のように名前を「,」でつなぐ（なしは none）'); const s = String(v).trim(); if (s === '' || s === 'none') return []; return s.split(',').map(x => x.trim()).filter(Boolean); };
  // 書きこむのは --set か --extras があるときだけ（--trace はメモリだけの設定なのでセーブを更新しない）
  const _iw = P.isWrite; P.isWrite = function (cmd, a) { if (cmd === 'physics') return a.set != null || a.extras != null; return _iw ? _iw.call(this, cmd, a) : false; };
  // 常駐で --trace を選んだら、読みなおしたエンジンにも同じ設定をかける（canonical の1日ごとの読みなおしで、黙って既定〈on〉にもどらないように）
  const _open = P.open; P.open = function (file) { const H = _open.call(this, file); if (this.resident && this._bpTrace != null && typeof H.setPhysicsTrace === 'function') { try { const st = H._bp2 ? H._bp2() : null; if (!st || st.summary().trace !== this._bpTrace) H.setPhysicsTrace({ on: this._bpTrace }); } catch (e) { this.diag('物理の記録の設定をかけなおせなかった：' + String(e && e.message || e)); } } return H; };
  const statusOf = (self, H) => { const s = H.getPhysicsStatus(); const c = { ...s }; delete c.ok; return { ...c, trace: (() => { try { return H._bp2().summary().trace; } catch (e) { return null; } })(), traceNote: '打球ごとの記録（report --type physics の fielding・ヘッドレスの getContactLog の中身）はメモリだけで、セーブに入らない。physics --trace で切りかえられるのは常駐（ai-server）だけ' }; }; // 常駐とコマンドラインで同じ結果を返すように、文は1つにする
  P.c_physics = async function (a, t) {
    let ts = ms(); const H = this.open(this.save); t.load += ms() - ts; need(H); const N = H._need();
    if (a.mode != null && MODES.includes(String(a.mode))) throw new AdcError('BAD_ARGS', `物理のモードは --set ${a.mode} で選ぶ（--mode は全部のコマンドで進め方〈canonical・continuous〉の意味）`);
    const write = a.set != null || a.extras != null;
    if (a.trace != null && !this.resident) throw new AdcError('NOT_SUPPORTED', '--trace（打球ごとの記録の切りかえ）はメモリだけの設定で、セーブに入らない。1回ずつ起動するコマンドラインでは次のコマンドに残らないので、常駐（ai-server）で使う');
    if (write && a.dryRun) throw new AdcError('BAD_ARGS', '--dry-run は使えません');
    const before = statusOf(this, H); let out = { phase: H._phase(N) };
    if (a.trace != null) { const on = onOff(a.trace, '--trace'); ts = ms(); const r = H.setPhysicsTrace({ on }); t.simulate += ms() - ts; this._bpTrace = on; out.trace = { on: r.trace, logKept: r.logKept, persisted: false, note: on ? '記録を残す（メモリだけ）' : '記録を残さない。今までの記録も消した（試合の結果・集計は変わらない）' }; }
    if (!write) { out.physics = statusOf(this, H); out.readOnly = !out.trace; if (out.trace) out.note = '--trace はセーブを更新しない（revision はそのまま）'; return out; }
    if (a.set === true) throw new AdcError('BAD_ARGS', `--set のあとに ${MODES.join('・')} のどれかを書く`);
    const mode = a.set != null ? String(a.set) : before.mode;
    if (!MODES.includes(mode)) throw new AdcError('BAD_ARGS', `--set は ${MODES.join('・')} のどれか（「${mode}」は知らない）`);
    const extras = extrasOf(a.extras);
    ts = ms(); const r = H.setPhysicsMode({ mode, extras }); t.simulate += ms() - ts;
    const after = statusOf(this, H);
    out = { ...out, action: 'physics.set', result: { before: { mode: before.mode, saveVer: before.saveVer, extras: before.extras }, after: { mode: after.mode, saveVer: after.saveVer, extras: after.extras }, model: r.model, note: r.note }, physics: after,
      warnings: mode === 'legacy' ? [] : ['物理エンジンは試験版です。既知の差は report --type physics --part coverage の knownDiffs（または getPhysicsCoverage）にあります。選んだモードはセーブに入り、ほかのコマンドの試合にも使われます'] };
    return this.finish(H, 'physics', a, out, t);
  };
  const _rep = P.c_report; P.c_report = async function (a, t) {
    if (a.type !== 'physics') return _rep.call(this, a, t);
    let ts = ms(); const H = this.open(this.save); t.load += ms() - ts; need(H); const N = H._need(), rng0 = JSON.stringify(H._rngState()); ts = ms();
    const want = a.part == null || a.part === true ? ['status', 'summary', 'fielding'] : String(a.part) === 'all' ? PARTS : String(a.part).split(',').map(s => s.trim()).filter(Boolean);
    const bad = want.filter(p => !PARTS.includes(p)); if (bad.length) throw new AdcError('BAD_ARGS', `--part の ${bad.join('・')} はありません（${PARTS.join('・')}・all）`);
    const rep = { type: 'physics', parts: want }, warn = [];
    const call = (k, f) => { try { const v = f(); const c = { ...v }; delete c.ok; rep[k] = c; } catch (e) { rep[k] = null; warn.push(`${k}：${e && e.code ? e.code + '：' : ''}${String(e && e.message || e)}`); } };
    if (want.includes('status')) rep.status = statusOf(this, H);
    if (want.includes('summary')) call('summary', () => H.getPhysicsSummary());
    if (want.includes('fielding')) call('fielding', () => H.getFieldingPhysics({ year: a.year != null ? Number(a.year) : undefined, sinceDay: a.sinceDay != null ? Number(a.sinceDay) : undefined }));
    if (want.includes('coverage')) call('coverage', () => H.getPhysicsCoverage());
    if (want.includes('ledger')) call('ledger', () => H.getPhysicsCalibration());
    if (want.includes('summary') || want.includes('fielding')) rep.memoryNote = '集計（summary）と打球ごとの記録（fielding）はメモリだけで、セーブに入らない。1回ずつ起動するコマンドラインでは、セーブを読んだあとに進めた分がないので空。canonical では1日ごとに（最後の日のあとも）セーブから読みなおすので、advance のあとは空。常駐の continuous では、エンジンを使いまわしている間の分。summary.since・n と fielding.n で範囲を確かめる';
    t.report += ms() - ts; if (JSON.stringify(H._rngState()) !== rng0) this.diag('注意：物理のレポートの作成で乱数が進んだ（セーブには残さない）');
    return { phase: H._phase(N), report: rep, warnings: warn, readOnly: true };
  };
  Object.assign(HELP.commands, {
    physics: '（なし）いまのモード・版・extras・記録の状態｜--set legacy|shadow|physics-v1 [--extras bunt,doubleoff|none]（物理エンジン〈試験版〉を選ぶ。セーブに入る。既定は legacy。--mode は進め方の意味なので使わない）｜--trace on|off（打球ごとの記録。メモリだけ・常駐だけ）'
  });
  HELP.commands.report = HELP.commands.report.replace('|body ', '|body|physics ') + '｜physics のとき [--part status,summary,fielding,coverage,ledger|all] [--year Y] [--since-day D]';
};
