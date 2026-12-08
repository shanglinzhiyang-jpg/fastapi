'use strict';
// =============================================================================================
//  DOT-NPB　AI DIRECT COMMAND：分析（区切り6）
//  ・recent：直近5・10・20試合の成績（選手・球団・球団の選手全員）
//  ・splits：球種別・コース別・カウント別・左右別などの打率・被打率・OPS（打席の最後の球で分ける）と、1球の集計（球種ごとの割合・球速・空振り率など）
//  ・pitches：全球団の一球単位の配球の検索（投手・打者・捕手・球団・球種・コース・カウント・場面・結果・球速・サインなど）
//  記録はエンジン（O50〜）が、ヘッドレスで行った公式戦の試合ごとに残したもの（.logs/pdb/）。読むだけ（セーブ・乱数は変えない）。
// =============================================================================================
const num = (v, d = 0) => { const x = Number(v); return Number.isFinite(x) ? x : d; };
const ms = () => Number(process.hrtime.bigint() / 1000000n);
const A = require('./pdb.js');
module.exports = function install(AiDirect, X) {
  const { AdcError, HELP } = X, P = AiDirect.prototype;
  const prep = (self, a, t) => { let ts = ms(); const H = self.open(self.save); t.load += ms() - ts; const N = H._need();
    if (typeof H.pdbGet !== 'function') throw new AdcError('NOT_SUPPORTED', 'このヘッドレスには分析の記録を読む部品がありません（O50 以降）');
    let has = false; try { has = typeof H.ev('pdbGame') === 'function'; } catch (e) { has = false; } if (!has) throw new AdcError('NOT_SUPPORTED', 'このエンジンには分析の記録がありません（O50 以降のゲームから作ったエンジンが必要）');
    return { H, N, D: new A.Pdb(H), rng0: JSON.stringify(H._rngState()) }; };
  const team = (N, s) => { if (s == null || s === true) return null; const k = String(s); const T = Object.keys((N.S && N.S.st) || {}); if (!T.includes(k)) throw new AdcError('BAD_ARGS', `球団 ${k} はありません（${T.join('・')}）`); return k; };
  const wins = a => { const W = String(a.games || '5,10,20').split(',').map(s => Math.floor(num(s))).filter(n => n >= 1 && n <= 100); if (!W.length) throw new AdcError('BAD_ARGS', '--games は 5,10,20 のように（1〜100）'); return [...new Set(W)].sort((x, y) => x - y); };
  const done = (self, ctx, t, ts, body) => { t.report += ms() - ts; const { H, D } = ctx; const y = body.year != null ? body.year : num(ctx.N.S && ctx.N.S.y);
    if (JSON.stringify(H._rngState()) !== ctx.rng0) self.diag('注意：分析の作成で乱数が進んだ（セーブには残さない）');
    const cov = D.coverage(y), warn = [];
    if (D.bad.length) warn.push(`記録の指紋がセーブの一覧と合わない試合 ${D.bad.length} 試合は使っていない（${D.bad.slice(0, 3).join('・')}${D.bad.length > 3 ? '…' : ''}）`);
    if (D.missing.length) warn.push(`記録のファイルがない試合 ${D.missing.length} 試合（${D.missing.slice(0, 3).join('・')}${D.missing.length > 3 ? '…' : ''}）`);
    if (cov.note) warn.push(cov.note);
    return { phase: H._phase(ctx.N), report: { ...body, coverage: cov }, warnings: warn, readOnly: true }; };
  P.c_recent = async function (a, t) { const ctx = prep(this, a, t), ts = ms(), { H, N, D } = ctx, W = wins(a), y = a.year != null ? num(a.year) : undefined;
    if (a.player) { const p = this.findPlayer(H, a.player); const r = A.recentPlayer(D, p.id, W, { year: y }); return done(this, ctx, t, ts, { type: 'recent', windows: W, player: r, note: '試合の個人成績（ゲームの試合の記録と同じ数）。投手の被打率・被OPS・対戦打者は打席の記録から。直近の窓はその選手が出た試合で数える' }); }
    const tm = team(N, a.team) || H._myTeam(N); const r = A.recentTeam(D, tm, W, { year: y }); const body = { type: 'recent', windows: W, team: r };
    if (a.players) body.players = A.recentTeamPlayers(D, tm, W, { year: y });
    return done(this, ctx, t, ts, body); };
  P.c_splits = async function (a, t) { const ctx = prep(this, a, t), ts = ms(), { H, N, D } = ctx; let pid = null, as = a.as || null, tm = null;
    if (a.player) { const p = this.findPlayer(H, a.player); pid = p.id; if (!as) as = p.pos === 'P' ? 'pitcher' : 'batter'; }
    else { tm = team(N, a.team) || H._myTeam(N); if (!as) as = 'batter'; }
    if (!['batter', 'pitcher'].includes(as)) throw new AdcError('BAD_ARGS', '--as は batter か pitcher');
    const by = a.by || 'type,course,count,side';
    const r = A.splits(D, { player: pid, team: tm, as, by, year: a.year, from: a.from, to: a.to, vs: team(N, a.vs) });
    return done(this, ctx, t, ts, { type: 'splits', who: pid ? { id: pid, name: D.nm(pid), team: (N.L.players[pid] || {}).team || null } : { team: tm }, as, ...r, year: a.year != null ? num(a.year) : num(N.S.y),
      note: '打席の結果は打席の最後の球の球種・コース・カウントで分ける（ゲームの O38 の球種別と同じ数え方）。AVG＝安打÷打数・OBP＝(安打＋四球＋死球)÷(打数＋四球＋死球＋犠飛)・SLG＝塁打÷打数。league はリーグ全体（同じ期間）。コースは打者から見た内角・外角（ゾーンは捕手から見た左右）。pitches は1球ずつ（whiff%＝空振り÷スイング、chase%＝ボール球を振った割合）' }); };
  P.c_pitches = async function (a, t) { const ctx = prep(this, a, t), ts = ms(), { H, N, D } = ctx; const pid = q => q ? this.findPlayer(H, q).id : null;
    const f = { pitcher: pid(a.pitcher), batter: pid(a.batter), catcher: pid(a.catcher), team: team(N, a.team), batTeam: team(N, a.batTeam), type: a.type, zone: a.zone, course: a.course, count: a.count, balls: a.balls, strikes: a.strikes,
      inning: a.inning, outs: a.outs, runners: a.runners, side: a.side, k: a.k, result: a.result, velMin: a.velMin, velMax: a.velMax, source: a.source, shake: !!a.shake, missed: !!a.missed, year: a.year, from: a.from, to: a.to, lastGames: a.lastGames, limit: a.limit, page: a.page };
    if (f.side && !['L', 'R'].includes(f.side)) throw new AdcError('BAD_ARGS', '--side は L か R（打者の打席）');
    if (f.runners && !(['none', 'on', 'risp', 'loaded', 'first'].includes(f.runners) || /^[0-7]$/.test(String(f.runners)))) throw new AdcError('BAD_ARGS', '--runners は none・on・risp・loaded・first か 0〜7（一塁1・二塁2・三塁4の和）');
    if (f.count && !/^[0-3]-[0-2]$/.test(String(f.count))) throw new AdcError('BAD_ARGS', '--count は 0-0〜3-2（ボール-ストライク）');
    const r = A.searchPitches(D, f); if (a.summaryOnly) r.rows = [];
    return done(this, ctx, t, ts, { type: 'pitches', filters: Object.fromEntries(Object.entries(f).filter(([k, v]) => v != null && v !== '' && v !== false && !['limit', 'page'].includes(k))), ...r, year: a.year != null ? num(a.year) : num(N.S.y),
      note: '全球団の公式戦の1球ずつ。count は投げる前のボール-ストライク。zone は捕手から見た位置（0〜8 がストライクゾーン、9 高め・10 低め・11 左・12 右のボール）、course は打者から見た内角・外角。result：ball・strike（見逃し）・swing（空振り）・foul・inplay。paResult はその球で打席が終わったときの結果。signBy：C 捕手・P 投手・M 手動や作戦' }); };
  Object.assign(HELP.commands, {
    recent: '--player 選手 [--games 5,10,20]（選手の直近の試合：打撃と投球の成績・試合ごと）｜[--team 球団] [--players]（球団の直近の勝敗・得失点。--players で出た選手全員の直近の成績）｜[--year YYYY]',
    splits: '--player 選手 [--as batter|pitcher] [--by type,course,zone,count,side,inning,runners] [--from YYYY-MM-DD] [--to YYYY-MM-DD] [--vs 球団]｜--team 球団 --as batter|pitcher（球団全体）：球種別・コース別などの打率・被打率・OPS と、1球の集計',
    pitches: '全球団の一球の検索：[--pitcher] [--batter] [--catcher] [--team 投げた球団] [--bat-team 打った球団] [--type st,sl,...] [--zone 0-12,...] [--course 内角高め,...] [--count B-S] [--balls N] [--strikes N] [--inning N|N-M] [--outs N] [--runners none|on|risp|loaded|first|0-7] [--side L|R] [--k ball,strike,swing,foul,inplay] [--result hit,hr,xbh,k,bb,out,1B,...] [--vel-min N] [--vel-max N] [--source C|P|M] [--shake] [--missed] [--from] [--to] [--last-games N] [--limit N] [--page N] [--summary-only]'
  });
};
