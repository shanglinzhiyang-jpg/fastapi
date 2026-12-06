// S1：修正前後の成績の変化（意図した差。合否はつけない）。1シーズン（finishSeason）のリーグの成績と、試合ごとの配球の記録のハッシュ
// node s1_stat.js <headlessDir> <out.json> <mode> <seeds(comma)>
const __ms = () => Number(process.hrtime.bigint() / 1000000n); // ヘッドレスの中では Date.now が止まった時計になるので、実際の時間は hrtime で測る
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const [hdir, outF, mode, seedsA] = process.argv.slice(2);
const { run } = require('./bp7_lib.js'), { DotHeadless } = require(path.resolve(hdir) + '/headless-api.js');
const h = o => crypto.createHash('sha256').update(typeof o === 'string' ? o : JSON.stringify(o)).digest('hex').slice(0, 16);
const KEYS = ['games', 'PA', 'AVG', 'OBP', 'SLG', 'HR', 'R', 'K', 'BB', '2B', '3B', 'SB', 'E', 'RperG', 'HRPA', 'KPA', 'BBPA', 'BABIP', 'ERA'];
(async () => {
  const out = { hdir, mode, seeds: [] };
  for (const seed of seedsA.split(',').map(Number)) {
    // 試合ごとの配球の記録：run と同じ手順で、最後に plog を取る（run は H を返さないので、同じ手順をここでもう一度は走らせず、run の中の H を使えないため、
    // ここでは newSeason → finishSeason を自分で走らせる。run と同じ命令の順）
    const H = new DotHeadless({ seed, quiet: true });
    let r = await H.run({ command: 'newSeason', args: { team: 'G' } }); if (!r.ok) throw new Error('newSeason');
    if (mode !== 'legacy') { r = await H.run({ command: 'setPhysicsMode', args: { mode } }); if (!r.ok) throw new Error('mode'); }
    const t0 = __ms(); r = await H.run({ command: 'finishSeason' }); if (!r.ok) throw new Error('finish ' + JSON.stringify(r.error));
    const sec = (__ms() - t0) / 1000;
    const st = require('./bp7_lib.js').stats(H), s = {}; for (const k of KEYS) s[k] = st[k];
    const N = H._N(), y = String(N.S.y), G = (N.plog && N.plog.y && N.plog.y[y] && N.plog.y[y].g) || [];
    const games = G.map(g => h(g));
    // 1035 の要求のコースの分布（rz）と実投球のコース（z）：ゲームの読み出しの関数 plogCols（読むだけ）
    const rz = new Array(13).fill(0), z = new Array(13).fill(0); let np = 0;
    try { const C = H.ev('plogCols')(N, +y); np = C.np; for (let i = 0; i < C.np; i++) { const a = C.P.rz[i], b = C.P.z[i]; if (a >= 0 && a < 13) rz[a]++; if (b >= 0 && b < 13) z[b]++; } } catch (e) { np = -1; }
    const j = JSON.parse(H.saveText()); if (j.state && j.state.npb) delete j.state.npb.ilSave;
    out.seeds.push({ seed, sec, stats: s, nGames: games.length, games, pitches: np, rz, z, state: h(j.state), rng: j.meta.rng });
    fs.writeFileSync(outF, JSON.stringify(out, null, 1));
    console.log(seed, JSON.stringify(s));
  }
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
