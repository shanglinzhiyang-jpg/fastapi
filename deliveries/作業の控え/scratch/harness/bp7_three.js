// P6：BP-139（常駐・コマンドライン・ブラウザで、physics-v1 の確定した状態が同じか）
// node bp7_three.js <headless> <html> <workDir> <out.json>
// 1つの physics-v1 のセーブ（2日進めたもの）から、同じ日数を次の形で進めてくらべる：
//   (a) ヘッドレスをプログラムから（DotHeadless）  (b) ヘッドレスのコマンドライン（headless-cli.mjs run）
//   (c) AI DIRECT COMMAND のコマンドライン（ai-manager.mjs：1回ずつ起動）  (d) その常駐の形（ai-server.mjs：1つのプロセス）
//   (e) ブラウザ（ゲームの HTML を Chromium で。off_hl_equiv.js：同じ状態・同じ種・決まった結果のモードで、ブラウザとヘッドレスをくらべる）
const fs = require('fs'), path = require('path'), crypto = require('crypto'), cp = require('child_process');
const [hd, html, wdir, outF] = process.argv.slice(2), HD = path.resolve(hd);
fs.rmSync(wdir, { recursive: true, force: true }); fs.mkdirSync(wdir, { recursive: true });
const R = []; const T = (id, d, ok, v) => { const s = ok === true ? 'PASS' : ok === false ? 'FAIL' : ok; R.push({ id, d, st: s, v }); console.log(`${s} ${id} ${d} ${JSON.stringify(v).slice(0, 2500)}`); fs.writeFileSync(outF, JSON.stringify({ R }, null, 1)); };
const h = s => crypto.createHash('sha256').update(String(s)).digest('hex').slice(0, 16);
const { DotHeadless } = require(HD + '/headless-api.js');
const DAYS = 3, SEED = 71;
// 確定した状態：試合の結果に関わる部分（順位・打撃・投球・試合の記録・日付）と、物理のモード・版
const fp = async file => { const H = new DotHeadless({ seed: SEED, det: true, quiet: true }); const l = await H.run({ command: 'loadSave', args: { path: file } }); if (!l.ok) return { err: JSON.stringify(l.error) }; const N = H._N(), S = N.S || {}, j = JSON.stringify; // 開幕の前（試合が0）のペナントは N.S がない
  return { done: S.done, y: S.y, st: h(j(S.st)), bs: h(j(S.bs)), ps: h(j(S.ps)), log: h(j((S.log || []).map(e => [e.r, e.s, e.ls, e.w, e.l, e.sv]))), bpMode: N.bpMode || null, bpModeVer: N.bpModeVer || null, state: h(j(H.G.state)) }; };
