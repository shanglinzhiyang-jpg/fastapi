// 修正28-2 の W-T4（写真 before/after）。計画 deliveries/修正28-2/修正28-2_計画.md §2（基準は試験の前に決めた）。書いた時刻はファイルの保存の時刻を見ること。
// node inj_shot.js <html> <state.json> <shotDir> <out.json>
//   セーブを読みこむ（inj_wrap.js と同じ）。選手を道具で選ぶ：一軍・二軍の全選手（id の順）で、ゲームの bdCardBlocks が作る「故障の記録」の表（見出し 日付・故障・離脱）を
//   ゲームの tmTbLayout で幅 328 に並べ、故障名の列が2行以上になる行がある最初の選手。セーブのままで見つからないときは、1日ずつ進める
//   （state_hash と同じ：その日ごとに乱数の種を決める。最大 60 日）。進めた日の数・選手・その行の名前を出力に書く。
//   写真：縦の画面 390・360・320（高さ 844）で、その選手のカードの「体調」のページを開き、いちばん下（故障の記録）まで動かして撮る。
//   各幅で、カードの表の幅と同じ幅で並べた故障名の行（tmTbLayout の L）も書く。
const fs = require('fs'), path = require('path');
const { chromium } = (() => { for (const t of ['playwright', process.env.DOTNPB_PLAYWRIGHT, '/opt/node-tools/node_modules/playwright'].filter(Boolean)) { try { return require(t); } catch (e) { } } console.error('playwright が見つからない'); process.exit(2); })();
const [file, stateF, shotDir, outF] = process.argv.slice(2); fs.mkdirSync(shotDir, { recursive: true });
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + String(e.message).slice(0, 300))); p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 300)); });
  await p.addInitScript(() => {
    let x = 1; window.__reseed = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } x = h || 1; }; window.__reseed('boot61');
    Math.random = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
    window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { };
  });
  await p.goto('file://' + path.resolve(file), { waitUntil: 'load', timeout: 180000 }); await p.waitForTimeout(1200);
  await p.evaluate(j => { window.__reseed('load'); const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, fs.readFileSync(stateF, 'utf8'));
  await p.waitForTimeout(800);
  const find = () => p.evaluate(() => {
    const E = window.__tmEval, N = window.__game.state.npb, B = E('bdCardBlocks'), TL = E('tmTbLayout'), c = document.createElement('canvas').getContext('2d');
    const ids = Object.keys(N.L.players).filter(id => { const q = N.L.players[id]; return q && q.team; }).sort();
    for (const id of ids) { const t = B(N, id).find(x => x && x.t === 'table' && Array.isArray(x.head) && x.head[0] === '日付' && x.head[1] === '故障' && x.head[2] === '離脱'); if (!t || !t.rows.length) continue;
      const X = TL(c, t, 328), ri = X.L.findIndex(r => r[1] && r[1].length > 1); if (ri >= 0) return { id, name: N.L.players[id].n, team: N.L.players[id].team, row: ri, what: String((t.rows[ri].c[1] && t.rows[ri].c[1].s) || t.rows[ri].c[1]), rows: t.rows.length, day: N.S && N.S.day, done: N.S && N.S.done }; }
    return null; });
  let pick = await find(), adv = 0;
  for (; !pick && adv < 60; adv++) { await p.evaluate(d => { const G = window.__game, N = G.state.npb; if (N && N.mgr && N.mgr.hold) N.mgr.hold = 0; window.__reseed('day' + d); G.soloNextDay(); G.morningNotes = []; }, adv); pick = await find(); }
  const R = { file: path.basename(file), advancedDays: pick ? adv : null, pick, shots: [], errors: null };
  if (!pick) { R.errors = errs.slice(0, 5); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); console.log('NOPICK 60日進めても長い故障名の選手がいない'); await b.close(); process.exit(0); }
  console.log('PICK', JSON.stringify(pick), 'advanced', adv);
  for (const w of [390, 360, 320]) {
    await p.setViewportSize({ width: w, height: 844 }); await p.waitForTimeout(900);
    const pg = await p.evaluate(id => { const G = window.__game; G.stack = G.stack.slice(0, 1); const sc = G.stack[G.stack.length - 1]; sc.modal = null; const N = window.__game.state.npb; const PT_PG = window.__tmEval('PT_PG'), pg = PT_PG.indexOf('体調'); sc.card(N.L.players[id]); const m = sc.modal; if (m) { m.pg = pg; m.ys = 0; } window.__tmEval('PT').scroll['m:card:' + pg] = 0; return { pg, modal: !!m, kind: m && m.kind }; }, pick.id);
    await p.waitForTimeout(900);
    const sc = await p.evaluate(pg => { const PT = window.__tmEval('PT'), k = 'm:card:' + pg, r = (PT._regs || []).find(x => x.key === k); if (r) PT.scroll[k] = r.max; return { max: r ? r.max : null }; }, pg.pg);
    await p.waitForTimeout(900);
    const lay = await p.evaluate(([id, w]) => { const E = window.__tmEval, N = window.__game.state.npb, t = E('bdCardBlocks')(N, id).find(x => x && x.t === 'table' && x.head && x.head[1] === '故障'), c = document.createElement('canvas').getContext('2d'), tw = w - 32; const X = E('tmTbLayout')(c, t, tw); return { tableW: tw, lines: X.L.map(r => r[1]) }; }, [pick.id, w]);
    const f = path.join(shotDir, `inj_${w}.png`); await p.screenshot({ path: f });
    R.shots.push({ w, file: path.basename(f), page: pg, scroll: sc, layout: lay }); console.log('SHOT', w, JSON.stringify(sc), JSON.stringify(lay.lines.filter(l => l.length > 1)));
  }
  R.errors = errs.slice(0, 5); fs.writeFileSync(outF, JSON.stringify(R, null, 1)); console.log('INJSHOT_DONE errs', errs.length);
  await b.close(); process.exit(0);
})().catch(e => { console.error('ERR', e.stack); process.exit(1); });
