// 修正28-2 の W-T2・W-T3（F28-02 を決まった答えにした試験）。計画 deliveries/修正28-2/修正28-2_計画.md §2（基準は試験の前に決めた）。書いた時刻はファイルの保存の時刻を見ること。
// node inj_wrap.js <html> <state.json> <out.json>
//   ゲームを進めない。セーブを読みこみ（state_hash.js と同じ）、ゲームの故障名の表（INJ_PN_F・INJ_PN_P・INJ_SEV_F・INJ_SEV_P・PN_INJ・CR_INJ）から、
//   {S}・{T} を右・左に置きかえた全部の名前を作る（手で書かない）。体調のページの表を作る関数（bdCardBlocks）が作る「故障の記録」の表（見出し 日付・故障・離脱）を
//   ひな形にして（ほかの欄・印はそのまま）、行を1つ（日付 10/30・その名前・離脱中）にして、ゲームの tmTbLayout で幅 358・328 に並べる。
//   (a) 行をつなぐと元の名前と同じ（消えた字 0）、(b) 幅 358 で折り返す名前 0、(c) 幅 328 で、折り返した所がすべて切れ目
//   （「による」のあと・「への」のあと・右／左の前・「の」のあと・「（」の前。この道具の中で決める。モジュールの関数は使わない）。
//   参考：切れ目だけで並べたときに、いちばん長い切れ目の間の字が列に入るか（u1Fit）。
const fs = require('fs'), path = require('path');
const { chromium } = (() => { for (const t of ['playwright', process.env.DOTNPB_PLAYWRIGHT, '/opt/node-tools/node_modules/playwright'].filter(Boolean)) { try { return require(t); } catch (e) { } } console.error('playwright が見つからない'); process.exit(2); })();
const [file, stateF, outF] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + String(e.message).slice(0, 300))); p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 300)); });
  await p.addInitScript(() => { let x = 7; Math.random = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; window.__TM_TEST = 1; window.confirm = () => true; window.alert = () => { }; });
  await p.goto('file://' + path.resolve(file), { waitUntil: 'load', timeout: 180000 }); await p.waitForTimeout(1200);
  await p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, fs.readFileSync(stateF, 'utf8'));
  await p.waitForTimeout(800);
  const R = await p.evaluate(() => {
    const E = window.__tmEval, N = window.__game.state.npb, B = E('bdCardBlocks'), TL = E('tmTbLayout'), tw = E('tw'), c = document.createElement('canvas').getContext('2d');
    const src = {}; const add = (lab, arr) => { const v = []; for (const k of arr || []) { const s = Array.isArray(k) ? k[0] : k; if (typeof s !== 'string') continue; for (const th of ['右', '左']) for (const sd of ['右', '左']) v.push(s.split('{T}').join(th).split('{S}').join(sd)); } src[lab] = [...new Set(v)]; };
    for (const n of ['INJ_PN_F', 'INJ_PN_P', 'INJ_SEV_F', 'INJ_SEV_P', 'PN_INJ']) { let a = null; try { a = E(n); } catch (e) { } add(n, a); }
    let cr = null; try { cr = E('CR_INJ'); } catch (e) { } add('CR_INJ', cr ? [].concat(...cr) : []);
    add('なし', ['名前の記録なし']);
    const names = [...new Set([].concat(...Object.values(src)))];
    const ids = Object.keys(N.L.players).filter(id => { const q = N.L.players[id]; return q && q.team; });
    let tpl = null, tplId = null; for (const id of ids) { const bl = B(N, id); const t = bl.find(x => x && x.t === 'table' && Array.isArray(x.head) && x.head[0] === '日付' && x.head[1] === '故障' && x.head[2] === '離脱'); if (t) { tpl = t; tplId = id; break; } }
    if (!tpl) return { err: '「故障の記録」の表が見つからない' };
    const ok = (s, i) => i > 0 && i < s.length && (s.slice(0, i).endsWith('による') || s.slice(0, i).endsWith('への') || s[i] === '右' || s[i] === '左' || s[i - 1] === 'の' || s[i] === '（');
    const segs = s => { const o = []; let a = 0; for (let i = 1; i < s.length; i++) if (ok(s, i)) { o.push(s.slice(a, i)); a = i; } o.push(s.slice(a)); return o; };
    const rows = []; const tplKeys = Object.keys(tpl).filter(k => k !== 'rows').sort();
    for (const nm of names) for (const w of [358, 328]) {
      const tb = Object.assign({}, tpl, { rows: [{ c: ['10/30', nm, '離脱中'], sub: '部位：記録なし・2004年・試合中' }] });
      const X = TL(c, tb, w), ls = X.L[0][1], cuts = []; let acc = 0; for (let k = 0; k < ls.length - 1; k++) { acc += ls[k].length; cuts.push(acc); }
      const size = Math.round(X.sizeOf({ s: nm }, 1) * X.fs * 10) / 10, bold = X.boldOf({ s: nm }, 1), aw = X.cw[1] - X.pad * 2 - 3 - X.lg(1);
      const segMax = Math.max(...segs(nm).map(g => tw(c, g, size, bold)));
      rows.push({ nm, w, lines: ls, joined: ls.join('') === nm, wrapped: ls.length > 1, badCuts: cuts.filter(i => !ok(nm, i)), aw: Math.round(aw * 10) / 10, full: Math.round(tw(c, nm, size, bold) * 10) / 10, u1Fit: segMax <= aw, rh: X.RH[0] });
    }
    return { tplId, tplKeys, injBrk: tpl.injBrk === undefined ? null : tpl.injBrk, counts: Object.fromEntries(Object.entries(src).map(([k, v]) => [k, v.length])), names: names.length, rows };
  });
  if (R.err) { console.log('ERR', R.err); fs.writeFileSync(outF, JSON.stringify(R)); await b.close(); process.exit(1); }
  const W = w => R.rows.filter(r => r.w === w);
  const a = R.rows.filter(r => !r.joined), b358 = W(358).filter(r => r.wrapped), c328 = W(328).filter(r => r.badCuts.length), w328 = W(328).filter(r => r.wrapped), noFit = W(328).filter(r => r.wrapped && !r.u1Fit);
  const S = { file: path.basename(file), names: R.names, counts: R.counts, tplId: R.tplId, tplKeys: R.tplKeys, injBrk: R.injBrk,
    a_lost: a.length, b_wrap358: b358.map(r => r.lines.join('|')), c_badCut328: c328.map(r => r.lines.join('|')), wrapped328: w328.map(r => r.lines.join('|')), u1NoFit328: noFit.map(r => r.nm), errors: errs.slice(0, 5) };
  S.pass = { a: a.length === 0, b: b358.length === 0, c: c328.length === 0, err: errs.length === 0 };
  fs.writeFileSync(outF, JSON.stringify({ summary: S, rows: R.rows }, null, 1));
  console.log('SUMMARY', JSON.stringify(S).slice(0, 3000));
  console.log(`W-T2 (a) 消えた字 ${a.length}・(b) 幅358で折り返す名前 ${b358.length}・(c) 幅328で切れ目でない所で折った名前 ${c328.length}（折り返した名前 ${w328.length}／${R.names}）・誤り ${errs.length}`);
  await b.close(); process.exit(0);
})().catch(e => { console.error('ERR', e.stack); process.exit(1); });
