// same_hl の「legacy を明示した」組（CI4 本体B-2a-4 の T11 指摘1・計画 §5 D5。r133 を回す前に作った）。
// O57zh3c から新しいゲームの CI4 のモードの初期値が strict になったので、same_hl（newSeason のまま比べる）は既定の strict のちがいで同じにならない。
// この台本は新しい版（第1引数）だけ newSeason のすぐあとに setCi4Mode {"mode":"legacy"} を呼び、getCi4Mode が legacy・inSave 偽であることも確かめてから、
// 古い版（第2引数、setCi4Mode の無い版でよい）とシーズン全体でまったく同じかをくらべる。比べる中身・種・設定は same_hl.js と同じ。
// node same_hl_legacy.js <headless(new)> <headless(old)>
const path = require('path'), crypto = require('crypto');
const { DotHeadless: DN } = require(path.resolve(process.argv[2]) + '/headless-api.js');
const { DotHeadless: DO } = require(path.resolve(process.argv[3]) + '/headless-api.js');
const hash = s => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16);
const st = H => { const N = H._N(), S = N.S; return hash(JSON.stringify([S.st, S.bs, S.ps, S.done, Object.values(N.L.players).map(p => [p.n, p.con, p.pow, p.ctl, p.team, p.inj, p.tr]), H._rngState()])); };
(async () => { const out = []; let modeOk = true;
  for (const [lbl, cfg, seed] of [['2004年 巨人 1シーズン', { team: 'G' }, 21], ['2011年 日本ハム 1シーズン', { team: 'F', leagueYear: 2011 }, 22]]) {
    const h = []; let md = null;
    for (const C of [DN, DO]) { const H = new C({ seed, quiet: true }); await H.run({ command: 'newSeason', args: cfg });
      if (C === DN) { const s = await H.run({ command: 'setCi4Mode', args: { mode: 'legacy' } }); const g = await H.run({ command: 'getCi4Mode' }); md = { set: s.ok !== false, mode: g.mode, inSave: g.inSave }; if (!(s.ok !== false && g.mode === 'legacy' && g.inSave === false)) modeOk = false; }
      await H.run({ command: 'finishSeason' }); h.push([st(H), H._N().S.done]); }
    out.push({ lbl, new: h[0], old: h[1], same: h[0][0] === h[1][0], newMode: md }); console.log(JSON.stringify(out[out.length - 1])); }
  console.log(modeOk ? 'MODE-LEGACY OK' : 'MODE-LEGACY NG');
  console.log(modeOk && out.every(x => x.same) ? 'SAME-ALL PASS' : 'SAME-ALL FAIL'); process.exit(0); })();