const cpSave = (from, to) => { fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(from, to); };
const node = (args) => { const r = cp.spawnSync(process.execPath, args, { encoding: 'utf8', maxBuffer: 1 << 28, cwd: wdir }); let o; try { o = JSON.parse(r.stdout); } catch (e) { o = { ok: false, parseError: String(e).slice(0, 200), stdout: String(r.stdout).slice(0, 300), stderr: String(r.stderr).slice(-400) }; } return o; };
(async () => {
  // 元のセーブ：physics-v1・2日
  const S0 = path.join(wdir, 's0.json');
  { const H = new DotHeadless({ seed: SEED, det: true, quiet: true }); let r = await H.run({ command: 'newSeason', args: { team: 'G' } }); r = await H.run({ command: 'setPhysicsMode', args: { mode: 'physics-v1' } }); if (!r.ok) throw new Error('mode');
    r = await H.run({ command: 'advanceGames', args: { n: 2 } }); if (!r.ok) throw new Error('adv'); r = await H.run({ command: 'exportSave', args: { path: S0 } }); if (!r.ok) throw new Error('save');
    H.exportBrowserSave(path.join(wdir, 's0.browser.json')); }
  // (a) プログラムから
  const A = path.join(wdir, 'a', 'cur.json'); cpSave(S0, A);
  { const H = new DotHeadless({ seed: SEED, det: true, quiet: true }); await H.run({ command: 'loadSave', args: { path: A } }); const r = await H.run({ command: 'advanceGames', args: { n: DAYS } }); if (!r.ok) throw new Error('a adv ' + JSON.stringify(r.error)); await H.run({ command: 'exportSave', args: { path: A } }); }
  // (b) ヘッドレスのコマンドライン
  const B = path.join(wdir, 'b', 'cur.json'); cpSave(S0, B); const inB = path.join(wdir, 'b.cmd.json'); fs.writeFileSync(inB, JSON.stringify({ save: B, seed: SEED, commands: [{ command: 'advanceGames', args: { n: DAYS } }] }));
  const rb = node([path.join(HD, 'headless-cli.mjs'), 'run', '--input', inB]);
  // (c) AI DIRECT COMMAND（1回ずつ起動）・(d) 常駐
  const C = path.join(wdir, 'c', 'cur.json'); cpSave(S0, C); const rc = node([path.join(HD, 'ai-manager.mjs'), 'advance', '--save', C, '--days', String(DAYS), '--report', 'none', '--mode', 'continuous']);
  const D = path.join(wdir, 'd', 'cur.json'); cpSave(S0, D);
  const rd = await new Promise(res => { const P = cp.spawn(process.execPath, [path.join(HD, 'ai-server.mjs'), '--save', D, '--mode', 'continuous'], { stdio: ['pipe', 'pipe', 'pipe'], cwd: wdir }); let buf = '', got = [];
    P.stdout.on('data', d => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const line = buf.slice(0, i); buf = buf.slice(i + 1); try { got.push(JSON.parse(line)); } catch (e) { got.push({ bad: line.slice(0, 200) }); } if (got.length === 1) P.stdin.write(JSON.stringify({ id: '2', command: 'shutdown', args: {} }) + '\n'); } });
    P.on('exit', () => res(got[0] || { ok: false, err: 'no reply' })); P.stdin.write(JSON.stringify({ id: '1', command: 'advance', args: { days: DAYS, report: 'none' } }) + '\n'); });
  const fa = await fp(A), fb = await fp(B), fc = await fp(C), fd = await fp(D), keys = ['done', 'st', 'bs', 'ps', 'log', 'bpMode', 'bpModeVer'];
  const same = (x, y) => keys.every(k => x[k] === y[k]);
  T('BP7-50', `BP-139：同じ physics-v1 のセーブから ${DAYS} 日：プログラム（DotHeadless）とヘッドレスのコマンドライン（headless-cli.mjs）で、確定した状態（順位・打撃・投球・試合の記録・物理のモードと版）が同じ`, rb.ok !== false && same(fa, fb) && fa.bpMode === 'physics-v1', { a: fa, b: fb, cli: rb.ok });
  T('BP7-51', `BP-139：AI DIRECT COMMAND を1回ずつ起動（ai-manager.mjs advance --days ${DAYS}）と常駐（ai-server.mjs）で、確定した状態が同じ。物理のモードと版はセーブのまま`, rc.ok && rd.ok && same(fc, fd) && fc.bpMode === 'physics-v1' && fc.bpModeVer === fa.bpModeVer, { c: fc, d: fd, cli: rc.ok ? 'ok' : JSON.stringify(rc.error || rc).slice(0, 300), resident: rd.ok ? 'ok' : JSON.stringify(rd.error || rd).slice(0, 300) });
  T('BP7-52', `（参考）プログラムの advanceGames ${DAYS} と ai-manager の advance --days ${DAYS} が同じ日数・同じ結果か（命令の意味がちがえば差が出る）`, 'INFO', { sameAC: same(fa, fc), doneA: fa.done, doneC: fc.done });
  // (e) ブラウザ
  const eq = path.join(wdir, 'eq.json'); const re = cp.spawnSync(process.execPath, [path.join(__dirname, 'off_hl_equiv.js'), path.resolve(html), HD, path.join(wdir, 's0.browser.json'), String(DAYS), eq, String(SEED)], { encoding: 'utf8', maxBuffer: 1 << 26, timeout: 1500000 });
  let E = null; try { E = JSON.parse(fs.readFileSync(eq, 'utf8')); } catch (e) { E = { err: String(re.stderr).slice(-600) }; }
  T('BP7-53', `BP-139：ブラウザ（ゲームの HTML・Chromium）とヘッドレスで、同じ physics-v1 の状態から ${DAYS} 日の確定した状態（順位・打撃・投球・試合の記録・本塁打・打席）が同じ。修正版 S2：両方で物理が決めた打球の数が 0 より大きく同じ（物理を本当に試す）`, !!(E && E.same && E.physOk === true), E && { same: E.same, physOk: E.physOk, phys: E.phys, diff: E.diff, msBrowser: E.msBrowser, msHeadless: E.msHeadless, browser: E.browser, headless: E.headless, err: E.err });
  // コマンドラインで setPhysicsMode だけを実行したとき、セーブに残るか（P7 の確認の材料）
  const L0 = path.join(wdir, 'l', 'cur.json'); { const H = new DotHeadless({ seed: SEED, det: true, quiet: true }); await H.run({ command: 'newSeason', args: { team: 'G' } }); await H.run({ command: 'exportSave', args: { path: L0 } }); }
  const inL = path.join(wdir, 'l.cmd.json'); fs.writeFileSync(inL, JSON.stringify({ save: L0, seed: SEED, commands: [{ command: 'setPhysicsMode', args: { mode: 'physics-v1' } }] }));
  const rl = node([path.join(HD, 'headless-cli.mjs'), 'run', '--input', inL]); const fl = await fp(L0);
  T('BP7-54', '（P7 の材料）ヘッドレスのコマンドラインで setPhysicsMode だけを実行したとき、セーブに physics-v1 が残るか（headless-cli.mjs はセーブを書く命令の一覧で判断する）', fl.bpMode === 'physics-v1' ? true : 'INFO', { cliOk: rl.ok, model: rl.model || (rl.results && rl.results[0] && rl.results[0].model), saved: fl.bpMode || null, note: fl.bpMode === 'physics-v1' ? 'セーブに残る' : 'セーブに残らない（命令は成功と返るが、セーブは書かれない）→ P7 で直す' });
  const pass = R.filter(x => x.st === 'PASS').length, fail = R.filter(x => x.st === 'FAIL').length;
  fs.writeFileSync(outF, JSON.stringify({ R, pass, fail }, null, 1)); console.log(`${pass}/${pass + fail} PASS`); process.exit(0);
})().catch(e => { T('BP7-5x', '例外', false, String(e && e.stack || e).slice(0, 1500)); process.exit(1); });
