// デザインの試作が試合の結果を変えていないかを、ブラウザで手早くたしかめる。
// 同じセーブ（ブラウザの形）を読みこみ、1日ごとに乱数（Math.random）を同じ種に入れなおしてから1日すすめ、
// 成績・順位・選手の能力のハッシュを出す。
// node state_hash.js <html> <state.json> [日数=6] [画面を描きながら=1]
// くらべ方：もとの版（O56u）と試作の版で同じハッシュになれば、その日数の試合は同じ。最終の確認はヘッドレスの same_hl.js（シーズン全体）でする。
// v2（2026-12-04）：v1 は同じ版でも実行ごとにハッシュがちがった（be0d…／3b4d…、描かないときも b48d…／71ee…）。
//   このゲームの試合の乱数は Math.random で、画面のアニメーション（タイトル画面など）も Math.random を引く。
//   読みこみまでの時間・1日の間に描いた回数で、試合が引く乱数がずれていた。そこで、1日ごとに種を入れなおす。
//   また、描いているあいだ（1日と1日の間）に画面が Math.random を何回引いたかを数えて出す（uiRandPerDay）。
//   1日の処理（G.soloNextDay）は同期の処理なので、その間に画面のアニメーションは割りこめない。
//   つまり、1日の処理の中で画面の処理が乱数を引くと、ハッシュが変わって見つかる。
const fs = require('fs'), path = require('path'), crypto = require('crypto');
// dot-npb-design 版：playwright を ① require('playwright')（NODE_PATH を含む）② 環境変数 DOTNPB_PLAYWRIGHT ③ /opt/node-tools/node_modules/playwright の順にさがす
const { chromium } = (() => { for (const t of ['playwright', process.env.DOTNPB_PLAYWRIGHT, '/opt/node-tools/node_modules/playwright'].filter(Boolean)) { try { return require(t); } catch (e) { } } console.error('playwright が見つからない（NODE_PATH か DOTNPB_PLAYWRIGHT を設定）'); process.exit(2); })();
// v2b：ゲームの乱数は、読みこみのときの Math.random をとっておいたもの（const baseRandom = Math.random）。
//   あとから Math.random を入れかえても、ゲームの乱数は変わらない。そこで、ページのスクリプトより前に、
//   種を入れなおせる・引いた回数を数える Math.random を入れておく（ゲームの乱数も画面の乱数もこの関数になる）。
async function boot(file) {
  const b = await chromium.launch({ args: ['--js-flags=--max-old-space-size=6144'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + (e.stack || e.message).slice(0, 600)));
  p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 400)); });
  await p.addInitScript(() => {
    let x = 1; window.__rcnt = 0;
    window.__reseed = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } x = h || 1; };
    window.__reseed('boot61');
    Math.random = () => { window.__rcnt++; x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
    window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { };
  });
  await p.goto('file://' + path.resolve(file), { waitUntil: 'load', timeout: 180000 });
  await p.waitForTimeout(1200);
  return { b, p, errs };
}
const [file, stateF, dS, drawS] = process.argv.slice(2); const DAYS = +(dS || 6), DRAW = drawS == null ? 1 : +drawS;
(async () => {
  const B = await boot(file);
  await B.p.evaluate(j => { window.__reseed('load'); const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, fs.readFileSync(stateF, 'utf8'));
  await B.p.waitForTimeout(800);
  const out = [], ui = [], sim = [];
  for (let d = 0; d < DAYS; d++) {
    sim.push(await B.p.evaluate(d => { const G = window.__game, N = G.state.npb; if (N && N.mgr && N.mgr.hold) N.mgr.hold = 0; window.__reseed('day' + d); const c0 = window.__rcnt; G.soloNextDay(); G.morningNotes = []; return window.__rcnt - c0; }, d));
    if (DRAW) { const c0 = await B.p.evaluate(() => window.__rcnt); await B.p.waitForTimeout(250); ui.push(await B.p.evaluate(c0 => window.__rcnt - c0, c0)); } // 画面を描かせる
    out.push(await B.p.evaluate(() => { const N = window.__game.state.npb, S = N.S; return JSON.stringify([S.st, S.bs, S.ps, S.done, Object.values(N.L.players).map(p => [p.n, p.con, p.pow, p.ctl, p.team, p.inj, p.tr])]); }));
  }
  const h = crypto.createHash('sha256').update(out.join('|')).digest('hex').slice(0, 16);
  console.log(JSON.stringify({ file: path.basename(file), days: DAYS, draw: DRAW, hash: h, simRandPerDay: sim, uiRandPerDay: ui, errors: B.errs.slice(0, 5) }));
  await B.b.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
