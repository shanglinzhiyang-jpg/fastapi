// 納品131 CMC-10：止めて再開しても、止めずに流したものと同じか。
// 使い方: node pr_run.js <HD> <save> <spec.json> <dir> <mode: full|start|resume> <out.json> [action] [上書きJSON]
//  action（どこで止めるか。止める仕組みは本物：区切りのフォルダの PAUSE ファイル・kill -9・試行の数の区切り）：
//   pauseAtTry:N  … 試行の合計が N になったら PAUSE ファイルを置く（試合の間か、試合の探索の途中で止まる）
//   pauseInLa:K   … この実行の K 回目の先読みの候補を作る前に PAUSE ファイルを置く（先読みの途中で止まる）
//   killAtTry:N   … 試行の合計が N になったエンジンの試合の途中で、自分に SIGKILL（kill -9 と同じ。後始末をしない）
//   killInLa:K    … この実行の K 回目の先読みの候補のエンジンの試合の途中で SIGKILL
//   tries:N       … この実行で N 回試したら止める（campaignStep の tries と同じ区切り）
//  「,」でつなぐと両方（例 killInLa:1,tries:600 … 先読みが来なければ 600 回で止める）
const path = require('path'), fs = require('fs'), crypto = require('crypto'); const [HD, SAVE, SPEC, DIR, MODE, OUT, ACT, OVR] = process.argv.slice(2);
const { DotHeadless } = require(path.join(HD, 'headless-api.js')); const sha = t => crypto.createHash('sha256').update(t).digest('hex');
const P = DotHeadless.prototype; const AC = {}; for (const x of (ACT || '').split(',').filter(Boolean)) { const [k, v] = x.split(':'); AC[k] = +v; } let laK = 0, inLa = false;
const kill = (h, why) => { try { fs.writeFileSync(OUT + '.kill', JSON.stringify({ why, laK, inLa, tries: tries(h), la: h._camp && h._camp.used.la, game: h._camp && h._camp.gi + 1 })); } catch (e) { } process.kill(process.pid, 'SIGKILL'); };
const tries = h => (h._camp && h._camp.used ? h._camp.used.tries : 0);
const la0 = P._cmpLaCand; P._cmpLaCand = async function (...a) { laK++; inLa = true; if (AC.pauseInLa && laK === AC.pauseInLa && this._camp && this._camp.dir) fs.writeFileSync(path.join(this._camp.dir, 'PAUSE'), 'x'); try { return await la0.apply(this, a); } finally { inLa = false; } };
const adv0 = P.advanceExactGames; P.advanceExactGames = function (n) { let why = null; if (AC.killAtTry && this._camp && tries(this) + 1 >= AC.killAtTry) why = 'killAtTry'; if (AC.killInLa && inLa && laK === AC.killInLa) why = 'killInLa'; if (why) { const st0 = this._stepGame; const me = this; this._stepGame = function () { const k = st0.call(me); kill(me, why); return k; }; } return adv0.call(this, n); };
(async () => { const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave(SAVE); const spec = Object.assign(JSON.parse(fs.readFileSync(SPEC, 'utf8')), OVR ? JSON.parse(OVR) : {}); let r;
  if (AC.pauseAtTry) { const tr0 = P.trialRun; h.trialRun = async function (o) { if (tries(this) + 1 >= AC.pauseAtTry && this._camp && this._camp.dir && !this.__paused) { this.__paused = true; fs.writeFileSync(path.join(this._camp.dir, 'PAUSE'), 'x'); } return tr0.call(this, o); }; }
  const extra = AC.tries ? { tries: AC.tries } : {};
  if (MODE === 'full' || MODE === 'start') r = await h.run({ command: 'campaignStart', args: { ...spec, dir: DIR, overwrite: true, ...extra } });
  else r = await h.run({ command: 'campaignResume', args: { dir: DIR, ...extra } });
  const C = h._camp; const o = { mode: MODE, action: ACT || null, ok: r.ok, err: r.error || null, status: r.status, stop: r.stop, tries: r.tries, games: r.gamesCommitted, laRuns: laK, used: C && C.used, final: r.final ? { result: r.final.result, conds: r.final.conditions.map(c => [c.id, c.status, c.value]) } : null,
    ledger: C ? C.ledger.map(g => [g.g, g.seed, g.try, g.tried, g.how, g.rebuilt ? 1 : 0, g.sig]) : null, stateSha: C ? sha(h._cmpStateText()) : null, resumes: C && C.resumes, laPending: !!(C && C.cur && C.cur.laPending), curGame: C && C.cur ? C.cur.gi + 1 : null, curTries: C && C.cur ? C.cur.t : null };
  fs.writeFileSync(OUT, JSON.stringify(o)); process.stdout.write(JSON.stringify({ mode: o.mode, action: o.action, status: o.status, stop: o.stop && o.stop.reason, tries: o.tries, games: o.games, la: C && C.used.la, laPending: o.laPending, laK, sha: o.stateSha && o.stateSha.slice(0, 12) }) + '\n'); process.exit(0);
})().catch(e => { process.stdout.write('ERR ' + (e && e.stack || e) + '\n'); process.exit(1); });
