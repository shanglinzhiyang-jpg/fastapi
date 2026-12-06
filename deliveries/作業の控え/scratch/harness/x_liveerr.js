// 区切り7：試合中の継投・代打（試合采配）・判断要求の自動通知・試合途中からの再開の試験
// node off_live.js <html> <headlessDir> <save.json（監督モードのヘッドレスのセーブ）> <aprilAdcSave.json> <workDir> <out.json>
const fs = require('fs'), path = require('path'), crypto = require('crypto'), cp = require('child_process');
const { boot } = require('./lib');
const [html, hdir, save, apr, wdir, outF] = process.argv.slice(2), HD = path.resolve(hdir), CLI = path.join(HD, 'ai-manager.mjs'), SRV = path.join(HD, 'ai-server.mjs');
const { DotHeadless } = require(HD + '/headless-api.js');
fs.rmSync(wdir, { recursive: true, force: true }); fs.mkdirSync(wdir, { recursive: true });
const R = {}; const rec = (id, ok, ev) => { R[id] = { status: ok === null ? 'INFO' : ok ? 'PASS' : 'FAIL', evidence: ev }; fs.writeSync(1, `${id} ${R[id].status} ${JSON.stringify(ev).slice(0, 1500)}\n`); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); };
const h = o => crypto.createHash('sha256').update(typeof o === 'string' ? o : JSON.stringify(o)).digest('hex').slice(0, 16);
const img = H => { const j = JSON.parse(H.saveText()); return { state: h(j.state), rng: j.meta.rng, clock: j.meta.clock }; };
const raw = H => ({ state: h(H.G.state), rng: H._rngState() });
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// 監督の方針（試験用）：先発が60球をこえたら使える救援投手へ・投手の打席（6回以降）で代打・代打を出した投手の穴は救援投手で埋める
function policy(d, st) {
  if (d.mustChoosePitcher) { const r = d.bullpen.find(p => !p.used && !p.current); if (r) return { pit: r.id }; }
  if (d.side === 'fielding' && d.pitcher.pitches >= 60 && !st.pit) { const r = d.bullpen.find(p => !p.used && !p.current); if (r) { st.pit = r.id; return { pit: r.id }; } }
  if (d.side === 'batting' && d.inning >= 6 && !st.ph) { const b = d.bench.find(p => !p.injured); if (b) { st.ph = b.id; return { ph: b.id }; } }
  return {};
}
const load = async () => { const H = new DotHeadless({ seed: 11, quiet: true }); const r = await H.run({ command: 'loadSave', args: { path: save } }); if (!r.ok) throw new Error('load ' + JSON.stringify(r.error)); return H; };
async function play(H, opt, stopAfter, bad) {
  const st = {}; let r = await H.run({ command: 'liveStart', args: opt }); const decisions = [];
  let n = 0; while (r.ok && !r.done) { if (stopAfter != null && n === stopAfter) return { paused: r, st, decisions }; decisions.push(r.decision);
    if (bad && bad[n]) { const e = await H.run({ command: 'liveCommand', args: { command: bad[n] } }); (st.badRes = st.badRes || []).push({ cmd: bad[n], ok: e.ok, code: e.error && e.error.code }); }
    r = await H.run({ command: 'liveCommand', args: { command: policy(r.decision, st) } }); n++; }
  return { r, st, decisions, n };
}
(async () => {
  // ---- 6. 試合の途中のエンジンのエラー → 試合の前の状態にもどす ----
  const K = await load(); const k0 = img(K); let k = await K.run({ command: 'liveStart', args: { notify: ['every'] } });
  const od = K.w.__od = K.ev('lvResult'); let cnt = 0; K.w.__wd = function () { if (++cnt === 30) throw new Error('わざとの失敗（打席の結果の処理）'); return od.apply(this, arguments); }; K.ev('lvResult = window.__wd');
  while (k.ok && !k.done) k = await K.run({ command: 'liveCommand', args: { command: {} } }); K.ev('lvResult = window.__od'); const k1 = img(K);
  const k2 = await K.run({ command: 'liveStart', args: { notify: [] } });
  rec('LIVE-ERROR', cnt >= 30 && !k.ok && k.error && k.error.code === 'LIVE_FAILED' && same(k0, k1) && k2.ok && k2.done, { fired: cnt >= 30, note: '試合の途中（30打席目の結果の処理）でエンジンのエラー → 命令はエラー（LIVE_FAILED）。ゲームの状態・乱数・時計・エンジンの記憶は、試合采配を始める前（自分の試合の日まで進める前）とまったく同じにもどる。そのあと、もう一度試合を始められる', error: k.error, restored: same(k0, k1), restart: { ok: k2.ok, done: k2.done } });
  process.exit(0);
})().catch(e => { console.log('ERROR', e.stack); process.exit(1); });
